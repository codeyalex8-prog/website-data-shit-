// Batch 2: 20 more website features.
const L2 = { g: (k, d) => { try { return JSON.parse(localStorage[k]); } catch { return d; } }, s: (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} } };
const H = document.documentElement;

/* 1 route loading bar */
document.body.insertAdjacentHTML('afterbegin', '<div id="rbar"></div>');
addEventListener('hashchange', () => { const b = $('#rbar'); b.style.width = '70%'; setTimeout(() => { b.style.width = '100%'; setTimeout(() => (b.style.width = '0'), 350); }, 350); });
/* 2 offline banner */
const off = (on) => { $('#off')?.remove(); if (on) document.body.insertAdjacentHTML('afterbegin', '<div id="off">You are offline. Some things may not work.</div>'); };
addEventListener('offline', () => off(true)); addEventListener('online', () => { off(false); toast('Back online'); }); if (!navigator.onLine) off(true);
/* 3 reduce motion + 4 text size (settings kept in footer) */
const prefs = () => { H.classList.toggle('nomo', !!L2.g('ec_nomo', false)); H.classList.toggle('big', !!L2.g('ec_big', false)); }; prefs();
/* 5 PWA install */
let dip = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); dip = e; $('#pwa')?.removeAttribute('hidden'); });
document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="/manifest.json"><meta name="theme-color" content="#0a0a0b">');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
/* 6 SEO: Open Graph + JSON-LD */
document.head.insertAdjacentHTML('beforeend', `<meta property="og:title" content="Prism"><meta property="og:description" content="Web development, Discord bots and Discord server development."><meta property="og:image" content="/assets/banner.png"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Prism', logo: location.origin + '/assets/logo.png' })}</script>`);

/* footer extras: 7 team clock, 3/4 toggles, 5 install, 8 tip refresh (wrap renderChrome) */
const _rc2 = renderChrome;
renderChrome = function () {
  _rc2(); const f = $('.footer .copy'); if (!f || $('#clk')) return;
  f.insertAdjacentHTML('beforebegin', `<div class="fnav" style="margin-top:28px;flex-wrap:wrap"><span class="small" id="clk"></span><button class="btn sm" id="pm">Reduce motion: ${L2.g('ec_nomo', false) ? 'on' : 'off'}</button><button class="btn sm" id="pb">Larger text: ${L2.g('ec_big', false) ? 'on' : 'off'}</button><button class="btn sm" id="pwa" hidden>Install app</button><a class="btn sm" href="#/about">About</a></div>`);
  $('#pm').onclick = () => { L2.s('ec_nomo', !L2.g('ec_nomo', false)); prefs(); $('#pm').textContent = 'Reduce motion: ' + (L2.g('ec_nomo', false) ? 'on' : 'off'); };
  $('#pb').onclick = () => { L2.s('ec_big', !L2.g('ec_big', false)); prefs(); $('#pb').textContent = 'Larger text: ' + (L2.g('ec_big', false) ? 'on' : 'off'); };
  $('#pwa').onclick = () => dip?.prompt(); if (dip) $('#pwa').hidden = false;
  const tick = () => { const e = $('#clk'); if (e) e.textContent = 'Your time ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · UK time ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' }); }; tick(); setInterval(tick, 20000);
  /* 9 saved-count badge */
  const sv = L2.g('ec_fav', []).length; const sb = $('.nav-r'); if (sb && sv && !$('#svb')) $('a.btn.pri.sm', sb)?.insertAdjacentHTML('beforebegin', `<a class="btn sm hide-m" id="svb" href="#/store?c=saved">&#9733; ${sv}</a>`);
};

/* 10 About page + 11 animated timeline */
XR.about = () => { main.innerHTML = `<div class="wrap" style="max-width:820px"><div class="page-h"><div class="eyebrow">About</div><h1>About Prism</h1><p class="lead">A development studio for websites, Discord bots and Discord servers.</p></div><div style="padding:30px 0 72px"><div class="badges"><span>Private order channels</span><span>Live tracking</span><span>Revisions included</span><span>Transcripts saved</span></div><div class="tl reveal">${[['You order', 'Pick a service and send your brief.'], ['We claim it', 'A handler is assigned and you get a DM.'], ['We build it', 'Progress updates live on your order page.'], ['You review', 'Request changes before anything is final.'], ['Delivered', 'Finished files arrive on the site and in your DMs.']].map((x) => `<div><h3>${x[0]}</h3><p class="mut small">${x[1]}</p></div>`).join('')}</div><div class="row"><a class="btn pri" href="#/store">Start an order</a><a class="btn" href="#/status">Live status</a></div></div></div>`; };

/* 12 image blur-up fade in */
new MutationObserver(() => document.querySelectorAll('main img:not(.fade):not(.avatar)').forEach((i) => { if (i.complete) return; i.classList.add('fade'); i.onload = () => i.classList.add('ld'); })).observe(main, { childList: true, subtree: true });
/* 13 click-to-copy code */
document.addEventListener('click', (e) => { const c = e.target.closest('code'); if (c) { navigator.clipboard?.writeText(c.textContent); toast('Copied'); } });
/* 14 copy order reference */
new MutationObserver(() => { const r = $('.done-box .ref'); if (r && !r.dataset.cp) { r.dataset.cp = 1; r.style.cursor = 'copy'; r.title = 'Click to copy'; r.onclick = () => { navigator.clipboard?.writeText(r.textContent); toast('Reference copied'); }; } }).observe(main, { childList: true, subtree: true });
/* 15 konami easter egg */
let kk = []; const KO = 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a'; addEventListener('keydown', (e) => { kk.push(e.key); kk = kk.slice(-10); if (kk.join() === KO) { H.classList.add('rainbow'); toast('You found the secret!'); setTimeout(() => H.classList.remove('rainbow'), 6500); } });
/* 16 tip of the day */
const TIPS = ['Press Ctrl+K to search everything.', 'Star a service to save it for later.', 'Detailed briefs lead to better first drafts.', 'Press ? to see keyboard shortcuts.', 'Track your order any time from the Track page.', 'Try the price estimator before you order.'];
setTimeout(() => { if (sessionStorage.ec_tip || matchMedia('(max-width:900px)').matches) return; sessionStorage.ec_tip = 1; document.body.insertAdjacentHTML('beforeend', `<div class="tip"><button aria-label="Close">&times;</button><b>Tip</b>${TIPS[Math.floor(Math.random() * TIPS.length)]}</div>`); $('.tip button').onclick = () => $('.tip').remove(); setTimeout(() => $('.tip')?.remove(), 9000); }, 6000);
/* 17 floating order pill on home */
addEventListener('scroll', () => { const home = !location.hash || location.hash === '#/'; let f = $('#fab'); if (!f && home) { document.body.insertAdjacentHTML('beforeend', '<a id="fab" class="btn pri pill-fab" href="#/store">Order now</a>'); f = $('#fab'); } if (f) { if (!home) return f.remove(); f.classList.toggle('show', scrollY > 900); } }, { passive: true });

/* 18 sticky mobile CTA on service pages, 19 queue wait estimate (wrap service) */
const _svc2 = service;
service = async function (id) { await _svc2(id); $('#mcta')?.remove(); const s = SVC?.services.find((x) => x.id === id); if (s && s.status !== 'closed') document.body.insertAdjacentHTML('beforeend', `<div id="mcta"><a class="btn pri" style="width:100%" href="#/order/${esc(id)}">Order ${esc(s.name)}</a></div>`);
  document.title = (s ? s.name + ' · ' : '') + 'Prism'; };
addEventListener('hashchange', () => { if (!/#\/store\/./.test(location.hash)) $('#mcta')?.remove(); if (!/#\/store\/|#\/$|^$/.test(location.hash) && !location.hash.startsWith('#/store')) document.title = 'Prism'; });

/* 20 compare services (store) + surprise me + queue wait */
const cmp = new Set();
const cmpUI = () => { $('#cmpbar')?.remove(); if (!cmp.size) return; document.body.insertAdjacentHTML('beforeend', `<div id="cmpbar"><span class="small">${cmp.size} selected (max 3)</span><button class="btn sm pri" id="cgo" ${cmp.size < 2 ? 'disabled' : ''}>Compare</button><button class="btn sm" id="cx">Clear</button></div>`); $('#cx').onclick = () => { cmp.clear(); cmpUI(); document.querySelectorAll('.cmpb').forEach((b) => b.classList.remove('on')); };
  $('#cgo').onclick = () => { const l = SVC.services.filter((s) => cmp.has(s.id)); const row = (k, f) => `<tr><th>${k}</th>${l.map((s) => `<td>${f(s)}</td>`).join('')}</tr>`; document.body.insertAdjacentHTML('beforeend', `<div class="modal" onclick="if(event.target===this)this.remove()"><div class="box wide"><h3 style="margin-bottom:14px">Compare services</h3><table class="cmpt"><tr><th></th>${l.map((s) => `<th style="color:var(--tx)">${esc(s.name)}</th>`).join('')}</tr>${row('Price', price)}${row('Status', (s) => badge(s.status))}${row('Turnaround', (s) => esc(s.turnaround))}${row('Included', (s) => s.included.map(esc).join('<br>'))}${row('Needs', (s) => s.requirements.map(esc).join('<br>'))}${row('', (s) => `<a class="btn sm pri" href="#/store/${esc(s.id)}" onclick="document.querySelector('.modal').remove()">View</a>`)}</table></div></div>`); }; };
new MutationObserver(() => { document.querySelectorAll('#res a.card:not([data-cm])').forEach((c) => { c.dataset.cm = 1; const id = c.getAttribute('href').split('/').pop(); const b = document.createElement('button'); b.className = 'btn sm cmpb' + (cmp.has(id) ? ' on' : ''); b.textContent = 'Compare'; b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); if (cmp.has(id)) cmp.delete(id); else if (cmp.size < 3) cmp.add(id); else return toast('Max 3'); b.classList.toggle('on', cmp.has(id)); cmpUI(); }; c.appendChild(b); });
  const t = $('#sb .tools'); if (t && !$('#sur')) { t.insertAdjacentHTML('beforeend', '<button class="btn sm" id="sur">Surprise me</button>'); $('#sur').onclick = () => { const l = SVC.services.filter((s) => s.status !== 'closed'); location.hash = '#/store/' + l[Math.floor(Math.random() * l.length)].id; }; }
  const p = document.querySelector('#sb .pillrow'); if (p && !$('#wq')) { const w = Number(p.textContent.match(/(\d+) waiting/)?.[1] || 0); p.insertAdjacentHTML('beforeend', `<span class="pill" id="wq">Est. wait: ${w < 3 ? 'short' : w < 8 ? 'about a day or two' : 'several days'}</span>`); } }).observe(main, { childList: true, subtree: true });
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/store')) { cmp.clear(); cmpUI(); } });
