// Website <-> bot link: member stats shared by the site API and slash commands.
const store = require('../store');

const tickets = () => Object.values(store.data.tickets || {});
const done = (t) => (t.progress || 0) >= 5 && t.status === 'closed';

function statsFor(uid) {
  const mine = tickets().filter((t) => t.userId === uid);
  return { tickets: mine.length, open: mine.filter((t) => t.status === 'open').length, completed: mine.filter(done).length };
}

async function api(req, res, url, { json, sess }) {
  try { require('./ranks').touch(sess); } catch {}
  if (url.pathname === '/api/me/stats' && req.method === 'GET') return sess ? json(res, 200, statsFor(sess.id)) : json(res, 401, { error: 'Log in with Discord.' }), true;
  return false;
}
module.exports = { api, statsFor };
