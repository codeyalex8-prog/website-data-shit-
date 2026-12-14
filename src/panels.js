const {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, SectionBuilder,
} = require('discord.js');
const config = require('./config');
const store = require('./store');
const { e, t, withEmoji } = require('./emojis');
const { txt, sep, makePanel } = require('./ui');

const btn = (id, label, style = ButtonStyle.Secondary, emoji) => {
  const b = new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
  return emoji ? withEmoji(b, emoji) : b;
};
const linkBtn = (label, url, emoji) => {
  const b = new ButtonBuilder().setLabel(label).setStyle(ButtonStyle.Link).setURL(url);
  return emoji ? withEmoji(b, emoji) : b;
};

/** number of order tickets currently open (shown live on the panels) */
const inProgress = () => Object.values(store.data.tickets).filter((tk) => tk.status === 'open' && config.services.some((s) => s.id === tk.slug)).length;
const loadLabel = (n) => (n > 10 ? `Orders in progress: ${n} - Expect delays` : n > 5 ? `Orders in progress: ${n} - Busy` : `Orders in progress: ${n}`);
/** non-clickable counter button that updates automatically */
const countBtn = () => {
  const n = inProgress();
  return btn('order:count', loadLabel(n), n > 10 ? ButtonStyle.Danger : n > 5 ? ButtonStyle.Primary : ButtonStyle.Success, 'queue').setDisabled(true);
};

/** ORDER PANEL - clean services list w/ live Open/Closed status + Begin Order */
function order() {
  return makePanel((c) => {
    c.addTextDisplayComponents(txt(`## ${t('cart', 'Services')}\n-# ${config.brand.name} - ${config.brand.tagline}`));
    c.addTextDisplayComponents(
      txt(`> Place your order right here! We tailor every design to your standards. Below you can see the current availability. Every order is handled by a dedicated designer who keeps you updated from start to finish.\n> ${t('steps', 'All sales are final - no refunds under any circumstance.')}`),
    );
    c.addSeparatorComponents(sep());

    for (const s of config.services) {
      const open = store.data.status[s.id] !== false;
      const status = withEmoji(
        new ButtonBuilder().setCustomId(`status:${s.id}`).setLabel(open ? 'Open' : 'Closed')
          .setStyle(open ? ButtonStyle.Success : ButtonStyle.Danger).setDisabled(true),
        open ? 'check' : null,
      );
      c.addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(txt(`${e(s.emoji)} **${s.label}**\n-# ${s.desc}`))
          .setButtonAccessory(status),
      );
    }

    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        countBtn(),
        btn('order:begin', 'Begin Order', ButtonStyle.Secondary, 'cart'),
        linkBtn('Roblox Group', config.robloxGroup, 'globe'),
      ),
    );
  });
}

/** WEBSITE PANEL (posted with /setup): sends members to the Prism website (WEB_BASE_URL in .env) */
function website() {
  const url = config.webUrl;
  return makePanel((c) => {
    c.addTextDisplayComponents(txt(`## ${t('rocket', `${config.brand.name} Website`)}
-# ${config.brand.tagline}`));
    c.addTextDisplayComponents(txt(`Browse our services, see prices, place an order and track it live on our website.\n\n**Website:** ${url}\n**Email:** ${config.email}`));
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(new ActionRowBuilder().addComponents(linkBtn('Open the website', url, 'globe')));
  });
}

/** WELCOME / DASHBOARD PANEL */
function welcome() {
  return makePanel((c) => {
    c.addTextDisplayComponents(txt(`## ${t('logo', `Welcome to ${config.brand.name}`)}\n-# ${config.brand.tagline} - web, bots & Discord servers`));
    c.addTextDisplayComponents(
      txt(`${t('wave', `**${config.brand.name}** - ${config.brand.tagline.toLowerCase()}.`)}\nWe offer **web development, bot development and Discord server development.** Use the dashboard below to explore our mission, guidelines and more. Whether you're here to commission a design or just look around, our team is always happy to help.`),
    );
    c.addSeparatorComponents(sep());

    const menu = new StringSelectMenuBuilder().setCustomId('info:select').setPlaceholder('View the Dashboard').addOptions(
      withEmoji(new StringSelectMenuOptionBuilder().setLabel('Our Mission').setDescription('Learn about our mission and values.').setValue('mission'), 'mission'),
      withEmoji(new StringSelectMenuOptionBuilder().setLabel('Guidelines').setDescription('View our must-follow guidelines.').setValue('guidelines'), 'guidelines'),
      withEmoji(new StringSelectMenuOptionBuilder().setLabel('Services').setDescription('See what we offer.').setValue('services'), 'badge'),
      withEmoji(new StringSelectMenuOptionBuilder().setLabel('Everyone Commands').setDescription('Commands every member can use.').setValue('commands'), 'bot'),
      withEmoji(new StringSelectMenuOptionBuilder().setLabel('Partners').setDescription('View our official partners.').setValue('partners'), 'partners'),
    );
    c.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        btn('support:open', 'Get Assistance', ButtonStyle.Primary, 'support'),
        linkBtn('Roblox Group', config.robloxGroup, 'globe'),
      ),
    );
  });
}

/** STAFF INFORMATION PANEL */
function staffInfo() {
  return makePanel((c) => {
    c.addTextDisplayComponents(txt(`## ${t('badge', 'Staff Information')}\n-# For ${config.brand.name} staff members only`));
    c.addTextDisplayComponents(txt(
      `Everything you need to do your job well - our expectations, every command you can use, the staff guidelines and the chain of command. Pick a topic from the menu below; only you will see the answer. If something here is unclear, ask your supervisor before you act.`,
    ));
    c.addSeparatorComponents(sep());
    const o = (label, desc, value, emoji) => withEmoji(new StringSelectMenuOptionBuilder().setLabel(label).setDescription(desc).setValue(value), emoji);
    c.addActionRowComponents(new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder().setCustomId('info:staff').setPlaceholder('Browse staff information').addOptions(
        o('Staff Expectations', 'What we expect from you.', 'staffexpect', 'star'),
        o('Staff Commands', 'Tickets, moderation, verification.', 'staffcmds', 'support'),
        o('Admin Commands', 'Management and setup commands.', 'admincmds', 'guidelines'),
        o('Owner Commands', 'Owner-only controls.', 'ownercmds', 'owner'),
        o('Staff Guidelines', 'The rules staff follow.', 'staffguide', 'shield'),
        o('Chain of Command', 'Who reports to who.', 'chain', 'partners'),
      ),
    ));
  });
}

/** APPLICATIONS PANEL - posted but locked until you're ready */
function applications() {
  return makePanel((c) => {
    c.addTextDisplayComponents(txt(`## ${t('megaphone', 'Careers')}\n-# Join the team - positions opening soon`));
    c.addTextDisplayComponents(
      txt(`Explore career opportunities and browse available positions - all from one centralized location. Positions will open soon, stay tuned! Keep an eye on this channel, as applications will open here first.`),
    );
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        btn('apply:soon', 'Apply', ButtonStyle.Primary, 'rocket').setDisabled(true),
        btn('team:creative', 'Creative Team').setDisabled(true),
        btn('team:dev', 'Development Team').setDisabled(true),
        btn('team:support', 'Support Team').setDisabled(true),
      ),
    );
  });
}


/** MARKETPLACE PANEL - product dropdown (purchase), then Claim / Link Roblox / Roblox Group */
function storePanel() {
  return makePanel((c) => {
    const msa = config.msaUrl ? `[Master Service Agreement](${config.msaUrl})` : '**Master Service Agreement**';
    c.addTextDisplayComponents(txt(`## ${t('cart', 'Marketplace')}\n-# ${config.brand.name} - ${config.brand.tagline}`));
    c.addTextDisplayComponents(
      txt(`Explore our marketplace and browse a curated selection of products - all from one centralized location.\n\n${t('steps', '**1.** Pick a product from the dropdown to see how to **purchase** it on Roblox.')}\n${t('steps', '**2.** Press **Claim** - we check your Roblox inventory (from your verified account) and open your ticket automatically.')}\n\nAll sales are final, we do not offer refunds under no circumstance. By purchasing any item, you agree to our ${msa}.`),
    );
    c.addSeparatorComponents(sep());

    const products = Object.entries(store.data.products || {}).slice(0, 25);
    const menu = new StringSelectMenuBuilder().setCustomId('store:select').setPlaceholder('Marketplace - choose a product to purchase');
    if (products.length) {
      menu.addOptions(products.map(([id, p]) => {
        const o = new StringSelectMenuOptionBuilder().setLabel(p.name.slice(0, 100)).setValue(id);
        const d = [p.robux ? `${p.robux} Robux` : null, p.desc].filter(Boolean).join(' - ');
        if (d) o.setDescription(d.slice(0, 100));
        return withEmoji(o, 'cart');
      }));
    } else {
      menu.addOptions(new StringSelectMenuOptionBuilder().setLabel('No products yet - check back soon').setValue('none'));
    }
    c.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        btn('store:claim', 'Claim', ButtonStyle.Primary, 'check'),
        btn('store:account', 'My Roblox', ButtonStyle.Secondary, 'badge'),
        linkBtn('Roblox Group', config.robloxGroup, 'globe'),
      ),
    );
  });
}

module.exports = { website, staffInfo, inProgress, loadLabel, order, welcome, applications, store: storePanel, btn, linkBtn };
