// Batch 4: 5 more website features.
/* 1 follow the system theme on first visit */
if (!localStorage.ec_theme && matchMedia('(prefers-color-scheme: light)').matches) { LS.set('ec_theme', 'light'); applyTheme(); }
/* 2 more shortcuts: g then b / e / a */
addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; const m = { b: '#/budget', e: '#/estimate', a: '#/about' }[e.key]; if (window.__g && m) { location.hash = m; window.__g = 0; } });
let SALE = null; fetch('/api/site').then((r) => r.json()).then((d) => (SALE = d.sale)).catch(() => {});
new MutationObserver(() => {
  /* 3 "From R$X" on home category cards */
  document.querySelectorAll('#cats .big:not([data-fp])').forEach((c) => { if (!SVC) return; c.dataset.fp = 1; const id = (c.querySelector('a.btn')?.getAttribute('href') || '').split('c=')[1]; const l = SVC.services.filter((s) => s.category === id && s.price != null); if (l.length) c.querySelector('.eyebrow')?.insertAdjacentHTML('beforeend', ` · from R$ ${Math.min(...l.map((s) => s.salePrice ?? s.price)).toLocaleString()}`); });
  /* 4 sale countdown on service page */
  const side = $('.side'); if (side && SALE?.until && !$('#ssale') && side.querySelector('.was')) { side.querySelector('.top').insertAdjacentHTML('afterend', `<div class="notice" id="ssale" style="margin:14px 0 0;border-left-color:#e5726f">Sale ends in <b id="sst"></b></div>`); const t = () => { const l = SALE.until - Date.now(), h = Math.floor(l / 36e5); const el = $('#sst'); if (!el) return; el.textContent = l > 0 ? `${Math.floor(h / 24)}d ${h % 24}h ${Math.floor(l % 36e5 / 6e4)}m` : 'now'; setTimeout(t, 30000); }; t(); }
  /* 5 print button on order page */
  if ($('#ov #cp') && !$('#prt')) $('#cp').insertAdjacentHTML('afterend', '<button class="btn sm" id="prt" style="float:right;margin-left:8px">Print</button>'), ($('#prt').onclick = () => print());
}).observe(main, { childList: true, subtree: true });
