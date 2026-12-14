/* PRISM FX: aurora, particles, page transition, scroll reveal, card tilt + spotlight. Respects Reduce motion. */
(() => {
  const B = document.body, main = document.getElementById('main'); if (!main) return;
  const still = () => B.classList.contains('nomotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  B.insertAdjacentHTML('afterbegin', '<div id="fxbg"><i></i><i></i><i></i></div><canvas id="fxc"></canvas>');

  /* drifting particles that link up and move away from the cursor */
  const cv = document.getElementById('fxc'), g = cv.getContext('2d'); let W = 0, H = 0, D = 1, P = [], mx = -999, my = -999;
  const size = () => { D = Math.min(devicePixelRatio || 1, 1.5); W = cv.width = innerWidth * D; H = cv.height = innerHeight * D; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    P = Array.from({ length: Math.min(70, Math.floor(innerWidth * innerHeight / 24000)) }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3 * D, vy: (Math.random() - .5) * .3 * D, r: (Math.random() * 1.3 + .5) * D })); };
  size(); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 200); });
  addEventListener('pointermove', (e) => { mx = e.clientX * D; my = e.clientY * D; }, { passive: true });
  const tick = () => {
    g.clearRect(0, 0, W, H);
    if (document.hidden || still()) return setTimeout(tick, 800);
    for (let i = 0; i < P.length; i++) { const p = P[i];
      p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = p.x - mx, dy = p.y - my, dm = Math.hypot(dx, dy); if (dm > 0 && dm < 140 * D) { p.x += dx / dm * .8; p.y += dy / dm * .8; }
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fillStyle = 'rgba(190,185,255,.55)'; g.fill();
      for (let j = i + 1; j < P.length; j++) { const q = P[j], d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 130 * D) { g.strokeStyle = `rgba(150,140,255,${(1 - d / (130 * D)) * .22})`; g.lineWidth = D * .8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); } } }
    requestAnimationFrame(tick);
  };
  tick();

  /* page transition + scroll reveal. Only runs for 1.8s after a page loads, so live-refreshing panels never flash. */
  let t0 = Date.now(), sched = 0;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const el = e.target; io.unobserve(el); el.classList.add('in'); setTimeout(() => el.classList.remove('fxr', 'in'), 1300 + (parseInt(el.style.getPropertyValue('--d')) || 0)); }), { threshold: .08, rootMargin: '0px 0px -5% 0px' });
  const SEL = '.card,h1,h2,.lead,.eyebrow,.grid>*,.bhero,.ph,.chip,.stbanner';
  const scan = () => { sched = 0; if (still() || Date.now() - t0 > 1800) return;
    main.querySelectorAll(SEL).forEach((el) => { if (el.dataset.fx || el.closest('#obody,#sp,#stb,.kbd-m') || el.parentElement.closest('.fxr')) return;
      el.dataset.fx = 1; el.style.setProperty('--d', Math.min([...el.parentElement.children].indexOf(el), 8) * 70 + 'ms'); el.classList.add('fxr'); io.observe(el); }); };
  new MutationObserver((m) => { if (m.some((x) => x.target === main) && !still()) { t0 = Date.now(); main.classList.remove('fxp'); void main.offsetWidth; main.classList.add('fxp'); } if (!sched) sched = requestAnimationFrame(scan); }).observe(main, { childList: true, subtree: true });
  scan();

  /* cards: cursor spotlight + gentle 3D tilt (mouse devices only) */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', (e) => { const c = e.target.closest && e.target.closest('.card'); if (!c || c.closest('#obody,#sp')) return;
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      if (!still() && r.width < 560 && r.height < 520) c.style.transform = `perspective(900px) rotateX(${((y / r.height) - .5) * -7}deg) rotateY(${((x / r.width) - .5) * 7}deg) translateY(-4px)`; }, { passive: true });
    document.addEventListener('pointerout', (e) => { const c = e.target.closest && e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  }
})();
