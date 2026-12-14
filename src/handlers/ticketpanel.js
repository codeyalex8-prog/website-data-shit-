const { ActionRowBuilder, ButtonStyle } = require('discord.js');
const config = require('../config');
const { t } = require('../emojis');
const { txt, sep, makePanel } = require('../ui');
const { btn, inProgress } = require('../panels');
const { clip, roleMentions } = require('../util');
const transcript = require('../transcript');

/** 5 progress levels staff can set with /progress (0 = not started) */
const LEVELS = [
  { id: 'started', label: 'Started', desc: 'Work has begun on your order' },
  { id: 'designing', label: 'In Progress', desc: 'Your order is actively being made' },
  { id: 'review', label: 'Ready for Review', desc: 'A preview is ready for you to look at' },
  { id: 'revisions', label: 'Final Touches', desc: 'Revisions and finishing details' },
  { id: 'complete', label: 'Complete', desc: 'Your order is finished' },
];
const PRIORITIES = { low: 'Low', normal: 'Normal', high: 'High', urgent: 'Urgent' };

const bar = (n) => `${'▰'.repeat(n)}${'▱'.repeat(5 - n)} **${n * 20}%**`;
const levelName = (n) => (n ? LEVELS[n - 1].label : 'Not started yet');

/** Builds the ticket panel from stored ticket data (so it can be re-rendered on claim / progress / etc.) */
function build(tk) {
  const pingRole = tk.pingRole || config.roles.staff;
  const top = `${t('ticket', '')} <@${tk.userId}> ${roleMentions(pingRole)}`.trim();
  return makePanel((c) => {
    c.addTextDisplayComponents(txt(`## We're here to help!`));
    c.addTextDisplayComponents(txt(
      `Our team here at **${config.brand.name}** will be with you shortly. Please make sure to attach any remaining details you have left out, or any images. We kindly ask you to **refrain** from pinging our team. Your ticket is private, so only you and our staff can see it.`,
    ));
    c.addSeparatorComponents(sep());
    const fields = [...(tk.fields || []), ['Reason', tk.reason]];
    c.addTextDisplayComponents(txt(clip(
      `${t(tk.emoji || 'ticket', `**${tk.service}** - Ticket #${transcript.pad(tk.number)}`)}\n-# Opened <t:${Math.floor(tk.createdAt / 1000)}:R>\n${fields.map(([k, v]) => `**${k}:** ${clip(v, 700) || 'N/A'}`).join('\n')}` +
      (tk.threadId ? `\n**References:** <#${tk.threadId}>` : '') + (tk.aiSummary ? `\n-# AI summary: ${tk.aiSummary}` : ''), 3800)));

    if (tk.kind === 'order') {
      const n = inProgress();
      c.addSeparatorComponents(sep());
      c.addTextDisplayComponents(txt(`${t('queue', '**Orders in progress:**')} ${n}${n > 10 ? ' - expect delays' : n > 5 ? ' - we are busy right now' : ''}\n-# This includes your order. Tickets are handled in the order they were opened.`));
    }

    if (tk.claimedBy || (tk.priority && tk.priority !== 'normal')) {
      c.addSeparatorComponents(sep());
      const lines = [`### ${t('badge', 'Ticket status')}`];
      lines.push(`**Handled by:** ${tk.claimedBy ? `<@${tk.claimedBy}>` : 'Unclaimed'}`);
      lines.push(`**Priority:** ${PRIORITIES[tk.priority || 'normal']}`);
      if (tk.eta) lines.push(`**Estimated delivery:** <t:${Math.floor(tk.eta / 1000)}:R>`);
      if (tk.kind === 'order' && tk.claimedBy) {
        lines.push(`\n**Progress**\n${bar(tk.progress || 0)} - ${levelName(tk.progress || 0)}`);
        if (tk.progressNote) lines.push(`-# ${clip(tk.progressNote, 200)}`);
      }
      c.addTextDisplayComponents(txt(lines.join('\n')));
    }

    c.addActionRowComponents(new ActionRowBuilder().addComponents(
      btn('ticket:close', 'Close', ButtonStyle.Danger),
      btn('ticket:claim', tk.claimedBy ? 'Claimed' : 'Claim', ButtonStyle.Success).setDisabled(!!tk.claimedBy),
    ));
  }, { top });
}

/** re-render the panel message in the ticket channel */
async function refresh(channel, tk) {
  if (!tk.panelId) return;
  const msg = await channel.messages.fetch(tk.panelId).catch(() => null);
  if (msg) await msg.edit({ ...build(tk), attachments: [] }).catch((e) => console.warn('[ticketpanel]', e.message));
}

module.exports = { build, refresh, LEVELS, PRIORITIES, bar, levelName };
