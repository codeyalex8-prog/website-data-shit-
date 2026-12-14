// Batch 3: Robux pricing UI + 20 more features.
const R = (n) => 'R$ ' + Number(n).toLocaleString();
const USD = 0.007;
const sid = (h = location.hash) => (h.match(/#\/(?:store|order)\/([^?/]+)/) || [])[1];
const sOf = (id) => SVC?.services.find((x) => x.id === id);
const eff = (s) => s.salePrice ?? s.price;

/* 1 sale countdown banner */
fetch('/api/site').then((r) => r.json()).then((d) => { if (!d.sale) return; const el = document.createElement('div'); el.id = 'salebar'; $('#annwrap').appendChild(el);
  const t = () => { const left = d.sale.until ? d.sale.until - Date.now() : 0; if (d.sale.until && left <= 0) return el.remove(); const h = Math.floor(left / 36e5), m = Math.floor(left % 36e5 / 6e4), s = Math.floor(left % 6e4 / 1000); el.innerHTML = `SALE: ${d.sale.pct}% off everything${d.sale.until ? ` · ends in <b>${Math.floor(h / 24)}d ${h % 24}h ${m}m ${s}s</b>` : ''}`; }; t(); setInterval(t, 1000); }).catch(() => {});

/* 9 coupon via link (#/store?promo=CODE) */
(() => { const c = new URLSearchParams((location.hash.split('?')[1]) || '').get('promo'); if (c) { try { localStorage.ec_coupon = c.toUpperCase(); } catch {} setTimeout(() => toast('Coupon ' + c.toUpperCase() + ' saved. It will be applied at checkout'), 1500); } })();

/* footer tool links */
const _rc3 = renderChrome;
renderChrome = function () { _rc3(); const f = $('.fnav'); if (f && !$('#tl3')) f.insertAdjacentHTML('beforeend', '<span id="tl3"></span><a class="btn sm" href="#/budget">Budget finder</a><a class="btn sm" href="#/tax">Robux calculator</a>'); };

/* 6 budget finder */
XR.budget = async () => { const d = await services(); main.innerHTML = `<div class="wrap" style="max-width:900px"><div class="page-h"><div class="eyebrow">Tool</div><h1>Budget finder</h1><p class="lead">Enter how many Robux you have and see everything you can afford.</p></div><div style="padding:24px 0 72px"><div class="fld" style="max-width:320px"><label for="bg">Your budget (R$)</label><input class="input" id="bg" type="number" min="0" placeholder="500" value="${esc(sessionStorage.ec_bg || '')}"></div><div id="bgr"></div></div></div>`;
  const u = () => { const b = Number($('#bg').value) || 0; sessionStorage.ec_bg = b || ''; const l = d.services.filter((s) => s.price != null && eff(s) <= b && s.status !== 'closed').sort((a, c) => eff(c) - eff(a)); $('#bgr').innerHTML = !b ? '' : l.length ? `<p class="mut small" style="margin-bottom:12px">${l.length} services within ${R(b)}</p><div class="grid g3">${l.map(card).join('')}</div>` : '<div class="empty">Nothing fits that budget yet. Try a bit more.</div>'; }; $('#bg').oninput = u; u(); };

/* 18 Robux marketplace-fee calculator */
XR.tax = () => { main.innerHTML = `<div class="wrap" style="max-width:700px"><div class="page-h"><div class="eyebrow">Tool</div><h1>Robux calculator</h1><p class="lead">Roblox takes a 30% fee on marketplace sales, so the seller receives 70%.</p></div><div class="card" style="margin:24px 0 72px"><div class="fr"><div class="fld"><label for="t1">Price you set (R$)</label><input class="input" id="t1" type="number" min="0" placeholder="500"></div><div class="fld"><label for="t2">Amount the seller should receive (R$)</label><input class="input" id="t2" type="number" min="0" placeholder="500"></div></div><div class="rev"><div><small>Seller receives from that price</small><span id="o1">-</span></div><div><small>Price needed so the seller receives the amount</small><span id="o2">-</span></div></div><p class="mut small" style="margin-top:12px">Estimate only. Your handler confirms exactly how payment works in your order channel.</p></div></div>`;
  $('#t1').oninput = () => ($('#o1').textContent = $('#t1').value ? R(Math.floor($('#t1').value * 0.7)) : '-'); $('#t2').oninput = () => ($('#o2').textContent = $('#t2').value ? R(Math.ceil($('#t2').value / 0.7)) : '-'); };

/* store: ribbons, USD, sort, price chips, view toggle, saved total */
let maxP = 0, sortP = '', usdOn = false;
const applyStore = () => { document.querySelectorAll('#res a.card').forEach((c) => { const s = sOf(c.getAttribute('href').split('/').pop()); if (!s) return; c.style.display = maxP && s.price != null && eff(s) > maxP ? 'none' : ''; c.style.order = sortP === 'lo' ? (eff(s) ?? 1e9) : sortP === 'hi' ? -(eff(s) ?? 0) : 0; }); };
new MutationObserver(() => {
  document.querySelectorAll('#res a.card:not([data-rb])').forEach((c) => { c.dataset.rb = 1; const s = sOf(c.getAttribute('href').split('/').pop()); if (!s) return; if (s.salePct) c.insertAdjacentHTML('afterbegin', `<span class="ribbon">-${s.salePct}%</span>`); if (s.price != null) c.querySelector('.price')?.insertAdjacentHTML('beforeend', `<span class="usd">≈ $${(eff(s) * USD).toFixed(2)}</span>`); });
  if ($('#res')) applyStore();
  const t = $('#sb .tools'); if (t && !$('#psort')) { t.insertAdjacentHTML('beforeend', `<select id="psort" style="max-width:170px" aria-label="Sort by price"><option value="">Price: default</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option></select><div class="chips">${[[300, 'Under R$ 300'], [600, 'Under R$ 600'], [1500, 'Under R$ 1,500']].map((x) => `<button class="chip pc" data-m="${x[0]}">${x[1]}</button>`).join('')}</div><button class="btn sm" id="usdb">R$ → USD</button><button class="btn sm" id="vw">List view</button>`);
    $('#psort').onchange = (e) => { sortP = e.target.value; applyStore(); };
    document.querySelectorAll('.pc').forEach((b) => b.onclick = () => { const m = Number(b.dataset.m); maxP = maxP === m ? 0 : m; document.querySelectorAll('.pc').forEach((x) => x.classList.toggle('on', Number(x.dataset.m) === maxP)); applyStore(); });
    $('#usdb').onclick = () => { usdOn = !usdOn; document.documentElement.classList.toggle('usd', usdOn); }; $('#vw').onclick = () => { const l = $('#res').classList.toggle('listv'); $('#vw').textContent = l ? 'Grid view' : 'List view'; }; }
  if (/c=saved/.test(location.hash) && $('#res') && !$('#svt') && SVC) { const tot = favs().map(sOf).filter(Boolean).reduce((a, s) => a + (s.price != null ? eff(s) : 0), 0); $('#res').insertAdjacentHTML('beforebegin', `<div class="pillrow" id="svt" style="margin:0 0 16px"><span class="pill">Saved total: ${R(tot)}</span></div>`); }
  /* 10 deal of the day */
  if ($('.cnt') && !$('#dod') && SVC) { const l = SVC.services.filter((s) => s.status === 'open' && s.price != null); if (l.length) { const s = l[Math.floor(Date.now() / 864e5) % l.length]; $('.cnt').closest('.wrap').insertAdjacentHTML('afterend', `<section style="padding:48px 0 0" id="dod"><div class="wrap"><div class="dod"><div><div class="eyebrow">Deal of the day</div><h2>${esc(s.name)}</h2><p class="mut small" style="margin:8px 0 0;max-width:480px">${esc(s.short)}</p></div><div style="text-align:right"><div class="price" style="font-size:26px">${price(s)}</div><a class="btn pri" style="margin-top:12px" href="#/store/${esc(s.id)}">View</a></div></div></div></section>`); } }
  /* 17 welcome greeting */
  const ey = $('.hero .eyebrow'); if (ey && CFG?.user && !ey.dataset.w) { ey.dataset.w = 1; ey.textContent = 'Welcome back, ' + CFG.user.username; }
  /* 11 similar services + 19 payment info */
  const side = $('.side'); if (side && !$('#sim')) { const s = sOf(sid()); if (s) { const l = SVC.services.filter((x) => x.category === s.category && x.id !== s.id).slice(0, 3); side.insertAdjacentHTML('beforeend', `<div class="paycard"><b style="color:var(--tx)">Paying with Robux</b><br>All prices are in Robux (R$). Your handler arranges payment in your private order channel. Use the <a class="row-l" href="#/tax">Robux calculator</a> to see how Roblox's fee affects it.${s.price != null ? `<br><span class="usd" style="display:inline;margin:0">≈ $${(eff(s) * USD).toFixed(2)} USD</span>` : ''}</div>`); side.closest('.detail')?.firstElementChild?.insertAdjacentHTML('beforeend', `<div class="blk" id="sim"><h3>More in ${esc(SVC.categories.find((c) => c.id === s.category)?.label || '')}</h3><div class="grid g3" style="margin-top:12px">${l.map(card).join('')}</div></div>`); } }
  /* 8 + 20 price breakdown & copy summary on review step */
  if ($('main h2')?.textContent === 'Review your order' && !$('#brk')) { const s = sOf(sid()); const rv = $('.rev'); if (s && rv) { const pi = window.__pi; const base = eff(s); const tot = pi?.total ?? base; rv.insertAdjacentHTML('beforeend', `<div id="brk"><small>Price</small><span>${s.price == null ? 'Custom quote' : s.salePct ? `${R(s.price)} → ${R(s.salePrice)} (${s.salePct}% sale)` : R(s.price)}${pi ? `\nCoupon ${esc(pi.code)}: ${esc(pi.label)}` : '\nHave a coupon? Add it on the next step.'}\n<b>Total: ${s.price == null ? 'agreed with handler' : R(tot)}</b></span></div>`); const row = $('.row'); row.insertAdjacentHTML('beforeend', '<button class="btn" id="cps">Copy summary</button>'); $('#cps').onclick = () => { navigator.clipboard?.writeText(`${s.name}\n${rv.innerText}`); toast('Summary copied'); }; } }
  /* auto-apply saved coupon */
  const pr = $('#promo'); if (pr && !pr.value && localStorage.ec_coupon && !pr.dataset.a) { pr.dataset.a = 1; pr.value = localStorage.ec_coupon; $('#pchk').click(); }
  /* order page: QR (7), confetti when complete (14), notifications (15), emoji (16) */
  const ov = $('#ov'); if (ov) {
    const ref = location.hash.match(/#\/o\/(EC-[A-Z0-9]+)/)?.[1];
    if (ref && $('#cp') && !$('#qrc')) { $('.cols > div')?.insertAdjacentHTML('beforeend', `<div class="card qrc" id="qrc" style="margin-top:16px"><h3 style="margin-bottom:10px">Open on your phone</h3><img alt="QR code" width="140" height="140" src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(location.href)}"><p class="small mut" style="margin-top:8px">Scan to open this order page.</p></div>`); }
    if (ref && $('#cp') && !$('#ntf') && 'Notification' in window) { $('#cp').insertAdjacentHTML('afterend', '<button class="btn sm" id="ntf" style="float:right;margin-left:8px">Notify me</button>'); $('#ntf').onclick = async () => { const r = await Notification.requestPermission(); toast(r === 'granted' ? 'Notifications on while this page is open' : 'Notifications blocked'); }; }
    const w = $('.bar i')?.style.width; if (w) { if (window.__pw != null && w !== window.__pw && Notification?.permission === 'granted') new Notification('Prism', { body: 'Your order progress is now ' + w, icon: '/assets/logo.png' }); window.__pw = w; }
    if (ref && $('.badge.completed') && !sessionStorage['cf' + ref]) { sessionStorage['cf' + ref] = 1; confetti(); }
    const mi = $('#mi'); if (mi && !$('.emo')) $('#sf').insertAdjacentHTML('beforebegin', `<div class="emo">${['👍', '✅', '🙏', '❤️', '🔥', '😊'].map((e) => `<button type="button">${e}</button>`).join('')}</div>`), document.querySelectorAll('.emo button').forEach((b) => b.onclick = () => { mi.value += b.textContent; mi.focus(); });
  }
}).observe(main, { childList: true, subtree: true });
