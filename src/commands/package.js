const { SlashCommandBuilder, ActionRowBuilder, MessageFlags, PermissionFlagsBits, ButtonStyle, ChannelType } = require('discord.js');
const config = require('../config');
const store = require('../store');
const { e, t } = require('../emojis');
const { txt, sep, gallery, makePanel } = require('../ui');
const { btn } = require('../panels');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('package')
    .setDescription('Package management')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('create').setDescription('Post a new package')
      .addStringOption((o) => o.setName('name').setDescription('Package name').setRequired(true))
      .addUserOption((o) => o.setName('packer').setDescription('Who packed it').setRequired(true))
      .addIntegerOption((o) => o.setName('robux').setDescription('Price in Robux').setRequired(true).setMinValue(1))
      .addStringOption((o) => o.setName('contents').setDescription('Separate items with ; (e.g. Bunker Coat; Bunker Pants)').setRequired(true))
      .addAttachmentOption((o) => o.setName('image').setDescription('Preview image'))
      .addNumberOption((o) => o.setName('usd').setDescription('USD price (auto-calculated if blank)'))
      .addChannelOption((o) => o.setName('channel').setDescription('Where to post (defaults to PACKAGES_CHANNEL_ID)').addChannelTypes(ChannelType.GuildText)))
    .addSubcommand((s) => s.setName('deliver').setDescription('Announce a delivered package')
      .addUserOption((o) => o.setName('user').setDescription('Client').setRequired(true))
      .addStringOption((o) => o.setName('package').setDescription('Package name').setRequired(true))),

  async execute(i) {
    if (i.options.getSubcommand() === 'deliver') {
      const user = i.options.getUser('user');
      const name = i.options.getString('package');
      await i.channel.send({
        ...makePanel((c) => {
          c.addTextDisplayComponents(txt(`## ${t('check', 'Delivery is complete')} - <@${user.id}>`));
          c.addTextDisplayComponents(txt(`The **${name}** package is now yours. We hope you love it - enjoy!`));
        }),
        allowedMentions: { users: [user.id] },
      });
      return i.reply({ content: 'Delivery posted.', flags: MessageFlags.Ephemeral });
    }

    const name = i.options.getString('name');
    const packer = i.options.getUser('packer');
    const robux = i.options.getInteger('robux');
    const usd = (i.options.getNumber('usd') ?? robux * config.robuxToUsd).toFixed(2);
    const items = i.options.getString('contents').split(';').map((s) => s.trim()).filter(Boolean);
    const image = i.options.getAttachment('image');
    const id = Date.now().toString(36);

    const target = i.options.getChannel('channel') ?? (config.channels.packages ? await i.client.channels.fetch(config.channels.packages) : i.channel);

    store.data.packages[id] = { name, packer: packer.id, robux, usd };
    store.save();

    await target.send({
      ...makePanel((c) => {
        if (image) c.addMediaGalleryComponents(gallery(image.url));
        c.addTextDisplayComponents(txt(`## ${t('cart', name)}`));
        c.addTextDisplayComponents(txt(`${t('designer', `**Packer:** <@${packer.id}>`)}\n${t('price', `**Price:** R$${robux} / $${usd}`)}`));
        c.addSeparatorComponents(sep());
        c.addTextDisplayComponents(txt(`**This package includes:**\n${items.map((x) => `${e('check') || '•'} ${x}`).join('\n')}`));
        c.addSeparatorComponents(sep());
        c.addActionRowComponents(new ActionRowBuilder().addComponents(btn(`pkg:buy:${id}`, 'Purchase', ButtonStyle.Secondary, 'cart')));
      }, { banner: false }),
      allowedMentions: { parse: [] },
    });
    return i.reply({ content: `Package posted in <#${target.id}>.`, flags: MessageFlags.Ephemeral });
  },
};
