require('dotenv').config();
const env = process.env;
const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);
const tempBanDays = Number(env.TEMPBAN_DAYS) || 7;

module.exports = {
  token: env.DISCORD_TOKEN,
  clientId: env.CLIENT_ID,
  guildId: env.GUILD_ID,
  ownerIds: list(env.OWNER_IDS),
  brand: { name: 'Prism', tagline: 'Designed without limits', color: 0x6b605c },
  webUrl: (env.WEB_BASE_URL || '').replace(/\/$/, ''),
  discordInvite: 'https://discord.gg/prismcustoms',
  email: 'prismdevs1@gmail.com',
  robloxGroup: env.ROBLOX_GROUP_URL || 'https://www.roblox.com/share/g/153634943',
  msaUrl: env.MSA_URL,
  commandsChannel: env.COMMANDS_CHANNEL_ID || '1576406822410002432', // everyone-commands only work here
  commandsBypassRole: '', // solo: owner only
  robloxGroupId: env.ROBLOX_GROUP_ID || (env.ROBLOX_GROUP_URL || 'https://www.roblox.com/share/g/153634943').match(/(\d+)\/?$/)?.[1] || '153634943', // numeric group id verification checks
  verifyKickDays: Number(env.VERIFY_KICK_DAYS) || 0, // 0 = never kick unverified members
  robuxToUsd: 0.007,

  channels: {
    general: env.LOG_CHANNEL_ID,
    mod: env.MOD_LOG_CHANNEL_ID,
    message: env.MESSAGE_LOG_CHANNEL_ID,
    alerts: env.ALERTS_CHANNEL_ID,
    tickets: env.TICKET_LOG_CHANNEL_ID,
    transcripts: env.TRANSCRIPT_CHANNEL_ID,
    appealTranscripts: env.APPEAL_TRANSCRIPT_CHANNEL_ID,
    ordersCategory: env.ORDERS_CATEGORY_ID,
    reviews: env.REVIEWS_CHANNEL_ID,
    packages: env.PACKAGES_CHANNEL_ID,
  },
  // Solo operation: no team roles. Only the owner (OWNER_IDS / server owner) has staff powers. Ticket ping roles still work.
  roles: { staff: '', client: '', mod: [], senior: [], bypass: '', inviteAllowed: [], alertPing: '', appealPing: '', appealStaff: [], appealAccept: [] },
  pings: { support: env.SUPPORT_PING_ROLE_ID, package: env.PACKAGE_PING_ROLE_ID, store: env.STORE_PING_ROLE_ID || env.PACKAGE_PING_ROLE_ID }, // ticket ping roles
  whitelist: list(env.SECURITY_WHITELIST_IDS),

  services: [
    { id: 'web', label: 'Web Development', emoji: 'web', desc: 'Websites, stores & web apps', pingRole: env.ORDER_PING_WEB, category: env.ORDER_CATEGORY_WEB || env.ORDERS_CATEGORY_ID },
    { id: 'bot', label: 'Bot Development', emoji: 'bot', desc: 'Custom Discord bots', pingRole: env.ORDER_PING_BOT, category: env.ORDER_CATEGORY_BOT || env.ORDERS_CATEGORY_ID },
    { id: 'server', label: 'Discord Server Development', emoji: 'server', desc: 'Full server builds & setup', pingRole: env.ORDER_PING_SERVER, category: env.ORDER_CATEGORY_SERVER || env.ORDERS_CATEGORY_ID },
  ],

  // Per-moderator limits (per rolling window; senior mods get double). Owners + whitelist are exempt.
  modLimits: {
    windowMs: (Number(env.MODLIMIT_WINDOW_MIN) || 10) * 60e3,
    ban: Number(env.MODLIMIT_BAN) || 5,
    kick: Number(env.MODLIMIT_KICK) || 6,
    strike: Number(env.MODLIMIT_STRIKES) || 15,   // counts strikes handed out, not commands
    mute: Number(env.MODLIMIT_MUTE) || 10,
    role: Number(env.MODLIMIT_ROLE) || 10,
    purge: Number(env.MODLIMIT_PURGE) || 300,     // counts messages deleted
  },

  // Strike ladder - triggers when a user's total CROSSES the threshold
  ladder: [
    { at: 3, action: 'timeout', ms: 30 * 60e3, label: '30-minute timeout' },
    { at: 6, action: 'timeout', ms: 24 * 3600e3, label: '24-hour timeout' },
    { at: 9, action: 'kick', label: 'Kick from the server' },
    { at: 12, action: 'tempban', ms: tempBanDays * 86400e3, label: `${tempBanDays}-day temporary ban` },
    { at: 15, action: 'ban', label: 'Permanent ban' },
  ],

  // Anti-nuke thresholds per security level (count within `window` ms triggers prison)
  securityLevels: {
    low: { name: 'Low Security', window: 60e3, roleDelete: 6, channelDelete: 6, webhookCreate: 2, massBan: 5, massKick: 5, create: 10, joinRaid: 15, minAiSeverity: 2 },
    medium: { name: 'Medium Security', window: 60e3, roleDelete: 3, channelDelete: 3, webhookCreate: 1, massBan: 3, massKick: 3, create: 6, joinRaid: 10, minAiSeverity: 1 },
    high: { name: 'High Alert', window: 60e3, roleDelete: 1, channelDelete: 1, webhookCreate: 1, massBan: 1, massKick: 1, create: 3, joinRaid: 6, minAiSeverity: 1 },
  },

  ai: {
    primary: (env.AI_PRIMARY || 'gemini').toLowerCase(),
    geminiKey: env.GEMINI_API_KEY, geminiModel: env.GEMINI_MODEL || 'gemini-2.0-flash',
    grokKey: env.GROK_API_KEY || env.XAI_API_KEY, grokModel: env.GROK_MODEL || 'grok-3-mini',
  },
  badWords: [
    'fuck', 'shit', 'bitch', 'bastard', 'asshole', 'cunt', 'whore', 'slut', 'dickhead',
    'motherfucker', 'wanker', 'twat', 'retard', ...list(env.BAD_WORDS).map((w) => w.toLowerCase()),
  ],
};
