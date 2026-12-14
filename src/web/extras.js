// Website extras + OWNER API. Persisted in web/data/site.json. Owner endpoints are owner-only.
const fs = require('fs');
const path = require('path');
const config = require('../config');
const bridge = require('./bridge');

const FILE = path.join(__dirname, '..', '..', 'web', 'data', 'site.json');
const def = () => ({ banner: { on: false, text: '', type: 'info' }, maintenance: { on: false, message: 'We are making improvements. Ordering is paused for a moment.' },
  promos: [], testimonials: [], showcase: [], blacklist: [], overrides: {}, audit: [], settings: { ipLimit: 5 }, views: 0, prices: {}, sales: { global: { pct: 0, until: 0 }, cat: {}, svc: {} }, statuspage: { manual: {}, incidents: [], subs: [], channel: '' }, news: [], pendingReviews: [] });
let S = def();
try { S = { ...def(), ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch {}
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(S, null, 2)); };
const audit = (who, what) => { S.audit.unshift({ at: Date.now(), who, what: String(what).slice(0, 200) }); S.audit = S.audit.slice(0, 200); save(); };
const uid = () => Math.random().toString(36).slice(2, 9);
const str = (v, n = 300) => String(v ?? '').trim().slice(0, n);
const store = () => require('../store');

const defPrices = () => require('../../web/content/prices');
const saleOf = (x) => { const g = S.sales.global, now = Date.now(); const gp = g.pct && (!g.until || g.until > now) ? g.pct : 0; return Math.max(0, Math.min(95, S.sales.svc[x.id] ?? S.sales.cat[x.category] ?? gp)); };
/** price info for a service: base price (override or default), sale %, final sale price */
const pricing = (x) => { const o = S.prices[x.id]; const price = o != null ? o : defPrices().of(x); const pct = price ? saleOf(x) : 0; return { price, currency: 'R$', salePct: pct || 0, salePrice: pct ? Math.max(1, Math.round(price * (1 - pct / 100))) : null }; };
const finalPrice = (x) => { const p = pricing(x); return p.salePrice ?? p.price; };
const applyCoupon = (total, c) => c ? Math.max(0, c.fixed ? total - c.fixed : Math.floor(total * (1 - c.percent / 100))) : total;
const publicData = () => ({ sale: (S.sales.global.pct && (!S.sales.global.until || S.sales.global.until > Date.now())) ? S.sales.global : null, banner: S.banner.on ? S.banner : null, maintenance: S.maintenance.on ? S.maintenance.message : null,
  testimonials: S.testimonials, showcase: S.showcase, overrides: S.overrides });
const promoCheck = (code) => { const p = S.promos.find((x) => x.code.toLowerCase() === String(code || '').toLowerCase() && x.active && (!x.max || x.used < x.max) && (!x.expires || x.expires > Date.now())); return p || null; };
const isBlocked = (id, name) => S.blacklist.some((b) => (id && b.id === id) || (name && b.name && b.name.toLowerCase() === String(name).toLowerCase()));
const usePromo = (code) => { const p = promoCheck(code); if (p) { p.used++; save(); } return p; };


/* ===== live status page: website, order bot, public bot. Auto from the real bot, owner can override + post incidents ===== */
const COMP = { website: 'Website', orderbot: 'Prism Management', publicbot: 'Prism (public bot)' };
const LV = ['operational', 'delayed', 'outage'];
const SP = () => (S.statuspage ||= { manual: {}, incidents: [] });
let _cl = null, _tm = null;
function autoOf(c) {
  if (c === 'website') return 'operational';
  if (c === 'orderbot') return _cl?.isReady?.() ? ((_cl.ws?.ping ?? 0) > 1500 ? 'delayed' : 'operational') : 'outage';
  if (c === 'publicbot') { const h = SP().hb; if (!h || !h.at) return 'unreleased'; const age = Date.now() - h.at; return age > 50000 ? 'outage' : ((h.ping ?? 0) > 1500 ? 'delayed' : 'operational'); }
  return 'operational';
}
function compState() {
  const sp = SP(), out = {};
  for (const c of Object.keys(COMP)) {
    const auto = autoOf(c), man = sp.manual[c] || null;
    let st = auto; if (man) st = man;
    // an open incident can only make things worse, never hide an outage
    for (const i of sp.incidents) if (!i.resolvedAt && i.components.includes(c) && LV.indexOf(i.level) > LV.indexOf(st === 'unreleased' ? 'operational' : st)) st = i.level;
    out[c] = { name: COMP[c], status: st, auto, manual: man };
  }
  return out;
}

/** post an incident embed to the chosen Discord channel and DM everyone who subscribed on the status page */
async function announce(inc, kind) {
  const sp = SP(); if (!_cl) return;
  const last = inc.updates[inc.updates.length - 1]?.text;
  const embed = { title: kind === 'open' ? `${inc.level === 'outage' ? 'Outage' : 'Minor issue'}: ${inc.title}` : kind === 'resolved' ? `Resolved: ${inc.title}` : `Update: ${inc.title}`,
    description: String((kind === 'open' ? inc.body : last || inc.body) || '').slice(0, 500), color: kind === 'resolved' ? 0x4ade80 : inc.level === 'outage' ? 0xf87171 : 0xfbbf24,
    fields: [{ name: 'Affected', value: inc.components.map((c) => COMP[c]).join(', ') || 'n/a' }], timestamp: new Date().toISOString() };
  try { if (sp.channel) { const ch = await _cl.channels.fetch(sp.channel); await ch.send({ embeds: [embed] }); } } catch {}
  for (const id of sp.subs || []) { try { await (await _cl.users.fetch(id)).send({ embeds: [embed] }); } catch {} }
}

/** auto incident: opens when the order bot drops, resolves itself when it is back */
function autoWatch() {
  const sp = SP();
  const T = { orderbot: ['Prism Management is offline', 'Our systems detected Prism Management is not responding. We are looking into it.', 45], publicbot: ['Prism public bot is offline', 'Our systems detected the public Prism bot is not responding. We are looking into it.', 0] };
  for (const [c, [title, body, grace]] of Object.entries(T)) {
    const down = autoOf(c) === 'outage'; const open = sp.incidents.find((i) => i.auto && !i.resolvedAt && i.components.includes(c));
    if (down && !open && (!grace || process.uptime() > grace)) { sp.incidents.unshift({ id: uid(), title, body, level: 'outage', components: [c], auto: true, at: Date.now(), resolvedAt: 0, updates: [] }); save(); announce(sp.incidents[0], 'open').catch(() => {}); }
    if (!down && open) { open.resolvedAt = Date.now(); open.updates.push({ at: Date.now(), text: 'Detected as back online. Resolved automatically.' }); save(); announce(open, 'resolved').catch(() => {}); }
  }
  sp.incidents = sp.incidents.slice(0, 60);
}
const spPublic = () => ({ components: compState(), incidents: SP().incidents.slice(0, 15), now: Date.now() });

/** returns true when it handled the request. ctx: { json, body, orders, saveOrders, client, sess } */
async function api(req, res, url, ctx) {
  const { json, body, orders, saveOrders, client, sess } = ctx; const m = req.method; const p = url.pathname;
  if (p === '/api/site') { S.views++; if (S.views % 20 === 0) save(); return json(res, 200, publicData()), true; }
  if (p === '/api/promo' && m === 'GET') { const c = promoCheck(url.searchParams.get('code')); const sv = ctx.getService?.(url.searchParams.get('service')); const base = sv ? finalPrice(sv) : null; return json(res, c ? 200 : 404, c ? { code: c.code, percent: c.percent, fixed: c.fixed || 0, label: c.fixed ? `R$ ${c.fixed} off` : `${c.percent}% off`, total: base != null ? applyCoupon(base, c) : null, before: base } : { error: 'Invalid or expired code.' }), true; }
  if (p === '/api/heartbeat' && m === 'POST') { _cl = client || _cl; if (!_tm) _tm = setInterval(autoWatch, 10000); const key = process.env.STATUS_KEY; let hb = {}; try { hb = await body(req); } catch {}
    if (!key || hb.key !== key) return json(res, 401, { error: 'Bad key.' }), true;
    SP().hb = { at: Date.now(), ping: Number(hb.ping) || 0, guilds: Number(hb.guilds) || 0 }; autoWatch(); return json(res, 200, { ok: true }), true; }
  if (p === '/api/status') { _cl = client || _cl; if (!_tm) { _tm = setInterval(autoWatch, 10000); } autoWatch(); return json(res, 200, spPublic()), true; }
  if (p === '/api/news') return json(res, 200, (S.news || []).slice(0, 30)), true;
  if (p === '/api/status/sub') { const sp = SP(); if (!sess) return json(res, 401, { error: 'Log in with Discord to subscribe.' }), true;
    if (m === 'POST') { let b2 = {}; try { b2 = await body(req); } catch {} sp.subs ||= []; const has = sp.subs.includes(sess.id); if (b2.on && !has) sp.subs.push(sess.id); if (!b2.on && has) sp.subs = sp.subs.filter((x) => x !== sess.id); save(); }
    return json(res, 200, { subscribed: (sp.subs || []).includes(sess.id) }), true; }
  const doneOrder = (id) => orders.some((o) => o.userId === id && bridge.statusOf(bridge.find(o)) === 'completed');
  if (p === '/api/review') { if (!sess) return json(res, 401, { error: 'Log in with Discord to review.' }), true;
    const pend = (S.pendingReviews || []).some((x) => x.userId === sess.id);
    if (m === 'GET') return json(res, 200, { eligible: doneOrder(sess.id), pending: pend }), true;
    if (m === 'POST') { let b2; try { b2 = await body(req); } catch { return json(res, 400, { error: 'Invalid request.' }), true; }
      if (!doneOrder(sess.id)) return json(res, 403, { error: 'You can review after one of your orders is completed.' }), true;
      if (pend) return json(res, 400, { error: 'You already have a review waiting for approval.' }), true;
      if (!str(b2.text, 300) || str(b2.text, 300).length < 10) return json(res, 400, { error: 'Write at least 10 characters.' }), true;
      S.pendingReviews.push({ id: uid(), userId: sess.id, name: str(sess.username, 40), text: str(b2.text, 300), stars: Math.max(1, Math.min(5, Number(b2.stars) || 5)), at: Date.now() }); save(); return json(res, 200, { ok: true }), true; } }
  if (p === '/api/health') { return json(res, 200, { ok: true, bot: !!client?.isReady(), ping: client?.ws?.ping ?? null, uptime: Math.round(process.uptime()) }), true; }
  if (!p.startsWith('/api/owner/') || p === '/api/owner/status') return false;
  const R = require('./ranks'), rk = sess ? await R.rankOf(sess.id) : 'member';
  if (!sess || !R.can(rk, R.tabFor(p))) return json(res, sess ? 403 : 401, { error: sess ? 'Owner only.' : 'Log in with Discord (owner).' }), true;
  const who = sess.username; const st = store().data;
  let b = {}; if (m === 'POST') { try { b = await body(req); } catch { return json(res, 400, { error: 'Invalid request.' }), true; } }
  const ok = (extra = {}) => json(res, 200, { ok: true, ...extra });
  const guild = () => client?.guilds.cache.get(config.guildId);

  if (p === '/api/owner/people') return await R.people({ res, json, b, m, sess, audit, who }), true;
  if (p === '/api/owner/overview') {
    const by = {}, stat = { pending: 0, processing: 0, completed: 0, cancelled: 0 };
    for (const o of orders) { by[o.serviceName] = (by[o.serviceName] || 0) + 1; const s = bridge.statusOf(bridge.find(o)); stat[s] = (stat[s] || 0) + 1; }
    const day = 864e5, now = Date.now();
    const mid = new Date(); mid.setHours(0, 0, 0, 0); const last7 = Array.from({ length: 7 }, (_, i) => { const t0 = mid.getTime() - (6 - i) * day; return { d: new Date(t0).toLocaleDateString('en-GB', { weekday: 'short' }), n: orders.filter((o) => o.createdAt >= t0 && o.createdAt < t0 + day).length }; });
    const g = guild();
    return json(res, 200, { total: orders.length, stat, byService: Object.entries(by).sort((a, c) => c[1] - a[1]).slice(0, 8), last7, views: S.views, promos: S.promos.length, blacklist: S.blacklist.length, testimonials: S.testimonials.length,
      bot: { live: !!client?.isReady(), ping: client?.ws?.ping, guilds: client?.guilds.cache.size, members: g?.memberCount, uptime: Math.round(process.uptime()), mem: Math.round(process.memoryUsage().rss / 1048576), commands: client?.commands?.size },
      settings: { automod: st.settings.automod, antinuke: st.settings.antinuke, ai: st.settings.ai, lockdown: st.settings.lockdown, level: st.settings.level, presence: st.settings.presence }, site: { banner: S.banner, maintenance: S.maintenance, overrides: S.overrides, ipLimit: S.settings.ipLimit } }), true;
  }
  if (p === '/api/owner/orders') {
    return json(res, 200, orders.slice().reverse().map((o) => { const tk = bridge.find(o); return { ref: o.ref, service: o.serviceName, customer: o.discordUsername, userId: o.userId, status: bridge.statusOf(tk), progress: tk?.progress || 0, createdAt: o.createdAt, delivery: o.delivery, token: o.token, promo: o.answers?.['Promo code'] || null }; })), true;
  }
  if (p === '/api/owner/orders.csv') {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    res.writeHead(200, { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="orders.csv"' });
    res.end(['ref,service,customer,status,progress,created'].concat(orders.map((o) => [o.ref, o.serviceName, o.discordUsername, bridge.statusOf(bridge.find(o)), (bridge.find(o)?.progress || 0) * 20, new Date(o.createdAt).toISOString()].map(q).join(','))).join('\n')); return true;
  }
  if (p === '/api/owner/backup') { res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="prism-backup.json"' }); res.end(JSON.stringify({ at: Date.now(), site: S, orders, bot: { products: st.products, settings: st.settings, status: st.status, webStatus: st.webStatus } }, null, 2)); audit(who, 'Downloaded backup'); return true; }
  if (p === '/api/owner/audit') return json(res, 200, S.audit), true;
  if (p === '/api/owner/lists') return json(res, 200, { prices: S.prices, sales: S.sales, promos: S.promos, testimonials: S.testimonials, showcase: S.showcase, blacklist: S.blacklist }), true;

  if (p.startsWith('/api/owner/bot/')) return await require('./botctl').handle({ req, res, url, m, p, b, who, client, json, audit, guild: guild() }), true;
  if (p === '/api/owner/statuspage') {
    _cl = client || _cl; const sp = SP();
    if (m === 'GET') return json(res, 200, { ...spPublic(), channel: sp.channel || '', subs: (sp.subs || []).length }), true;
    const t = b.type;
    if (t === 'channel') { sp.channel = String(b.channel || '').replace(/\D/g, '').slice(0, 25); audit(who, 'Status channel set'); }
    else
    if (t === 'component') { if (!COMP[b.id] || ![...LV, 'auto'].includes(b.status)) return json(res, 400, { error: 'Invalid.' }), true; if (b.status === 'auto') delete sp.manual[b.id]; else sp.manual[b.id] = b.status; audit(who, `Status: ${COMP[b.id]} set to ${b.status}`); }
    else if (t === 'incident') {
      const comps = (Array.isArray(b.components) ? b.components : []).filter((c) => COMP[c]); const level = LV.includes(b.level) ? b.level : 'delayed';
      if (!str(b.title) || !comps.length) return json(res, 400, { error: 'Add a title and pick at least one component.' }), true;
      sp.incidents.unshift({ id: uid(), title: str(b.title, 120), body: str(b.body, 600), level, components: comps, auto: false, at: Date.now(), resolvedAt: 0, updates: [] }); audit(who, `Incident opened: ${str(b.title, 80)}`); announce(sp.incidents[0], 'open').catch(() => {});
    } else if (t === 'update' || t === 'resolve' || t === 'delete') {
      const i = sp.incidents.find((x) => x.id === b.id); if (!i) return json(res, 404, { error: 'Not found.' }), true;
      if (t === 'delete') { sp.incidents = sp.incidents.filter((x) => x !== i); audit(who, `Incident deleted: ${i.title}`); }
      else { if (str(b.text)) i.updates.push({ at: Date.now(), text: str(b.text, 400) }); if (t === 'resolve') { i.resolvedAt = Date.now(); audit(who, `Incident resolved: ${i.title}`); announce(i, 'resolved').catch(() => {}); } else announce(i, 'update').catch(() => {}); }
    } else return json(res, 400, { error: 'Unknown change.' }), true;
    save(); return json(res, 200, { ...spPublic(), channel: sp.channel || '', subs: (sp.subs || []).length }), true;
  }
  if (p === '/api/owner/reviewq' && m === 'GET') return json(res, 200, S.pendingReviews || []), true;
  if (p === '/api/owner/news' && m === 'GET') return json(res, 200, S.news || []), true;
  if (p === '/api/owner/analytics') {
    const day = 864e5, mid = new Date(); mid.setHours(0, 0, 0, 0); const t0 = mid.getTime();
    let svcs = []; try { svcs = require('../../web/content/services').services; } catch {}
    const priceOf = (o) => { const x = svcs.find((v) => v.name === o.serviceName); return x ? (finalPrice(x) || 0) : 0; };
    const days = Array.from({ length: 30 }, (_, i) => { const a = t0 - (29 - i) * day, os = orders.filter((o) => o.createdAt >= a && o.createdAt < a + day); return { d: new Date(a).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), n: os.length, rev: os.reduce((t, o) => t + priceOf(o), 0) }; });
    const st = { completed: 0, cancelled: 0, open: 0 }, by = {}, wd = [0, 0, 0, 0, 0, 0, 0];
    for (const o of orders) { const k = bridge.statusOf(bridge.find(o)); if (k === 'completed') st.completed++; else if (k === 'cancelled') st.cancelled++; else st.open++; if (o.createdAt >= t0 - 29 * day) { by[o.serviceName] = (by[o.serviceName] || 0) + priceOf(o); wd[new Date(o.createdAt).getDay()]++; } }
    const rev30 = days.reduce((t, x) => t + x.rev, 0), n30 = days.reduce((t, x) => t + x.n, 0), fin = st.completed + st.cancelled;
    return json(res, 200, { days, rev30, n30, avg: n30 ? Math.round(rev30 / n30) : 0, rate: fin ? Math.round(st.completed / fin * 100) : null, total: orders.length, st, top: Object.entries(by).sort((a, c) => c[1] - a[1]).slice(0, 6), wd, busiest: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd.indexOf(Math.max(...wd))], subs: (SP().subs || []).length }), true;
  }
  if (m !== 'POST') return json(res, 404, { error: 'Not found' }), true;
  const act = p.replace('/api/owner/', '');
  if (act === 'banner') { S.banner = { on: !!b.on, text: str(b.text, 200), type: ['info', 'warn', 'good'].includes(b.type) ? b.type : 'info' }; audit(who, `Banner ${S.banner.on ? 'on' : 'off'}`); return ok(); }
  if (act === 'maintenance') { S.maintenance = { on: !!b.on, message: str(b.message, 300) || def().maintenance.message }; audit(who, `Maintenance ${S.maintenance.on ? 'ON' : 'off'}`); return ok(); }
  if (act === 'site') { const o = {}; for (const k of ['heroTitle', 'heroText', 'accent']) if (b[k]) o[k] = str(b[k], k === 'heroText' ? 400 : 120); if (b.accent && !/^#[0-9a-f]{6}$/i.test(b.accent)) delete o.accent; S.overrides = o; if (b.ipLimit) S.settings.ipLimit = Math.max(1, Math.min(50, Number(b.ipLimit) || 5)); audit(who, 'Edited site content'); return ok(); }
  if (act === 'promo') {
    if (b.toggle) { const x = S.promos.find((y) => y.id === b.toggle); if (x) x.active = !x.active; }
    else if (b.del) S.promos = S.promos.filter((x) => x.id !== b.del);
    else { const code = str(b.code, 20).toUpperCase().replace(/[^A-Z0-9_-]/g, ''); const fixed = b.type === 'fixed'; const v = Math.max(1, Math.min(fixed ? 1e6 : 100, Number(b.value ?? b.percent) || 0)); if (!code || !v) return json(res, 400, { error: 'Code and a value are required.' }), true; if (S.promos.some((x) => x.code === code)) return json(res, 400, { error: 'That code exists.' }), true; S.promos.push({ id: uid(), code, percent: fixed ? 0 : v, fixed: fixed ? v : 0, max: Number(b.max) || 0, used: 0, active: true, expires: Number(b.days) > 0 ? Date.now() + Number(b.days) * 864e5 : 0 }); }
    audit(who, 'Promo codes changed'); return ok();
  }
  if (act === 'testimonial') { if (b.del) S.testimonials = S.testimonials.filter((x) => x.id !== b.del); else { if (!b.text) return json(res, 400, { error: 'Text required.' }), true; S.testimonials.push({ id: uid(), name: str(b.name, 40) || 'Customer', text: str(b.text, 300), stars: Math.max(1, Math.min(5, Number(b.stars) || 5)) }); } audit(who, 'Testimonials changed'); return ok(); }
  if (act === 'showcase') { if (b.del) S.showcase = S.showcase.filter((x) => x.id !== b.del); else { if (!/^https?:\/\//i.test(b.image || '')) return json(res, 400, { error: 'Image URL must start with http.' }), true; S.showcase.push({ id: uid(), title: str(b.title, 60) || 'Showcase', image: str(b.image, 500), category: str(b.category, 30) }); } audit(who, 'Showcase changed'); return ok(); }
  if (act === 'blacklist') { if (b.del) S.blacklist = S.blacklist.filter((x) => x.bid !== b.del && x.id !== b.del && x.name !== b.del); else { const id = str(b.userId, 25), name = str(b.name, 40); if (!id && !name) return json(res, 400, { error: 'Enter a Discord ID or username.' }), true; if (S.blacklist.some((x) => (id && x.id === id) || (name && x.name === name))) return json(res, 400, { error: 'Already blocked.' }), true; S.blacklist.push({ id: id || null, name: name || null, reason: str(b.reason, 100), bid: uid() }); } audit(who, 'Blacklist changed'); return ok(); }
  if (act === 'order') {
    const o = orders.find((x) => x.ref === b.ref); if (!o) return json(res, 404, { error: 'Order not found.' }), true;
    if (b.action === 'delete') { orders.splice(orders.indexOf(o), 1); saveOrders(); audit(who, `Deleted order ${o.ref}`); return ok(); }
    if (b.action === 'close') { try { await bridge.close(o, sess.id, 'Closed by owner from the website'); } catch (e) { return json(res, 400, { error: e.message }), true; } audit(who, `Closed order ${o.ref}`); return ok(); }
    return json(res, 400, { error: 'Unknown action.' }), true;
  }
  if (act === 'prices') { for (const [id, v] of Object.entries(b.prices || {})) { if (v === '' || v == null) delete S.prices[id]; else { const n = Math.floor(Number(v)); if (n >= 0 && n <= 1e7) S.prices[id] = n; } } audit(who, 'Prices updated'); return ok(); }
  if (act === 'sale') { const g = b.global || {}; S.sales.global = { pct: Math.max(0, Math.min(95, Number(g.pct) || 0)), until: Number(g.days) > 0 ? Date.now() + Number(g.days) * 864e5 : 0 }; const clean = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => Number(v) > 0).map(([k, v]) => [k, Math.min(95, Number(v))])); S.sales.cat = clean(b.cat); S.sales.svc = clean(b.svc); audit(who, 'Sales updated'); return ok(); }
  if (act === 'purge') { const days = Math.max(1, Number(b.days) || 90), cut = Date.now() - days * 864e5; const before = orders.length; for (let i = orders.length - 1; i >= 0; i--) { const tk = bridge.find(orders[i]); if (orders[i].createdAt < cut && (!tk || tk.status === 'closed')) orders.splice(i, 1); } saveOrders(); audit(who, `Purged ${before - orders.length} old orders`); return ok({ removed: before - orders.length }); }
  if (act === 'bot-settings') {
    for (const k of ['automod', 'antinuke', 'ai']) if (typeof b[k] === 'boolean') st.settings[k] = b[k];
    if (['low', 'medium', 'high'].includes(b.level)) st.settings.level = b.level;
    store().save(); audit(who, 'Bot security settings changed'); return ok();
  }
  if (act === 'presence') {
    if (!['online', 'idle', 'dnd', 'invisible'].includes(b.status)) return json(res, 400, { error: 'Bad status.' }), true;
    st.settings.presence = { status: b.status, activity: str(b.activity, 100), type: ['playing', 'watching', 'listening', 'competing'].includes(b.type) ? b.type : 'playing' };
    store().save(); try { require('../commands/owner').applyPresence(client); } catch {} audit(who, 'Bot presence changed'); return ok();
  }
  if (act === 'say' || act === 'announce') {
    if (!client?.isReady()) return json(res, 503, { error: 'Bot is offline.' }), true;
    const ch = await client.channels.fetch(str(b.channelId, 25)).catch(() => null); if (!ch?.send) return json(res, 400, { error: 'Channel not found.' }), true;
    const text = str(b.text, 1900); if (!text) return json(res, 400, { error: 'Write a message.' }), true;
    await ch.send({ content: text, allowedMentions: { parse: b.pings ? ['everyone', 'roles', 'users'] : [] } }).catch((e) => { throw new Error(e.message); });
    audit(who, `Bot message sent to #${ch.name || ch.id}`); return ok();
  }
  if (act === 'channels') { const g = guild(); return json(res, 200, { channels: g ? g.channels.cache.filter((c) => c.isTextBased() && !c.isThread()).map((c) => ({ id: c.id, name: c.name })).slice(0, 200) : [] }), true; }
  if (act === 'dm') {
    if (!client?.isReady()) return json(res, 503, { error: 'Bot is offline.' }), true;
    const u = await client.users.fetch(str(b.userId, 25)).catch(() => null); if (!u) return json(res, 400, { error: 'User not found.' }), true;
    await u.send(str(b.text, 1900)).catch(() => { throw new Error('Could not DM that user (DMs closed).'); }); audit(who, `DM sent to ${u.username}`); return ok();
  }
  if (act === 'news') { if (b.del) S.news = S.news.filter((x) => x.id !== b.del); else { if (!str(b.title) || !str(b.body, 1500)) return json(res, 400, { error: 'Add a title and text.' }), true; S.news.unshift({ id: uid(), title: str(b.title, 100), body: str(b.body, 1500), at: Date.now(), by: who }); S.news = S.news.slice(0, 60); } audit(who, 'News changed'); return ok(); }
  if (act === 'reviewq') { const r = (S.pendingReviews || []).find((x) => x.id === b.id); if (!r) return json(res, 404, { error: 'Not found.' }), true; S.pendingReviews = S.pendingReviews.filter((x) => x !== r); if (b.approve) S.testimonials.push({ id: uid(), name: r.name, text: r.text, stars: r.stars }); audit(who, `Review ${b.approve ? 'approved' : 'rejected'} from ${r.name}`); return ok(); }
  if (act === 'bulk-status') { const sv = require('../../web/content/services'); st.webStatus ||= {}; for (const c of sv.categories) { if (b.status === 'open') delete st.webStatus[c.id]; else st.webStatus[c.id] = b.status; } store().save(); audit(who, `All categories set to ${b.status}`); return ok(); }
  return json(res, 404, { error: 'Unknown owner action.' }), true;
}
module.exports = { pricing, finalPrice, applyCoupon, api, isBlocked, promoCheck, usePromo, data: () => S, publicData };
