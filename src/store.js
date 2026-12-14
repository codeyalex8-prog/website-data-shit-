const fs = require('fs');
const FILE = './data.json';

const defaults = () => ({
  giveaways: {}, tickets: {}, stats: {}, notes: {}, reminders: [], verify: {}, verified: {}, verifyPending: {}, packages: {}, counters: {}, products: {}, claims: {}, productsSeeded: false,
  status: { web: true, bot: true, server: true },
  panels: { order: null },
  strikes: {}, history: {}, jailed: {}, appeals: {}, prison: {}, tempbans: {},
  deleted: { channels: [], roles: [] }, lockedChannels: [],
  settings: {
    automod: true, antinuke: true, ai: true, level: 'medium', lockdown: false,
    presence: { status: 'online', activity: '', type: 'playing' },
  },
});

let data = defaults();
try {
  const p = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const d = defaults();
  data = { ...d, ...p, settings: { ...d.settings, ...p.settings, presence: { ...d.settings.presence, ...p.settings?.presence } } };
} catch {}

const save = () => fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
module.exports = { data, save };
