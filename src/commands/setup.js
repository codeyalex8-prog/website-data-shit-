const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const panels = require('../panels');
const store = require('../store');
const prison = require('../prison');
const verification = require('../verification');
const { isOwner } = require('../util');

// Add new panels here: key -> builder. They show up in /setup automatically.
const REGISTRY = {
  order: { label: 'Order Panel', build: panels.order },
  store: { label: 'Marketplace', build: panels.store },
  welcome: { label: 'Welcome / Dashboard', build: panels.welcome },
  website: { label: 'Website (link embed)', build: panels.website },
  staffinfo: { label: 'Staff Information', build: panels.staffInfo },
  applications: { label: 'Applications (locked)', build: panels.applications },
  appeal: { label: 'Prison Appeal (repost)', build: prison.appealPanel },
  verify: { label: 'Verification (repost)', build: verification.panel },
  security: { label: 'Security (prisoner role + appeal channel)', build: null },
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Post one of the Prism panels in this channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o.setName('panel').setDescription('Which panel to post').setRequired(true)
        .addChoices(...Object.entries(REGISTRY).map(([value, p]) => ({ name: p.label, value }))),
    ),

  async execute(i) {
    const key = i.options.getString('panel');

    if (key === 'security') {
      if (!isOwner(i.user.id, i.guild)) return i.reply({ content: 'Only the owner can run security setup.', flags: MessageFlags.Ephemeral });
      await i.deferReply({ flags: MessageFlags.Ephemeral });
      const r = await prison.setupSecurity(i.guild);
      return i.editReply(`**Security setup complete.**\nCreated: ${r.made.join(', ') || 'nothing new (already set up)'}\nHid **${r.hidden}** channels from <@&${r.role.id}>.\nAppeal channel: <#${r.ch.id}>\nAnti-nuke is active - set the level with \`/securitylevel\`. Make sure my role sits **above** every role I need to strip.`);
    }
    if (key === 'appeal') {
      const ch = i.guild.channels.cache.get(store.data.prison.channelId);
      if (!ch) return i.reply({ content: 'Run Security setup first.', flags: MessageFlags.Ephemeral });
      await ch.send(prison.appealPanel());
      return i.reply({ content: 'Appeal panel reposted.', flags: MessageFlags.Ephemeral });
    }
    if (key === 'website' && !/^https?:\/\//.test(require('../config').webUrl || '')) return i.reply({ content: 'Set WEB_BASE_URL in .env (e.g. https://yoursite.com) and restart the bot first.', flags: MessageFlags.Ephemeral });
    const msg = await i.channel.send(REGISTRY[key].build());
    if (key === 'order' || key === 'store') {
      store.data.panels[key] = { channelId: msg.channelId, messageId: msg.id };
      store.save();
    }
    await i.reply({ content: `Posted **${REGISTRY[key].label}** in this channel.`, flags: MessageFlags.Ephemeral });
  },
};
