// Default prices in Robux (R$). The owner can override any of these live from the Owner panel.
const base = { web: 3000, bot: 1500, server: 2000 };
const P = {
  'landing-page': 2500, 'business-website': 6000, 'web-store': 7500, 'web-app': 10000, 'web-fix': 1500,
  'custom-bot': 6000, 'bot-feature': 1500, 'bot-fix': 700, 'bot-ticket': 2500, 'bot-mod': 3000,
  'full-server': 4000, 'server-revamp': 2500, 'server-bots': 1800, 'server-security': 2000,
};
module.exports = { base, P, of: (s) => P[s.id] ?? base[s.category] ?? 500 };
