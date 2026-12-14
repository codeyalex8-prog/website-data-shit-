const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../config');
const { e, t } = require('../emojis');
const { txt, sep, makePanel } = require('../ui');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('review')
    .setDescription('Leave a review for Prism')
    .addIntegerOption((o) => o.setName('rating').setDescription('1-5 stars').setRequired(true).setMinValue(1).setMaxValue(5))
    .addStringOption((o) => o.setName('feedback').setDescription('Your feedback').setRequired(true).setMaxLength(800))
    .addStringOption((o) => o.setName('package').setDescription('What did you buy? (optional)')),

  async execute(i) {
    const clientRoles = require('../util').ids(config.roles.client);
    if (clientRoles.length && !clientRoles.some((id) => i.member.roles.cache.has(id)))
      return i.reply({ content: 'Only clients can leave reviews.', flags: MessageFlags.Ephemeral });

    const rating = i.options.getInteger('rating');
    const feedback = i.options.getString('feedback');
    const pkg = i.options.getString('package');
    const star = e('star');
    const stars = star ? star.repeat(rating) : '';

    const channel = config.channels.reviews ? await i.client.channels.fetch(config.channels.reviews) : i.channel;
    await channel.send({
      ...makePanel((c) => {
        c.addTextDisplayComponents(txt(`## ${t('badge', 'New review!')}`));
        c.addTextDisplayComponents(txt(
          `${t('designer', `**Submitted by:** <@${i.user.id}>`)}\n**Rating:** ${stars} (${rating} Star${rating > 1 ? 's' : ''})\n${pkg ? `**Package:** ${pkg}\n` : ''}**Feedback:** ${feedback}`,
        ));
      }),
      allowedMentions: { parse: [] },
    });
    return i.reply({ content: `${t('check', 'Thanks for the review!')}`, flags: MessageFlags.Ephemeral });
  },
};
