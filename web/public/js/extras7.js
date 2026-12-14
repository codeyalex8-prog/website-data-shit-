// Prism extras7: site-wide incident banner, live footer status, cursor sparks, magnetic buttons, rainbow easter egg.
(() => {
  const LS = (k, d) => { try { const v = localStorage.getItem('ec6_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
  const SV = (k, v) => { try { localStorage.setItem('ec6_' + k, JSON.stringify(v)); } catch {} };
  const ESC = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 1 + 2: one poll drives the incident banner AND the footer status */
  const poll = async () => {
    try {
      const d = await (await fetch('/api/status')).json(), C = Object.values(d.components);
      const worst = C.some((x) => x.status === 'outage') ? 'outage' : C.some((x) => x.status === 'delayed') ? 'delayed' : 'operational';
      if (window.__pw && window.__pw !== worst) toast(worst === 'operational' ? 'Status update: all systems are back to normal' : worst === 'outage' ? 'Status update: there is an outage' : 'Status update: minor issues reported'); window.__pw = worst;
      document.title = (worst === 'operational' ? '' : worst === 'outage' ? '\uD83D\uDD34 ' : '\uD83D\uDFE1 ') + document.title.replace(/^(\uD83D\uDD34|\uD83D\uDFE1) /, '');
      const f = document.getElementById('footer'); let w = document.getElementById('botst');
      if (f && !w) { w = document.createElement('div'); w.id = 'botst'; f.appendChild(w); }
      if (w) w.innerHTML = `<a class="bs" href="#/status" style="color:inherit"><i class="${worst === 'operational' ? 'ok' : worst === 'delayed' ? 'warn' : 'no'}"></i>${{ operational: 'All systems operational', delayed: 'Minor issues', outage: 'Outage' }[worst]}</a>` + Object.values(d.components).map((x) => `<span class="bs"><i class="${x.status === 'operational' ? 'ok' : x.status === 'delayed' ? 'warn' : (x.status === 'outage' || x.status === 'maintenance') ? 'no' : ''}"></i>${ESC(x.name)}</span>`).join('');
      const inc = d.incidents.filter((i) => !i.resolvedAt).sort((a, b) => (b.level === 'outage') - (a.level === 'outage'))[0];
      let bn = document.getElementById('incbn');
      if (!inc || sessionStorage['inc' + inc.id] || /^#\/status/.test(location.hash)) { bn?.remove(); return; }
      if (!bn) { bn = document.createElement('div'); bn.id = 'incbn'; document.body.insertAdjacentElement('afterbegin', bn); }
      bn.className = inc.level; bn.innerHTML = `<span><b>${inc.level === 'outage' ? 'Outage' : 'Minor issue'}:</b> ${ESC(inc.title)}</span><a href="#/status">Details</a><button aria-label="Dismiss">&times;</button>`;
      bn.querySelector('button').onclick = () => { sessionStorage['inc' + inc.id] = 1; bn.remove(); };
    } catch {}
  };
  poll(); setInterval(poll, 30000); addEventListener('hashchange', () => setTimeout(poll, 300));

  /* 3: cursor sparks (toggle in Settings) */
  const cv = document.createElement('canvas'); cv.id = 'sparks'; document.body.appendChild(cv); const cx = cv.getContext('2d'); let P = [], run = false;
  const rs = () => { cv.width = innerWidth; cv.height = innerHeight; }; rs(); addEventListener('resize', rs);
  const tick = () => { cx.clearRect(0, 0, cv.width, cv.height); P = P.filter((p) => p.l > 0); for (const p of P) { p.x += p.vx; p.y += p.vy; p.l -= 0.025; cx.globalAlpha = Math.max(0, p.l); cx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim() || '#c7c1be'; cx.beginPath(); cx.arc(p.x, p.y, 2.2 * p.l + .4, 0, 7); cx.fill(); } if (P.length) requestAnimationFrame(tick); else run = false; };
  addEventListener('mousemove', (e) => { if (!LS('sparks', true) || LS('nomotion', false) || matchMedia('(pointer:coarse)').matches) return; for (let i = 0; i < 2; i++) P.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6 + .3, l: 1 }); if (P.length > 90) P.splice(0, P.length - 90); if (!run) { run = true; requestAnimationFrame(tick); } });

  /* 4: magnetic primary buttons */
  document.addEventListener('mousemove', (e) => { if (LS('nomotion', false)) return; const b = e.target.closest?.('.btn.pri'); document.querySelectorAll('.btn.pri.mag').forEach((x) => { if (x !== b) { x.style.transform = ''; x.classList.remove('mag'); } }); if (!b || b.closest('.nav-r') && document.body.classList.contains('sidenav')) return; const r = b.getBoundingClientRect(); b.classList.add('mag'); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .12}px,${(e.clientY - r.top - r.height / 2) * .22}px)`; });

  /* 5: rainbow easter egg (up up down down left right left right b a) */
  const K = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']; let ki = 0;
  addEventListener('keydown', (e) => { ki = e.key === K[ki] ? ki + 1 : (e.key === K[0] ? 1 : 0); if (ki === K.length) { ki = 0; document.body.classList.toggle('rainbow'); toast(document.body.classList.contains('rainbow') ? 'Rainbow mode on' : 'Rainbow mode off'); } });


  /* 6: welcome-back toast once per session */
  setTimeout(() => { try { if (typeof CFG !== 'undefined' && CFG?.user && !sessionStorage.ec_wb) { sessionStorage.ec_wb = 1; toast('Welcome back, ' + (LS('dname', CFG.user.username))); } } catch {} }, 2800);
  /* 7: friendly tab title when you switch away */
  let _t = document.title; document.addEventListener('visibilitychange', () => { if (document.hidden) { _t = document.title; document.title = 'Come back! \uD83D\uDC4B Prism'; } else document.title = _t; });
  /* 8: Ctrl+Shift+S flips between top bar and side panel */
  addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); const side = !document.body.classList.contains('sidenav'); SV('layout', side ? 'side' : 'top'); document.body.classList.toggle('sidenav', side); toast(side ? 'Side panel' : 'Top bar'); } });


  /* 9: click bursts */
  addEventListener('click', (e) => { if (!LS('sparks', true) || LS('nomotion', false)) return; for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3; P.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1 }); } if (!run) { run = true; requestAnimationFrame(tick); } });
  /* 10: daily visit streak */
  setTimeout(() => { try { const d = new Date().toDateString(), st = LS('streak', { last: '', n: 0 }); if (st.last !== d) { const y = new Date(Date.now() - 864e5).toDateString(); st.n = st.last === y ? st.n + 1 : 1; st.last = d; SV('streak', st); if (st.n > 1) toast('\uD83D\uDD25 ' + st.n + '-day visit streak'); } } catch {} }, 5200);
  /* 11-13: keyboard: n = notifications, Shift+O = panel, double-click logo = light/dark */
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey) return; if (e.key === 'n') document.getElementById('bell')?.click(); if (e.key === 'O') (document.querySelector('.nav-r a[href="#/owner"]') || document.querySelector('.nav-r a[href="#/staff"]'))?.click(); });
  document.addEventListener('dblclick', (e) => { if (e.target.closest('.nav .brand')) document.getElementById('thm')?.click(); });


  /* 14: nav auto-fit: if the top bar cannot fit, switch to the side panel by itself (and back when there is room) */
  const fit = () => { if (LS('layout', 'top') !== 'top') return; const b = document.body;
    if (b.classList.contains('sidenav')) { if (b.dataset.auto && innerWidth > +b.dataset.auto + 60) { b.classList.remove('sidenav'); delete b.dataset.auto; setTimeout(fit, 80); } return; }
    const nr = document.querySelector('.nav-r'), nv = document.getElementById('nav'); if (!nr || !nv || innerWidth <= 900) return;
    if (nr.getBoundingClientRect().right > innerWidth - 6 || nv.scrollWidth > nv.clientWidth + 2) { b.classList.add('sidenav'); b.dataset.auto = innerWidth; } };
  setInterval(fit, 700); addEventListener('resize', () => setTimeout(fit, 100)); setTimeout(fit, 400);
  /* 15: real visit counter (profile showed 0) */
  try { if (!sessionStorage.ec_vc) { sessionStorage.ec_vc = 1; SV('visits', LS('visits', 0) + 1); } } catch {}
  /* 16: achievements card on the profile */
  const _p = window.XR?.profile; if (_p) window.XR.profile = async function () { await _p.apply(this, arguments);
    const w = document.querySelector('main .wrap'), st = [...document.querySelectorAll('.pf-stat b')].map((x) => +x.textContent || 0); if (!w || w.querySelector('#ach')) return;
    let fav = 0; try { fav = JSON.parse(localStorage.ec_fav || '[]').length; } catch {}
    const A = [['\uD83C\uDF31', 'First visit', true], ['\uD83D\uDD25', '3-day streak', LS('streak', { n: 0 }).n >= 3], ['\uD83D\uDC40', '10 visits', LS('visits', 0) >= 10], ['\u2B50', 'Saved a service', fav > 0], ['\uD83D\uDED2', 'First order', st[0] >= 1], ['\u2705', 'Completed order', st[1] >= 1]];
    w.insertAdjacentHTML('beforeend', `<div class="card" id="ach" style="margin-top:16px"><h3>Achievements <small class="mut">${A.filter((a) => a[2]).length}/${A.length}</small></h3><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">${A.map((a) => `<span class="chip" style="cursor:default;padding:6px 12px;${a[2] ? '' : 'opacity:.35;filter:grayscale(1)'}">${a[0]} ${a[1]}</span>`).join('')}</div></div>`); };
  /* 17: copy status summary button */
  const _st = window.XR?.status; if (_st) window.XR.status = async function () { await _st.apply(this, arguments); const h = document.querySelector('main h1'); if (!h || document.getElementById('stcp')) return;
    h.insertAdjacentHTML('afterend', '<button class="btn sm" id="stcp" style="margin-top:10px">Copy status summary</button>');
    document.getElementById('stcp').onclick = async () => { try { const d = await (await fetch('/api/status')).json(); const t = 'Prism status\n' + Object.values(d.components).map((x) => `${x.name}: ${x.status}`).join('\n'); await navigator.clipboard.writeText(t); toast('Status copied'); } catch { toast('Could not copy'); } }; };
  /* 18-19: p = profile, type "echo" for a surprise */
  let tb = ''; addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.key.length !== 1) return; if (e.key === 'p') location.hash = '#/profile'; tb = (tb + e.key.toLowerCase()).slice(-4); if (tb === 'echo') { tb = ''; toast('Prism. Designed without limits.'); for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 6; P.push({ x: innerWidth / 2, y: innerHeight / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.4 }); } if (!run) { run = true; requestAnimationFrame(tick); } } });


  /* FIX: dropdown lists were clipped by their card. Float them (fixed position), flip upward near the bottom, close on scroll */
  document.addEventListener('click', (e) => { const b = e.target.closest?.('.xsel-b'); if (!b) return; setTimeout(() => { const w = b.closest('.xsel'), l = w?.querySelector('.xsel-l'); if (!l || !w.classList.contains('open')) return;
    const r = b.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12; l.style.position = 'fixed'; l.style.left = r.left + 'px'; l.style.width = r.width + 'px'; l.style.right = 'auto';
    if (below < 200 && above > below) { l.style.top = 'auto'; l.style.bottom = innerHeight - r.top + 8 + 'px'; l.style.maxHeight = Math.min(300, above) + 'px'; } else { l.style.bottom = 'auto'; l.style.top = r.bottom + 8 + 'px'; l.style.maxHeight = Math.min(300, below) + 'px'; } }, 0); }, true);
  const closeX = () => document.querySelectorAll('.xsel.open').forEach((x) => x.classList.remove('open'));
  addEventListener('scroll', (e) => { if (!e.target.closest?.('.xsel-l')) closeX(); }, true); addEventListener('resize', closeX);
  /* 20: keyboard + type-ahead in dropdowns */
  document.addEventListener('keydown', (e) => { const w = document.querySelector('.xsel.open'); if (!w) return; const os = [...w.querySelectorAll('.xsel-o')]; if (!os.length) return; let i = os.findIndex((o) => o.classList.contains('hl')); if (i < 0) i = os.findIndex((o) => o.classList.contains('sel'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + os.length) % os.length; } else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); os[i].click(); return; } else if (e.key.length === 1 && /\w/.test(e.key)) { const j = os.findIndex((o, n) => n > i && o.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); if (j < 0) return; i = j; } else return;
    os.forEach((o) => o.classList.remove('hl')); os[i].classList.add('hl'); os[i].scrollIntoView({ block: 'nearest' }); }, true);
  /* 21: click any Discord ID to copy it */
  document.addEventListener('click', (e) => { const t = e.target.closest?.('small,code'); if (!t) return; const m = t.textContent.match(/\b\d{17,20}\b/); if (m) { navigator.clipboard?.writeText(m[0]).then(() => toast('ID copied')).catch(() => {}); } });
  /* 22: latency + load time in the footer */
  const lat = async () => { try { const t = performance.now(); await fetch('/api/health', { cache: 'no-store' }); const ms = Math.round(performance.now() - t); let w = document.getElementById('lat'); const f = document.getElementById('footer'); if (f && !w) { w = document.createElement('div'); w.id = 'lat'; w.style.cssText = 'text-align:center;color:var(--dim);font-size:12px;padding-bottom:10px'; f.appendChild(w); } if (w) w.textContent = `Ping to site ${ms}ms · loaded in ${Math.round(performance.timing?.domContentLoadedEventEnd - performance.timing?.navigationStart) || '-'}ms`; } catch {} };
  setTimeout(lat, 2500); setInterval(lat, 60000);
  /* 23: Ctrl+Shift+L copies the page link; 24: toast when the connection comes back */
  addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); navigator.clipboard?.writeText(location.href).then(() => toast('Page link copied')); } });
  addEventListener('online', () => toast('You are back online'));


  /* 25: Alt+1..9 jumps between owner panel tabs */
  addEventListener('keydown', (e) => { if (!e.altKey || !/^[1-9]$/.test(e.key)) return; const b = document.querySelectorAll('#onav button')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } });
  /* 26: page name in the tab title */
  const NM = { store: 'Store', how: 'How it works', rules: 'Rules', showcase: 'Showcase', estimate: 'Estimate', bot: 'Public bot', status: 'Status', owner: 'Owner panel', staff: 'Staff panel', profile: 'Profile', settings: 'Settings', orders: 'My orders', track: 'Track order', discord: 'Discord' };
  const ttl = () => { const k = (location.hash.slice(2).split(/[/?]/)[0] || ''); const base = NM[k] ? NM[k] + ' · Prism' : 'Prism'; document.title = document.title.replace(/^((\uD83D\uDD34|\uD83D\uDFE1) )?.*$/, (m, p) => (p || '') + base); }; addEventListener('hashchange', () => setTimeout(ttl, 50)); setTimeout(ttl, 600);
  /* 27: F = focus mode (hides nav + footer for a clean view) */
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey || e.key !== 'f') return; const on = document.body.classList.toggle('focusmode'); toast(on ? 'Focus mode on. Press F to exit' : 'Focus mode off'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) P = []; });

  /* background style (Aurora / Plain / Grid) */
  const bg = () => { document.body.classList.remove('bg-plain', 'bg-grid'); const v = LS('bgs', 'aurora'); if (v !== 'aurora') document.body.classList.add('bg-' + v); }; bg();
  /* settings toggle for sparks */
  const _s = window.XR?.settings; if (_s) window.XR.settings = function () { _s.apply(this, arguments); const row = document.getElementById('smo')?.closest('.set-row'); if (row) { row.insertAdjacentHTML('afterend', `<div class="set-row"><div>Cursor sparks<small>Little trail that follows your mouse</small></div><label class="sw"><input type="checkbox" id="ssp" ${LS('sparks', true) ? 'checked' : ''}><span></span></label></div>`); document.getElementById('ssp').onchange = (e) => SV('sparks', e.target.checked); row.insertAdjacentHTML('afterend', `<div class="set-row"><div>Background<small>Pick the page backdrop</small></div><div class="lay" style="min-width:250px">${['aurora', 'plain', 'grid'].map((v) => `<button data-bg="${v}" class="${LS('bgs', 'aurora') === v ? 'on' : ''}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>`); document.querySelectorAll('[data-bg]').forEach((b) => b.onclick = () => { SV('bgs', b.dataset.bg); bg(); document.querySelectorAll('[data-bg]').forEach((x) => x.classList.toggle('on', x === b)); }); } };
})();

/* service artwork: fills the empty placeholder boxes with a generated illustration per service */
(() => {
  const H = (t) => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const ESC = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (n, c) => {
    n = n.toLowerCase();
    if (/logo|brand|icon|avatar|pfp/.test(n)) return `<polygon points="0,-34 30,-17 30,17 0,34 -30,17 -30,-17" fill="none" stroke="${c}" stroke-width="5"/><text y="14" text-anchor="middle" font-size="40" font-weight="800" fill="${c}" font-family="system-ui">E</text>`;
    if (/banner|header|cover/.test(n)) return `<rect x="-60" y="-24" width="120" height="48" rx="8" fill="none" stroke="${c}" stroke-width="5"/><rect x="-46" y="-10" width="50" height="7" rx="3" fill="${c}"/><rect x="-46" y="4" width="80" height="7" rx="3" fill="${c}" opacity=".6"/>`;
    if (/thumb|video|youtube/.test(n)) return `<rect x="-52" y="-30" width="104" height="60" rx="8" fill="none" stroke="${c}" stroke-width="5"/><polygon points="-10,-14 -10,14 16,0" fill="${c}"/>`;
    if (/uniform|outfit|shirt|cloth|jacket|vest|pants|hoodie|merch/.test(n)) return `<path d="M-22,-32 L-46,-18 L-36,0 L-26,-6 L-26,32 L26,32 L26,-6 L36,0 L46,-18 L22,-32 Q0,-20 -22,-32Z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`;
    if (/livery|vehicle|car|fleet|truck|suv|police|ems|fire/.test(n)) return `<path d="M-52,10 L-44,-8 Q-40,-18 -28,-18 L22,-18 Q32,-18 38,-8 L52,2 L52,16 L-52,16Z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><circle cx="-28" cy="18" r="9" fill="#0b0b0d" stroke="${c}" stroke-width="5"/><circle cx="30" cy="18" r="9" fill="#0b0b0d" stroke="${c}" stroke-width="5"/>`;
    if (/bot|discord|ticket|mod|command|system/.test(n)) return `<line x1="0" y1="-38" x2="0" y2="-26" stroke="${c}" stroke-width="5"/><circle cx="0" cy="-40" r="5" fill="${c}"/><rect x="-36" y="-26" width="72" height="52" rx="14" fill="none" stroke="${c}" stroke-width="5"/><circle cx="-14" cy="-3" r="6" fill="${c}"/><circle cx="14" cy="-3" r="6" fill="${c}"/><rect x="-14" y="12" width="28" height="5" rx="2.5" fill="${c}" opacity=".7"/>`;
    return `<path d="M0,-34 L9,-9 L34,0 L9,9 L0,34 L-9,9 L-34,0 L-9,-9Z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`;
  };
  const art = (name) => { const h = H(name), c = `hsl(${h} 85% 72%)`, a = `hsl(${h} 70% 45%)`, b = `hsl(${(h + 60) % 360} 70% 40%)`;
    return `<svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block;border-radius:inherit" role="img" aria-label="${ESC(name)}"><defs><linearGradient id="g${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}" stop-opacity=".55"/><stop offset="1" stop-color="${b}" stop-opacity=".25"/></linearGradient><radialGradient id="r${h}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
    <rect width="800" height="260" fill="#0d0d10"/><rect width="800" height="260" fill="url(#g${h})"/><circle cx="640" cy="40" r="150" fill="url(#r${h})"/><circle cx="110" cy="230" r="120" fill="url(#r${h})"/>
    <g stroke="${c}" stroke-opacity=".12" stroke-width="1">${Array.from({ length: 14 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60 - 120}" y2="260"/>`).join('')}</g>
    <g transform="translate(400 108)" style="animation:flt 4s ease-in-out infinite">${icon(name, c)}</g>
    <text x="400" y="190" text-anchor="middle" font-family="system-ui,sans-serif" font-size="26" font-weight="700" fill="#fff">${ESC(name)}</text>
    <text x="400" y="218" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" letter-spacing="4" fill="${c}" opacity=".85">PRISM</text></svg>`; };
  const fill = () => document.querySelectorAll('.ph:not([data-art])').forEach((el) => { const t = el.textContent.trim(); const m = t.match(/^Prism · (.+)$/); const nm = m ? m[1] : /bot preview/i.test(t) ? 'Discord Bot' : ''; if (!nm) return; el.dataset.art = 1; el.style.cssText += ';overflow:hidden;border-style:solid;padding:0'; el.innerHTML = art(nm); });
  new MutationObserver(fill).observe(document.getElementById('main') || document.body, { childList: true, subtree: true }); fill();
})();
