// Website access: solo operation. Only the owner (OWNER_IDS) has the owner panel. No ranks.
const store = require('../store');
const config = require('../config');

const TAB_LABEL = { overview: 'Overview', orders: 'Orders', services: 'Services', site: 'Site & banner', prices: 'Prices & sales', promos: 'Coupons', content: 'Reviews & showcase', safety: 'Blacklist', botpanel: 'Bot panel', people: 'People' };
const MAP = { overview: 'overview', orders: 'orders', 'orders.csv': 'orders', order: 'orders', 'bulk-status': 'services', status: 'services', banner: 'site', maintenance: 'site', site: 'site', prices: 'prices', sale: 'prices', promo: 'promos', testimonial: 'content', showcase: 'content', blacklist: 'safety', bot: 'botpanel', channels: 'botpanel', dm: 'botpanel', say: 'botpanel', announce: 'botpanel', people: 'people' };

const U = () => (store.data.webUsers ||= {});
const isOwnerId = (id) => config.ownerIds.includes(id);
const rankOf = async (id) => (isOwnerId(id) ? 'owner' : 'member');
const info = async (id) => ({ rank: await rankOf(id), source: isOwnerId(id) ? 'owner' : 'none' });
const tabFor = (p) => MAP[p.replace('/api/owner/', '').split('/')[0]] || 'owner-only';
const can = (rank) => rank === 'owner';
async function publicInfo(id) {
  const owner = isOwnerId(id), tabs = owner ? Object.keys(TAB_LABEL) : [];
  return { rank: owner ? 'owner' : 'member', rankLabel: owner ? 'Owner' : 'Member', tabs, tabNames: tabs.map((t) => TAB_LABEL[t]), panel: owner };
}
function touch(sess) {
  if (!sess?.id) return;
  const now = Date.now(), u = (U()[sess.id] ||= { id: sess.id, firstSeen: now, lastSeen: 0, logins: 0 });
  if (now - u.lastSeen < 60000) return;
  if (now - u.lastSeen > 1800000) u.logins++;
  u.lastSeen = now; u.username = sess.username; u.avatar = sess.avatar; store.save();
}
async function people({ res, json, b, m, sess, audit, who }) {
  const isOwner = isOwnerId(sess.id);
  if (m === 'POST') {
    if (!isOwner) return json(res, 403, { error: 'Only the owner can do that.' });
    const id = String(b.id || '').replace(/\D/g, '').slice(0, 25);
    if (!id) return json(res, 400, { error: 'Enter a valid Discord user ID.' });
    const u = (U()[id] ||= { id, firstSeen: Date.now(), lastSeen: 0, logins: 0, username: 'Not logged in yet' });
    if ('note' in b) u.note = String(b.note || '').slice(0, 200);
    store.save(); audit(who, `Note changed for ${u.username || id}`);
    return json(res, 200, { ok: true });
  }
  const users = Object.values(U()).sort((a, c) => c.lastSeen - a.lastSeen).slice(0, 200).map((u) => ({ id: u.id, username: u.username, avatar: u.avatar, firstSeen: u.firstSeen, lastSeen: u.lastSeen, logins: u.logins, note: u.note || '' }));
  return json(res, 200, { canEdit: isOwner, users });
}
module.exports = { rankOf, info, publicInfo, tabFor, can, touch, people };
