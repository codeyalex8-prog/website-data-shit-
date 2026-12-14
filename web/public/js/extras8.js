// Prism extras8: News page, home news strip, status subscriptions, customer reviews.
(() => {
  const E = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const J = async (u, o) => { const r = await fetch(u, o), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Failed'); return j; };
  const post = (u, b) => J(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const item = (n) => `<div class="card" style="margin-bottom:14px"><div class="trow"><h3>${E(n.title)}</h3><small class="mut">${new Date(n.at).toLocaleDateString()}</small></div><p class="mut" style="margin-top:8px;white-space:pre-wrap">${E(n.body)}</p></div>`;

  /* 1: News page + footer link + home strip */
  window.XR.news = async () => {
    main.innerHTML = '<div class="wrap" style="max-width:820px;padding:48px 24px 80px"><div class="eyebrow">Updates</div><h1>News</h1><div id="nws" style="margin-top:24px"></div></div>';
    try { const l = await J('/api/news'); $('#nws').innerHTML = l.map(item).join('') || '<div class="empty">No announcements yet.</div>'; } catch (e) { $('#nws').innerHTML = errBox(e.message); }
  };
  const fl = () => { const f = document.querySelector('.fnav'); if (f && !document.getElementById('nl8')) f.insertAdjacentHTML('beforeend', '<a class="btn sm" id="nl8" href="#/news">News</a>'); }; setInterval(fl, 1500);
  const _h = home; home = async function () { await _h(); try { const l = (await J('/api/news')).slice(0, 2); if (!l.length || document.getElementById('nstrip')) return; const at = document.querySelector('.ctaband'); at?.insertAdjacentHTML('beforebegin', `<section id="nstrip"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">Latest</div><h2>News &amp; updates</h2></div><a class="btn sm" href="#/news">All news</a></div>${l.map(item).join('')}</div></section>`); } catch {} };

  /* 2: status subscriptions (DM when an incident opens, updates or resolves) */
  const _s = window.XR.status; window.XR.status = async function () { await _s.apply(this, arguments);
    const h = document.querySelector('main h1'); if (!h || document.getElementById('subb')) return;
    h.insertAdjacentHTML('afterend', '<button class="btn pri sm" id="subb" style="margin:10px 10px 0 0">Notify me by Discord DM</button>');
    const b = document.getElementById('subb'); let on = false;
    const lab = () => { b.textContent = on ? 'Subscribed. Click to unsubscribe' : 'Notify me by Discord DM'; b.classList.toggle('pri', !on); };
    if (!CFG.user) b.onclick = () => (location.href = '/auth/discord');
    else { J('/api/status/sub').then((r) => { on = r.subscribed; lab(); }).catch(() => {}); b.onclick = async () => { try { on = (await post('/api/status/sub', { on: !on })).subscribed; lab(); toast(on ? 'You will get a DM on incidents' : 'Unsubscribed'); } catch (e) { toast(e.message); } }; }
  };

  /* 3: customers can leave a review once an order is completed (owner approves it first) */
  const _p = window.XR.profile; window.XR.profile = async function () { await _p.apply(this, arguments);
    const w = document.querySelector('main .wrap'); if (!w || !CFG.user || document.getElementById('rvc')) return;
    let r; try { r = await J('/api/review'); } catch { return; }
    w.insertAdjacentHTML('beforeend', `<div class="card" id="rvc" style="margin-top:16px"><h3>Leave a review</h3>${r.pending ? '<p class="mut small" style="margin-top:8px">Thanks! Your review is waiting for approval.</p>' : r.eligible ? `<div class="fld" style="margin-top:10px"><label>Stars</label><div class="xsel-w"><select id="rvs"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></div></div><div class="fld"><label>Your review</label><textarea id="rvt" maxlength="300" style="min-height:90px" placeholder="How was your order?"></textarea></div><button class="btn pri sm" id="rvb">Send review</button>` : '<p class="mut small" style="margin-top:8px">You can leave a review once one of your orders is completed.</p>'}</div>`);
    document.getElementById('rvb')?.addEventListener('click', async () => { try { await post('/api/review', { stars: document.getElementById('rvs').value, text: document.getElementById('rvt').value }); toast('Review sent for approval'); window.XR.profile(); } catch (e) { toast(e.message); } });
  };
})();

/* the first route() on page load runs before the newer status page is defined; redo it once everything has loaded */
if (/^#\/status/.test(location.hash) && typeof route === 'function') route();
