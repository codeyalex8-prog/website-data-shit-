// Prism premium features (loaded after app.js). Shares app.js helpers: $, esc, get, toast, main, CFG, services.
window.XR = {};
let SITE = { banner: null, maintenance: null, testimonials: [], showcase: [], overrides: {} };
const LS = { get: (k, d) => { try { return JSON.parse(localStorage[k]); } catch { return d; } }, set: (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch {} } };

/* F4 light/dark theme, F5 accent colours */
const ACC = ['#ececee', '#bbb3b0', '#d1cbc9', '#5fe3a1', '#ffc766', '#ff7a9c'];
const applyTheme = () => { document.documentElement.dataset.theme = LS.get('ec_theme', 'dark'); const a = LS.get('ec_acc', SITE.overrides?.accent || ACC[0]); document.documentElement.style.setProperty('--ac', a); };
applyTheme();

/* wrap renderChrome: status dot, theme + accent buttons (F4, F5, F6) */
const _rc = renderChrome;
renderChrome = function () {
  _rc();
  const r = $('.nav-r'); if (!r || $('#thm')) return;
  r.insertAdjacentHTML('afterbegin', `<a class="btn sm ibtn hide-m" href="#/status" title="Service status"><span class="sdot" id="hdot"></span>Status</a><button class="btn sm ibtn hide-m" id="acc" title="Accent colour" aria-label="Accent colour">&#9679;</button><button class="btn sm ibtn hide-m" id="thm" title="Light / dark" aria-label="Toggle theme">&#9788;</button>`);
  $('#thm').onclick = () => { LS.set('ec_theme', LS.get('ec_theme', 'dark') === 'dark' ? 'light' : 'dark'); applyTheme(); };
  $('#acc').onclick = () => { const c = LS.get('ec_acc', ACC[0]); LS.set('ec_acc', ACC[(ACC.indexOf(c) + 1) % ACC.length]); applyTheme(); toast('Accent changed'); };
  fetch('/api/health').then((x) => x.json()).then((h) => $('#hdot') && $('#hdot').classList.add(h.bot ? 'ok' : 'bad')).catch(() => $('#hdot') && $('#hdot').classList.add('bad'));
};

/* F11 announcement banner, F20 maintenance mode */
fetch('/api/site').then((r) => r.json()).then((d) => {
  SITE = d; if (d.overrides?.accent && !localStorage.ec_acc) applyTheme();
  if (d.banner?.text && !sessionStorage['ann' + d.banner.text]) { $('#annwrap').innerHTML = `<div id="ann" class="${esc(d.banner.type)}">${esc(d.banner.text)}<button aria-label="Dismiss">&times;</button></div>`; $('#ann button').onclick = () => { sessionStorage['ann' + d.banner.text] = 1; $('#annwrap').innerHTML = ''; }; }
  if (d.maintenance) $('#annwrap').insertAdjacentHTML('beforeend', `<div id="ann" class="warn">Maintenance: ${esc(d.maintenance)}</div>`);
  if (/#\/(showcase)/.test(location.hash) || !location.hash || location.hash === '#/') route();
}).catch(() => {});

/* F1 particles, F21 typed words, F3 count-up stats, F7 testimonials marquee, F12 FAQ search (home enhance) */
const _home = home;
home = async function () {
  await _home(); enhanceHome();
};
function particles(host) {
  const c = document.createElement('canvas'); c.id = 'pcv'; host.prepend(c); const x = c.getContext('2d'); let w, h, P = [];
  const rs = () => { w = c.width = host.clientWidth; h = c.height = host.clientHeight; P = Array.from({ length: Math.min(70, w / 16) }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 })); };
  rs(); addEventListener('resize', rs);
  (function f() { if (!c.isConnected) return; x.clearRect(0, 0, w, h); for (const p of P) { p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h; x.fillStyle = '#ffffff55'; x.fillRect(p.x, p.y, 1.6, 1.6); } for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y); if (d < 110) { x.strokeStyle = `rgba(255,255,255,${.12 * (1 - d / 110)})`; x.beginPath(); x.moveTo(P[i].x, P[i].y); x.lineTo(P[j].x, P[j].y); x.stroke(); } } requestAnimationFrame(f); })();
}
function countUp(el, to) { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); }
async function enhanceHome() {
  const hero = $('.hero'); if (!hero || $('#pcv')) return; particles(hero);
  const h1 = $('.hero h1'); if (h1) { h1.insertAdjacentHTML('afterend', `<p class="small" style="margin-top:-6px;font-size:18px">We make <span class="typed" id="tw"></span></p>`); const W = ['websites', 'Discord bots', 'Discord servers', 'web apps', 'ticket systems', 'full builds']; let i = 0, j = 0, del = false; (function ty() { const el = $('#tw'); if (!el) return; const w = W[i]; j += del ? -1 : 1; el.textContent = w.slice(0, j); let d = del ? 40 : 90; if (!del && j === w.length) { del = true; d = 1400; } else if (del && j === 0) { del = false; i = (i + 1) % W.length; d = 300; } setTimeout(ty, d); })(); }
  const [st, sv] = await Promise.all([get('/api/stats').catch(() => ({ waiting: 0, inProgress: 0 })), services().catch(() => ({ services: [], categories: [] }))]);
  hero.insertAdjacentHTML('afterend', `<div class="wrap"><div class="cnt">${[[sv.services.length, 'Services'], [sv.categories.length, 'Categories'], [st.inProgress, 'In progress now'], [st.waiting, 'In the queue']].map((x) => `<div class="stat"><b data-n="${x[0]}">0</b><span>${x[1]}</span></div>`).join('')}</div></div>`);
  document.querySelectorAll('.cnt b').forEach((b) => countUp(b, Number(b.dataset.n)));
  const T = SITE.testimonials || [];
  const faq = $('section.alt [class*=eyebrow]')?.closest('section'); const faqSec = [...document.querySelectorAll('section')].find((s) => s.querySelector('details'));
  if (T.length) { const row = T.concat(T).map((t) => `<div class="card tcard"><div class="st">${'★'.repeat(t.stars)}${'☆'.repeat(5 - t.stars)}</div><p>${esc(t.text)}</p><b>${esc(t.name)}</b></div>`).join(''); const sec = `<section><div class="wrap"><div class="eyebrow">Reviews</div><h2 style="margin-bottom:26px">What customers say</h2></div><div class="mq"><div class="track">${row}</div></div></section>`; (faqSec || $('.ctaband'))?.insertAdjacentHTML('beforebegin', sec); }
  if (SITE.showcase?.length) $('.ctaband')?.insertAdjacentHTML('beforebegin', `<section class="alt"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">Showcase</div><h2>Recent work</h2></div><a class="btn sm" href="#/showcase">See all</a></div><div class="gal">${galItems(SITE.showcase.slice(0, 6))}</div></div></section>`);
  if (faqSec) { const w = faqSec.querySelector('.wrap'); w.querySelector('h2').insertAdjacentHTML('afterend', `<input class="input fsrch" id="fq" placeholder="Search the FAQ..." aria-label="Search FAQ">`); $('#fq').oninput = (e) => { const t = e.target.value.toLowerCase(); w.querySelectorAll('details').forEach((d) => d.style.display = d.textContent.toLowerCase().includes(t) ? '' : 'none'); }; }
}

/* F8 showcase + lightbox */
const galItems = (l) => l.map((s) => `<figure data-lb="${esc(s.image)}"><img loading="lazy" src="${esc(s.image)}" alt="${esc(s.title)}"><figcaption>${esc(s.title)}${s.category ? ' · ' + esc(s.category) : ''}</figcaption></figure>`).join('');
XR.showcase = () => { const l = SITE.showcase || []; main.innerHTML = `<div class="wrap"><div class="page-h"><div class="eyebrow">Portfolio</div><h1>Showcase</h1><p class="lead">A look at what we have made.</p></div><div style="padding:28px 0 72px">${l.length ? `<div class="gal">${galItems(l)}</div>` : '<div class="empty">No showcase items yet. The owner can add some in the Owner panel.</div>'}</div></div>`; };
document.addEventListener('click', (e) => { const f = e.target.closest('[data-lb]'); if (f) { const d = document.createElement('div'); d.id = 'lb'; d.innerHTML = `<img src="${esc(f.dataset.lb)}" alt="">`; d.onclick = () => d.remove(); document.body.appendChild(d); } });

/* F6 live status page */
XR.status = async () => { main.innerHTML = `<div class="wrap" style="max-width:860px"><div class="page-h"><div class="eyebrow">Live</div><h1>Service status</h1><p class="lead">Updated live from the Prism team.</p></div><div id="stp" style="padding:24px 0 72px">${skels(1)}</div></div>`;
  try { SVC = null; const [d, h, st] = await Promise.all([services(), get('/api/health'), get('/api/stats')]); const lab = { open: 'Operational', limited: 'Limited', delayed: 'Delayed', closed: 'Closed' };
    $('#stp').innerHTML = `<div class="card" style="margin-bottom:16px"><div class="trow"><span><span class="sdot ${h.bot ? 'ok' : 'bad'}"></span>Discord bot</span><b>${h.bot ? 'Online' : 'Offline'}${h.ping != null ? ` · ${h.ping}ms` : ''}</b></div><div class="trow"><span>Orders waiting</span><b>${st.waiting}</b></div><div class="trow"><span>Orders in progress</span><b>${st.inProgress}</b></div></div>${d.categories.map((c) => `<div class="card" style="margin-bottom:14px"><h3>${esc(c.label)}</h3>${d.services.filter((x) => x.category === c.id).map((x) => `<div class="trow"><a href="#/store/${esc(x.id)}">${esc(x.name)}</a>${badge(x.status)}</div>`).join('')}</div>`).join('')}<p class="mut small">${Object.values(lab).length ? 'Statuses: Operational, Limited, Delayed, Closed.' : ''}</p>`; } catch (e) { $('#stp').innerHTML = errBox(e.message); } };

/* F9 price estimator */
XR.estimate = async () => { const d = await services(); const B = { web: [1500, 10000], bot: [800, 6000], server: [1500, 4500] };
  main.innerHTML = `<div class="wrap" style="max-width:760px"><div class="page-h"><div class="eyebrow">Tool</div><h1>Price estimator</h1><p class="lead">A rough idea of cost. Your handler gives the final quote.</p></div><div class="card" style="margin:28px 0 72px"><div class="fld"><label>Category</label><select id="ec">${d.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('')}</select></div><div class="fld"><label>Complexity: <b id="cv">3</b>/5</label><input type="range" class="range" id="ecx" min="1" max="5" value="3"></div><div class="fld"><label>Revisions: <b id="rv">2</b></label><input type="range" class="range" id="er" min="0" max="6" value="2"></div><label class="check" style="margin:0 0 16px"><input type="checkbox" id="ersh"><span>Rush delivery</span></label><div class="mut small">Estimated range</div><div class="est" id="eo"></div><p class="mut small">Not a quote or an offer. Prices are agreed in your order channel.</p><div class="row"><a class="btn pri" href="#/store">Browse services</a></div></div></div>`;
  const u = () => { const b = B[$('#ec').value] || [10, 40], c = +$('#ecx').value, r = +$('#er').value, rush = $('#ersh').checked; $('#cv').textContent = c; $('#rv').textContent = r; let lo = b[0] + (b[1] - b[0]) * (c - 1) / 5, hi = b[0] + (b[1] - b[0]) * c / 4; lo += r * 20; hi += r * 40; if (rush) { lo *= 1.25; hi *= 1.4; } $('#eo').textContent = `R$ ${Math.round(lo)} - R$ ${Math.round(hi)}`; };
  document.querySelectorAll('#ec,#ecx,#er,#ersh').forEach((x) => x.oninput = u); u(); };

/* F10 promo code on the order page (injected into the rules step) */
new MutationObserver(() => { const a = $('#agree'); if (a && !$('#promo')) { a.closest('.check').insertAdjacentHTML('beforebegin', `<div class="fld"><label for="promo">Promo code (optional)</label><div style="display:flex;gap:8px"><input class="input" id="promo" maxlength="20" placeholder="CODE" value="${esc(window.__promo || '')}"><button class="btn" id="pchk" type="button">Apply</button></div><div class="small mut" id="pmsg" style="margin-top:6px"></div></div>`); $('#pchk').onclick = async () => { const v = $('#promo').value.trim(); try { const sid = (location.hash.match(/#\/order\/([^?/]+)/) || [])[1] || ''; const r = await get('/api/promo?code=' + encodeURIComponent(v) + '&service=' + encodeURIComponent(sid)); window.__promo = r.code; window.__pi = r; $('#pmsg').innerHTML = `Coupon applied: <b>${esc(r.label)}</b>${r.total != null ? ` &middot; <s>R$ ${r.before}</s> <b>R$ ${r.total}</b>` : ''}`; } catch (e) { window.__promo = ''; $('#pmsg').textContent = e.message; } }; } }).observe(main, { childList: true, subtree: true });
const _f = window.fetch; window.fetch = function (u, o) { if (typeof u === 'string' && u === '/api/orders' && o?.method === 'POST' && window.__promo) { try { const b = JSON.parse(o.body); b.promo = window.__promo; o = { ...o, body: JSON.stringify(b) }; } catch {} } return _f.call(this, u, o); };

/* F15 confetti when an order is submitted */
function confetti() { const c = $('#conf'); c.width = innerWidth; c.height = innerHeight; const x = c.getContext('2d'); const P = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight / 2.4, vx: (Math.random() - .5) * 16, vy: Math.random() * -14 - 3, r: Math.random() * 6 + 3, c: ['#fff', '#bbb3b0', '#d1cbc9', '#5fe3a1', '#ffc766', '#ff7a9c'][Math.floor(Math.random() * 6)], a: Math.random() * 6 })); let n = 0; (function f() { x.clearRect(0, 0, c.width, c.height); for (const p of P) { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .15; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * .6); x.restore(); } if (++n < 140) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height); })(); }
new MutationObserver(() => { if ($('.done-box .ref') && !window.__cf) { window.__cf = 1; confetti(); setTimeout(() => (window.__cf = 0), 4000); } }).observe(main, { childList: true, subtree: true });

/* F18 recently viewed + F19 share button on service pages */
const _svc = service;
service = async function (id) { await _svc(id); const r = LS.get('ec_rv', []).filter((x) => x !== id); r.unshift(id); LS.set('ec_rv', r.slice(0, 6)); const side = $('.side'); if (side && !$('#shr')) side.insertAdjacentHTML('beforeend', `<button class="btn" id="shr" style="width:100%;margin-top:10px">Copy share link</button>`), ($('#shr').onclick = async () => { const u = location.href; try { if (navigator.share) await navigator.share({ title: document.title, url: u }); else { await navigator.clipboard.writeText(u); toast('Link copied'); } } catch {} }); };
const _store = store;
store = async function (q) { await _store(q); const r = LS.get('ec_rv', []); if (!r.length || !SVC) return; const s = SVC.services.filter((x) => r.includes(x.id)); const res = $('#res'); if (res && s.length) res.insertAdjacentHTML('beforebegin', `<div class="eyebrow" style="margin:6px 0 10px">Recently viewed</div><div class="rv">${s.map((x) => `<a class="btn sm" href="#/store/${esc(x.id)}">${esc(x.name)}</a>`).join('')}</div><div style="height:22px"></div>`); };

/* F16 back to top */
$('#totop').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
addEventListener('scroll', () => $('#totop').classList.toggle('show', scrollY > 600), { passive: true });

/* F17 keyboard shortcuts */
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
  if (e.key === '?') { if ($('.modal')) return $('.modal').remove(); document.body.insertAdjacentHTML('beforeend', `<div class="modal" onclick="this.remove()"><div class="box"><h3 style="margin-bottom:12px">Keyboard shortcuts</h3>${[['Ctrl + K', 'Search'], ['?', 'This help'], ['g then h', 'Home'], ['g then s', 'Store'], ['g then t', 'Status'], ['t', 'Toggle theme']].map((k) => `<div class="k"><span>${k[1]}</span><kbd>${k[0]}</kbd></div>`).join('')}</div></div>`); }
  else if (e.key === 't') $('#thm')?.click(); else if (e.key === 'Escape') $('.modal')?.remove();
  else if (window.__g && { h: '#/', s: '#/store', t: '#/status' }[e.key]) { location.hash = { h: '#/', s: '#/store', t: '#/status' }[e.key]; window.__g = 0; } else if (e.key === 'g') { window.__g = 1; setTimeout(() => (window.__g = 0), 1200); } });

/* F13 3D tilt cards, F14 magnetic buttons + cursor glow */
document.addEventListener('mousemove', (e) => { const g = $('#glow'); g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
  const c = e.target.closest?.('a.card'); document.querySelectorAll('.tilt').forEach((t) => { if (t !== c) t.style.transform = ''; });
  if (c && matchMedia('(hover:hover)').matches) { c.classList.add('tilt'); const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(700px) rotateX(${-y * 6}deg) rotateY(${x * 8}deg) translateY(-4px)`; }
  const b = e.target.closest?.('.btn.pri'); if (b) { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .12}px,${(e.clientY - r.top - r.height / 2) * .2}px)`; } });
document.addEventListener('mouseout', (e) => { const b = e.target.closest?.('.btn.pri'); if (b) b.style.transform = ''; });
