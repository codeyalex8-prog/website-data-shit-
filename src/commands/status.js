const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const store = require('../store');
const panels = require('../panels');

let lastCount = -1;
async function editPanel(client, key, build) {
  const ref = store.data.panels[key];
  if (!ref) return;
  try {
    const ch = await client.channels.fetch(ref.channelId);
    const msg = await ch.messages.fetch(ref.messageId);
    await msg.edit({ ...build(), attachments: [] });
  } catch (err) {
    console.warn(`[status] could not refresh ${key} panel:`, err.message);
  }
}

/** re-renders the order panel (live "orders in progress" counter). force=false skips if the count is unchanged */
async function refreshOrderPanel(client, force = true) {
  const n = panels.inProgress();
  if (!force && n === lastCount) return;
  lastCount = n;
  await editPanel(client, 'order', panels.order);
}

/** re-renders the marketplace panel (after products are added / removed) */
const refreshStorePanel = (client) => editPanel(client, 'store', panels.store);

module.exports = {
  refreshOrderPanel, refreshStorePanel,
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Open or close a service on the order panel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o.setName('service').setDescription('Service').setRequired(true)
        .addChoices(...config.services.map((s) => ({ name: s.label, value: s.id }))),
    )
    .addStringOption((o) =>
      o.setName('state').setDescription('Open or closed').setRequired(true)
        .addChoices({ name: 'Open', value: 'open' }, { name: 'Closed', value: 'closed' }),
    ),

  async execute(i) {
    const id = i.options.getString('service');
    const open = i.options.getString('state') === 'open';
    store.data.status[id] = open;
    store.save();
    await refreshOrderPanel(i.client);
    await i.reply({ content: `**${id}** is now **${open ? 'open' : 'closed'}**.`, flags: MessageFlags.Ephemeral });
  },
};
