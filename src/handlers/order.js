const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder,
  ModalBuilder, TextInputBuilder, TextInputStyle, ChannelType, PermissionFlagsBits, MessageFlags, AttachmentBuilder,
} = require('discord.js');
const config = require('../config');
const store = require('../store');
const { e, t, withEmoji } = require('../emojis');
const { txt, sep, makePanel, isStaff } = require('../ui');
const { btn, linkBtn } = require('../panels');
const { log: sendLog } = require('../logs');
const info = require('../info');
const transcript = require('../transcript');
const { quick } = require('../ui');
const ticketPanel = require('./ticketpanel');
const ticketAI = require('../ticketai');
const { clip, ids } = require('../util');
const { refreshOrderPanel } = require('../commands/status');
const roblox = require('../roblox');
const verification = require('../verification');

const EPH = MessageFlags.Ephemeral;
const svc = (id) => config.services.find((s) => s.id === id);

/* ---- raw modal helpers (Label + TextInput + FileUpload need discord.js >= 14.22) ---- */
const lbl = (label, component, description) => ({ type: 18, label, ...(description && { description }), component });
const input = (id, style, { required = true, min, max, placeholder } = {}) =>
  ({ type: 4, custom_id: id, style, required, ...(min && { min_length: min }), ...(max && { max_length: max }), ...(placeholder && { placeholder }) });
const reasonField = () => lbl('Reason for opening this ticket', input('reason', 2, { min: 5, max: 300, placeholder: 'Briefly tell us why you are opening this ticket.' }));
const rawModal = (custom_id, title, components) => ({ custom_id, title, components });

const existingTicket = (i) => Object.entries(store.data.tickets).find(
  ([id, tk]) => tk.userId === i.user.id && tk.status === 'open' && i.guild.channels.cache.has(id),
);
const alreadyOpen = (i) => { const o = existingTicket(i); return o ? i.reply({ content: `You already have an open ticket: <#${o[0]}>`, flags: EPH }) : null; };

/**
 * Creates a private ticket channel and posts the order summary. fields = [[title, value], ...]
 * extra: { reason, refs: [Attachment], kind: 'order' | 'ticket' }
 */
async function createTicket(i, { label, slug, emoji, pingRole, category }, fields, { reason = 'N/A', refs = [], kind = 'ticket', ready } = {}) {
  const ex = existingTicket(i);
  if (ex) {
    const content = `You already have an open ticket: <#${ex[0]}>`;
    return i.deferred || i.replied ? i.editReply({ content }) : i.reply({ content, flags: EPH });
  }

  if (!i.deferred && !i.replied) await i.deferReply({ flags: EPH });

  const perms = [
    PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles,
  ];
  const overwrites = [
    { id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: i.user.id, allow: perms },
    { id: i.client.user.id, allow: [...perms, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.CreatePublicThreads, PermissionFlagsBits.SendMessagesInThreads] },
  ];
  const seen = new Set([i.guild.id, i.user.id, i.client.user.id]);
  for (const rid of [...ids(config.roles.staff), ...ids(pingRole)]) {
    if (seen.has(rid)) continue;
    seen.add(rid);
    if (i.guild.roles.cache.has(rid)) overwrites.push({ id: rid, allow: perms });
    else console.warn(`[tickets] role ${rid} from your .env was not found in this server - skipped`);
  }

  const number = transcript.nextNumber(slug);
  const ch = await i.guild.channels.create({
    name: `${slug}-${transcript.pad(number)}`,
    type: ChannelType.GuildText,
    topic: `${label} | opened by ${i.user.tag} (${i.user.id})`,
    parent: category || config.channels.ordersCategory || null,
    permissionOverwrites: overwrites,
  });

  const tk = {
    userId: i.user.id, service: label, slug, number, status: 'open', createdAt: Date.now(), claimedBy: null,
    emoji, pingRole: pingRole || null, fields, reason, kind, progress: 0, priority: 'normal', eta: null,
  };
  store.data.tickets[ch.id] = tk;
  store.save();

  const msg = await ch.send({
    ...ticketPanel.build(tk),
    allowedMentions: { users: [i.user.id], roles: ids(pingRole).length ? ids(pingRole) : ids(config.roles.staff) },
  });
  tk.panelId = msg.id; store.save();

  // reference pictures -> private-to-ticket thread (re-uploaded so they never expire)
  if (refs.length) {
    try {
      const thread = await msg.startThread({ name: `references-${transcript.pad(number)}`, autoArchiveDuration: 10080 });
      const files = []; const failed = [];
      for (const a of refs) {
        try {
          const r = await fetch(a.url); if (!r.ok) throw new Error(r.status);
          files.push(new AttachmentBuilder(Buffer.from(await r.arrayBuffer()), { name: a.name }));
        } catch { failed.push(a.url); }
      }
      await thread.send({
        content: `### Reference pictures from <@${i.user.id}>\n**Reason:** ${clip(reason, 300)}${failed.length ? `\n${failed.join('\n')}` : ''}`,
        files, allowedMentions: { parse: [] },
      });
      tk.threadId = thread.id; store.save();
      await ticketPanel.refresh(ch, tk);
    } catch (err) { console.warn('[ticket] reference thread failed:', err.message); }
  }

  refreshOrderPanel(i.client, false);
  ticketAI.triage(ch, tk).catch((e) => console.warn('[triage]', e.message));
  await sendLog(i.client, 'tickets', 'Ticket opened', `<#${ch.id}> by <@${i.user.id}> (${label})\n**Reason:** ${clip(reason, 300)}`, { icon: 'ticket' });
  await i.editReply({ content: ready ? ready(ch) : `Your ticket is ready: <#${ch.id}>` });
  return ch;
}

async function handle(i) {
  const [ns, action, extra] = i.customId.split(':');

  // ---- Begin order -> pick a service ----
  if (ns === 'order' && action === 'begin') {
    const openServices = config.services.filter((s) => store.data.status[s.id] !== false);
    if (!openServices.length)
      return i.reply({ ...makePanel((c) => c.addTextDisplayComponents(txt('All services are currently **closed**. Check back soon, or open a support ticket from the welcome panel if you have a question.')), { banner: false, footer: false, ephemeral: true }) });

    const menu = new StringSelectMenuBuilder().setCustomId('order:select').setPlaceholder('Choose a service').addOptions(
      openServices.map((s) => withEmoji(new StringSelectMenuOptionBuilder().setLabel(s.label).setDescription(s.desc).setValue(s.id), s.emoji)),
    );
    return i.reply(
      makePanel((c) => {
        c.addTextDisplayComponents(txt(`## ${t('cart', 'Begin your order')}\nSelect what you'd like us to make. Only services marked **Open** are shown, and your private ticket is created as soon as you submit the form.`));
        c.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
      }, { banner: false, footer: false, ephemeral: true }),
    );
  }

  // ---- Service chosen -> modal ----
  if (ns === 'order' && action === 'select') {
    const s = svc(i.values[0]);
    if (!s || store.data.status[s.id] === false)
      return i.reply({ content: 'That service is closed right now.', flags: EPH });
    if (await alreadyOpen(i)) return;
    const modal = rawModal(`order:modal:${s.id}`, `${s.label} Order`.slice(0, 45), [
      lbl('What do you need?', input('details', 2, { max: 1000 })),
      lbl('Budget', input('budget', 1, { max: 50 })),
      lbl('Deadline / reference links (optional)', input('refs', 1, { required: false, max: 200 })),
      reasonField(),
      lbl('Reference pictures', { type: 19, custom_id: 'pics', min_values: 1, max_values: 5, required: true }, 'Upload 1-5 pictures that show what you want (required).'),
    ]);
    return i.showModal(modal);
  }

  // ---- Modal submitted -> ticket ----
  if (ns === 'order' && action === 'modal') {
    const s = svc(extra);
    const pics = [...(i.fields.getUploadedFiles('pics', true)?.values() || [])];
    if (!pics.some((p) => p.contentType?.startsWith('image/')))
      return i.reply({ content: 'You need to upload at least one **picture** (png / jpg / gif / webp) as a reference. Please press Begin Order and try again.', flags: EPH });
    const reason = i.fields.getTextInputValue('reason');
    return createTicket(i, { label: s.label, slug: s.id, emoji: s.emoji, pingRole: s.pingRole, category: s.category }, [
      ['Client', `<@${i.user.id}>`],
      ['Service', s.label],
      ['Details', i.fields.getTextInputValue('details')],
      ['Budget', i.fields.getTextInputValue('budget')],
      ['Deadline / References', i.fields.getTextInputValue('refs')],
    ], { reason, refs: pics.filter((p) => p.contentType?.startsWith('image/')), kind: 'order' });
  }

  // ---- Queue ----
  if (ns === 'order' && action === 'queue') {
    const open = Object.entries(store.data.tickets).filter(([id, tk]) => tk.status === 'open' && i.guild.channels.cache.has(id))
      .sort((a, b) => a[1].createdAt - b[1].createdAt);
    const lines = open.length
      ? open.map(([id, tk], n) => `**${n + 1}.** ${tk.service} - <@${tk.userId}>${tk.claimedBy ? ` ${e('check')} claimed` : ''}`).join('\n')
      : 'The queue is empty right now!';
    const note = '\n-# Tickets are handled in the order they were opened, so thank you for your patience.';
    return i.reply(makePanel((c) => c.addTextDisplayComponents(txt(`## ${t('queue', 'Order Queue')}\n${lines}${note}`)), { banner: false, footer: false, ephemeral: true }));
  }

  // ---- Marketplace: dropdown -> how to purchase ----
  if (ns === 'store' && action === 'select') {
    const p = store.data.products[i.values[0]];
    if (!p) return i.reply(quick(i.values[0] === 'none' ? 'There are no products yet - check back soon!' : 'That product is no longer available.'));
    return i.reply(makePanel((c) => {
      c.addTextDisplayComponents(txt(
        `## ${t('cart', p.name)}\n${p.desc ? `${p.desc}\n` : ''}**Type:** ${roblox.TYPES[p.type] || p.type}${p.robux ? `\n${t('robux', `**Price:** ${p.robux} Robux`)}` : ''}\n\n` +
        `${t('steps', '**1.** Press **Purchase** below and buy it on Roblox.')}\n${t('steps', '**2.** Come back to the marketplace and press **Claim** - we\'ll check your inventory and open your ticket automatically.')}\n\n-# All sales are final.`,
      ));
      c.addActionRowComponents(new ActionRowBuilder().addComponents(linkBtn(p.robux ? `Purchase - ${p.robux} Robux` : 'Purchase', roblox.itemUrl(p.type, p.robloxId), 'robux')));
    }, { banner: false, footer: false, ephemeral: true }));
  }

  // ---- Marketplace: My Roblox (linked account + what they've claimed) ----
  if (ns === 'store' && action === 'account') {
    const rec = store.data.verified[i.user.id];
    if (!rec) return i.reply(quick('You haven\'t verified a Roblox account yet.'));
    const mine = Object.values(store.data.claims).filter((c) => c.userId === i.user.id);
    return i.reply(quick(`## ${t('badge', 'Your Roblox account')}\n**${rec.robloxName}**${/^\d+$/.test(String(rec.robloxId)) ? ` - [profile](${roblox.profileUrl(rec.robloxId)})` : ''}\n\n**Claimed products:**\n${mine.length ? mine.map((c) => `- ${c.product}`).join('\n') : 'Nothing claimed yet.'}`));
  }

  // ---- Marketplace: Claim -> verified Roblox account -> Roblox inventory check -> auto ticket ----
  if (ns === 'store' && action === 'claim') {
    const products = Object.entries(store.data.products);
    if (!products.length) return i.reply(quick('There are no products to claim yet - check back soon!'));
    if (await alreadyOpen(i)) return;
    await i.deferReply({ flags: EPH });

    // 1. which Roblox account is this? -> the one they verified with (group + profile code)
    const rec = store.data.verified[i.user.id];
    if (!rec || !/^\d+$/.test(String(rec.robloxId)))
      return i.editReply(quick(`## ${t('alert', 'No Roblox account on file')}\nI don't have a verified Roblox account for you${rec ? ' (staff verified you manually without one)' : ''}. Ask staff to run \`/unverify\` on you, then verify again with the **Verify** button${store.data.verify?.channelId ? ` in <#${store.data.verify.channelId}>` : ''}.`));
    const rbx = { id: rec.robloxId, name: rec.robloxName };

    if (i.member?.manageable && i.member.nickname !== rbx.name) i.member.setNickname(rbx.name.slice(0, 32), 'Roblox account').catch(() => {});

    // 2. check every product against their Roblox inventory
    const results = await Promise.all(products.map(async ([id, p]) => ({ id, p, ...(await roblox.owns(rbx.id, p)) })));
    if (results.some((r) => r.error === 'private'))
      return i.editReply(quick(`## ${t('alert', 'Your inventory is private')}\nI can't see **${rbx.name}**'s inventory. On Roblox go to **Settings > Privacy > Who can see my inventory** and set it to **Everyone**, then press **Claim** again. You can set it back afterwards.`));
    if (results.every((r) => r.error))
      return i.editReply(quick('Roblox isn\'t responding right now, so I couldn\'t check your inventory. Please try again in a minute.'));

    const owned = results.filter((r) => r.owned);
    const claimKey = (r) => `${rbx.id}:${r.id}`;
    const fresh = owned.filter((r) => !store.data.claims[claimKey(r)]);
    const done = owned.filter((r) => store.data.claims[claimKey(r)]);
    const missing = results.filter((r) => r.owned === false);
    const unchecked = results.filter((r) => r.error);
    const list = (arr) => arr.map((r) => `- **${r.p.name}** (${roblox.TYPES[r.p.type] || r.p.type})`).join('\n');

    if (!fresh.length) {
      return i.editReply(quick(
        `## ${t('alert', 'Nothing to claim')}\nChecked **${rbx.name}**'s Roblox inventory.\n` +
        (done.length ? `\n**Already claimed:**\n${list(done)}\n` : '') +
        (missing.length ? `\n**Not in your inventory:**\n${list(missing)}\n\nPurchase one from the dropdown, then press **Claim** again.` : '') +
        (unchecked.length ? `\n-# Couldn't check: ${unchecked.map((r) => r.p.name).join(', ')} - try again shortly.` : ''),
      ));
    }

    // 3. they own something new -> open the ticket automatically and show what they have
    const fields = [
      ['Client', `<@${i.user.id}>`],
      ['Roblox account', `[${rbx.name}](${roblox.profileUrl(rbx.id)}) (${rbx.id}) - verified via Roblox group`],
      ['Claiming (found in inventory)', list(fresh)],
    ];
    if (done.length) fields.push(['Already claimed before', list(done)]);
    if (missing.length) fields.push(['Not in inventory', list(missing)]);
    const ch = await createTicket(i, { label: 'Claim', slug: 'claim', emoji: 'check', pingRole: config.pings.store }, fields, {
      reason: `Claiming ${fresh.map((r) => r.p.name).join(', ')}`, kind: 'claim',
      ready: (c) => `${e('check')} Verified! **${rbx.name}** owns:\n${list(fresh)}\n\nYour claim ticket is ready: <#${c.id}>`,
    });
    if (ch?.id && store.data.tickets[ch.id]) {
      for (const r of fresh) store.data.claims[claimKey(r)] = { userId: i.user.id, robloxId: rbx.id, product: r.p.name, at: Date.now(), ticket: ch.id };
      store.save();
    }
    return;
  }

  // ---- Support (asks for a reason first) ----
  if (ns === 'support' && action === 'open') {
    if (await alreadyOpen(i)) return;
    return i.showModal(rawModal('support:modal', 'Get Assistance', [reasonField()]));
  }
  if (ns === 'support' && action === 'modal')
    return createTicket(i, { label: 'Support', slug: 'support', emoji: 'support', pingRole: config.pings.support }, [['User', `<@${i.user.id}>`]], { reason: i.fields.getTextInputValue('reason') });

  // ---- Package purchase (asks for a reason first) ----
  if (ns === 'pkg' && action === 'buy') {
    if (!store.data.packages[extra]) return i.reply({ content: 'That package is no longer available.', flags: EPH });
    if (await alreadyOpen(i)) return;
    return i.showModal(rawModal(`pkg:modal:${extra}`, 'Purchase Package', [reasonField()]));
  }
  if (ns === 'pkg' && action === 'modal') {
    const p = store.data.packages[extra];
    if (!p) return i.reply({ content: 'That package is no longer available.', flags: EPH });
    return createTicket(i, { label: `Package: ${p.name}`, slug: 'package', emoji: 'cart', pingRole: config.pings.package }, [
      ['Client', `<@${i.user.id}>`], ['Package', p.name], ['Packer', `<@${p.packer}>`], ['Price', `R$${p.robux} / $${p.usd}`],
    ], { reason: i.fields.getTextInputValue('reason') });
  }

  // ---- Welcome dashboard dropdown ----
  if (ns === 'info') {
    const key = i.values[0];
    const titles = {
      mission: 'Our Mission', guidelines: 'Guidelines', services: 'Services', partners: 'Partners', commands: 'Everyone Commands',
      staffexpect: 'Staff Expectations', staffcmds: 'Staff Commands', admincmds: 'Admin Commands', ownercmds: 'Owner Commands', staffguide: 'Staff Guidelines', chain: 'Chain of Command',
    };
    const icons = { services: 'badge', commands: 'bot', staffexpect: 'star', staffcmds: 'support', admincmds: 'guidelines', ownercmds: 'owner', staffguide: 'shield', chain: 'partners' };
    return i.reply(makePanel((c) => c.addTextDisplayComponents(txt(`## ${t(icons[key] || key, titles[key])}\n${info[key]()}\n\n-# Need more help? Press **Get Assistance** on the welcome panel to open a support ticket.`)), { banner: false, footer: false, ephemeral: true }));
  }

  // ---- Ticket buttons ----
  if (ns === 'ticket') {
    const tk = store.data.tickets[i.channelId];
    if (!tk) return i.reply({ content: 'This is not an active ticket.', flags: EPH });

    if (action === 'claim') {
      if (!isStaff(i.member)) return i.reply({ content: 'Staff only.', flags: EPH });
      if (tk.claimedBy) return i.reply({ content: `Already claimed by <@${tk.claimedBy}>. Use \`/transfer\` to hand it over.`, flags: EPH });
      tk.claimedBy = i.user.id;
      store.data.stats[i.user.id] ||= { claimed: 0, completed: 0 };
      store.data.stats[i.user.id].claimed++;
      store.save();
      await i.update({ ...ticketPanel.build(tk), attachments: [] });
      if (tk.webRef) { const o = require('../web/bridge'); const wo = require('../web/server').orderByRef(tk.webRef); if (wo) o.notifyClaim(wo, tk, i.user.id).catch(() => {}); }
      return i.channel.send({
        ...quick(`${t('check', `Ticket claimed by <@${i.user.id}>`)}\n<@${tk.userId}>, your ticket is now being handled.${tk.kind === 'order' ? ' You can follow your order\'s **progress bar** on the panel above.' : ''}`, false),
        allowedMentions: { users: [tk.userId] },
      });
    }
    if (action === 'close') {
      if (!isStaff(i.member) && i.user.id !== tk.userId) return i.reply({ content: 'Only staff or the ticket owner can close this.', flags: EPH });
      return i.showModal(new ModalBuilder().setCustomId('ticket:closemodal').setTitle('Close Ticket').addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reason').setLabel('Reason for closing').setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(300)),
      ));
    }
    if (action === 'closemodal') {
      if (!isStaff(i.member) && i.user.id !== tk.userId) return i.reply({ content: 'Only staff or the ticket owner can close this.', flags: EPH });
      const reason = i.fields.getTextInputValue('reason');
      tk.status = 'closed'; store.save();
      await i.reply(quick(`${t('steps', 'Saving transcript and closing this ticket...')}`, false));
      await transcript.send(i.client, { channel: i.channel, kind: 'ticket', slug: tk.slug || 'ticket', number: tk.number || 0, type: tk.slug || tk.service, userId: tk.userId, closedBy: i.user.id, reason });
      tk.closedAt = Date.now(); store.save();
      refreshOrderPanel(i.client, false);
      await sendLog(i.client, 'tickets', 'Ticket closed', `${tk.service} #${transcript.pad(tk.number || 0)} (<@${tk.userId}>) closed by <@${i.user.id}>\n**Reason:** ${reason}`, { icon: 'shield' });
      setTimeout(() => i.channel.delete().catch(() => {}), 3000);
    }
  }
}

module.exports = { handle, createTicket };
