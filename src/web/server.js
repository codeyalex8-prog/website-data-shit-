// Prism website server. Zero extra dependencies (Node built-ins only).
// Runs inside the bot process (see src/index.js) so it can open order channels in Discord.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');

const ROOT = path.join(__dirname, '..', '..', 'web');
const PUBLIC = path.join(ROOT, 'public');
const DATA = path.join(ROOT, 'data', 'orders.json');
const load = (n) => {
    const p = path.join(ROOT, 'content', n + '.js');
    delete require.cache[require.resolve(p)];
    return require(p);
};

// Railway hosting configuration
const PORT = Number(process.env.PORT || process.env.WEB_PORT) || 3000;
const BASE = (process.env.WEB_BASE_URL || 'https://prismcustoms.up.railway.app').replace(/\/$/, '');

const SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const oauthReady = !!(config.clientId && process.env.DISCORD_CLIENT_SECRET);

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg',
    '.m4a': 'audio/mp4',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav'
};

// ---------- helpers ----------
const sign = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('base64url');

const makeCookie = (o) => {
    const b = Buffer.from(JSON.stringify(o)).toString('base64url');
    return `${b}.${sign(b)}`;
};

const readCookie = (v) => {
    if (!v) return null;
    const [b, s] = v.split('.');
    if (!b || !s || sign(b) !== s) return null;
    try {
        const o = JSON.parse(Buffer.from(b, 'base64url'));
        return o.exp > Date.now() ? o : null;
    } catch {
        return null;
    }
};

const cookies = (req) => Object.fromEntries(
    (req.headers.cookie || '')
        .split(';')
        .map((c) => c.trim().split('='))
        .filter((p) => p[0])
        .map(([k, ...v]) => [k, v.join('=')])
);

const session = (req) => readCookie(cookies(req).ec_session);

const json = (res, code, obj) => {
    res.writeHead(code, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(obj));
};

const body = (req) => new Promise((ok, no) => {
    let d = '';
    req.on('data', (c) => {
        d += c;
        if (d.length > 60000) {
            no(new Error('too large'));
            req.destroy();
        }
    });
    req.on('end', () => {
        try {
            ok(JSON.parse(d || '{}'));
        } catch {
            no(new Error('bad json'));
        }
    });
});

const ids = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

let orders = [];

try {
    orders = JSON.parse(fs.readFileSync(DATA, 'utf8'));
} catch {}

const saveOrders = () => {
    fs.mkdirSync(path.dirname(DATA), { recursive: true });
    fs.writeFileSync(DATA, JSON.stringify(orders, null, 2));
};

const hits = new Map();

const limited = (ip, max = 5) => {
    const now = Date.now();
    const a = (hits.get(ip) || []).filter((t) => now - t < 600000);
    a.push(now);
    hits.set(ip, a);
    return a.length > max;
};

const bridge = require('./bridge');
const extras = require('./extras');
const sdata = () => require('../store');

const RANK = {
    open: 0,
    limited: 1,
    delayed: 2,
    closed: 3
};

function withStatus(cat) {
    const st = sdata();
    const ov = st.data.webStatus || {};

    return {
        ...cat,
        services: cat.services.map((x) => {
            const c = [
                x.status,
                ov[x.category],
                ov[x.id],
                st.data.status?.[x.category] === false ? 'closed' : 'open'
            ].filter(Boolean);

            return {
                ...x,
                ...extras.pricing(x),
                status: c.reduce(
                    (a, b) => RANK[b] > RANK[a] ? b : a,
                    'open'
                )
            };
        })
    };
}

const orderByRef = (ref) => orders.find((o) => o.ref === ref);

// ---------- API ----------
async function api(req, res, url, client) {
    const sess = session(req);
    const m = req.method;

    if (await require('./link').api(req, res, url, { json, body, sess })) return;

    if (await extras.api(req, res, url, {
        json,
        body,
        orders,
        saveOrders,
        client,
        sess,
        getService: (id) =>
            withStatus(load('services')).services.find((x) => x.id === id)
    })) return;

    if (url.pathname === '/api/config') {
        const s = load('site');
        const ov = extras.data().overrides || {};

        if (ov.heroTitle) s.hero = { ...s.hero, title: ov.heroTitle };
        if (ov.heroText) s.hero = { ...s.hero, text: ov.heroText };

        return json(res, 200, {
            ...s,
            oauth: oauthReady,
            user: sess ? {
                id: sess.id,
                username: sess.username,
                avatar: sess.avatar,
                staff: await bridge.isStaff(sess.id),
                owner: bridge.isOwner(sess.id),
                ...(await require('./ranks').publicInfo(sess.id))
            } : null,
            botLive: !!(client && client.isReady())
        });
    }

    if (url.pathname === '/api/services') {
        return json(res, 200, withStatus(load('services')));
    }

    if (url.pathname === '/api/stats') {
        const q = bridge.queueOf(null);
        return json(res, 200, {
            waiting: q.waiting,
            inProgress: q.inProgress
        });
    }

    if (url.pathname === '/api/owner/status') {
        const R = require('./ranks');

        if (!sess || !R.can(await R.rankOf(sess.id), 'services')) {
            return json(res, sess ? 403 : 401, {
                error: sess ? 'Owner only.' : 'Log in with Discord (owner).'
            });
        }

        const st = sdata().data;
        st.webStatus ||= {};

        if (m === 'POST') {
            let b;

            try {
                b = await body(req);
            } catch {
                return json(res, 400, { error: 'Invalid request.' });
            }

            const sv = load('services');
            const ok = [
                ...sv.categories.map((c) => c.id),
                ...sv.services.map((x) => x.id)
            ];

            if (!ok.includes(b.id) ||
                !['open', 'delayed', 'closed'].includes(b.status)) {
                return json(res, 400, { error: 'Invalid change.' });
            }

            if (b.status === 'open') {
                delete st.webStatus[b.id];
            } else {
                st.webStatus[b.id] = b.status;
            }

            sdata().save();
        }

        return json(res, 200, { status: st.webStatus });
    }

    if (url.pathname === '/api/rules') {
        return json(res, 200, load('rules'));
    }

    if (url.pathname === '/api/bot') {
        return json(res, 200, {
            ...load('bot'),
            live: {
                enabled: true,
                inviteUrl: process.env.PUBLIC_BOT_CLIENT_ID
                    ? `https://discord.com/oauth2/authorize?client_id=${process.env.PUBLIC_BOT_CLIENT_ID}&scope=bot%20applications.commands&permissions=1374891404534`
                    : ''
            }
        });
    }

    if (url.pathname === '/api/orders/mine' && m === 'GET') {
        if (!sess) {
            return json(res, 401, {
                error: 'Log in with Discord to see your orders.'
            });
        }

        return json(res, 200, orders
            .filter((o) => o.userId === sess.id)
            .map((o) => ({
                ref: o.ref,
                serviceName: o.serviceName,
                status: bridge.statusOf(bridge.find(o)),
                createdAt: o.createdAt,
                token: o.token
            }))
            .reverse()
        );
    }

    const look = url.pathname.match(/^\/api\/orders\/(EC-[A-Z0-9]{6})$/);

    if (look && m === 'GET') {
        const o = orderByRef(look[1]);

        if (!o) {
            return json(res, 404, {
                error: 'No order found with that reference.'
            });
        }

        return json(res, 200, {
            ref: o.ref,
            serviceName: o.serviceName,
            status: bridge.statusOf(bridge.find(o)),
            createdAt: o.createdAt
        });
    }

    const ov = url.pathname.match(
        /^\/api\/(order|staff\/order)\/(EC-[A-Z0-9]{6})(?:\/(\w+))?$/
    );

    if (ov) {
        const staffMode = ov[1] === 'staff/order';
        const o = orderByRef(ov[2]);
        const act = ov[3];

        if (!o) return json(res, 404, { error: 'Order not found.' });

        const isStaff = sess ? await bridge.isStaff(sess.id) : false;

        if (staffMode && !isStaff) {
            return json(res, sess ? 403 : 401, {
                error: sess ? 'Staff only.' : 'Log in with Discord (staff).'
            });
        }

        const token = url.searchParams.get('t');

        if (!staffMode &&
            !(token && token === o.token) &&
            !(sess && sess.id === o.userId) &&
            !isStaff) {
            return json(res, 403, { error: 'Invalid order link.' });
        }

        const tk = bridge.find(o);
        const who = staffMode
            ? sess.username
            : (sess?.username || o.discordUsername);

        try {
            if (m === 'GET' && !act) {
                const LV = [
                    'Not started',
                    'Started',
                    'In progress',
                    'Ready for review',
                    'Final touches',
                    'Complete'
                ];

                const msgs = tk && tk.status === 'open' && bridge.ready()
                    ? await bridge.messages(o)
                    : [];

                return json(res, 200, {
                    ref: o.ref,
                    service: tk?.service || o.serviceName,
                    status: bridge.statusOf(tk),
                    progress: tk?.progress || 0,
                    level: LV[tk?.progress || 0],
                    note: tk?.progressNote || '',
                    claimed: !!tk?.claimedBy,
                    createdAt: o.createdAt,
                    open: tk?.status === 'open',
                    deliveries: (tk?.deliveries || []).map((d) => ({
                        note: d.note,
                        url: d.url,
                        at: d.at
                    })),
                    messages: msgs,
                    hasTranscript: !!bridge.readTranscript(o.channelId),
                    queue: tk ? bridge.queueOf(tk) : null,
                    answers: staffMode ? o.answers : undefined,
                    customer: staffMode ? o.discordUsername : undefined,
                    isHandler: staffMode ? tk?.claimedBy === sess.id : undefined,
                    canClaim: staffMode ? !tk?.claimedBy : undefined
                });
            }

            if (m === 'GET' && act === 'transcript') {
                const t = bridge.readTranscript(o.channelId);

                if (!t) {
                    return json(res, 404, {
                        error: 'No transcript yet. It is created when the order is closed.'
                    });
                }

                res.writeHead(200, {
                    'Content-Type': 'text/plain; charset=utf-8',
                    'Content-Disposition': `attachment; filename="transcript-${o.ref}.txt"`
                });

                return res.end(t);
            }

            if (m === 'POST') {
                const b = await body(req);

                if (!bridge.ready()) {
                    return json(res, 503, {
                        error: 'The Discord bot is offline right now.'
                    });
                }

                if (!tk || tk.status !== 'open') {
                    return json(res, 400, { error: 'This order is closed.' });
                }

                if (act === 'message') {
                    const t = String(b.text || '').trim();

                    if (!t) {
                        return json(res, 400, { error: 'Write a message first.' });
                    }

                    await bridge.say(o, who, staffMode ? 'staff' : 'client', t);
                    return json(res, 200, { ok: true });
                }

                if (!staffMode) {
                    return json(res, 403, { error: 'Staff only.' });
                }

                if (act === 'claim') {
                    await bridge.claim(o, sess.id);
                } else if (act === 'progress') {
                    await bridge.setProgress(o, sess.id, Number(b.stage), b.note);
                } else if (act === 'deliver') {
                    const u = String(b.url || '').trim();

                    if (u && !/^https?:\/\//i.test(u)) {
                        return json(res, 400, {
                            error: 'Link must start with http.'
                        });
                    }

                    if (!u && !b.note) {
                        return json(res, 400, {
                            error: 'Add a link or a note.'
                        });
                    }

                    await bridge.deliver(
                        o,
                        sess.id,
                        String(b.note || '').slice(0, 500),
                        u
                    );
                } else if (act === 'close') {
                    await bridge.close(
                        o,
                        sess.id,
                        String(b.reason || 'Closed from the website').slice(0, 300)
                    );
                } else {
                    return json(res, 404, { error: 'Unknown action.' });
                }

                return json(res, 200, { ok: true });
            }
        } catch (e) {
            return json(res, 400, { error: e.message });
        }
    }

    if (url.pathname === '/api/staff/overview' && m === 'GET') {
        if (!sess || !(await bridge.isStaff(sess.id))) {
            return json(res, sess ? 403 : 401, {
                error: sess ? 'Staff only.' : 'Log in with Discord (staff).'
            });
        }

        const store = require('../store').data;

        return json(res, 200, {
            orders: orders.slice().reverse().map((o) => {
                const tk = bridge.find(o);

                return {
                    ref: o.ref,
                    service: tk?.service || o.serviceName,
                    customer: o.discordUsername,
                    status: bridge.statusOf(tk),
                    progress: tk?.progress || 0,
                    handler: tk?.claimedBy || null,
                    createdAt: o.createdAt
                };
            }),
            transcripts: Object.entries(store.transcriptIndex || {})
                .map(([id, t]) => ({ id, ...t }))
                .sort((a, b) => b.at - a.at)
                .slice(0, 100)
        });
    }

    const tr = url.pathname.match(/^\/api\/staff\/transcript\/(\d+)$/);

    if (tr) {
        if (!sess || !(await bridge.isStaff(sess.id))) {
            return json(res, 403, { error: 'Staff only.' });
        }

        const t = bridge.readTranscript(tr[1]);

        if (!t) {
            return json(res, 404, { error: 'Not found.' });
        }

        res.writeHead(200, {
            'Content-Type': 'text/plain; charset=utf-8'
        });

        return res.end(t);
    }

    if (url.pathname === '/api/orders' && m === 'POST') {
        if (!sess) {
            return json(res, 401, {
                error: 'Log in with Discord to place an order.'
            });
        }

        const ip = req.socket.remoteAddress;
        const X = extras.data();

        if (X.maintenance.on && !(sess && bridge.isOwner(sess.id))) {
            return json(res, 503, { error: X.maintenance.message });
        }

        if (limited(ip, X.settings.ipLimit)) {
            return json(res, 429, {
                error: 'Too many orders. Please wait a few minutes.'
            });
        }

        let b;

        try {
            b = await body(req);
        } catch (e) {
            return json(res, 400, { error: 'Invalid request.' });
        }

        const cat = load('services');
        const service = withStatus(cat).services.find((s) => s.id === b.serviceId);

        if (!service) {
            return json(res, 400, { error: 'Unknown service.' });
        }

        const category = cat.categories.find((c) => c.id === service.category);

        if (service.status === 'closed') {
            return json(res, 400, {
                error: 'This service is currently closed.'
            });
        }

        if (b.rulesAccepted !== true) {
            return json(res, 400, {
                error: 'You must accept the rules and guidelines.'
            });
        }

        const answers = {};

        for (const f of service.fields) {
            const v = String(b.answers?.[f.id] ?? '').trim();

            if (f.required && !v) {
                return json(res, 400, {
                    error: `"${f.label}" is required.`
                });
            }

            if (f.min && v && v.length < f.min) {
                return json(res, 400, {
                    error: `"${f.label}" is too short.`
                });
            }

            if (f.type === 'select' && v && !f.options.includes(v)) {
                return json(res, 400, {
                    error: `Invalid choice for "${f.label}".`
                });
            }

            if (f.type === 'url' && v && !/^https?:\/\//i.test(v)) {
                return json(res, 400, {
                    error: `"${f.label}" must be a link starting with http.`
                });
            }

            if (v) answers[f.label] = v.slice(0, f.max || 1500);
        }

        const discordUsername = String(b.discordUsername || '').trim().slice(0, 40);

        if (extras.isBlocked(sess?.id, sess?.username || discordUsername)) {
            return json(res, 403, {
                error: 'You are not able to place orders.'
            });
        }

        const promo = b.promo ? extras.usePromo(b.promo) : null;
        const unit = extras.finalPrice(service);
        const total = extras.applyCoupon(unit, promo);

        answers['Price (Robux)'] = `R$ ${total}${service.salePct ? ` (sale ${service.salePct}% off R$ ${service.price})` : ''}${promo ? ` with coupon ${promo.code}` : ''}`;

        if (promo) {
            answers['Promo code'] = `${promo.code} (${promo.fixed ? 'R$ ' + promo.fixed : promo.percent + '%'} off)`;
        }

        if (!sess && !discordUsername) {
            return json(res, 400, {
                error: 'Enter your Discord username.'
            });
        }

        const order = {
            ref: 'EC-' + crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6),
            service: service.id,
            serviceName: service.name,
            status: 'pending',
            token: crypto.randomBytes(12).toString('hex'),
            createdAt: Date.now(),
            userId: sess?.id || null,
            discordUsername: sess?.username || discordUsername,
            answers,
            delivery: 'queued'
        };

        try {
            const r = await bridge.createOrder(order, service, category, sess);

            if (r.ok) {
                order.delivery = 'sent';
                order.channelId = r.channelId;
            } else {
                order.delivery = r.reason;
            }
        } catch (e) {
            console.warn('[web] delivery failed:', e.message);
            order.delivery = 'failed';
        }

        orders.push(order);
        saveOrders();

        return json(res, 200, {
            ref: order.ref,
            token: order.token,
            status: order.status,
            delivered: order.delivery === 'sent'
        });
    }

    json(res, 404, { error: 'Not found' });
}

// ---------- Discord OAuth2 ----------
async function auth(req, res, url) {
    if (!oauthReady) {
        res.writeHead(302, { Location: '/#/login-unavailable' });
        return res.end();
    }

    const redirect = `${BASE}/auth/callback`;

    if (url.pathname === '/auth/discord') {
        const state = crypto.randomBytes(12).toString('hex');

        res.writeHead(302, {
            'Set-Cookie': `ec_state=${makeCookie({
                s: state,
                exp: Date.now() + 600000
            })}; HttpOnly; SameSite=Lax; Path=/`,
            Location: `https://discord.com/oauth2/authorize?client_id=${config.clientId}&response_type=code&scope=identify+guilds&state=${state}&redirect_uri=${encodeURIComponent(redirect)}`
        });

        return res.end();
    }

    if (url.pathname === '/auth/callback') {
        const st = readCookie(cookies(req).ec_state);

        if (!st || st.s !== url.searchParams.get('state') || !url.searchParams.get('code')) {
            res.writeHead(302, { Location: '/#/login-failed' });
            return res.end();
        }

        try {
            const t = await (await fetch('https://discord.com/api/oauth2/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: config.clientId,
                    client_secret: process.env.DISCORD_CLIENT_SECRET,
                    grant_type: 'authorization_code',
                    code: url.searchParams.get('code'),
                    redirect_uri: redirect
                })
            })).json();

            const u = await (await fetch('https://discord.com/api/users/@me', {
                headers: { Authorization: `Bearer ${t.access_token}` }
            })).json();

            if (!u.id) throw new Error('no user');

            res.writeHead(302, {
                'Set-Cookie': `ec_session=${makeCookie({
                    id: u.id,
                    username: u.global_name || u.username,
                    avatar: u.avatar,
                    exp: Date.now() + 7 * 864e5
                })}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`,
                Location: '/#/store'
            });
        } catch (e) {
            res.writeHead(302, { Location: '/#/login-failed' });
        }

        return res.end();
    }

    if (url.pathname === '/auth/logout') {
        res.writeHead(302, {
            'Set-Cookie': 'ec_session=; Path=/; Max-Age=0',
            Location: '/'
        });
        return res.end();
    }

    res.writeHead(404);
    res.end();
}

function start(client) {
    bridge.setClient(client);

    const server = http.createServer(async (req, res) => {
        try {
            const url = new URL(req.url, BASE);

            res.setHeader('X-Content-Type-Options', 'nosniff');

            if (url.pathname.startsWith('/api/')) {
                return await api(req, res, url, client);
            }

            if (url.pathname.startsWith('/auth/')) {
                return await auth(req, res, url);
            }

            let f = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));

            if (!f.startsWith(PUBLIC)) {
                res.writeHead(403);
                return res.end();
            }

            if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
                f = path.join(PUBLIC, 'index.html');
            }

            const ct = MIME[path.extname(f)] || 'application/octet-stream';
            const size = fs.statSync(f).size;
            const rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');

            if (rg && path.extname(f) !== '.html') {
                const a = rg[1] === ''
                    ? Math.max(0, size - Number(rg[2]))
                    : Number(rg[1]);

                const b = rg[1] === '' || rg[2] === ''
                    ? size - 1
                    : Math.min(Number(rg[2]), size - 1);

                if (a > b || a >= size) {
                    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
                    return res.end();
                }

                res.writeHead(206, {
                    'Content-Type': ct,
                    'Accept-Ranges': 'bytes',
                    'Content-Range': `bytes ${a}-${b}/${size}`,
                    'Content-Length': b - a + 1,
                    'Cache-Control': 'no-cache'
                });

                return fs.createReadStream(f, { start: a, end: b }).pipe(res);
            }

            res.writeHead(200, {
                'Content-Type': ct,
                'Accept-Ranges': 'bytes',
                'Cache-Control': 'no-cache'
            });

            if (path.basename(f) === 'index.html') {
                return res.end(
                    fs.readFileSync(f, 'utf8').replace(
                        /content="\/assets\/og\.png"/g,
                        `content="${BASE}/assets/og.png"`
                    )
                );
            }

            fs.createReadStream(f).pipe(res);
        } catch (e) {
            console.error('[web]', e);
            if (!res.headersSent) {
                json(res, 500, { error: 'Server error' });
            }
        }
    });

    server.on('error', (e) => {
        console.error('[web] could not start:', e.message);
    });

    // Railway must be able to reach the server over its network interface.
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`[web] Prism site running on ${BASE} (port ${PORT})`);
    });

    return server;
}

module.exports = { start, orderByRef };