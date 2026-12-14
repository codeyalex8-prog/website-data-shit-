/* Setup tutorial page for the public Prism bot (#/tutorial) */
(() => {
  const STEPS = [
    ['Add Prism to your server', 'You need the <b>Manage Server</b> permission. Click <b>Add Prism</b>, pick your server and press Authorise. Leave every permission ticked: the bot needs them to moderate and run tickets.', '', '<a class="btn pri sm" href="#/bot">Get the bot</a>'],
    ['Move the Prism role up', 'Open <b>Server Settings &rarr; Roles</b> and drag the <b>Prism</b> role above the roles it should manage (members, moderators). Discord only lets a bot manage roles that sit below its own.'],
    ['Open the setup panel', 'Type this in any channel. Only administrators can use it. You get one panel with a menu: Overview, Permissions, Channels, Welcome, Panel Content, Automod and Post Panels.', '/setup'],
    ['Permissions and channels', 'Under <b>Permissions</b> pick the roles that can ban, kick, moderate and staff tickets. Under <b>Channels</b> choose where each panel goes, your log channel and the ticket category.'],
    ['Welcome message', 'Open <b>Welcome</b>, write the title and message and pick the roles new members get automatically. You can use {user} {username} {server} and {count}. Preview it any time with:', '/testwelcome'],
    ['Panel content and automod', '<b>Panel Content</b> is where you add FAQ questions, rules and self roles. <b>Automod</b> has one-tap switches for invite links, mass mentions and spam.'],
    ['Post your panels', 'Open <b>Post Panels</b> and publish. Tickets, FAQ, rules and self roles appear in the channels you chose, and they update by themselves when you change the content later.'],
  ];
  const FIX = [['Slash commands missing', 'New commands can take a few minutes to appear. Press Ctrl+R in Discord to refresh it.'], ['Cannot ban or give roles', 'Move the Prism role higher (step 2) and check it still has its permissions.'], ['Panel did not post', 'Make sure Prism can View Channel and Send Messages in the channel you picked.']];
  const KEY = 'prism_tut';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const save = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
  /* animated walkthrough: [seconds, voiceover line (also the subtitle), animated scene] */
  const R = (t, d) => `<div class="r in1" style="--d:${d}s">${t}</div>`;
  const SC = [
    [5.7, "Hey! In the next minute I'll show you how to set up Prism in your server. It's really quick.", `<div class="s1 in1"><img class="lg" src="/assets/logo.png" alt=""><b>Set up Prism</b><span>in about a minute</span></div>`],
    [8, "First, click Add Prism, choose your server, and hit Authorise. Leave all the permissions ticked so everything works.", `<div class="dc"><b>Add Prism to a server</b>${R('My Server &#9662;', .3)}${['Manage Roles', 'Manage Channels', 'Kick &amp; Ban', 'Moderate Members'].map((p, i) => R('&#10003; ' + p, .7 + i * .4)).join('')}<div class="ab">Authorise</div></div>`],
    [10.5, "Next, open Server Settings, then Roles, and drag the Prism role above the roles it needs to manage. Discord only lets bots control roles below their own.", `<div class="dc"><b>Server Settings &rarr; Roles</b><div class="rl"><div class="rr" style="top:0">Admin</div><div class="rr" style="top:46px">Moderator</div><div class="rr rdn" style="top:92px">Members</div><div class="rr pr" style="top:138px">Prism</div></div></div>`],
    [11.2, "Now type slash setup in any channel. You'll get one panel with everything you need: permissions, channels, welcome message, panel content, automod and posting.", `<div class="col"><div class="dc"><span class="tp">/setup</span></div><div class="dc chips">${['Overview', 'Permissions', 'Channels', 'Welcome', 'Panel Content', 'Automod', 'Post Panels'].map((p, i) => `<span class="in1" style="--d:${2.4 + i * .2}s">${p}</span>`).join('')}</div></div>`],
    [10.3, "Under Permissions, pick which roles can ban, kick, moderate, and run tickets. Under Channels, choose where each panel goes, plus your log channel.", `<div class="two"><div class="dc"><b>Permissions</b>${['Ban', 'Kick', 'Moderator', 'Tickets'].map((p, i) => R(p + '<em>@Staff</em>', .4 + i * .5)).join('')}</div><div class="dc"><b>Channels</b>${['#panels', '#logs', '#tickets'].map((p, i) => R(p, 5.2 + i * .5)).join('')}</div></div>`],
    [10.1, "In Welcome, write your message and choose the roles new members get automatically. Use placeholders like user and server, and preview it with slash test welcome.", `<div class="dc"><b>Welcome message</b><div class="r wm"><span class="w1">Welcome {user} to {server}!</span><span class="w2">Welcome @Alex to My Server!</span></div>${R('Auto role <em>@Member</em>', 3.6)}</div>`],
    [10.05, "Add your FAQ questions, rules, and self roles in Panel Content. Then flip on automod to block invite links, mass mentions, and spam.", `<div class="dc"><b>Automod</b>${['Invite links', 'Mass mentions', 'Spam'].map((p, i) => `<div class="r tg">${p}<i style="--d:${6 + i * 1.2}s"></i></div>`).join('')}<div class="chips" style="margin-top:10px">${['FAQ', 'Rules', 'Self roles'].map((p, i) => `<span class="in1" style="--d:${1 + i * .4}s">${p}</span>`).join('')}</div></div>`],
    [10.45, "Finally, open Post Panels and publish. Your tickets, FAQ, rules and self roles appear instantly, and they update on their own whenever you make changes.", `<div class="dc"><div class="ab" style="animation-delay:2.2s">Publish panels</div>${['Tickets', 'FAQ', 'Rules', 'Self roles'].map((p, i) => `<div class="r pc in1" style="--d:${3.6 + i * 1.4}s">${p}</div>`).join('')}</div>`],
    [6, "And that's it! Prism is ready to go. If you get stuck, just message us and we'll help.", `<div class="s1"><div class="ck">&#10003;</div><b class="in1" style="--d:.6s">Prism is ready</b><span class="in1" style="--d:1s">Questions? Message us anytime.</span></div>`],
  ];
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function tvp(root) {
    root.innerHTML = '<video class="tvv" src="/assets/tutorial.mp4" poster="/assets/banner.png" controls playsinline preload="metadata"></video>';
  }
  window.XR = window.XR || {};
  window.XR.tutorial = () => {
    const main = document.getElementById('main'); let done = load();
    main.innerHTML = `<div class="tut"><div class="eyebrow">Tutorial</div><h1>Set up Prism in 5 minutes</h1><p class="lead">Watch the walkthrough, then tick the steps off below.</p>
    <div class="tvp" id="tvp"></div>
    <div class="tprog"><i></i></div><small class="mut" id="tcount"></small>
    <div class="tsteps">${STEPS.map((s, i) => `<div class="card tstep" data-i="${i}"><button class="tnum" title="Mark as done" aria-label="Mark step ${i + 1} as done">${i + 1}</button><div><h3>${s[0]}</h3><p>${s[1]}</p>${s[2] ? `<code>${s[2]}</code>` : ''}${s[3] ? `<div style="margin-top:12px">${s[3]}</div>` : ''}</div></div>`).join('')}</div>
    <h2 style="margin:40px 0 14px;font-size:22px">If something goes wrong</h2>
    <div class="tfix">${FIX.map((f) => `<div class="card"><h3 style="font-size:16px">${f[0]}</h3><p class="mut small" style="margin:6px 0 0;line-height:1.6">${f[1]}</p></div>`).join('')}</div>
    <div class="card tcta"><div><h3>Stuck on a step?</h3><p class="mut small" style="margin:4px 0 0">Message us and we will help you get set up.</p></div><div class="row" style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn pri" href="#/bot">Add Prism</a><a class="btn" href="#/contact">Get help</a></div></div></div>`;
    const paint = () => { const n = done.length; main.querySelector('.tprog i').style.width = (n / STEPS.length * 100) + '%'; main.querySelector('#tcount').textContent = n === STEPS.length ? 'All done. Prism is ready to go!' : `${n} of ${STEPS.length} steps done`; main.querySelectorAll('.tstep').forEach((el) => el.classList.toggle('done', done.includes(+el.dataset.i))); };
    main.querySelectorAll('.tnum').forEach((b) => b.onclick = () => { const i = +b.closest('.tstep').dataset.i; done = done.includes(i) ? done.filter((x) => x !== i) : [...done, i]; save(done); paint();
      if (done.length === STEPS.length) { try { confetti(); } catch {} try { toast('All set! Prism is ready.'); } catch {} } });
    paint(); tvp(main.querySelector('#tvp'));
  };
  /* a refresh on #/tutorial routes before this file has loaded, so route again */
  if (/^#\/tutorial/.test(location.hash) && typeof route === 'function') route();
})();
