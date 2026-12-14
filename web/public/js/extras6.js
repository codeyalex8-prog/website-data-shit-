// Prism extras6: profile, settings, side-nav switch, custom dropdowns, error refinement, staff tools. (25+ features)
(() => {
  const LS = (k, d) => { try { const v = localStorage.getItem('ec6_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const SV = (k, v) => { try { localStorage.setItem('ec6_' + k, JSON.stringify(v)); } catch {} };
  const A = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- apply settings (F: layout, accent, compact, motion, text size) ---- */
  const apply = () => {
    document.body.classList.toggle('sidenav', LS('layout', 'top') === 'side');
    document.body.classList.toggle('compact', !!LS('compact', false));
    document.body.classList.toggle('nomotion', !!LS('nomotion', false));
    document.documentElement.style.fontSize = (LS('size', 100)) + '%';
    const ac = LS('accent', ''); if (ac) document.documentElement.style.setProperty('--ac', ac);
  };
  apply();

  /* ---- friendly errors (F: global handler, offline banner, retry) ---- */
  const friendly = (m) => /Failed to fetch|NetworkError|Load failed/i.test(m) ? 'Cannot reach the server. Check your connection and try again.' : /401|Log in/i.test(m) ? 'Please log in with Discord to continue.' : /403/.test(m) ? 'You do not have permission for that.' : m || 'Something went wrong.';
  if (typeof errBox === 'function') window.errBox = (m) => `<div class="err" role="alert">${esc(friendly(m))} <button class="btn sm" onclick="location.reload()" style="margin-left:10px">Retry</button></div>`;
  addEventListener('unhandledrejection', (e) => { e.preventDefault?.(); toast(friendly(String(e.reason?.message || e.reason || ''))); });
  const off = () => { let b = document.querySelector('.offl'); if (!navigator.onLine && !b) document.body.insertAdjacentHTML('beforeend', '<div class="offl">You are offline</div>'); if (navigator.onLine && b) b.remove(); };
  addEventListener('online', off); addEventListener('offline', off);

  /* ---- custom dropdowns (replaces native grey/blue selects) ---- */
  const chev = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>';
  const enhance = (sel) => {
    if (sel.multiple || sel.dataset.x || sel.closest('.xsel')) return; sel.dataset.x = 1;
    const w = document.createElement('div'); w.className = 'xsel'; sel.parentNode.insertBefore(w, sel); w.appendChild(sel);
    w.insertAdjacentHTML('beforeend', `<button type="button" class="xsel-b"><span></span>${chev}</button><div class="xsel-l" role="listbox"></div>`);
    const b = w.querySelector('.xsel-b'), l = w.querySelector('.xsel-l'), lab = () => b.firstChild.textContent = sel.selectedOptions[0]?.textContent || 'Select';
    const build = () => { l.innerHTML = ''; A('option', sel).forEach((o) => { const d = document.createElement('div'); d.className = 'xsel-o' + (o.selected ? ' sel' : ''); d.textContent = o.textContent; d.onclick = () => { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); lab(); w.classList.remove('open'); }; l.appendChild(d); }); };
    b.onclick = (e) => { e.stopPropagation(); A('.xsel.open').forEach((x) => x !== w && x.classList.remove('open')); build(); lab(); w.classList.toggle('open'); };
    b.onkeydown = (e) => { if (e.key === 'Escape') w.classList.remove('open'); };
    sel.addEventListener('change', lab); lab();
  };
  document.addEventListener('click', () => A('.xsel.open').forEach((x) => x.classList.remove('open')));
  const scan = () => A('select').forEach(enhance);

  /* ---- profile page (F: stats, saved, recent, display name, export) ---- */
  window.XR.profile = async () => {
    const u = CFG.user; if (!u) { main.innerHTML = `<div class="wrap" style="padding:60px 24px">${errBox('Log in with Discord to see your profile.')}<a class="btn pri" href="/auth/discord" style="margin-top:14px">Log in</a></div>`; return; }
    let ords = [], ms = { tickets: 0, completed: 0, suggestions: 0 }; try { ords = await get('/api/orders/mine'); } catch {} try { ms = await get('/api/me/stats'); } catch {}
    const favl = (() => { try { return JSON.parse(localStorage.ec_fav || '[]'); } catch { return []; } })(), rec = LS('recent', []);
    const sv = (id) => SVC?.services.find((s) => s.id === id), done = ords.filter((o) => /complet/i.test(o.status || '')).length;
    const av = u.avatar ? `https://cdn.discordapp.com/avatars/${esc(u.id)}/${esc(u.avatar)}.png?size=256` : '/assets/logo.png', name = LS('dname', u.username);
    main.innerHTML = `<div class="wrap" style="max-width:900px;padding:48px 24px 80px"><div class="eyebrow">Account</div><div class="pf-head"><img class="pf-av" src="${av}" alt=""><div><h1>${esc(name)}</h1><p class="mut">@${esc(u.username)}${' · ' + esc(u.rankLabel || (u.owner ? 'Owner' : u.staff ? 'Staff' : 'Member'))}</p></div><a class="btn" href="#/settings" style="margin-left:auto">Settings</a></div>
    <div class="pf-grid"><div class="pf-stat"><b>${ords.length}</b><span>Total orders</span></div><div class="pf-stat"><b>${done}</b><span>Completed</span></div><div class="pf-stat"><b>${favl.length}</b><span>Saved services</span></div><div class="pf-stat"><b>${LS('visits', 0)}</b><span>Visits</span></div><div class="pf-stat"><b>${ms.tickets}</b><span>Discord tickets</span></div></div>
    ${u.tabNames?.length ? `<div class="card" style="margin-bottom:16px"><h3>Your access</h3><p class="small mut" style="margin:6px 0 10px">What you can see in the management panel.</p>${u.tabNames.map((t) => `<span class="chip" style="cursor:default;padding:3px 10px;margin:4px 4px 0 0">${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="card"><h3>Display name</h3><div class="srow" style="margin:12px 0 0"><input class="input" id="pdn" maxlength="32" value="${esc(name)}"><button class="btn pri sm" id="pds">Save</button></div></div>
    <div class="card" style="margin-top:16px"><h3>Saved services</h3>${favl.map(sv).filter(Boolean).map((s) => `<div class="cr"><a class="row-l" href="#/store/${esc(s.id)}">${esc(s.name)}</a><span class="mut">${esc(s.short || '')}</span></div>`).join('') || '<p class="mut small">Tap the star on a service to save it.</p>'}</div>
    <div class="card" style="margin-top:16px"><h3>Recently viewed</h3>${rec.map(sv).filter(Boolean).map((s) => `<div class="cr"><a class="row-l" href="#/store/${esc(s.id)}">${esc(s.name)}</a></div>`).join('') || '<p class="mut small">Nothing yet.</p>'}</div>
    <div class="card" style="margin-top:16px"><h3>Recent orders</h3>${ords.slice(0, 5).map((o) => `<div class="cr"><a class="row-l" href="#/o/${esc(o.ref)}?t=${esc(o.token)}">${esc(o.ref)}</a><span>${esc(o.serviceName)}</span></div>`).join('') || '<p class="mut small">No orders yet.</p>'}<a class="btn sm" href="#/orders" style="margin-top:12px">All orders</a></div></div>`;
    $('#pds').onclick = () => { SV('dname', $('#pdn').value.trim().slice(0, 32) || u.username); toast('Saved'); window.XR.profile(); };
  };

  /* ---- notification bell: order status changes ---- */
  const nl = () => LS('notifs', []);
  const bell = () => {
    const nr = document.querySelector('.nav-r'); if (!nr || !CFG?.user || nr.querySelector('#bell')) return;
    nr.insertAdjacentHTML('afterbegin', '<button class="btn sm" id="bell" aria-label="Notifications">&#128276;<span class="bc"></span></button>');
    const upd = () => { const n = nl().filter((x) => !x.r).length, c = document.querySelector('#bell .bc'); if (c) { c.textContent = n || ''; c.style.display = n ? 'inline-block' : 'none'; } }; upd();
    document.getElementById('bell').onclick = (e) => { e.stopPropagation(); let p = document.getElementById('bellp'); if (p) { p.remove(); return; } const l = nl(); document.body.insertAdjacentHTML('beforeend', `<div id="bellp"><b>Notifications</b>${l.map((x) => `<div class="cr"><span class="small">${esc(x.t)}</span><small class="mut">${new Date(x.at).toLocaleDateString()}</small></div>`).join('') || '<p class="mut small" style="margin-top:8px">No notifications yet. You will be told when an order status changes.</p>'}${l.length ? '<button class="btn sm" id="bclr" style="margin-top:10px">Clear</button>' : ''}</div>`); SV('notifs', l.map((x) => ({ ...x, r: 1 }))); upd(); document.getElementById('bclr')?.addEventListener('click', () => { SV('notifs', []); document.getElementById('bellp').remove(); upd(); }); };
  };
  document.addEventListener('click', (e) => { if (!e.target.closest('#bellp,#bell')) document.getElementById('bellp')?.remove(); });
  const pollOrders = async () => {
    if (!CFG?.user || !LS('notif', true)) return;
    try { const l = await get('/api/orders/mine'), prev = LS('ostat', null), cur = {}; l.forEach((o) => cur[o.ref] = o.status);
      if (prev) { const n = nl(); l.forEach((o) => { if (prev[o.ref] && prev[o.ref] !== o.status) { n.unshift({ t: `Order ${o.ref} is now ${o.status}`, at: Date.now() }); toast(`Order ${o.ref} is now ${o.status}`); } }); SV('notifs', n.slice(0, 30)); }
      SV('ostat', cur); const c = document.querySelector('#bell .bc'); if (c) { const k = nl().filter((x) => !x.r).length; c.textContent = k || ''; c.style.display = k ? 'inline-block' : 'none'; }
    } catch {}
  };
  setTimeout(pollOrders, 4000); setInterval(pollOrders, 60000);
  /* ---- what's new modal ---- */
  const NEW = ['Profile and Settings pages', 'Side or top navigation', 'Order status notifications', 'Draft autosave on order forms', 'Live bot status in the footer', '/mytickets, /mystats and /trackorder in Discord'];
  const whatsNew = () => { const f = document.getElementById('footer'); if (!f || f.querySelector('#wn')) return; f.insertAdjacentHTML('beforeend', '<div style="text-align:center;padding-bottom:12px"><button class="btn sm" id="wn">What\'s new</button></div>'); document.getElementById('wn').onclick = () => document.body.insertAdjacentHTML('beforeend', `<div class="kbd-m" onclick="this.remove()"><div class="card"><h3>What's new</h3>${NEW.map((t) => `<div class="cr"><span>${t}</span></div>`).join('')}</div></div>`); };
  /* ---- live bot status (order bot + public bot) in the footer, plus offline banner ---- */
  const botStatus = async () => {
    try {
      const [c, pb] = await Promise.all([get('/api/config'), get('/api/bot').catch(() => ({ available: false }))]);
      const row = (n, ok, t) => `<span class="bs"><i class="${ok ? 'ok' : 'no'}"></i>${n}: <b>${t}</b></span>`;
      const f = document.getElementById('footer'); let w = document.getElementById('botst');
      if (f && !w) { w = document.createElement('div'); w.id = 'botst'; f.appendChild(w); }
      if (w) w.innerHTML = row('Website bot', c.botLive, c.botLive ? 'Online' : 'Offline');
      let b = document.getElementById('botoff');
      if (!c.botLive && !b) document.body.insertAdjacentHTML('afterbegin', '<div id="botoff" style="background:#3a2a10;color:#ffd58a;text-align:center;padding:8px;font-size:14px">The Discord bot is offline right now. Order channels may be delayed.</div>');
      if (c.botLive && b) b.remove();
    } catch {}
  };
  botStatus(); setInterval(botStatus, 60000); addEventListener('hashchange', () => setTimeout(botStatus, 600));


  /* ---- live status page (website, Prism bot, public bot) ---- */
  const SL = { operational: ['Operational', 'ok'], delayed: ['Delayed', 'warn'], outage: ['Outage', 'bad'], unreleased: ['Not released yet', 'idle'], maintenance: ['Maintenance', 'bad'] };
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : new Date(t).toLocaleDateString(); };
  const bars = (d, k) => { const DAY = 864e5, t0 = new Date().setHours(0, 0, 0, 0); return '<div class="ub">' + Array.from({ length: 30 }, (_, n) => { const a = t0 - (29 - n) * DAY, b = a + DAY; let w = ''; d.incidents.forEach((i) => { if (i.components.includes(k) && i.at < b && (i.resolvedAt || Date.now()) > a) w = (w === 'outage' || i.level === 'outage') ? 'outage' : 'delayed'; }); return `<i class="${w}" title="${new Date(a).toLocaleDateString()}${w ? ' · ' + w : ' · no issues'}"></i>`; }).join('') + '</div>'; };
  const pill = (k) => `<span class="spill ${SL[k][1]}"><i></i>${SL[k][0]}</span>`;
  window.XR.status = async () => {
    main.innerHTML = '<div class="wrap" style="max-width:860px;padding:48px 24px 80px"><div class="eyebrow">Live</div><h1>Service status</h1><div id="stb"></div></div>';
    const draw = async () => { if (!$('#stb')) return clearInterval(tm);
      try { const d = await get('/api/status'), c = Object.values(d.components), worst = c.some((x) => x.status === 'outage') ? 'outage' : c.some((x) => x.status === 'maintenance') ? 'maintenance' : c.some((x) => x.status === 'delayed') ? 'delayed' : 'operational';
        const msg = { operational: 'All systems operational', delayed: 'Some systems are delayed', outage: 'There is an outage', maintenance: 'Maintenance in progress' }[worst];
        const act = d.incidents.filter((i) => !i.resolvedAt), past = d.incidents.filter((i) => i.resolvedAt);
        const inc = (i) => `<div class="card inc ${i.level}"><div class="trow"><b>${esc(i.title)}</b>${pill(i.level)}</div><p class="mut small" style="margin:6px 0">${esc(i.body || '')}</p>${i.updates.map((u) => `<div class="small"><b>${ago(u.at)}</b> · ${esc(u.text)}</div>`).join('')}<small class="mut">${i.components.map((x) => esc(d.components[x]?.name || x)).join(', ')} · started ${ago(i.at)}${i.resolvedAt ? ' · resolved ' + ago(i.resolvedAt) : ''}</small></div>`;
        $('#stb').innerHTML = `<div class="stbanner ${worst}"><i></i>${msg}</div>
        <div class="card" style="margin-bottom:20px">${Object.entries(d.components).map(([k, x]) => `<div class="trow"><span>${esc(x.name)}</span>${pill(x.status)}</div>${bars(d, k)}`).join('')}<small class="mut">Last 30 days</small></div>
        <h3 style="margin:26px 0 12px">Active incidents</h3>${act.map(inc).join('') || '<div class="card mut small">No active incidents.</div>'}
        <h3 style="margin:26px 0 12px">Past incidents</h3>${past.map(inc).join('') || '<div class="card mut small">Nothing to show.</div>'}
        <p class="mut small" style="margin-top:18px">Updates automatically. Last checked ${new Date().toLocaleTimeString()}.</p>`;
      } catch (e) { $('#stb').innerHTML = errBox(e.message); } };
    const tm = setInterval(draw, 8000); draw();
  };
  window.__SL = SL; window.__pill = pill; window.__ago = ago;

  /* ---- settings page (F: layout switch, accent, compact, motion, text size, sort, shortcuts, export, reset) ---- */
  const sw = (id, on) => `<label class="sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span></span></label>`;
  window.XR.settings = () => {
    const lay = LS('layout', 'top');
    main.innerHTML = `<div class="wrap" style="max-width:760px;padding:48px 24px 80px"><div class="eyebrow">Account</div><h1 style="margin-bottom:22px">Settings</h1>
    <div class="card"><h3>Navigation layout</h3><p class="small mut" style="margin:6px 0 14px">Choose where the menu lives.</p><div class="lay"><button data-l="top" class="${lay === 'top' ? 'on' : ''}">Top bar</button><button data-l="side" class="${lay === 'side' ? 'on' : ''}">Side panel</button></div></div>
    <div class="card" style="margin-top:16px"><h3>Appearance</h3>
    <div class="set-row"><div>Accent colour<small>Badges and highlights</small></div><input type="color" id="sac" value="${LS('accent', '#c7c1be')}"></div>
    <div class="set-row"><div>Text size<small>${LS('size', 100)}%</small></div><div class="xsel-w" style="width:140px"><select id="ssz"><option value="90">Small</option><option value="100">Normal</option><option value="112">Large</option><option value="125">Extra large</option></select></div></div>
    <div class="set-row"><div>Compact mode<small>Tighter spacing</small></div>${sw('scp', LS('compact', false))}</div>
    <div class="set-row"><div>Reduce motion<small>Turn off animations</small></div>${sw('smo', LS('nomotion', false))}</div></div>
    <div class="card" style="margin-top:16px"><h3>Shortcuts &amp; data</h3>
    <div class="set-row"><div>Order notifications<small>Bell and pop-ups when an order changes</small></div>${sw('sno', LS('notif', true))}</div>
    <div class="set-row"><div>Keyboard shortcuts<small>Press ? anywhere for the list</small></div>${sw('sks', LS('keys', true))}</div>
    <div class="row" style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn sm" id="sex">Export my data</button><button class="btn sm danger" id="srs">Reset all settings</button></div></div>
    ${CFG.user ? `<div class="card" style="margin-top:16px"><h3>Account</h3><div class="set-row"><div>Signed in as ${esc(CFG.user.username)}<small>Log out of your Discord account on this site</small></div><a class="btn sm danger" href="/auth/logout" id="slo">Log out</a></div></div>` : `<div class="card" style="margin-top:16px"><h3>Account</h3><div class="set-row"><div>Not logged in<small>Log in with Discord to see your orders</small></div><a class="btn pri sm" href="/auth/discord">Log in</a></div></div>`}</div>`;
    $('#ssz').value = String(LS('size', 100)); scan();
    const pr = { Purple: '#c7c1be', Blue: '#ada39f', Green: '#4ade80', Pink: '#f472b6', Orange: '#fb923c' };
    $('#sac').closest('.set-row').insertAdjacentHTML('afterend', `<div class="set-row"><div>Colour presets<small>One tap themes</small></div><div style="display:flex;gap:8px">${Object.entries(pr).map(([n, c]) => `<button class="swatch" title="${n}" data-sw="${c}" style="background:${c}"></button>`).join('')}</div></div>`);
    A('[data-sw]').forEach((b) => b.onclick = () => { SV('accent', b.dataset.sw); apply(); $('#sac').value = b.dataset.sw; toast('Theme applied'); });
    A('[data-l]').forEach((b) => b.onclick = () => { SV('layout', b.dataset.l); apply(); window.XR.settings(); });
    $('#sac').onchange = (e) => { SV('accent', e.target.value); apply(); };
    $('#ssz').onchange = (e) => { SV('size', +e.target.value); apply(); };
    $('#scp').onchange = (e) => { SV('compact', e.target.checked); apply(); }; $('#smo').onchange = (e) => { SV('nomotion', e.target.checked); apply(); }; $('#sno').onchange = (e) => SV('notif', e.target.checked); $('#sks').onchange = (e) => SV('keys', e.target.checked);
    $('#sex').onclick = () => { const d = {}; Object.keys(localStorage).filter((k) => /^ec/.test(k)).forEach((k) => d[k] = localStorage[k]); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = 'my-echo-data.json'; a.click(); };
    $('#srs').onclick = () => { if (!confirm('Reset all your settings?')) return; Object.keys(localStorage).filter((k) => /^ec6_/.test(k)).forEach((k) => localStorage.removeItem(k)); document.documentElement.style.removeProperty('--ac'); apply(); window.XR.settings(); };
  };

  /* ---- keyboard shortcuts (F: g+key navigation, ? help) ---- */
  let gk = 0; const goto = { h: '/', s: '/store', o: '/orders', p: '/profile', e: '/settings', t: '/track' };
  addEventListener('keydown', (e) => {
    if (!LS('keys', true) || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
    if (e.key === '?') { document.body.insertAdjacentHTML('beforeend', `<div class="kbd-m" onclick="this.remove()"><div class="card"><h3>Shortcuts</h3>${Object.entries({ 'g h': 'Home', 'g s': 'Store', 'g o': 'My orders', 'g p': 'Profile', 'g e': 'Settings', 'g t': 'Track', 'Ctrl K': 'Search' }).map(([k, v]) => `<div class="cr"><span>${k}</span><span class="mut">${v}</span></div>`).join('')}</div></div>`); return; }
    if (e.key === 'g') { gk = Date.now(); return; }
    if (Date.now() - gk < 900 && goto[e.key]) { location.hash = '#/' + goto[e.key].slice(1); gk = 0; }
  });

  /* ---- user menu links, visit counter, recently viewed ---- */
  const hook = () => {
    const nr = document.querySelector('.nav-r'), mo = nr?.querySelector('a[href="#/orders"]');
    if (mo && !mo.dataset.acc) { mo.dataset.acc = 1; const w = document.createElement('div'); w.className = 'acc'; mo.parentNode.insertBefore(w, mo); w.appendChild(mo); mo.insertAdjacentHTML('beforeend', ' &#9662;'); w.insertAdjacentHTML('beforeend', '<div class="accm"><a href="#/orders">My orders</a><a href="#/profile">Profile</a><a href="#/settings">Settings</a><a href="/auth/logout">Log out</a></div>'); mo.onclick = (e) => { e.preventDefault(); e.stopPropagation(); w.classList.toggle('open'); }; }
    const m = location.hash.match(/#\/store\/([^/?]+)/); if (m) { const r = LS('recent', []).filter((x) => x !== m[1]); r.unshift(m[1]); SV('recent', r.slice(0, 6)); }
  };
  if (!sessionStorage.ec6v) { sessionStorage.ec6v = 1; SV('visits', LS('visits', 0) + 1); }
  addEventListener('hashchange', () => { hook(); A('.acc.open').forEach((x) => x.classList.remove('open')); });
  document.addEventListener('click', () => A('.acc.open').forEach((x) => x.classList.remove('open')));
  /* 5 extra features: route loading bar, image lightbox, Konami confetti, scroll memory, colour presets (see settings) */
  document.body.insertAdjacentHTML('beforeend', '<div id="lbar"></div>');
  addEventListener('hashchange', () => { const b = document.getElementById('lbar'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); });
  document.addEventListener('click', (e) => { const i = e.target.closest('main img'); if (!i || i.closest('a,button') || i.classList.contains('avatar') || i.classList.contains('pf-av')) return; document.body.insertAdjacentHTML('beforeend', `<div class="kbd-m lbx" onclick="this.remove()"><img src="${i.src}" alt="" style="max-width:92vw;max-height:88vh;border-radius:14px"></div>`); });
  const KN = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']; let kp = [];
  addEventListener('keydown', (e) => { kp.push(e.key); kp = kp.slice(-10); if (kp.join() === KN.join()) { try { confetti(); } catch {} toast('You found the secret!'); } });
  const pos = {}; addEventListener('scroll', () => { pos[location.hash] = scrollY; }, { passive: true });
  addEventListener('popstate', () => { const y = pos[location.hash]; if (y) setTimeout(() => scrollTo({ top: y }), 450); });
  /* 5 more features: greeting, "/" to search, Esc closes overlays, share-link button, auto-hide navbar, click-to-copy codes */
  setTimeout(() => { if (CFG?.user && !sessionStorage.ec6g) { sessionStorage.ec6g = 1; toast('Welcome back, ' + (LS('dname', CFG.user.username))); } }, 1800);
  addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); document.getElementById('sbtn')?.click(); }
    if (e.key === 'Escape') { A('.kbd-m').forEach((x) => x.remove()); A('.xsel.open,.acc.open').forEach((x) => x.classList.remove('open')); }
  });
  document.body.insertAdjacentHTML('beforeend', '<button id="shr" class="btn sm" title="Copy link to this page" style="position:fixed;left:16px;bottom:16px;z-index:40">Share</button>');
  document.getElementById('shr').onclick = () => { navigator.clipboard?.writeText(location.href); toast('Link copied'); };
  let ly = 0; addEventListener('scroll', () => { const y = scrollY, n = document.getElementById('nav'); if (n && !document.body.classList.contains('sidenav')) n.classList.toggle('nhide', y > ly && y > 240); ly = y; }, { passive: true });
  document.addEventListener('click', (e) => { const c = e.target.closest('code'); if (c && c.textContent.length > 2) { navigator.clipboard?.writeText(c.textContent); toast('Copied'); } });

  /* ---- staff panel tools (search, filter, export, pins, notes, canned replies, checklist, auto-refresh, workload) ---- */
  const staffTools = () => {
    const sp = document.querySelector('#sp'); if (!sp || sp.dataset.t6 || !sp.querySelector('table.tbl')) return; sp.dataset.t6 = 1;
    const tbl = sp.querySelector('table.tbl'), rows = A('tr', tbl).slice(1), pins = LS('pins', []);
    rows.forEach((r) => { const ref = r.cells[0].textContent.trim(); r.dataset.ref = ref; r.dataset.st = r.cells[3].textContent.trim().toLowerCase(); const p = document.createElement('button'); p.className = 'fav' + (pins.includes(ref) ? ' on' : ''); p.innerHTML = '&#9733;'; p.title = 'Pin'; p.onclick = () => { const l = LS('pins', []), i = l.indexOf(ref); i < 0 ? l.push(ref) : l.splice(i, 1); SV('pins', l); p.classList.toggle('on'); sort(); }; r.cells[0].appendChild(p); });
    const sts = ['all', ...new Set(rows.map((r) => r.dataset.st))], by = {}; rows.forEach((r) => by[r.cells[2].textContent.trim()] = (by[r.cells[2].textContent.trim()] || 0) + 1);
    const bar = document.createElement('div'); bar.innerHTML = `<div class="srow"><input class="input" id="sq" placeholder="Search orders, customers, services"><div class="chips">${sts.map((s, i) => `<button class="chip ${i ? '' : 'on'}" data-f="${s}">${s}</button>`).join('')}</div><button class="btn sm" id="sce">Export CSV</button><label class="small mut"><input type="checkbox" id="sar"> Auto-refresh</label><span class="mut small" id="scn"></span></div>
    <div class="stool"><div class="card"><h3>Workload</h3>${Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `<div class="cr"><span>${esc(k)}</span><b>${v}</b></div>`).join('') || '<p class="mut small">No data.</p>'}</div>
    <div class="card"><h3>Canned replies</h3><div id="scr"></div></div>
    <div class="card"><h3>Private notes</h3><textarea class="input" id="snt" placeholder="Saved only in this browser"></textarea></div>
    <div class="card"><h3>Daily checklist</h3><div id="sck"></div></div></div>`;
    tbl.parentNode.insertBefore(bar, tbl.parentNode.firstChild);
    const sort = () => { const p = LS('pins', []); rows.sort((a, b) => p.includes(b.dataset.ref) - p.includes(a.dataset.ref)).forEach((r) => tbl.appendChild(r)); };
    let f = 'all'; const filt = () => { const q = $('#sq').value.toLowerCase(); let n = 0; rows.forEach((r) => { const ok = (f === 'all' || r.dataset.st === f) && r.textContent.toLowerCase().includes(q); r.style.display = ok ? '' : 'none'; n += ok; }); $('#scn').textContent = n + ' shown'; };
    $('#sq').oninput = filt; A('[data-f]').forEach((b) => b.onclick = () => { f = b.dataset.f; A('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); filt(); });
    $('#sce').onclick = () => { const out = ['Reference,Service,Customer,Status,Progress,Placed', ...rows.filter((r) => r.style.display !== 'none').map((r) => A('td', r).map((c) => '"' + c.textContent.replace(/★/g, '').trim().replace(/"/g, '""') + '"').join(','))]; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.join('\n')], { type: 'text/csv' })); a.download = 'orders.csv'; a.click(); };
    let ar; $('#sar').onchange = (e) => { clearInterval(ar); if (e.target.checked) ar = setInterval(() => { if (location.hash === '#/staff') { delete sp.dataset.t6; window.staffPanel?.(); } else clearInterval(ar); }, 30000); };
    const CR = ['Thanks for your order! A team member will start on it shortly.', 'Could you send reference images or examples of what you like?', 'Your order is in progress. I will update you soon.', 'All done! Please review and let us know about any changes.'];
    $('#scr').innerHTML = CR.map((t, i) => `<div class="cr"><span class="small">${esc(t.slice(0, 44))}…</span><button class="btn sm mini" data-cr="${i}">Copy</button></div>`).join('');
    A('[data-cr]').forEach((b) => b.onclick = () => { navigator.clipboard?.writeText(CR[b.dataset.cr]); toast('Copied'); });
    $('#snt').value = LS('notes', ''); $('#snt').oninput = (e) => SV('notes', e.target.value);
    const CK = ['Check new orders', 'Reply to open tickets', 'Update progress bars', 'Review transcripts'], ck = LS('ck', {});
    $('#sck').innerHTML = CK.map((t, i) => `<label class="cr"><span>${t}</span><input type="checkbox" data-ck="${i}" ${ck[i] ? 'checked' : ''}></label>`).join('');
    A('[data-ck]').forEach((c) => c.onchange = () => { ck[c.dataset.ck] = c.checked; SV('ck', ck); });
    sort(); filt();
  };

  /* ---- feel-better: count-up numbers + page title per route ---- */
  const countUp = () => A('.pf-stat b,.kpi b').forEach((el) => { if (el.dataset.cu || !/^\d+$/.test(el.textContent.trim())) return; el.dataset.cu = 1; const to = +el.textContent, t0 = performance.now(); const st = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
  const titles = { store: 'Store', how: 'How It Works', rules: 'Rules', showcase: 'Showcase', orders: 'My orders', profile: 'Profile', settings: 'Settings', staff: 'Staff panel', owner: 'Owner panel', track: 'Track order' };
  const setTitle = () => { const k = location.hash.split('/')[1]?.split('?')[0]; document.title = (titles[k] ? titles[k] + ' · ' : '') + 'Prism'; const m = document.getElementById('main'); if (m) { m.classList.remove('pgin'); void m.offsetWidth; m.classList.add('pgin'); } };
  addEventListener('hashchange', setTitle); setTitle();
  /* ---- 10 more feel-better features ---- */
  // 1+2 cursor spotlight and 3D tilt on cards
  document.addEventListener('mousemove', (e) => { const c = e.target.closest?.('a.card'); if (!c || LS('nomotion', false)) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%'); c.style.setProperty('--ry', (x - .5) * 6 + 'deg'); c.style.setProperty('--rx', (.5 - y) * 6 + 'deg'); });
  document.addEventListener('mouseout', (e) => { const c = e.target.closest?.('a.card'); if (c) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); } });
  // 6 tab title when you switch away
  let T0 = document.title; document.addEventListener('visibilitychange', () => { if (document.hidden) { T0 = document.title; document.title = 'Come back! · Prism'; } else document.title = T0; });
  // 7 order form draft autosave
  const dk = (el) => 'draft:' + location.hash.split('?')[0] + ':' + el.id, fields = () => A('main input:not([type=password]):not([type=file]):not([type=checkbox]):not([type=radio]),main textarea').filter((x) => x.id && !/^(sq|sbtn|promo)$/.test(x.id));
  document.addEventListener('input', (e) => { if (location.hash.startsWith('#/order/') && e.target.id) SV(dk(e.target), e.target.value); });
  const drafts = () => { if (!location.hash.startsWith('#/order/')) return; if (document.querySelector('.done-box .ref')) { Object.keys(localStorage).filter((k) => k.startsWith('ec6_draft:')).forEach((k) => localStorage.removeItem(k)); return; } fields().forEach((f) => { if (f.dataset.dr) return; f.dataset.dr = 1; const v = LS(dk(f), ''); if (v && !f.value) { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); } }); };
  // 8 textarea auto-grow + character counter
  const areas = () => A('main textarea:not([data-ag])').forEach((t) => { t.dataset.ag = 1; const grow = () => { t.style.height = 'auto'; t.style.height = Math.min(500, t.scrollHeight + 2) + 'px'; if (t.maxLength > 0) { let c = t.nextElementSibling; if (!c || !c.classList.contains('cc')) { c = document.createElement('div'); c.className = 'cc'; t.after(c); } c.textContent = t.value.length + ' / ' + t.maxLength; } }; t.addEventListener('input', grow); grow(); });
  // 9 footer local clock
  const clock = () => { const f = document.getElementById('footer'); if (!f) return; let c = f.querySelector('.clk'); if (!c) { c = document.createElement('div'); c.className = 'clk mut small'; c.style.cssText = 'text-align:center;padding:10px 0'; f.appendChild(c); } const t = 'Your local time: ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); if (c.textContent !== t) c.textContent = t; };
  setInterval(clock, 30000);
  // 10 safe external links
  const ext = () => A('a[target=_blank]:not([rel])').forEach((a) => a.rel = 'noopener noreferrer');
  let busy = 0; new MutationObserver(() => { if (busy) return; busy = 1; setTimeout(() => { try { bell(); whatsNew(); drafts(); areas(); clock(); ext(); countUp(); scan(); hook(); staffTools(); } catch (e) { console.warn(e); } busy = 0; }, 200); }).observe(document.body, { childList: true, subtree: true });
  scan(); hook();
})();
