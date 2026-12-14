const config = require('./config');
const { fmtDur } = require('./util');

const ladder = () => config.ladder.map((s) => `- **${s.at} strikes** - ${s.label}`).join('\n');

const CMD_CH = () => `<#${config.commandsChannel}>`;

module.exports = {
  commands: () => `Everyone can use these commands - but **only in ${CMD_CH()}**. Anywhere else they won't go through.

**AI**
- \`/ask\` - ask Prism AI anything
- \`/brief\` - turn a rough idea into a commission brief
- \`/idea\` - fresh design ideas for a service
- \`/palette\` - 5-colour palette for any theme
- \`/namegen\` - brand / community name ideas
- \`/translate\` - translate text to any language
- \`/compliment\` - send someone a hype message
- \`/summarize\` - summary of recent messages in a channel

**Fun**
- \`/coinflip\`, \`/roll\`, \`/8ball\`, \`/rps\`
- \`/poll\` - quick poll with reaction voting
- \`/suggest\` - post a suggestion for the community to vote on

**Utility**
- \`/serverinfo\`, \`/userinfo\`, \`/avatar\`
- \`/remind\` - get a reminder later (e.g. 30m, 2h, 1d)
- \`/review\` - leave a review after your order`,

  staffexpect: () => `**What we expect from every staff member**
- **Professionalism.** You represent Prism at all times. Be respectful, calm and fair with every member, client and fellow staff member.
- **Activity.** Stay active, respond to tickets promptly and let your supervisor know in advance if you will be away.
- **Ownership.** If you claim a ticket, see it through - or use \`/unclaim\` / \`/transfer\` so it never sits abandoned.
- **Communication.** Keep clients updated with \`/progress\` and \`/eta\`. Never leave a client guessing.
- **Quality.** Work must be original, accurate to the brief and checked before delivery.
- **Confidentiality.** Never share client work, tickets, transcripts or staff discussions outside the team.
- **Integrity.** No favouritism, no abusing permissions, no leaking and no taking payment outside tickets.
- **Teamwork.** Help newer staff, escalate what you can't solve, and take feedback well.`,

  staffcmds: () => `**Tickets**
- \`/ticket add | remove | rename\` - manage the current ticket
- \`/progress\` - update the order progress bar (handler only)
- \`/priority\`, \`/eta\`, \`/transfer\`, \`/unclaim\`, \`/ticketinfo\`
- \`/tickets\` - list every open ticket
- \`/ticketsummary\` - AI summary of the ticket
- \`/aireply\` - AI drafts a reply to the client
- \`/note add | view\` - private notes on a member
- \`/stats\` - staff leaderboard
- Buttons: **Claim** and **Close** on every ticket

**Moderation (mods)**
- \`/warn\`, \`/strike\`, \`/removestrike\`, \`/mute\`, \`/unmute\`, \`/history\`
- \`/lookup\` - full overview of a member
- \`/modassist\` - AI reviews a record and suggests an action
- \`/purge\` - bulk delete messages
- \`/lock\`, \`/unlock\`, \`/slowmode\`, \`/nick\`

**Verification**
- \`/forceverify\`, \`/unverify\`, \`/robloxinfo\`, \`/verifystats\`

**Automatic AI helpers**
- New tickets are **triaged** by AI (priority + one-line summary on the panel)
- Staff are warned if a client sounds **frustrated**

**Prison appeals**
- Claim, Deny and Close appeals (Accept needs an accept-role)`,

  admincmds: () => `**Senior moderation**
- \`/kick\`, \`/ban\`, \`/unban\`
- \`/role add | remove\`, \`/clearstrikes\`, \`/say\`

**Management**
- \`/setup\` - post panels (order, store, welcome, careers, staff info, verification, appeal)
- \`/status\` - open or close a service on the order panel
- \`/announce\` - post a branded announcement
- \`/setupverification\` - create the verification roles, channel and panel
- \`/package create | deliver\` - post and deliver packages
- \`/product add | remove | list\` - manage Marketplace products
- \`/giveaway start | end | reroll\`

-# Admin commands require **Manage Server** or an admin role.`,

  ownercmds: () => `**Owner only**
- \`/panic\` - lock the server, High Alert and close all services
- \`/lockdown on | off\`, \`/fixraid\`, \`/securitylevel\` - security controls
- \`/jail\` and \`/unjail\` - imprison or release a user
- \`/setup panel:Security\` - create the prisoner role and appeal channel
- Accept & Release on prison appeals (and accept-roles)

-# These are protected - nobody else can run them, even with Administrator.`,

  staffguide: () => `**Staff guidelines**
**1.** Be fair and consistent. Every member is treated by the same rules, no exceptions and no favourites.
**2.** Warn first where it makes sense, strike when it's earned, and always include a clear reason.
**3.** Never punish someone you are in a dispute with - hand it to another staff member.
**4.** Handle tickets in order, keep them in the ticket, and never trade or take payment outside of one.
**5.** All sales are final. Do not promise refunds, discounts or timelines you can't keep.
**6.** Never abuse your permissions: no deleting channels / roles, no unauthorised bots or webhooks. Anti-nuke will imprison you automatically.
**7.** Keep staff matters in staff channels and protect member privacy.
**8.** Escalate serious issues (threats, scams, raids) to a senior or the owner immediately.
**9.** Dress rehearsal for every action: if you wouldn't be comfortable explaining it publicly, don't do it.
**10.** Misuse of staff powers leads to demotion or removal.`,

  chain: () => `**Chain of command** (highest to lowest)

**1. Prism Management**
**2. Executives**
**3. Operations**
   - Senior Operations
   - Trial Operations
**4. Administrator**
**5. Oversight**
   - Senior Oversight
   - Trial Oversight
**6. Quality Control**
   - Senior Quality Control
   - Trial Quality Control

Report issues to the **next role above you**. If they are unavailable, go one higher. Trial staff are supervised by their department's Seniors.`,

  mission: () => `**Prism** was founded on one belief: every community deserves a presence that looks as professional as the ideas behind it. We exist to build the websites, bots and Discord servers that let communities and creators stand out - ${config.brand.tagline.toLowerCase()}.

**What we stand for**
- **Quality first.** Every commission is built by hand around your brief. We would rather take a little longer and deliver something we're proud of than rush something forgettable.
- **Transparency.** Clear pricing, clear timelines and clear communication from the moment a ticket opens until the moment your order is delivered.
- **Innovation.** From custom bots to full server builds, we build advanced systems that are built for what's next, not just what's trending.
- **Community.** Our clients, designers and developers are one team. We stay involved with the communities we work with long after delivery.
- **Integrity.** Original work only. We never resell, leak or copy another creator's designs, and we protect our clients' work exactly the same way.

**What we do**
We specialise in three areas: **web development** (websites, stores and web apps), **bot development** (custom Discord bots) and **Discord server development** (full server builds and setup). Every product is made to a consistent, high standard so your project looks and feels cohesive.

**Where we're going**
Prism is growing into a complete one-stop studio: a library of ready-made packages, a full community market with Prism+ perks, and an expanding team of designers and developers. Everything we build - including the systems running this very server - is designed to be advanced, reliable and secure.

Thank you for being part of Prism. Whatever you're building, we're here to help you build it without limits.`,

  guidelines: () => `**General Conduct**
**1.** Treat every member, designer and staff member with respect. Harassment, hate speech, slurs, discrimination and targeted insults are never tolerated.
**2.** Keep it appropriate. No NSFW, gore, sexual or otherwise inappropriate content anywhere in the server.
**3.** No swearing or directed profanity, and no bypassing the filter with spacing or symbols.
**4.** Follow staff instructions. If you disagree with a decision, open a support ticket - never argue publicly.

**Advertising & Links**
**5.** No advertising, self-promotion or unsolicited DMs. Server invite links require permission - posting one without it is an automatic strike.
**6.** No scam, phishing, malicious or IP-grabber links. These can result in an immediate ban.

**Spam**
**7.** No message spam, duplicate messages, mass mentions, @everyone/@here abuse, or emoji and caps flooding.

**Orders & Payments**
**8.** All orders happen through tickets. Never trade or pay outside of a ticket.
**9.** All sales are final. We do not offer refunds under any circumstance. By purchasing you agree to our Master Service Agreement.
**10.** Chargebacks and payment disputes result in a permanent ban and blacklist.
**11.** Be patient with designers. Pinging staff for updates or ETAs outside your ticket is not allowed.
**12.** Never leak, resell, redistribute or claim our work as your own.

**Server Security**
**13.** Any attempt to nuke or raid - deleting roles or channels, creating webhooks, adding bots or handing out administrator without authority - results in **instant imprisonment**: all roles are removed and you can only access the prison appeal channel.
**14.** Using alt accounts to evade punishments will result in a ban.

**Strike System**
Strikes stack and are issued by staff and by our AI-assisted automod for swearing, inappropriate content, spam, unauthorised invite links and any rule above.
${ladder()}
-# Punishments trigger the moment your total reaches each threshold, including strikes added by staff on top of an existing punishment.`,

  services: () => `**Web Development**
Websites, landing pages, online stores and custom web apps, built around your brand and your content.

**Bot Development**
Custom Discord bots built to your requirements: ticket systems, ordering panels, moderation and security, giveaways, logging and more. Built for what's next.

**Discord Server Development**
Complete server builds and revamps: channels, roles, permissions, bots, security and automation, set up and handed over with a walkthrough.

**How ordering works**
**1.** Press **Begin Order** on the order panel and choose your service.
**2.** Fill in the form with your requirements, budget and any references.
**3.** A private ticket opens and the team for that service is notified.
**4.** A designer claims your ticket, confirms the quote and timeline, and begins work.
**5.** You receive updates and previews in your ticket, and can request reasonable revisions.
**6.** Once complete and paid, your order is delivered and you're invited to leave a review.

**Good to know**
- Services show **Open** or **Closed** on the order panel depending on availability.
- Packages can be purchased instantly from their listing - no quote needed.
- All sales are final. Please read your brief carefully before confirming.
- Clients can use \`/review\` to leave feedback on their order.`,

  partners: () => `**Partnerships**
Prism works with communities, creators and studios we trust. Our official partners are listed here as they are confirmed - this list is updated regularly.

**What partners receive**
- A featured listing and mention in our community
- Priority support and early access to new packages and services
- Preferred pricing on commissions
- Opportunities for joint giveaways and collaborations

**What we look for**
- An active, well-moderated community that follows Discord's Terms of Service
- A positive reputation and a clean record
- A genuine interest in quality design and long-term collaboration
- Values that align with our mission and guidelines

**How to apply**
Open a ticket with **Get Assistance** on the welcome panel and tell us about your community or studio: what you do, your size, and what you'd like to achieve together. Our team will review your application and get back to you.

**Current partners**
Our partner list is being finalised - check back soon!`,
};
