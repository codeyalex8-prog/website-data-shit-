/**
 * Emoji slots -> emoji NAMES (exactly as uploaded).
 * The bot looks them up at startup in your APPLICATION emojis (Developer Portal -> Emojis)
 * and then in any server the bot is in. Change a slot's name here to swap an icon anywhere.
 *
 * The long hex-named ones can't be identified from their names, so the slots using them
 * below (graphics, bot, star, ticket, queue, support, mission, partners) are best guesses -
 * just swap the names around to whatever icon you want where.
 */
const SLOTS = {
  logo: 'prism_logo',
  price: '01dollar',
  check: '02check',
  party: '03partypop',
  steps: '03steps',
  calendar: '04calendar',
  megaphone: '04megaphone',
  gift: '05gift',
  designer: '06verifieduser',
  wave: '07wavinghand',
  badge: '08hexbadge',
  rocket: '09rocket',
  web: '12globe',
  server: '11shield',
  shield: '11shield',
  globe: '12globe',
  cart: 'shopping_cart_role_icon_1',
  menu: 'burger_role_icon',

  // hex-named (guesses - reassign freely)
  star: '283373cc0cb54228af943ed4c1d04147',
  bot: '78d2003976a243829fc6bb9a21c7209b',
  ticket: '2c54b0eb2b9647a48cfde62caad923ca',
  queue: '30e2146b2b7c424ca7df6e9292ad35c1',
  support: '7cbe957dea0c435d9a2e4ecbf91f844a',
  mission: '83ccf5a300734c8191a69c8076b347cf',
  partners: '8abdbbe79dc74b42bd44b5dd718c380e',
  // spare: 4148f3c6f15d4114b60fcc2276d3f5d7, bf8b c69edf4346cfb0328329d5285b4b
};
SLOTS.robux = 'robux'; // upload an emoji named "robux" - falls back to the price icon if it doesn't exist
SLOTS.guidelines = SLOTS.shield;
// aliases used by the security / moderation features
SLOTS.alert = SLOTS.megaphone;
SLOTS.prison = SLOTS.shield;
SLOTS.mod = SLOTS.shield;
SLOTS.appeal = SLOTS.ticket;
SLOTS.owner = SLOTS.designer;
SLOTS.log = SLOTS.steps;
SLOTS.settings = SLOTS.menu;

const cache = new Map();

async function load(client) {
  try {
    const apps = await client.application.emojis.fetch();
    apps.forEach((e) => cache.set(e.name, e));
  } catch (err) {
    console.warn('[emojis] could not fetch application emojis:', err.message);
  }
  client.emojis.cache.forEach((e) => { if (!cache.has(e.name)) cache.set(e.name, e); });
  // Prism logo: upload it as an application emoji automatically the first time
  if (!cache.has('prism_logo')) {
    try {
      const fs = require('fs'), path = require('path');
      const p = path.join(__dirname, '..', 'assets', 'logo.png');
      if (fs.existsSync(p)) { const em = await client.application.emojis.create({ attachment: p, name: 'prism_logo' }); cache.set(em.name, em); console.log('[emojis] uploaded prism_logo'); }
    } catch (err) { console.warn('[emojis] could not upload prism_logo:', err.message); }
  }
  const missing = Object.entries(SLOTS).filter(([, n]) => !cache.has(n)).map(([k, n]) => `${k} (${n})`);
  console.log(`[emojis] loaded ${cache.size}${missing.length ? ' | missing: ' + missing.join(', ') : ''}`);
}

const real = (key) => cache.get(SLOTS[key] ?? key) || (key === 'robux' ? cache.get(SLOTS.price) : undefined);
/** inline text form: <:name:id> (empty string if emoji not found) */
const e = (key) => { const x = real(key); return x ? `<${x.animated ? 'a' : ''}:${x.name}:${x.id}>` : ''; };
/** emoji + text, trimmed */
const t = (key, text) => `${e(key)} ${text}`.trim();
/** component emoji object for buttons/selects (undefined if not found) */
const obj = (key) => { const x = real(key); return x ? { id: x.id, name: x.name, animated: !!x.animated } : undefined; };
/** attach emoji to a button/select option if it exists */
const withEmoji = (builder, key) => { const o = obj(key); if (o) builder.setEmoji(o); return builder; };

module.exports = { load, e, t, obj, withEmoji, SLOTS };
