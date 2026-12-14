const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const store = require('../store');
const roblox = require('../roblox');
const { clip } = require('../util');
const { refreshStorePanel } = require('./status');

const EPH = MessageFlags.Ephemeral;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('product')
    .setDescription('Manage Marketplace products (what people can Purchase / Claim)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('add').setDescription('Add a product to the Marketplace dropdown')
      .addStringOption((o) => o.setName('name').setDescription('Product name').setRequired(true).setMaxLength(80))
      .addStringOption((o) => o.setName('type').setDescription('What kind of Roblox item it is').setRequired(true)
        .addChoices(...Object.entries(roblox.TYPES).map(([value, name]) => ({ name, value }))))
      .addStringOption((o) => o.setName('roblox_id').setDescription('The Roblox ID (the number in the item link)').setRequired(true))
      .addIntegerOption((o) => o.setName('robux').setDescription('Price in Robux (display only)').setMinValue(1))
      .addStringOption((o) => o.setName('description').setDescription('Short description shown in the dropdown').setMaxLength(100)))
    .addSubcommand((s) => s.setName('remove').setDescription('Remove a product')
      .addStringOption((o) => o.setName('name').setDescription('Product name').setRequired(true)))
    .addSubcommand((s) => s.setName('list').setDescription('List all products')),

  async execute(i) {
    const sub = i.options.getSubcommand();
    const products = store.data.products;

    if (sub === 'list') {
      const rows = Object.values(products).map((p) => `- **${p.name}** - ${roblox.TYPES[p.type]} \`${p.robloxId}\`${p.robux ? ` - R$${p.robux}` : ''}`);
      return i.reply({ content: rows.length ? rows.join('\n') : 'No products yet. Add one with `/product add`.', flags: EPH });
    }

    if (sub === 'add') {
      const robloxId = i.options.getString('roblox_id').trim();
      if (!/^\d{1,20}$/.test(robloxId)) return i.reply({ content: 'The Roblox ID must be just the number from the item link.', flags: EPH });
      if (Object.keys(products).length >= 25) return i.reply({ content: 'The dropdown can only hold 25 products.', flags: EPH });
      const id = Date.now().toString(36);
      products[id] = {
        name: i.options.getString('name'), type: i.options.getString('type'), robloxId,
        robux: i.options.getInteger('robux') || null, desc: i.options.getString('description') || '',
      };
      store.save();
      await refreshStorePanel(i.client);
      return i.reply({ content: `Added **${products[id].name}** (${roblox.TYPES[products[id].type]} \`${robloxId}\`). The Marketplace panel was updated.`, flags: EPH });
    }

    if (sub === 'remove') {
      const name = i.options.getString('name').toLowerCase();
      const found = Object.entries(products).find(([, p]) => p.name.toLowerCase() === name);
      if (!found) return i.reply({ content: `No product called "${clip(name, 60)}". Use \`/product list\`.`, flags: EPH });
      delete products[found[0]];
      store.save();
      await refreshStorePanel(i.client);
      return i.reply({ content: `Removed **${found[1].name}**.`, flags: EPH });
    }
  },
};
