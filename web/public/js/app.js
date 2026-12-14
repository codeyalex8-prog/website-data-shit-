// Prism front end. Content comes from /api/* (edit files in /web/content, not this file).
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const main = $('#main');
let CFG = null, SVC = null;

const get = async (u) => { const r = await fetch(u); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Request failed'); return j; };
const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); };
const price = (s) => s.price == null ? 'Custom quote' : s.salePrice != null ? `<s class="was">R$ ${Number(s.price).toLocaleString()}</s> <span class="now">R$ ${Number(s.salePrice).toLocaleString()}</span>` : 'R$ ' + Number(s.price).toLocaleString();
const badge = (st) => `<span class="badge ${esc(st)}"><i></i>${{ open: 'Open', limited: 'Limited', delayed: 'Delayed', closed: 'Closed', pending: 'Pending', processing: 'Processing', completed: 'Completed', cancelled: 'Cancelled' }[st] || esc(st)}</span>`;
const skels = (n = 3) => `<div class="grid g3">${'<div class="skel"></div>'.repeat(n)}</div>`;
const errBox = (m) => `<div class="err" role="alert">${esc(m)}</div>`;
async function services() { return SVC || (SVC = await get('/api/services')); }

const favs = () => { try { return JSON.parse(localStorage.ec_fav || '[]'); } catch { return []; } };
function card(s) {
  return `<a class="card" href="#/store/${esc(s.id)}"><div class="top">${badge(s.status)}<span class="price">${price(s)}<button class="fav ${favs().includes(s.id) ? 'on' : ''}" data-fav="${esc(s.id)}" aria-label="Save ${esc(s.name)}">&#9733;</button></span></div>
  <h3>${esc(s.name)}</h3><p class="mut small">${esc(s.short)}</p>${SVC ? `<div class="cat"><span class="n">${esc(SVC.categories.find((c) => c.id === s.category)?.label || '')} &rarr;</span></div>` : ''}</a>`;
}

// ---------- layout ----------
function renderChrome() {
  const u = CFG.user, l = CFG.links;
  const av = u?.avatar ? `<img class="avatar" alt="" src="https://cdn.discordapp.com/avatars/${esc(u.id)}/${esc(u.avatar)}.png?size=64">` : '';
  $('#nav').innerHTML = `<div class="wrap"><a class="brand" href="#/"><img src="/assets/logo.png" alt="">Prism</a>
  <nav class="links" id="links" aria-label="Main">
  <a href="#/" data-r="">Home</a><a href="#/store" data-r="store">Store</a><a href="#/how" data-r="how">How It Works</a><a href="#/rules" data-r="rules">Rules &amp; Guidelines</a><a href="#/showcase" data-r="showcase">Showcase</a><a href="#/estimate" data-r="estimate">Estimate</a><a href="#/bot" data-r="bot">Prism Bot</a>
  <a href="${l.discordInvite ? esc(l.discordInvite) : '#/discord'}" ${l.discordInvite ? 'target="_blank" rel="noopener"' : ''} data-r="discord">Discord</a></nav>
  <div class="nav-r">${u ? `<a class="btn sm hide-m" href="#/orders">${av}My orders</a>` : `<a class="btn sm" href="${CFG.oauth ? '/auth/discord' : '#/login-unavailable'}">Log in</a>`}
  ${u?.staff ? '<a class="btn sm hide-m" href="#/staff">Staff panel</a>' : ''}${(u?.owner || u?.panel) ? `<a class="btn sm hide-m" href="#/owner">${u.owner ? 'Owner panel' : 'Management'}</a>` : ''}<button class="btn sm hide-m" id="sbtn" aria-label="Search">Search <kbd>Ctrl K</kbd></button><a class="btn pri sm" href="#/store">Order Now</a><button class="btn sm burger" id="burger" aria-label="Menu" aria-expanded="false">Menu</button></div></div>`;
  $('#sbtn').onclick = openPalette;
  $('#burger').onclick = (e) => { const o = $('#links').classList.toggle('open'); e.target.setAttribute('aria-expanded', o); };
  $('#footer').innerHTML = `<div class="wrap"><div class="fgrid"><div><a class="brand" href="#/"><img src="/assets/logo.png" alt="">Prism</a><p class="mut small" style="margin-top:12px;max-width:280px">${esc(CFG.brand.tagline)}. Web, bot and Discord server development.</p></div>
  <div><h4>Navigate</h4><a href="#/">Home</a><a href="#/how">How It Works</a><a href="#/track">Track an order</a><a href="#/bot">Prism Bot</a></div>
  <div><h4>Store</h4><a href="#/store">All services</a>${(SVC?.categories || []).map((c) => `<a href="#/store?c=${esc(c.id)}">${esc(c.label)}</a>`).join('')}</div>
  <div><h4>Community</h4><a href="#/rules">Rules &amp; Guidelines</a><a href="${l.discordInvite ? esc(l.discordInvite) : '#/discord'}" ${l.discordInvite ? 'target="_blank" rel="noopener"' : ''}>Discord server</a><a href="#/bot">Prism Bot</a><a href="mailto:prismdevs1@gmail.com">prismdevs1@gmail.com</a></div></div>
  <div class="copy">© ${new Date().getFullYear()} Prism. All rights reserved.</div></div>`;
}
function setActive(r) { document.querySelectorAll('#links a').forEach((a) => { a.classList.toggle('on', a.dataset.r === r); }); $('#links')?.classList.remove('open'); }

// ---------- pages ----------
async function home() {
  main.innerHTML = `<div class="hero"><div class="wrap"><div><div class="eyebrow">Prism</div><h1>${esc(CFG.hero.title)}</h1><p class="lead">${esc(CFG.hero.text)}</p>
  <div class="acts"><a class="btn pri" href="#/store">Order Now</a><a class="btn" href="#/store">Explore services</a></div></div>
  <div class="hero-v"><img src="/assets/logo.png" alt="Prism logo"></div></div></div>
  <section class="alt"><div class="wrap"><div class="eyebrow">What we build</div><h2>Web, bots and Discord servers</h2><p class="mut" style="margin:12px 0 24px;max-width:640px">Everything is built by one developer, to your brief, with live progress on your order page.</p><div class="pillrow reveal"><span class="pill">Websites</span><span class="pill">Web apps</span><span class="pill">Discord bots</span><span class="pill">Server builds</span><span class="pill">Automation</span></div></div></section>
  <section><div class="wrap"><div class="sec-h"><div><div class="eyebrow">What we make</div><h2>Browse by category</h2><p class="mut" style="margin-top:8px;max-width:560px">Four categories, each with several things you can order. Pick a category to see everything inside it.</p></div></div><div id="cats">${skels(2)}</div></div></section>
  <section class="alt"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">Popular</div><h2>Featured services</h2></div><a class="btn sm" href="#/store">View the whole store</a></div><div id="feat">${skels(4)}</div></div></section>
  <section><div class="wrap"><div class="eyebrow">Process</div><h2 style="margin-bottom:10px">How ordering works</h2><p class="mut" style="margin-bottom:28px;max-width:600px">From choosing what you want to a private order channel with your handler, in six clear steps.</p>${howGrid()}</div></section>
  <section class="alt"><div class="wrap"><div class="eyebrow">Why us</div><h2 style="margin-bottom:28px">Why choose Prism</h2><div class="grid g3 reveal">${CFG.why.map((w) => `<div class="card"><h3>${esc(w.t)}</h3><p class="mut small">${esc(w.d)}</p></div>`).join('')}</div></div></section>
  <section class="alt"><div class="wrap cols"><div><div class="eyebrow">Your order page</div><h2>Everything about your order, in one place</h2><p class="mut" style="margin:12px 0">Every order gets its own private page. Check progress, message your handler, receive your finished work and download the transcript, without needing to dig through Discord.</p><div class="pillrow"><span class="pill">Live progress bar</span><span class="pill">Chat with your handler</span><span class="pill">Deliveries</span><span class="pill">Status updates by DM</span><span class="pill">Transcript download</span></div></div><div class="card"><h3>What happens after you order</h3><ul class="tick" style="margin-top:14px"><li>A private channel opens in the Prism Discord.</li><li>A team member claims your order and you get a DM.</li><li>Your handler updates progress as work moves forward.</li><li>Finished work is delivered to your order page and DMs.</li><li>When closed, a transcript is saved for your records.</li></ul></div></div></section>
  <section><div class="wrap"><div class="eyebrow">Customers</div><h2 style="margin-bottom:28px">Before you order</h2><div class="grid g4 reveal">${CFG.customerInfo.map((w) => `<div class="card"><h3>${esc(w.t)}</h3><p class="mut small">${esc(w.d)}</p></div>`).join('')}</div></div></section>
  <section><div class="wrap grid g2" style="align-items:center"><div><div class="eyebrow">Bot</div><h2>Add Prism to your server</h2><p class="lead" style="margin:12px 0 22px">Moderation, tickets, FAQ and rules panels, self roles and more. Free to add.</p><a class="btn" href="#/bot">See the Prism bot</a></div><div class="ph">Prism</div></div></section>
  <section class="alt"><div class="wrap" style="max-width:780px"><div class="eyebrow">Questions</div><h2 style="margin-bottom:24px">Frequently asked questions</h2>${CFG.faq.map((f) => `<details><summary>${esc(f.q)}</summary><div class="in">${esc(f.a)}</div></details>`).join('')}</div></section>
  <section class="ctaband"><div class="wrap"><h2>Ready to start your order?</h2><p>Choose a service, tell us what you need and your private order channel opens in minutes.</p><a class="btn pri" href="#/store">Order Now</a></div></section>`;
  try { const s = await services(); renderChrome(); $('#cats').innerHTML = s.categories.map((c) => `<div class="card big reveal"><div><div class="eyebrow">${s.services.filter((x) => x.category === c.id).length} services</div><h2>${esc(c.label)}</h2><p class="mut" style="margin:10px 0 18px">${esc(c.blurb)}</p><a class="btn pri sm" href="#/store?c=${esc(c.id)}">Browse ${esc(c.label)}</a></div><ul>${s.services.filter((x) => x.category === c.id).map((x) => `<li><a href="#/store/${esc(x.id)}">${esc(x.name)}</a></li>`).join('')}</ul></div>`).join(''); $('#feat').innerHTML = `<div class="grid g4">${s.services.filter((x) => x.featured).map(card).join('')}</div>`; } catch (e) { $('#feat').innerHTML = errBox('Could not load services. ' + e.message); }
}
const howSteps = [['Choose a service', 'Browse the store by category and pick what you want.'], ['Review the details', 'See what is included, what we need from you and how it works.'], ['Fill in your order', 'Answer a few questions so your handler has everything.'], ['Review your order', 'Check your answers before anything is sent.'], ['Accept the rules', 'Read and confirm the Rules & Guidelines.'], ['We open your order', 'A private Discord channel opens, you get a reference and a tracking link.']];
const howGrid = () => `<div class="grid g3">${howSteps.map((s, i) => `<div class="card"><div class="num">0${i + 1}</div><h3>${s[0]}</h3><p class="mut small">${s[1]}</p></div>`).join('')}</div>`;
function how() { main.innerHTML = `<div class="wrap"><div class="page-h"><h1>How It Works</h1><p class="lead">From choosing a service to a private order channel in our Discord.</p></div></div><section><div class="wrap">${howGrid()}<div class="row"><a class="btn pri" href="#/store">Start an order</a><a class="btn" href="#/track">Track an order</a></div></div></section>`; }

async function store(q) {
  main.innerHTML = `<div class="wrap"><div class="page-h"><h1>Store</h1><p class="lead">Browse services and place an order.</p></div><div style="padding:28px 0 72px"><div id="sb">${skels(3)}</div></div></div>`;
  try {
    const d = await services(); renderChrome();
    let cat = q.get('c') || 'all', term = '', sort = 'f';
    const draw = () => {
      const cc = d.categories.find((c) => c.id === cat); $('#cb').textContent = cc ? cc.blurb : 'Everything we offer, across all categories.';
      const list = d.services.filter((s) => (cat === 'all' || (cat === 'saved' ? favs().includes(s.id) : s.category === cat)) && (s.name + s.short).toLowerCase().includes(term.toLowerCase()));
      list.sort((a, b) => sort === 'a' ? a.name.localeCompare(b.name) : (b.featured - a.featured));
      $('#res').innerHTML = list.length ? `<div class="grid g3">${list.map(card).join('')}</div>` : `<div class="empty">${cat === 'saved' ? 'No saved services yet. Tap the star on a service to save it.' : 'No services match your search.'}</div>`;
      document.querySelectorAll('.chip').forEach((c) => { c.classList.toggle('on', c.dataset.c === cat); c.setAttribute('aria-pressed', c.dataset.c === cat); });
    };
    $('#sb').innerHTML = `<div class="tools"><input class="input" id="srch" type="search" placeholder="Search services" aria-label="Search services"><select id="sort" aria-label="Sort" style="max-width:170px"><option value="f">Featured first</option><option value="a">A to Z</option></select><div class="chips"><button class="chip" data-c="all">All</button><button class="chip" data-c="saved">&#9733; Saved</button>${d.categories.map((c) => `<button class="chip" data-c="${esc(c.id)}">${esc(c.label)}</button>`).join('')}</div></div><p class="mut" id="cb" style="margin-bottom:18px"></p><div id="res"></div>`;
    $('#srch').oninput = (e) => { term = e.target.value; draw(); }; $('#sort').onchange = (e) => { sort = e.target.value; draw(); };
    get('/api/stats').then((st) => { $('#cb').insertAdjacentHTML('afterend', `<div class="pillrow" style="margin:0 0 20px"><span class="pill">${st.waiting} waiting in queue</span><span class="pill">${st.inProgress} in progress</span></div>`); }).catch(() => {});
    document.querySelectorAll('.chip').forEach((c) => c.onclick = () => { cat = c.dataset.c; draw(); });
    draw();
  } catch (e) { $('#sb').innerHTML = errBox('Could not load the store. ' + e.message); }
}

async function service(id) {
  main.innerHTML = `<div class="wrap" style="padding-top:40px">${skels(1)}</div>`;
  const d = await services(); const s = d.services.find((x) => x.id === id);
  if (!s) { main.innerHTML = `<div class="wrap" style="padding:60px 24px"><div class="empty">Service not found. <a href="#/store" style="text-decoration:underline">Back to store</a></div></div>`; return; }
  const imgs = s.images?.length ? s.images.map((i) => `<img src="${esc(i)}" alt="" style="border-radius:6px">`).join('') : `<div class="ph" style="aspect-ratio:21/6">Prism · ${esc(s.name)}</div>`;
  main.innerHTML = `<div class="wrap"><div class="detail"><div><div class="crumb"><a href="#/store">Store</a> / ${esc(s.name)}</div><h1 style="font-size:40px">${esc(s.name)}</h1><p class="lead" style="margin-top:12px">${esc(s.short)}</p>
  <div class="blk">${imgs}</div><div class="blk"><h3>About this service</h3>${s.description.split("\n\n").map((x) => `<p class="mut" style="margin-bottom:12px">${esc(x)}</p>`).join("")}</div><div class="blk"><h3>How it works</h3><ul class="tick"><li>Fill in the order form and accept the rules.</li><li>A private order channel opens in our Discord.</li><li>A handler claims your order and you are notified.</li><li>Track progress, chat and receive your work on your order page.</li></ul></div>
  <div class="blk"><h3>What's included</h3><ul class="tick">${s.included.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>
  <div class="blk"><h3>Requirements</h3><ul class="tick">${s.requirements.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div></div>
  <aside class="side card"><div class="top">${badge(s.status)}<span class="price">${price(s)}</span></div>${s.status === 'delayed' ? '<div class="notice" style="margin:14px 0 0">Orders are delayed right now. You can still order, but expect a longer wait.</div>' : ''}<p class="mut small">${esc(s.priceNote || '')}</p>
  <dl><div><dt>Estimated completion</dt><dd>${esc(s.turnaround)}</dd></div><div><dt>Category</dt><dd>${esc(d.categories.find((c) => c.id === s.category)?.label || '')}</dd></div></dl>
  ${s.status === 'closed' ? '<button class="btn pri" style="width:100%" disabled>Currently closed</button>' : `<a class="btn pri" style="width:100%" href="#/order/${esc(s.id)}">Order now</a>`}<button class="btn" style="width:100%;margin-top:10px" data-fav="${esc(s.id)}">&#9733; Save for later</button></aside></div></div>`;
}

async function order(id) {
  const d = await services(); const s = d.services.find((x) => x.id === id);
  if (!s || s.status === 'closed') { main.innerHTML = `<div class="wrap" style="padding:60px 24px"><div class="empty">This service is not available to order. <a href="#/store" style="text-decoration:underline">Back to store</a></div></div>`; return; }
  if (!CFG.user) { main.innerHTML = `<div class="wrap" style="max-width:560px;padding:80px 24px"><div class="card" style="text-align:center"><div class="eyebrow">Login required</div><h2 style="margin:8px 0 10px">Log in with Discord to order</h2><p class="mut" style="margin-bottom:22px">Orders are linked to your Discord account so we can DM you updates and open your private order channel.</p>${CFG.oauth ? `<a class="btn pri" href="/auth/discord">Log in with Discord</a>` : '<p class="mut small">Discord login is not set up on this site yet.</p>'}<a class="btn" href="#/store" style="margin-left:8px">Back to store</a></div></div>`; return; }
  const rules = await get('/api/rules').catch(() => null);
  const dk = 'ec_draft_' + id; let st = { step: 0, a: {}, discord: '', agree: false }; try { const d = JSON.parse(localStorage[dk] || 'null'); if (d) st = { ...st, a: d.a || {}, discord: d.discord || '' }; } catch {}
  const saveDraft = () => { try { localStorage[dk] = JSON.stringify({ a: st.a, discord: st.discord }); } catch {} };
  const names = ['Service', 'Details', 'Review', 'Rules & submit'];
  const draw = () => {
    const bar = `<ol class="steps" aria-label="Progress">${names.map((n, i) => `<li class="${i === st.step ? 'on' : i < st.step ? 'done' : ''}"><b>${i < st.step ? '✓' : i + 1}</b>${n}</li>`).join('')}</ol>`;
    let h = '';
    if (st.step === 0) h = `${s.status === 'delayed' ? '<div class="notice">Orders for this service are delayed right now. You can still order, but expect a longer wait.</div>' : ''}${Object.keys(st.a).length ? '<div class="notice">We restored your saved draft.</div>' : ''}<h2>${esc(s.name)}</h2><p class="mut" style="margin:10px 0 20px">${esc(s.short)}</p><div class="rev"><div><small>Price</small><span>${price(s)} ${esc(s.priceNote ? '(' + s.priceNote + ')' : '')}</span></div><div><small>Estimated completion</small><span>${esc(s.turnaround)}</span></div><div><small>Requirements</small><span>${s.requirements.map(esc).join('\n')}</span></div></div><div class="row"><a class="btn" href="#/store/${esc(s.id)}">Full details</a><button class="btn pri" data-go="1">Continue</button></div>`;
    if (st.step === 1) h = `<h2>Your details</h2><div class="form" style="margin-top:22px">${CFG.user ? `<p class="mut small" style="margin-bottom:20px">Ordering as <b>${esc(CFG.user.username)}</b></p>` : `<div class="fld" data-f="_d"><label for="f_d">Your Discord username</label><input class="input" id="f_d" value="${esc(st.discord)}" maxlength="40" placeholder="username"><div class="e">Enter your Discord username.</div></div>`}
    ${s.fields.map((f) => `<div class="fld" data-f="${esc(f.id)}"><label for="f_${esc(f.id)}">${esc(f.label)}</label>${
      f.type === 'textarea' ? `<textarea id="f_${esc(f.id)}" maxlength="${f.max || 1500}">${esc(st.a[f.id] || '')}</textarea>` :
      f.type === 'select' ? `<select id="f_${esc(f.id)}"><option value="">Select…</option>${f.options.map((o) => `<option ${st.a[f.id] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>` :
      `<input class="input" id="f_${esc(f.id)}" value="${esc(st.a[f.id] || '')}" placeholder="${esc(f.placeholder || '')}" maxlength="${f.max || 300}">`}<div class="e"></div></div>`).join('')}</div>
    <div class="row"><button class="btn" data-go="-1">Back</button><button class="btn pri" data-go="1">Review order</button></div>`;
    if (st.step === 2) h = `<h2>Review your order</h2><div class="rev" style="margin-top:22px"><div><small>Service</small><span>${esc(s.name)}</span></div><div><small>Customer</small><span>${esc(CFG.user?.username || st.discord)}</span></div>${s.fields.filter((f) => st.a[f.id]).map((f) => `<div><small>${esc(f.label)}</small><span>${esc(st.a[f.id])}</span></div>`).join('')}</div><div class="row"><button class="btn" data-go="-1">Edit</button><button class="btn pri" data-go="1">Continue</button></div>`;
    if (st.step === 3) h = `<h2>Rules &amp; submit</h2><div style="margin-top:22px" class="form">${rules ? `<div class="notice">${esc(rules.notice)}</div>${rules.categories.map((c) => `<details><summary>${esc(c.title)}</summary><div class="in">${c.rules.map((r) => `<div class="rule"><b>${esc(r.n)}</b><div><b style="color:var(--tx);font-weight:600">${esc(r.title)}</b><br>${esc(r.body)}</div></div>`).join('')}</div></details>`).join('')}` : ''}
    <label class="check"><input type="checkbox" id="agree" ${st.agree ? 'checked' : ''}><span>I have read and agree to the <a href="#/rules" target="_blank" style="text-decoration:underline">Rules &amp; Guidelines</a>.</span></label><div class="err" id="serr" style="display:none;margin-bottom:12px"></div>
    <div class="row" style="margin-top:0"><button class="btn" data-go="-1">Back</button><button class="btn pri" id="submit">Submit order</button></div></div>`;
    main.innerHTML = `<div class="wrap" style="padding:48px 24px 80px"><div class="crumb"><a href="#/store">Store</a> / <a href="#/store/${esc(s.id)}">${esc(s.name)}</a> / Order</div>${bar}${h}</div>`;
    main.querySelectorAll('input,textarea,select').forEach((el) => el.addEventListener('input', () => { collect(); saveDraft(); }));
    main.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(Number(b.dataset.go)));
    $('#agree') && ($('#agree').onchange = (e) => (st.agree = e.target.checked));
    $('#submit') && ($('#submit').onclick = submit);
    scrollTo({ top: 0 });
  };
  const collect = () => { s.fields.forEach((f) => { const el = $('#f_' + f.id); if (el) st.a[f.id] = el.value.trim(); }); const d = $('#f_d'); if (d) st.discord = d.value.trim(); };
  const validate = () => {
    let ok = true; const bad = (k, m) => { const w = main.querySelector(`[data-f="${k}"]`); w.classList.add('bad'); if (m) w.querySelector('.e').textContent = m; ok = false; };
    main.querySelectorAll('.fld').forEach((w) => w.classList.remove('bad'));
    if (!CFG.user && !st.discord) bad('_d');
    for (const f of s.fields) {
      const v = st.a[f.id] || '';
      if (f.required && !v) bad(f.id, 'This field is required.');
      else if (f.min && v && v.length < f.min) bad(f.id, `Please write at least ${f.min} characters.`);
      else if (f.type === 'url' && v && !/^https?:\/\//i.test(v)) bad(f.id, 'Enter a link starting with http.');
    }
    return ok;
  };
  const go = (n) => { if (st.step === 1 && n > 0) { collect(); if (!validate()) return; } else if (st.step === 1) collect(); st.step += n; draw(); };
  const submit = async () => {
    const e = $('#serr'); e.style.display = 'none';
    if (!st.agree) { e.textContent = 'You must accept the rules and guidelines to submit.'; e.style.display = 'block'; return; }
    const b = $('#submit'); b.classList.add('load'); b.disabled = true;
    try {
      const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ serviceId: s.id, answers: st.a, discordUsername: st.discord, rulesAccepted: true }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Could not submit.'); try { const l = JSON.parse(localStorage.ec_orders || '[]'); l.push({ ref: j.ref, t: j.token }); localStorage.ec_orders = JSON.stringify(l); } catch {}
      try { localStorage.removeItem(dk); } catch {}
      main.innerHTML = `<div class="wrap"><div class="done-box"><div class="eyebrow">Order submitted</div><h2>Thank you</h2><div class="ref">${esc(j.ref)}</div><p class="mut">${j.delivered ? 'Your private order channel has been opened in our Discord server.' : 'Your order has been saved. It could not be sent to Discord automatically yet, so staff will pick it up manually.'} Save your private order link below. You will also get it by DM when your order is claimed.</p><div class="rev" style="text-align:left;margin:16px 0"><div><small>Your order page</small><span>${location.origin}/#/o/${esc(j.ref)}?t=${esc(j.token)}</span></div></div><div class="row" style="justify-content:center"><a class="btn pri" href="#/o/${esc(j.ref)}?t=${esc(j.token)}">Open order page</a><a class="btn" href="#/store">Back to store</a></div></div></div>`;
    } catch (err) { e.textContent = err.message; e.style.display = 'block'; b.classList.remove('load'); b.disabled = false; }
  };
  draw();
}

const tok = (ref) => { try { return (JSON.parse(localStorage.ec_orders || '[]').find((x) => x.ref === ref) || {}).t; } catch { return null; } };
async function track(q) {
  main.innerHTML = `<div class="wrap"><div class="page-h"><h1>Track an order</h1><p class="lead">Enter your order reference (like EC-1A2B3C).</p></div><div style="padding:28px 0 72px" class="form"><div class="fld"><label for="rf">Order reference</label><input class="input" id="rf" value="${esc(q.get('ref') || '')}" placeholder="EC-XXXXXX"></div><button class="btn pri" id="go">Look up</button><div id="out" style="margin-top:24px"></div></div></div>`;
  const run = async () => { const r = $('#rf').value.trim().toUpperCase(); const out = $('#out'); out.innerHTML = '<div class="skel" style="height:70px"></div>';
    try { const o = await get('/api/orders/' + encodeURIComponent(r)); out.innerHTML = `<div class="rev"><div><small>Reference</small><span>${esc(o.ref)}</span></div><div><small>Service</small><span>${esc(o.serviceName)}</span></div><div><small>Status</small><span>${badge(o.status)}</span></div><div><small>Placed</small><span>${new Date(o.createdAt).toLocaleString()}</span></div></div>${tok(r) ? `<div class="row"><a class="btn pri" href="#/o/${esc(r)}?t=${esc(tok(r))}">Open order page</a></div>` : '<p class="mut small" style="margin-top:12px">Use your private order link to chat and see deliveries.</p>'}`; }
    catch (e) { out.innerHTML = r ? errBox(e.message.includes('Not found') ? 'No order found.' : e.message) : errBox('Enter a reference first.'); } };
  $('#go').onclick = run; $('#rf').onkeydown = (e) => e.key === 'Enter' && run(); if (q.get('ref')) run();
}
async function orders() {
  main.innerHTML = `<div class="wrap"><div class="page-h"><h1>My orders</h1></div><div style="padding:28px 0 72px" id="ol">${skels(1)}</div></div>`;
  try { const l = await get('/api/orders/mine'); $('#ol').innerHTML = l.length ? `<table class="tbl"><tr><th>Reference</th><th>Service</th><th>Status</th><th>Placed</th></tr>${l.map((o) => `<tr><td><a class="row-l" href="#/o/${esc(o.ref)}?t=${esc(o.token)}">${esc(o.ref)}</a></td><td>${esc(o.serviceName)}</td><td>${badge(o.status)}</td><td>${new Date(o.createdAt).toLocaleDateString()}</td></tr>`).join('')}</table>` : `<div class="empty">You have not placed any orders yet.<br><a class="btn pri sm" style="margin-top:16px" href="#/store">Browse the store</a></div>`; }
  catch (e) { $('#ol').innerHTML = errBox(e.message); }
}
async function rules() {
  main.innerHTML = `<div class="wrap" style="max-width:820px"><div class="page-h"><h1>Rules &amp; Guidelines</h1></div><div id="rl" style="padding:24px 0 72px">${skels(1)}</div></div>`;
  try { const r = await get('/api/rules'); $('#rl').innerHTML = `<p class="mut small" style="margin-bottom:18px">Last updated: ${esc(r.lastUpdated)}</p><div class="notice">${esc(r.notice)}</div>${r.categories.map((c, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(c.title)}</summary><div class="in">${c.rules.map((x) => `<div class="rule"><b>${esc(x.n)}</b><div><b style="color:var(--tx);font-weight:600">${esc(x.title)}</b><br>${esc(x.body)}</div></div>`).join('')}</div></details>`).join('')}`; }
  catch (e) { $('#rl').innerHTML = errBox(e.message); }
}
async function bot() {
  main.innerHTML = `<div class="wrap" style="padding:32px 24px 72px"><div id="bt">${skels(1)}</div></div>`;
  try {
    const b = await get('/api/bot'); const L = b.live || {}; const inv = L.inviteUrl || CFG.links.publicBotInvite; const on = !!inv;
    const lv = { everyone: 'Everyone', mod: 'Moderators', admin: 'Admins / senior roles', owner: 'Owner' };
    const add = (cls = '') => on ? `<a class="btn ${cls || 'pri'}" href="${esc(inv)}" target="_blank" rel="noopener">Add Prism to your server</a>` : `<button class="btn ${cls}" disabled>Add Prism (invite not set yet)</button>`;
    const feats = [['&#127915;', 'Ticket system', 'A support center with private channels for every request.', ['Categories with an intake form', 'Claim, add members, close with reason', 'Transcripts saved and sent by DM']], ['&#128737;', 'Moderation', 'A full mod toolkit with a log channel.', ['Ban, kick, timeout, warn, purge', 'Auto timeout at 3 warnings', 'Slowmode, lock and unlock']], ['&#129302;', 'Automod', 'Optional protection for chat.', ['Invite links', 'Mass mentions', 'Spam']], ['&#128220;', 'FAQ, rules & self roles', 'Clean panels your members can use.', ['FAQ and rules panels', 'Self role buttons', 'Panels refresh when content changes']], ['&#128075;', 'Welcome messages', 'Greet new members and give them roles automatically.', ['Custom message with placeholders', 'Auto roles', '/testwelcome preview']], ['&#127922;', 'Fun & utility', '20 fun commands plus handy utilities.', ['Polls, trivia, would you rather', '8ball, dice, rock paper scissors', 'Userinfo, serverinfo, avatar']]];
    const cats = [{ id: 'all', label: 'All' }, ...b.categories];
    $('#bt').innerHTML = `<div class="bhero"><div class="bpill"><i></i>Online</div><h1>Prism</h1><p>The public Prism bot for any server: moderation, tickets, FAQ and rules panels, self roles, welcome messages and fun commands, all set up from one /setup panel.</p><div class="row" style="gap:10px;flex-wrap:wrap">${add('bw')}<a class="btn" href="#/tutorial">Setup tutorial</a><a class="btn" href="#/contact">Need help?</a></div></div>
    <div class="bstats"><div class="bstat"><b>${b.commands.length}</b><span>Commands</span></div><div class="bstat"><b>${b.categories.length}</b><span>Feature areas</span></div><div class="bstat"><b>${b.commands.filter((x) => x.level === 'everyone').length}</b><span>For everyone</span></div><div class="bstat"><b>Free</b><span>To add</span></div></div>
    <section class="bsec"><div class="eyebrow">What it does</div><h2>What Prism has</h2><p>Add the bot, and everything below is ready to use.</p><div class="grid g3">${feats.map((f) => `<div class="card bfeat"><div class="ic">${f[0]}</div><h3>${f[1]}</h3><p class="mut small">${f[2]}</p><ul>${f[3].map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>
    <section class="bsec"><div class="eyebrow">Get started</div><h2>Up and running in 3 steps</h2><p>You need Manage Server permission to add the bot.</p><div class="bsteps"><div class="bstep"><h3>Add the bot</h3><p class="mut small" style="margin-top:6px">Use the Add button above and pick your server.</p></div><div class="bstep"><h3>Run /setup</h3><p class="mut small" style="margin-top:6px">Run /setup to pick your roles, channels, tickets and more.</p></div><div class="bstep"><h3>Need more?</h3><p class="mut small" style="margin-top:6px">Email prismdevs1@gmail.com or join the Prism Discord.</p></div></div></section>
    <section class="bsec"><div class="eyebrow">Commands</div><h2>All commands</h2><p>The tag shows who can use each command.</p><div class="bfilter" id="bf">${cats.map((c) => `<button class="chip ${c.id === 'all' ? 'on' : ''}" data-c="${esc(c.id)}">${esc(c.label)}</button>`).join('')}</div><div id="bc"></div></section>
    <div class="bcta"><h2>Add Prism to your server</h2><p>It takes a few seconds.</p>${add('bw')}</div>`;
    const draw = (c) => { $('#bc').innerHTML = b.commands.filter((x) => c === 'all' || x.category === c).map((x) => `<div class="bcmd"><div><code>${esc(x.name)}</code> <span class="mut small">${esc(x.desc)}</span><div class="u"><code>${esc(x.usage)}</code></div></div><span class="lvl ${esc(x.level)}">${esc(lv[x.level] || x.level || '')}</span></div>`).join(''); };
    draw('all'); document.querySelectorAll('#bf .chip').forEach((el) => el.onclick = () => { document.querySelectorAll('#bf .chip').forEach((o) => o.classList.remove('on')); el.classList.add('on'); draw(el.dataset.c); });
  } catch (e) { $('#bt').innerHTML = errBox(e.message); }
}
function discord() { const l = CFG.links.discordInvite; main.innerHTML = `<div class="wrap"><div class="done-box"><h2>Discord</h2><p class="mut" style="margin:12px 0 22px">${l ? 'Join the Prism server.' : 'The invite link has not been set yet. The site owner can add it in web/content/site.js.'}</p>${l ? `<a class="btn pri" href="${esc(l)}" target="_blank" rel="noopener">Join server</a>` : ''}</div></div>`; }
const msg = (t, m) => { main.innerHTML = `<div class="wrap"><div class="done-box"><h2>${t}</h2><p class="mut" style="margin:12px 0 22px">${m}</p><a class="btn" href="#/">Home</a></div></div>`; };


// ---------- order page (customer + staff) ----------
let timer = null;
const when = (t) => new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
async function orderView(ref, q, staff) {
  const T = q.get('t') || tok(ref) || '';
  const base = staff ? `/api/staff/order/${ref}` : `/api/order/${ref}`;
  const qs = staff ? '' : `?t=${encodeURIComponent(T)}`;
  const call = async (path, body) => { const r = await fetch(base + path + qs, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Failed'); return j; };
  main.innerHTML = `<div class="wrap" style="padding:48px 24px 80px"><div id="ov">${skels(1)}</div></div>`;
  let keep = ''; // keep typed message while refreshing
  const load = async (first) => {
    let o; try { o = await get(base + qs); } catch (e) { $('#ov') && ($('#ov').innerHTML = (staff && e.message.includes('Log in') ? `<div class="empty">${esc(e.message)}<br><a class="btn pri sm" style="margin-top:14px" href="/auth/discord">Log in with Discord</a></div>` : errBox(e.message))); return; }
    const box = $('#ov'); if (!box) return; const old = $('#mi'); if (old) keep = old.value;
    const stages = ['Started', 'In progress', 'Ready for review', 'Final touches', 'Complete'];
    box.innerHTML = `<div class="crumb">${staff ? '<a href="#/staff">Staff panel</a>' : '<a href="#/store">Store</a>'} / ${esc(o.ref)}</div>
    <div class="sec-h"><div><div class="eyebrow">${staff ? 'Staff view' : 'Your order'}</div><h1 style="font-size:36px">${esc(o.service)}</h1>${staff ? '' : '<button class="btn sm" id="cp" style="float:right;margin-left:12px">Copy order link</button>'}<p class="mut small" style="margin-top:6px">Reference ${esc(o.ref)} · placed ${when(o.createdAt)}${o.customer ? ' · ' + esc(o.customer) : ''}</p></div>${badge(o.status)}</div>
    <div class="cols"><div>
      <div class="card"><h3>Progress</h3><div class="bar"><i style="width:${o.progress * 20}%"></i></div><p class="small mut">${o.progress ? `<b style="color:var(--tx)">${esc(o.level)}</b> (${o.progress * 20}%)` : (o.claimed ? 'Claimed. Work will start soon.' : 'Waiting for a team member to claim your order.')}${o.queue && o.queue.position ? `</p><div class="pillrow" style="margin:12px 0 0"><span class="pill">Queue position #${o.queue.position}</span><span class="pill">${o.queue.waiting} waiting</span><span class="pill">${o.queue.inProgress} in progress</span></div><p class="small mut">` : ''}${o.note ? ' · ' + esc(o.note) : ''}</p>
      ${staff && o.open ? (o.canClaim ? '<button class="btn pri" id="claim" style="margin-top:12px">Claim this order</button>' : o.isHandler ? `<div class="row" style="margin-top:14px">${stages.map((n, i) => `<button class="btn sm pg" data-s="${i + 1}">${i + 1}. ${n}</button>`).join('')}</div><div class="fld" style="margin:14px 0 0"><input class="input" id="pn" placeholder="Optional note for the customer" maxlength="200"></div>` : '<p class="small mut" style="margin-top:10px">Claimed by another staff member.</p>') : ''}</div>
      ${staff ? `<div class="card" style="margin-top:16px"><h3>Order details</h3><div class="rev" style="margin-top:10px">${Object.entries(o.answers || {}).map(([k, v]) => `<div><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div></div>` : ''}
      <div class="card" style="margin-top:16px"><h3>Deliveries</h3>${o.deliveries.length ? o.deliveries.map((d) => `<div class="rev" style="margin-top:10px"><div><small>${when(d.at)}</small><span>${esc(d.note || '')}</span>${d.url ? `<br><a class="row-l" href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.url)}</a>` : ''}</div></div>`).join('') : '<p class="mut small" style="margin-top:8px">Nothing delivered yet. Finished work will appear here and in your Discord DMs.</p>'}
      ${staff && o.open && o.isHandler ? `<div class="fld" style="margin:16px 0 8px"><label for="du">Link to the finished work</label><input class="input" id="du" placeholder="https://..."></div><div class="fld" style="margin:0 0 12px"><input class="input" id="dn" placeholder="Note (optional)" maxlength="500"></div><button class="btn pri sm" id="dl">Send delivery</button>` : ''}</div>
      ${o.hasTranscript ? `<p style="margin-top:16px"><a class="btn sm" href="${staff ? '/api/staff/order/' : '/api/order/'}${esc(o.ref)}/transcript${qs}">Download transcript</a></p>` : ''}
      ${staff && o.open ? `<div class="card" style="margin-top:16px"><h3>Close order</h3><div class="fld" style="margin:10px 0"><input class="input" id="cr" placeholder="Reason" maxlength="300"></div><button class="btn sm" id="cl">Close &amp; save transcript</button></div>` : ''}
    </div><div><div class="card" style="padding:0"><div style="padding:18px 22px 0"><h3>Messages</h3><p class="small mut">Synced with the order channel in Discord.</p></div><div class="chat" style="border:0;height:420px"><div class="msgs" id="msgs">${o.messages.length ? o.messages.map((m) => `<div class="m ${(staff ? m.role === 'staff' : m.role === 'client') ? 'me' : ''}"><small>${esc(m.name)} · ${m.role === 'staff' ? 'Staff' : 'Customer'} · ${when(m.at)}</small>${esc(m.text)}</div>`).join('') : '<div class="empty" style="margin:auto;border:0">No messages yet.</div>'}</div>
      ${o.open ? `<form class="send" id="sf"><input class="input" id="mi" placeholder="Write a message" maxlength="1500" autocomplete="off"><button class="btn pri">Send</button></form>` : '<div class="send mut small">This order is closed.</div>'}</div></div></div></div>`;
    $('#cp') && ($('#cp').onclick = () => { navigator.clipboard?.writeText(location.href); toast('Order link copied'); });
    const ms = $('#msgs'); if (ms) ms.scrollTop = ms.scrollHeight;
    const mi = $('#mi'); if (mi) { mi.value = keep; if (!first && keep) mi.focus(); }
    const act = (el, path, body, ok) => el && (el.onclick = async () => { el.classList.add('load'); el.disabled = true; try { await call(path, typeof body === 'function' ? body() : body); toast(ok); await load(); } catch (e) { toast(e.message); el.classList.remove('load'); el.disabled = false; } });
    act($('#claim'), '/claim', {}, 'Order claimed');
    document.querySelectorAll('.pg').forEach((b) => act(b, '/progress', () => ({ stage: Number(b.dataset.s), note: $('#pn').value }), 'Progress updated'));
    act($('#dl'), '/deliver', () => ({ url: $('#du').value, note: $('#dn').value }), 'Delivery sent');
    act($('#cl'), '/close', () => ({ reason: $('#cr').value }), 'Order closed');
    const sf = $('#sf'); if (sf) sf.onsubmit = async (e) => { e.preventDefault(); const t = mi.value.trim(); if (!t) return; keep = ''; mi.value = ''; try { await call('/message', { text: t }); await load(); } catch (er) { toast(er.message); } };
  };
  await load(true); clearInterval(timer); timer = setInterval(() => { if (!/#\/(o|staff)\//.test(location.hash) || document.activeElement?.tagName === 'INPUT') return; load(); }, 8000);
}
async function staffPanel() {
  main.innerHTML = `<div class="wrap" style="padding:48px 24px 80px"><div class="eyebrow">Staff</div><h1>Staff panel</h1><div id="sp" style="margin-top:28px">${skels(1)}</div></div>`;
  try {
    const d = await get('/api/staff/overview');
    $('#sp').innerHTML = `<h3 style="margin-bottom:12px">Website orders</h3>${d.orders.length ? `<table class="tbl"><tr><th>Reference</th><th>Service</th><th>Customer</th><th>Status</th><th>Progress</th><th>Placed</th></tr>${d.orders.map((o) => `<tr><td><a class="row-l" href="#/staff/${esc(o.ref)}">${esc(o.ref)}</a></td><td>${esc(o.service)}</td><td>${esc(o.customer)}</td><td>${badge(o.status)}</td><td>${o.progress * 20}%</td><td>${when(o.createdAt)}</td></tr>`).join('')}</table>` : '<div class="empty">No website orders yet.</div>'}
    <h3 style="margin:40px 0 12px">Transcripts</h3>${d.transcripts.length ? `<table class="tbl"><tr><th>Type</th><th>#</th><th>Closed</th><th>Reason</th><th></th></tr>${d.transcripts.map((t) => `<tr><td>${esc(t.type)}</td><td>${esc(t.number)}</td><td>${when(t.at)}</td><td>${esc((t.reason || '').slice(0, 60))}</td><td><a class="row-l" href="/api/staff/transcript/${esc(t.id)}" target="_blank">View</a></td></tr>`).join('')}</table>` : '<div class="empty">No transcripts saved yet. They appear when tickets are closed.</div>'}`;
  } catch (e) { $('#sp').innerHTML = e.message.includes('Log in') ? `<div class="empty">${esc(e.message)}<br><a class="btn pri sm" style="margin-top:14px" href="/auth/discord">Log in with Discord</a></div>` : errBox(e.message); }
}
function reveal() { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 }); document.querySelectorAll('.reveal').forEach((el) => io.observe(el)); }


// ---------- owner panel (open / delayed / closed) ----------
async function ownerPanel() {
  main.innerHTML = `<div class="wrap" style="padding:48px 24px 80px"><div class="eyebrow">Owner</div><h1>Owner panel</h1><p class="mut" style="margin:10px 0 28px;max-width:600px">Set a whole category or a single service to Open, Delayed or Closed. Closed services cannot be ordered. Delayed services show a warning.</p><div id="op">${skels(1)}</div></div>`;
  try {
    const d = await services(); let st = (await get('/api/owner/status')).status;
    const set = async (id, status) => { try { st = (await (await fetch('/api/owner/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) })).json()).status; SVC = null; toast('Updated'); draw(); } catch { toast('Failed'); } };
    const seg = (id) => `<div class="seg">${['open', 'delayed', 'closed'].map((x) => `<button class="${(st[id] || 'open') === x ? 'on ' + x : ''}" data-id="${esc(id)}" data-s="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div>`;
    const draw = () => { $('#op').innerHTML = d.categories.map((c) => `<div class="card" style="margin-bottom:14px"><div class="sec-h" style="margin:0"><div><h3>${esc(c.label)}</h3><p class="small mut">Whole category</p></div>${seg(c.id)}</div><details style="margin-top:14px"><summary>Individual services</summary><div class="in">${d.services.filter((x) => x.category === c.id).map((x) => `<div class="rule" style="align-items:center;justify-content:space-between"><span>${esc(x.name)}</span>${seg(x.id)}</div>`).join('')}</div></details></div>`).join(''); document.querySelectorAll('.seg button').forEach((b) => b.onclick = () => set(b.dataset.id, b.dataset.s)); };
    draw();
  } catch (e) { $('#op').innerHTML = e.message.includes('Log in') ? `<div class="empty">${esc(e.message)}<br><a class="btn pri sm" style="margin-top:14px" href="/auth/discord">Log in with Discord</a></div>` : errBox(e.message); }
}
// ---------- Ctrl+K search palette ----------
async function openPalette() {
  if ($('#pal')) return; const d = await services().catch(() => null); if (!d) return;
  const el = document.createElement('div'); el.id = 'pal'; el.innerHTML = `<div class="pbox" role="dialog" aria-label="Search"><input class="input" id="pi" placeholder="Search services and pages" autocomplete="off"><div id="pl"></div></div>`; document.body.appendChild(el);
  const pages = [['Store', '#/store'], ['How It Works', '#/how'], ['Rules & Guidelines', '#/rules'], ['Track an order', '#/track'], ['Prism Bot', '#/bot']];
  let idx = 0, items = [];
  const draw = () => { const t = $('#pi').value.toLowerCase(); items = [...pages.map((p) => ({ n: p[0], h: p[1], t: 'Page' })), ...d.services.map((s) => ({ n: s.name, h: '#/store/' + s.id, t: d.categories.find((c) => c.id === s.category)?.label }))].filter((x) => x.n.toLowerCase().includes(t)).slice(0, 8); idx = 0; $('#pl').innerHTML = items.map((x, i) => `<a href="${x.h}" class="pi ${i === 0 ? 'on' : ''}"><span>${esc(x.n)}</span><small>${esc(x.t)}</small></a>`).join('') || '<div class="empty" style="border:0">Nothing found</div>'; };
  const close = () => el.remove();
  el.onclick = (e) => { if (e.target === el || e.target.closest('a')) close(); };
  $('#pi').oninput = draw; $('#pi').onkeydown = (e) => { const a = [...document.querySelectorAll('.pi')]; if (e.key === 'Escape') close(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); idx = (idx + (e.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length; a.forEach((x, i) => x.classList.toggle('on', i === idx)); } else if (e.key === 'Enter' && items[idx]) { location.hash = items[idx].h; close(); } };
  draw(); $('#pi').focus();
}
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); } });
// saved-service stars
document.addEventListener('click', (e) => { const b = e.target.closest('[data-fav]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const id = b.dataset.fav; let l = favs(); l = l.includes(id) ? l.filter((x) => x !== id) : [...l, id]; try { localStorage.ec_fav = JSON.stringify(l); } catch {} document.querySelectorAll(`[data-fav="${id}"]`).forEach((x) => x.classList.toggle('on', l.includes(id))); toast(l.includes(id) ? 'Saved' : 'Removed from saved'); }, true);
// premium touches: scroll progress, nav shadow, card spotlight
addEventListener('scroll', () => { const h = document.documentElement; $('#sprog').style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight || 1)) * 100 + '%'; $('#nav').classList.toggle('stuck', h.scrollTop > 8); }, { passive: true });
document.addEventListener('mousemove', (e) => { const c = e.target.closest?.('.card'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); });

// ---------- router ----------
async function route() {
  if (!CFG) { try { CFG = await get('/api/config'); services().then(renderChrome).catch(() => {}); renderChrome(); } catch (e) { main.innerHTML = errBox('Could not reach the server.'); return; } }
  const [p, qs] = (location.hash.slice(1) || '/').split('?'); const q = new URLSearchParams(qs || ''); const seg = p.split('/').filter(Boolean);
  clearInterval(timer); setActive(seg[0] || ''); scrollTo({ top: 0 });
  try {
    if (!seg.length) await home();
    else if (seg[0] === 'store') seg[1] ? await service(seg[1]) : await store(q);
    else if (seg[0] === 'order' && seg[1]) await order(seg[1]);
    else if (seg[0] === 'how') how();
    else if (seg[0] === 'track') await track(q);
    else if (seg[0] === 'orders') await orders();
    else if (seg[0] === 'o' && seg[1]) await orderView(seg[1], q, false);
    else if (seg[0] === 'owner') await (window.ownerPanelV2 || ownerPanel)();
    else if (window.XR && window.XR[seg[0]]) await window.XR[seg[0]](seg, q);
    else if (seg[0] === 'staff') seg[1] ? await orderView(seg[1], q, true) : await staffPanel();
    else if (seg[0] === 'rules') await rules();
    else if (seg[0] === 'bot') await bot();
    else if (seg[0] === 'discord') discord();
    else if (seg[0] === 'login-failed') msg('Login failed', 'Discord login did not complete. Please try again.');
    else if (seg[0] === 'login-unavailable') msg('Login not set up', 'Discord login needs DISCORD_CLIENT_SECRET in the .env file.');
    else msg('Page not found', 'That page does not exist.');
  } catch (e) { main.innerHTML = `<div class="wrap" style="padding:60px 24px">${errBox(e.message)}</div>`; }
}
addEventListener('hashchange', route); route();
new MutationObserver(() => reveal()).observe(main, { childList: true, subtree: true });

document.addEventListener('click', (e) => { const b = e.target.closest('.btn,.chip'); if (!b) return; const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), x = document.createElement('span'); x.className = 'rip'; x.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`; b.appendChild(x); setTimeout(() => x.remove(), 650); });
(() => { const i = $('#intro'); if (!i) return; let seen = false; try { seen = sessionStorage.ec_intro; sessionStorage.ec_intro = 1; } catch {} if (seen) { i.remove(); return; } document.body.style.overflow = 'hidden'; setTimeout(() => { i.classList.add('out'); document.body.style.overflow = ''; setTimeout(() => i.remove(), 900); }, 2300); })();
