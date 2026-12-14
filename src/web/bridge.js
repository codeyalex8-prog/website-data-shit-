// Connects website orders to the bot's real ticket system (store.data.tickets), so the existing
// Claim / Close buttons, /progress, panels and transcripts all keep working on website orders.
const fs = require('fs');
const path = require('path');
const config = require('../config');
const store = require('../store');

const WEB_ORDERS_CATEGORY = '1576678732633210890'; // all website orders open in this category
const BASE = () => (process.env.WEB_BASE_URL || `http://localhost:${Number(process.env.WEB_PORT) || 3000}`).replace(/\/$/, '');
const TDIR = path.join(__dirname, '..', '..', 'web', 'data', 'transcripts');
let client = null;
const setClient = (c) => { client = c; };
const getClient = () => client;
const ready = () => !!(client && client.isReady());
const bot = () => ({ tp: require('../handlers/ticketpanel'), transcript: require('../transcript'), ui: require('../ui'), util: require('../util') });
const ids = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);
const guild = () => client?.guilds.cache.get(config.guildId);
const links = (o) => ({ customer: `${BASE()}/#/o/${o.ref}?t=${o.token}`, staff: `${BASE()}/#/staff/${o.ref}` });
const chan = (id) => client.channels.fetch(id).catch(() => null);

/** Status the website shows, derived from the real ticket */
function statusOf(tk) {
  if (!tk) return 'pending';
  if (tk.status === 'closed') return (tk.progress || 0) >= 5 ? 'completed' : 'cancelled';
  if ((tk.progress || 0) >= 5) return 'completed';
  return tk.claimedBy ? 'processing' : 'pending';
}

const isOwner = (id) => config.ownerIds.includes(id);
/** position in the queue = unclaimed open order tickets opened at or before this one */
function queueOf(tk) {
  const open = Object.values(store.data.tickets).filter((t) => t.kind === 'order' && t.status === 'open' && !t.claimedBy);
  const inProgress = Object.values(store.data.tickets).filter((t) => t.kind === 'order' && t.status === 'open' && t.claimedBy && (t.progress || 0) < 5).length;
  return { waiting: open.length, inProgress, position: tk && !tk.claimedBy && tk.status === 'open' ? open.filter((t) => t.createdAt <= tk.createdAt).length : 0 };
}
async function isStaff(userId) {
  return isOwner(userId); // solo: owner only
}

/** Opens a real order ticket in Discord from a website order */
async function createOrder(order, service, category, user) {
  if (!ready()) return { ok: false, reason: 'bot-offline' };
  const g = guild(); if (!g) return { ok: false, reason: 'guild-not-found' };
  const { ChannelType, PermissionFlagsBits: P } = require('discord.js');
  const { tp, transcript } = bot();
  const svc = config.services.find((s) => s.id === category.id);
  // find the customer: logged-in user, otherwise try to match the typed username in the server
  let uid = user?.id || null;
  if (!uid && order.discordUsername) { const r = await g.members.search({ query: order.discordUsername, limit: 1 }).catch(() => null); uid = r?.first()?.id || null; }
  const perms = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles];
  const ow = [{ id: g.id, deny: [P.ViewChannel] }, { id: client.user.id, allow: [...perms, P.ManageChannels] }];
  for (const rid of [...ids(config.roles.staff), ...ids(svc?.pingRole)]) if (g.roles.cache.has(rid) && !ow.find((o) => o.id === rid)) ow.push({ id: rid, allow: perms });
  if (uid && await g.members.fetch(uid).catch(() => null)) ow.push({ id: uid, allow: perms });
  const slug = category.id;
  const number = transcript.nextNumber(slug);
  const ch = await g.channels.create({ name: `${slug}-${transcript.pad(number)}`, type: ChannelType.GuildText, topic: `Website order ${order.ref} | ${service.name}`, parent: WEB_ORDERS_CATEGORY, permissionOverwrites: ow });
  const tk = {
    userId: uid || '0', service: `${category.label}: ${service.name}`, slug, number, status: 'open', createdAt: Date.now(), claimedBy: null,
    emoji: svc?.emoji || 'ticket', pingRole: svc?.pingRole || null, kind: 'order', progress: 0, priority: 'normal', eta: null,
    webRef: order.ref, reason: 'Ordered through the website',
    fields: [['Website order', order.ref], ['Customer', uid ? `<@${uid}>` : `${order.discordUsername} (not found in server)`], ...Object.entries(order.answers)],
  };
  store.data.tickets[ch.id] = tk; store.save();
  const msg = await ch.send({ ...tp.build(tk), allowedMentions: { users: uid ? [uid] : [], roles: ids(svc?.pingRole).length ? ids(svc.pingRole) : ids(config.roles.staff) } });
  tk.panelId = msg.id; store.save();
  return { ok: true, channelId: ch.id };
}

const find = (o) => (o.channelId ? store.data.tickets[o.channelId] : undefined);

/** Called after ANY claim (Discord button or website): DM the customer + give staff the website link */
async function notifyClaim(o, tk, staffId) {
  const { ui } = bot(); const l = links(o);
  try { await (await client.users.fetch(tk.userId)).send(ui.quick(`## ${tk.service} - order claimed\nYour order **${o.ref}** is now being handled by <@${staffId}>.\n\n**Follow progress, chat and receive your files here:**\n${l.customer}`, false)); } catch {}
  const ch = await chan(o.channelId);
  if (ch) await ch.send({ ...ui.quick(`**Staff link for this order** (update progress, chat, deliver, close):\n${l.staff}`, false), allowedMentions: { parse: [] } }).catch(() => {});
}
async function claim(o, staffId) {
  const tk = find(o); if (!tk) throw new Error('Ticket not found.'); if (tk.claimedBy) throw new Error('Already claimed.');
  const { tp, ui } = bot();
  tk.claimedBy = staffId; store.data.stats[staffId] ||= { claimed: 0, completed: 0 }; store.data.stats[staffId].claimed++; store.save();
  const ch = await chan(o.channelId); if (ch) { await tp.refresh(ch, tk); await ch.send({ ...ui.quick(`Ticket claimed by <@${staffId}> (via website).`, false), allowedMentions: { parse: [] } }); }
  await notifyClaim(o, tk, staffId);
}
async function setProgress(o, staffId, stage, note) {
  const tk = find(o); if (!tk) throw new Error('Ticket not found.');
  if (!tk.claimedBy) throw new Error('Claim this order first.');
  if (tk.claimedBy !== staffId && !config.ownerIds.includes(staffId)) throw new Error('Only the handler can update progress.');
  if (!(stage >= 1 && stage <= 5)) throw new Error('Invalid stage.');
  const { tp, ui } = bot();
  tk.progress = stage; tk.progressNote = String(note || '').slice(0, 200);
  if (stage === 5 && !tk.completedCounted) { tk.completedCounted = true; store.data.stats[tk.claimedBy] ||= { claimed: 0, completed: 0 }; store.data.stats[tk.claimedBy].completed++; }
  store.save();
  const line = `${tp.bar(stage)} - **${tp.levelName(stage)}**${tk.progressNote ? `\n> ${tk.progressNote}` : ''}`;
  const ch = await chan(o.channelId); if (ch) { await tp.refresh(ch, tk); await ch.send({ ...ui.quick(`Progress updated on the website\n${line}`, false), allowedMentions: { parse: [] } }).catch(() => {}); }
  try { await (await client.users.fetch(tk.userId)).send(ui.quick(`## Order update\nYour **${tk.service}** order (${o.ref}) has a new status:\n${line}\n\n${links(o).customer}`, false)); } catch {}
}
async function say(o, name, role, text) {
  const ch = await chan(o.channelId); if (!ch) throw new Error('The order channel no longer exists.');
  await ch.send({ content: `**${name}** *(via website · ${role})*\n${String(text).slice(0, 1700)}${role === 'client' ? '\n-# Staff: answer on the website with `!reply your message`' : ''}`, allowedMentions: { parse: [] } });
}
async function deliver(o, staffId, note, url) {
  const tk = find(o); const { ui } = bot();
  (tk.deliveries ||= []).push({ note, url, at: Date.now(), by: staffId }); store.save();
  const body = `## Delivery\n**Order ${o.ref}** - ${tk.service}\n${note ? note + '\n' : ''}${url || ''}`;
  const ch = await chan(o.channelId); if (ch) await ch.send({ ...ui.quick(body, false), allowedMentions: { parse: [] } }).catch(() => {});
  try { await (await client.users.fetch(tk.userId)).send(ui.quick(`${body}\n\n${links(o).customer}`, false)); } catch {}
}
async function close(o, staffId, reason) {
  const tk = find(o); if (!tk || tk.status !== 'open') throw new Error('Already closed.');
  const { transcript } = bot();
  tk.status = 'closed'; store.save();
  const ch = await chan(o.channelId);
  if (ch) await transcript.send(client, { channel: ch, kind: 'ticket', slug: tk.slug, number: tk.number, type: tk.slug || tk.service, userId: tk.userId, closedBy: staffId, reason });
  tk.closedAt = Date.now(); store.save();
  if (ch) setTimeout(() => ch.delete().catch(() => {}), 3000);
}
async function messages(o) {
  const ch = await chan(o.channelId); if (!ch) return [];
  const tk = find(o);
  const b = await ch.messages.fetch({ limit: 60 }).catch(() => null); if (!b) return [];
  return [...b.values()].reverse().filter((m) => m.content).map((m) => {
    const w = m.content.match(/^\*\*(.+?)\*\* \*\(via website · (staff|client)\)\*\n([\s\S]*)$/);
    if (w) return { name: w[1], role: w[2], text: w[3].split('\n-# Staff:')[0], at: m.createdTimestamp };
    if (m.author.bot) return null;
    const name = m.author.globalName || m.author.username;
    if (m.author.id === tk?.userId) return { name, role: 'client', text: m.content, at: m.createdTimestamp };
    const r = m.content.match(/^!reply\s+([\s\S]+)/i); // staff only reach the website chat with !reply
    return r ? { name, role: 'staff', text: r[1], at: m.createdTimestamp } : null;
  }).filter(Boolean);
}

/** Hook called from transcript.send: keeps a copy so the website can show it */
function saveTranscript(channelId, text, meta) {
  fs.mkdirSync(TDIR, { recursive: true });
  fs.writeFileSync(path.join(TDIR, `${channelId}.txt`), text);
  store.data.transcriptIndex ||= {};
  store.data.transcriptIndex[channelId] = { ...meta, at: Date.now(), webRef: store.data.tickets[channelId]?.webRef || null };
  store.save();
}
const readTranscript = (channelId) => { try { return fs.readFileSync(path.join(TDIR, `${channelId}.txt`), 'utf8'); } catch { return null; } };

module.exports = { getClient, isOwner, queueOf, setClient, ready, isStaff, createOrder, find, statusOf, links, claim, notifyClaim, setProgress, say, deliver, close, messages, saveTranscript, readTranscript, WEB_ORDERS_CATEGORY };
