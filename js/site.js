/* BigValBuilds portfolio: page behaviour. The scroll engine (scrollcraft.js)
   pins acts and publishes --sc-p; this file adds the bespoke parts. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  if (window.ScrollCraft) ScrollCraft.mount(document.body);

  /* ---------------------------------------------------------- theme -- */
  function setTheme(t) {
    doc.setAttribute('data-theme', t);
    try { localStorage.setItem('bv-theme', t); } catch (e) {}
    var b = $('[data-theme-toggle]');
    if (b) b.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    var s = $('[data-theme-switch]');
    if (s) s.setAttribute('aria-checked', String(t === 'dark'));
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#14161a' : '#f3f4f6');
  }
  setTheme(doc.getAttribute('data-theme') || 'dark');
  $$('[data-theme-toggle], [data-theme-switch]').forEach(function (b) {
    b.addEventListener('click', function () { setTheme(doc.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
  });

  /* ----------------------------------------------------------- menu -- */
  var menu = $('#menu'), menuBtn = $('[data-menu-toggle]');
  function closeMenu() { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; menuBtn.focus(); }
  menuBtn.addEventListener('click', function () {
    menu.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden';
    var first = $('a', menu); if (first) first.focus();
  });
  $('[data-menu-close]').addEventListener('click', closeMenu);
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) closeMenu(); });

  /* ------------------------------------------------- services peek -- */
  $$('.svc').forEach(function (li) {
    function on() {
      $$('.svc').forEach(function (x) { x.classList.toggle('is-on', x === li); });
      $$('.peek').forEach(function (p) { p.classList.toggle('is-on', p.classList.contains('peek--' + li.dataset.preview)); });
    }
    li.addEventListener('mouseenter', on);
    li.addEventListener('focusin', on);
  });

  /* ------------------------------------- live automation (signature) -- */
  var auto = $('#automation');
  var steps = $$('[data-step]', auto);
  var nodes = $$('.flow__n', auto);
  var status = $('[data-auto-status]', auto);
  var cutoffs = [0.05, 0.17, 0.29, 0.41, 0.55, 0.69, 0.83]; // step n turns on at cutoffs[n-1]
  var lastStep = -1;
  function stepAt(p) { var n = 0; for (var i = 0; i < cutoffs.length; i++) if (p >= cutoffs[i]) n = i + 1; return n; }
  function renderAuto(n) {
    if (n === lastStep) return; lastStep = n;
    steps.forEach(function (el) {
      var s = +el.dataset.step, until = el.dataset.until ? +el.dataset.until : Infinity;
      el.classList.toggle('is-on', n >= s && n < until);
    });
    nodes.forEach(function (el) { el.classList.toggle('is-cur', +el.dataset.step === Math.min(n, 6)); });
    if (status) status.textContent = n === 4 ? 'typing…' : 'online';
  }

  /* ------------------------------------------------------ timeline -- */
  var clipsDef = [
    ['top', 'Intro', ''], ['about', 'About', ''], ['services', 'Services', ''], ['work', 'Sakoni', 'web'],
    ['builds', 'Builds', 'web'], ['automation', 'Automation', 'auto'], ['concepts', 'Concepts', 'web'],
    ['video', 'Video', 'video'], ['process', 'Process', ''], ['faq', 'FAQ', ''], ['contact', 'Contact', '']
  ];
  var track = $('[data-tl-track]'), head = $('[data-tl-head]'), tc = $('[data-tl-tc]');
  var clips = clipsDef.map(function (d) {
    var sec = document.getElementById(d[0]);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tl__clip'; b.textContent = d[1]; b.dataset.k = d[2];
    b.setAttribute('aria-label', 'Go to ' + d[1]);
    b.addEventListener('click', function () { window.scrollTo({ top: sec.offsetTop + 1, behavior: reduce ? 'auto' : 'smooth' }); });
    track.insertBefore(b, head);
    return { sec: sec, btn: b, top: 0 };
  });
  var docH = 1, vh = innerHeight, trackW = 0;
  // all layout reads happen here (load/resize), never inside the scroll frame
  function layoutTimeline() {
    vh = innerHeight; docH = Math.max(1, document.documentElement.scrollHeight - vh);
    var total = document.documentElement.scrollHeight;
    clips.forEach(function (c) { c.top = c.sec.offsetTop; c.btn.style.flex = String(Math.max(c.sec.offsetHeight / total, 0.02)); });
    trackW = track.clientWidth;
  }
  var RUNTIME = 180; // a three-minute "cut"
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var activeClip = -1;
  function renderTimeline(y) {
    var f = Math.min(Math.max(y / docH, 0), 1);
    head.style.transform = 'translateX(' + (f * trackW) + 'px)';
    if (tc) { var t = f * RUNTIME, s = Math.floor(t); tc.textContent = '00:' + pad(Math.floor(s / 60)) + ':' + pad(s % 60) + ':' + pad(Math.floor((t - s) * 30)); }
    var idx = 0;
    for (var i = 0; i < clips.length; i++) if (clips[i].top <= y + vh * 0.4) idx = i;
    if (idx !== activeClip) {
      activeClip = idx;
      clips.forEach(function (c, i) { c.btn.classList.toggle('is-on', i === idx); if (i === idx) c.btn.setAttribute('aria-current', 'true'); else c.btn.removeAttribute('aria-current'); });
      var id = clips[idx].sec.id;
      $$('.bar__nav a').forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + id)); });
    }
  }

  /* ---------------------------------------------- bar, back to top -- */
  var bar = $('#bar'), totop = $('[data-totop]'), askEl = $('[data-ask]'), lastY = scrollY, goingUp = false;
  var narrow = matchMedia('(max-width: 860px)');
  totop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ------------------------------------------------------ the loop -- */
  var ticking = false;
  function frame() {
    ticking = false;
    var y = scrollY;
    bar.classList.toggle('is-solid', y > 40);
    if (y < lastY - 4) { goingUp = true; lastY = y; } else if (y > lastY + 4) { goingUp = false; lastY = y; }
    // floating buttons: back-to-top only while scrolling up; the assistant after the hero
    // (on phones also only while scrolling up, so it never covers what is being read)
    totop.classList.toggle('is-on', y > vh && goingUp);
    var askOpen = askEl && !$('#ask-panel').hidden;
    askEl.classList.toggle('is-on', askOpen || (y > vh * 0.85 && (!narrow.matches || goingUp)));
    renderTimeline(y);
    if (reduce) { renderAuto(7); return; }
    var p = parseFloat(auto.style.getPropertyValue('--sc-p'));
    if (!isNaN(p)) renderAuto(stepAt(p));
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function () { layoutTimeline(); req(); });
  addEventListener('load', function () { layoutTimeline(); req(); });
  layoutTimeline(); renderAuto(reduce ? 7 : 0); req();
  // the engine writes --sc-p on its own frame; poll once more after it settles
  setTimeout(req, 120);

  /* ------------------------------------------------------- reels -- */
  var pickedAt = 0, player = $('[data-player]'), wrap = player.closest('.phone'), bar = $('[data-progress]');
  var playBtn = $('[data-play]'), muteBtn = $('[data-mute]');
  function setPlaying(on) {
    wrap.classList.toggle('is-playing', on);
    playBtn.setAttribute('aria-label', on ? 'Pause reel' : 'Play reel');
  }
  playBtn.addEventListener('click', function () {
    if (player.paused) { var pr = player.play(); if (pr && pr.catch) pr.catch(function () {}); } else player.pause();
  });
  player.addEventListener('play', function () { setPlaying(true); });
  player.addEventListener('pause', function () { setPlaying(false); });
  player.addEventListener('ended', function () { setPlaying(false); });
  player.addEventListener('click', function () { playBtn.click(); });
  player.addEventListener('timeupdate', function () {
    if (bar && player.duration) bar.style.transform = 'scaleX(' + (player.currentTime / player.duration) + ')';
  });
  muteBtn.addEventListener('click', function () {
    player.muted = !player.muted;
    wrap.classList.toggle('is-sound', !player.muted);
    muteBtn.setAttribute('aria-label', player.muted ? 'Turn sound on' : 'Turn sound off');
  });
  $$('[data-reel]').forEach(function (b) {
    b.addEventListener('click', function () {
      var n = b.dataset.reel; pickedAt = Date.now();
      $$('[data-reel]').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
      player.pause();
      player.poster = 'assets/reels/reel-' + n + '.webp';
      player.src = 'assets/reels/reel-' + n + '.mp4';
      player.setAttribute('aria-label', 'Reel: ' + b.querySelector('b').textContent);
      if (bar) bar.style.transform = 'scaleX(0)';
      var r = wrap.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) wrap.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      var pr = player.play(); if (pr && pr.catch) pr.catch(function () {});
    });
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && !player.paused && Date.now() - pickedAt > 1500) player.pause(); }); }, { threshold: 0.1 }).observe(player);
  }

  /* ------------------------------------------------ quick answers -- */
  var ask = $('[data-ask]'), askBtn = $('[data-ask-toggle]', ask), panel = $('#ask-panel'), out = $('[data-ask-a]', ask);
  var answers = [
    'Websites, online stores, web apps like portals and dashboards, and AI automations that answer customers, book and record orders. I also edit short-form video.',
    'It depends on the scope. Send me a DM about the job and you get a fixed price for the outcome, in writing, before any work starts.',
    'A small website usually takes a few weeks; a single automation often takes days. You get a timeline with the quote.',
    'Scroll through the case studies and concept screens on this page, or see the code on GitHub: github.com/Vazkido.'
  ];
  askBtn.addEventListener('click', function () {
    var open = panel.hidden; panel.hidden = !open; askBtn.setAttribute('aria-expanded', String(open));
  });
  $$('[data-q]', ask).forEach(function (b) {
    b.addEventListener('click', function () {
      $$('[data-q]', ask).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      out.textContent = answers[+b.dataset.q];
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; askBtn.setAttribute('aria-expanded', 'false'); askBtn.focus(); } });
  $('a', panel).addEventListener('click', function () { panel.hidden = true; askBtn.setAttribute('aria-expanded', 'false'); });
})();
