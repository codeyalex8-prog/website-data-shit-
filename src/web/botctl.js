// Full bot control from the website. Every route here is reached only after the owner check in extras.js.
const fs = require('fs');
const config = require('../config');
const store = () => require('../store');
const LOGS = [];
function installLogs() {
  for (const k of ['log', 'warn', 'error']) { const o = console[k].bind(console); console[k] = (...a) => { LOGS.push({ t: Date.now(), k, m: a.map((x) => (x instanceof Error ? x.stack : typeof x === 'string' ? x : JSON.stringify(x))).join(' ').slice(0, 600) }); if (LOGS.length > 150) LOGS.shift(); o(...a); }; }
}
const mem = (m) => ({ id: m.id, tag: m.user.tag, name: m.displayName, bot: m.user.bot, avatar: m.user.displayAvatarURL({ size: 64 }), joined: m.joinedTimestamp, roles: m.roles.cache.filter((r) => r.id !== m.guild.id).map((r) => ({ id: r.id, name: r.name })).slice(0, 12), timeout: m.communicationDisabledUntilTimestamp > Date.now() ? m.communicationDisabledUntilTimestamp : 0, top: m.roles.highest.name });

async function handle(c) {
  const { res, url, m, p, b, who, client, json, audit, guild: g } = c; const act = p.replace('/api/owner/bot/', ''); const st = store().data;
  if (!client?.isReady() || !g) return json(res, 503, { error: 'The bot is offline.' });
  const done = (what, extra = {}) => { audit(who, what); return json(res, 200, { ok: true, ...extra }); };
  const S = (v, n = 200) => String(v ?? '').slice(0, n);
  try {
    if (m === 'GET') {
      if (act === 'info') return json(res, 200, {
        guild: { name: g.name, id: g.id, icon: g.iconURL({ size: 64 }), members: g.memberCount, channels: g.channels.cache.size, roles: g.roles.cache.size, boosts: g.premiumSubscriptionCount || 0, owner: g.ownerId },
        bot: { tag: client.user.tag, ping: client.ws.ping, uptime: Math.round(process.uptime()), mem: Math.round(process.memoryUsage().rss / 1048576), node: process.version, guilds: client.guilds.cache.size },
        commands: [...client.commands.keys()].sort(), disabled: st.disabledCommands || [], lockdown: !!st.settings.lockdown, services: st.status,
        tickets: Object.entries(st.tickets).filter(([, t]) => t.status === 'open').slice(0, 60).map(([id, t]) => ({ id, service: t.service, number: t.number, user: t.userId, claimed: t.claimedBy, created: t.createdAt })),
        channels: g.channels.cache.filter((x) => x.isTextBased() && !x.isThread()).map((x) => ({ id: x.id, name: x.name })).slice(0, 250),
      });
      if (act === 'members') { const q = S(url.searchParams.get('q'), 40).trim(); let l; if (q) { const r = await g.members.search({ query: q, limit: 20 }).catch(() => null); l = r ? [...r.values()] : []; } else l = [...g.members.cache.values()].sort((a, c2) => c2.joinedTimestamp - a.joinedTimestamp).slice(0, 20); return json(res, 200, { members: l.map(mem) }); }
      if (act === 'roles') return json(res, 200, { roles: g.roles.cache.filter((r) => r.id !== g.id).sort((a, c2) => c2.position - a.position).map((r) => ({ id: r.id, name: r.name, color: r.hexColor, members: r.members.size, managed: r.managed, pos: r.position })) });
      if (act === 'logs') return json(res, 200, { logs: LOGS.slice().reverse() });
      if (act === 'data') { res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="data.json"' }); audit(who, 'Downloaded bot data.json'); return res.end(fs.existsSync('./data.json') ? fs.readFileSync('./data.json') : '{}'); }
      return json(res, 404, { error: 'Unknown.' });
    }
    if (m !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
    if (act === 'member') {
      const id = S(b.id, 25), reason = S(b.reason, 150) || `Via owner panel (${who})`;
      if (config.ownerIds.includes(id) || id === client.user.id) return json(res, 400, { error: 'You cannot do that to the owner or the bot.' });
      if (b.action === 'unban') { await g.bans.remove(id, reason); return done(`Unbanned ${id}`); }
      const mm = await g.members.fetch(id).catch(() => null); if (!mm) return json(res, 404, { error: 'Member not found.' });
      if (b.action === 'kick') { await mm.kick(reason); return done(`Kicked ${mm.user.tag}`); }
      if (b.action === 'ban') { await g.members.ban(id, { reason, deleteMessageSeconds: b.purge ? 86400 : 0 }); return done(`Banned ${mm.user.tag}`); }
      if (b.action === 'timeout') { const min = Math.max(1, Math.min(40320, Number(b.minutes) || 10)); await mm.timeout(min * 60000, reason); return done(`Timed out ${mm.user.tag} for ${min}m`); }
      if (b.action === 'untimeout') { await mm.timeout(null, reason); return done(`Removed timeout from ${mm.user.tag}`); }
      if (b.action === 'nick') { await mm.setNickname(S(b.nick, 32) || null, reason); return done(`Nickname changed for ${mm.user.tag}`); }
      if (b.action === 'addrole' || b.action === 'removerole') { const role = g.roles.cache.get(S(b.roleId, 25)); if (!role) return json(res, 400, { error: 'Role not found.' }); await (b.action === 'addrole' ? mm.roles.add(role, reason) : mm.roles.remove(role, reason)); return done(`${b.action} ${role.name} for ${mm.user.tag}`); }
      return json(res, 400, { error: 'Unknown action.' });
    }
    if (act === 'channel') {
      const ch = g.channels.cache.get(S(b.id, 25)); if (!ch) return json(res, 404, { error: 'Channel not found.' });
      if (b.action === 'lock' || b.action === 'unlock') { await ch.permissionOverwrites.edit(g.id, { SendMessages: b.action === 'lock' ? false : null }); return done(`${b.action}ed #${ch.name}`); }
      if (b.action === 'slowmode') { await ch.setRateLimitPerUser(Math.max(0, Math.min(21600, Number(b.value) || 0))); return done(`Slowmode on #${ch.name}`); }
      if (b.action === 'purge') { const r = await ch.bulkDelete(Math.max(1, Math.min(100, Number(b.value) || 10)), true); return done(`Purged ${r.size} messages in #${ch.name}`, { deleted: r.size }); }
      if (b.action === 'rename') { await ch.setName(S(b.value, 90)); return done(`Renamed channel to ${b.value}`); }
      if (b.action === 'delete') { await ch.delete(`Via owner panel (${who})`); return done(`Deleted channel ${ch.name}`); }
      return json(res, 400, { error: 'Unknown action.' });
    }
    if (act === 'embed') {
      const ch = await client.channels.fetch(S(b.channelId, 25)).catch(() => null); if (!ch?.send) return json(res, 400, { error: 'Channel not found.' });
      const { EmbedBuilder } = require('discord.js'); const e = new EmbedBuilder().setDescription(S(b.description, 3500) || '\u200b'); if (b.title) e.setTitle(S(b.title, 250)); if (/^#?[0-9a-f]{6}$/i.test(b.color || '')) e.setColor(parseInt(b.color.replace('#', ''), 16)); if (/^https?:\/\//.test(b.image || '')) e.setImage(b.image);
      await ch.send({ embeds: [e] }); return done(`Embed sent to #${ch.name}`);
    }
    if (act === 'lockdown') { st.settings.lockdown = !!b.on; store().save(); let n = 0; for (const ch of g.channels.cache.values()) if (ch.type === 0) { await ch.permissionOverwrites.edit(g.id, { SendMessages: b.on ? false : null }).then(() => n++).catch(() => {}); } return done(`Server lockdown ${b.on ? 'ON' : 'off'} (${n} channels)`); }
    if (act === 'command') { const name = S(b.name, 40); if (!client.commands.has(name) || name === 'ownerpanel') return json(res, 400, { error: 'That command cannot be changed.' }); const d = new Set(st.disabledCommands || []); b.disabled ? d.add(name) : d.delete(name); st.disabledCommands = [...d]; store().save(); return done(`${b.disabled ? 'Disabled' : 'Enabled'} /${name}`); }
    if (act === 'service') { if (!(b.id in st.status)) return json(res, 400, { error: 'Unknown service.' }); st.status[b.id] = !!b.open; store().save(); try { await require('../commands/status').refreshOrderPanel(client, true); } catch {} return done(`${b.id} ${b.open ? 'opened' : 'closed'} on Discord`); }
    if (act === 'reload') { const { REST, Routes } = require('discord.js'); await new REST().setToken(config.token).put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body: [...client.commands.values()].map((x) => x.data.toJSON()) }); return done('Re-registered slash commands'); }
    if (act === 'restart') { audit(who, 'Restarting bot'); json(res, 200, { ok: true }); setTimeout(() => process.exit(0), 600); return; }
    return json(res, 404, { error: 'Unknown action.' });
  } catch (e) { return json(res, 400, { error: e.message || 'Discord rejected that.' }); }
}
module.exports = { handle, installLogs };
