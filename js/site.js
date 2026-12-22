/* BigValBuilds portfolio: page behaviour. The scroll engine (scrollcraft.js)
   pins acts and publishes --sc-p; this file adds the bespoke parts. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = matchMedia('(max-width: 860px)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------- phones: one after another --
     On a phone the case study, the automation demo and the concept rail stop
     pinning and flow as a normal column (Val, 22 Dec: "make one after one").
     This has to happen before the engine mounts, because it reads the acts once. */
  var flowed = narrow.matches;
  if (flowed) {
    ['work', 'automation', 'concepts', 'contact'].forEach(function (id) {
      var sec = document.getElementById(id);
      if (!sec) return;
      sec.setAttribute('data-sc-act', 'flow');
      sec.removeAttribute('data-sc-span');
      sec.classList.add('is-flowed');
      var st = $('[data-sc-stage]', sec);
      if (st) st.removeAttribute('data-sc-stage');
    });
    // cues only make sense while pinned: in a column every beat simply reveals on entry
    $$('#work [data-sc-cue], #contact [data-sc-cue]').forEach(function (el) { el.removeAttribute('data-sc-cue'); el.removeAttribute('data-sc-kinetic'); el.removeAttribute('data-sc-rise'); el.setAttribute('data-sc-in', ''); });
    var rail = $('#concepts [data-sc-pan]');
    if (rail) rail.removeAttribute('data-sc-pan');
    $('#top').setAttribute('data-sc-span', '1.3');
  }
  // crossing the breakpoint (a resized window, a rotated tablet) needs the other layout
  if (narrow.addEventListener) narrow.addEventListener('change', function () { location.reload(); });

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

  /* ------------------------------------- live automation (signature) -- */
  var auto = $('#automation');
  var steps = $$('[data-step]', auto);
  var nodes = $$('.flow__n', auto);
  var status = $('[data-auto-status]', auto);
  var track = $('.auto__track', auto), phoneEl = $('.auto__phone', auto);
  var nowEl = $('.auto__now', auto), nowI = $('[data-now-i]', auto), nowT = $('[data-now-t]', auto), nowO = $('[data-now-o]', auto);
  // step n turns on at cutoffs[n-1]; on a phone the first message is already there
  var cutoffs = flowed ? [0, 0.13, 0.27, 0.41, 0.56, 0.71, 0.88] : [0.05, 0.17, 0.29, 0.41, 0.55, 0.69, 0.83];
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
    // the banner inside the phone names the step that just ran
    if (nowEl && flowed) {
      var k = Math.min(Math.max(n, 1), 6), node = nodes[k - 1];
      nowI.textContent = n >= 7 ? '✓' : String(k);
      nowT.textContent = n >= 7 ? 'Booked and logged' : $('b', node).textContent;
      nowO.textContent = n >= 7 ? 'The owner never picked up the phone' : $('.flow__out', node).textContent;
      if (!reduce) { nowEl.classList.remove('is-new'); void nowEl.offsetWidth; nowEl.classList.add('is-new'); }
    }
  }
  var trackTop = 0, trackTravel = 1, stickTop = 0;
  function layoutTrack() {
    if (!flowed || !track) return;
    var r = track.getBoundingClientRect();
    trackTop = r.top + scrollY;
    stickTop = parseFloat(getComputedStyle(phoneEl).top) || 0;
    trackTravel = Math.max(1, track.offsetHeight - phoneEl.offsetHeight);
  }

  /* ------------------------------- case study on a phone: the wipe --
     The pinned act drives the blueprint-to-real wipe on desktop. When it flows,
     the laptop's own trip up the screen drives it instead. */
  var caseStage = $('#work .case__stage'), laptop = $('#work .laptop'), lapTop = 0;
  function layoutCase() { if (flowed && laptop) lapTop = laptop.getBoundingClientRect().top + scrollY; }

  /* ------------------------------------------------------ timeline -- */
  var clipsDef = [
    ['top', 'Intro', ''], ['about', 'Who I am', ''], ['services', 'What I build', ''], ['work', 'A real store', 'web'],
    ['builds', 'More builds', 'web'], ['automation', 'Watch it work', 'auto'], ['concepts', 'Any business', 'web'],
    ['video', 'Video', 'video'], ['process', 'How we work', ''], ['faq', 'Questions', ''], ['contact', 'Your move', '']
  ];
  var tlTrack = $('[data-tl-track]'), head = $('[data-tl-head]'), tc = $('[data-tl-tc]'), now = $('[data-tl-now]'), fill = $('[data-tl-fill]');
  var clips = clipsDef.map(function (d) {
    var sec = document.getElementById(d[0]);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tl__clip'; b.textContent = d[1]; b.dataset.k = d[2];
    b.setAttribute('aria-label', 'Go to ' + d[1]);
    b.addEventListener('click', function () { window.scrollTo({ top: sec.offsetTop + 1, behavior: reduce ? 'auto' : 'smooth' }); });
    tlTrack.insertBefore(b, head);
    return { sec: sec, btn: b, top: 0, name: d[1] };
  });
  var docH = 1, vh = innerHeight, trackW = 0, heroEnd = 0;
  // all layout reads happen here (load/resize), never inside the scroll frame
  function layout() {
    vh = innerHeight; docH = Math.max(1, document.documentElement.scrollHeight - vh);
    var total = document.documentElement.scrollHeight;
    clips.forEach(function (c) { c.top = c.sec.offsetTop; c.btn.style.flex = String(Math.max(c.sec.offsetHeight / total, 0.02)); });
    trackW = tlTrack.clientWidth;
    var hero = $('#top'); heroEnd = hero.offsetTop + hero.offsetHeight - vh * 1.05;
    layoutTrack(); layoutCase();
  }
  var RUNTIME = 180; // a three-minute "cut"
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  var activeClip = -1;
  function renderTimeline(y) {
    var f = Math.min(Math.max(y / docH, 0), 1);
    head.style.transform = 'translateX(' + (f * trackW) + 'px)';
    if (fill) fill.style.transform = 'scaleX(' + f.toFixed(4) + ')';
    if (tc) { var t = f * RUNTIME, s = Math.floor(t); tc.textContent = (flowed ? '' : '00:') + pad(Math.floor(s / 60)) + ':' + pad(s % 60) + (flowed ? '' : ':' + pad(Math.floor((t - s) * 30))); }
    var idx = 0;
    for (var i = 0; i < clips.length; i++) if (clips[i].top <= y + vh * 0.4) idx = i;
    if (idx !== activeClip) {
      activeClip = idx;
      clips.forEach(function (c, i) { c.btn.classList.toggle('is-on', i === idx); if (i === idx) c.btn.setAttribute('aria-current', 'true'); else c.btn.removeAttribute('aria-current'); });
      if (now) now.textContent = clips[idx].name;
      var id = clips[idx].sec.id;
      $$('.bar__nav a').forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + id)); });
    }
  }

  /* ---------------------------------------------- bar, back to top -- */
  var bar = $('#bar'), totop = $('[data-totop]'), askEl = $('[data-ask]'), lastY = scrollY, goingUp = false;
  totop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ------------------------------------------------------ the loop -- */
  var ticking = false;
  function frame() {
    ticking = false;
    var y = scrollY;
    bar.classList.toggle('is-solid', y > 40);
    // the big BIG VAL is on screen during the hero: no second wordmark in the bar
    bar.classList.toggle('at-hero', y < heroEnd);
    if (y < lastY - 4) { goingUp = true; lastY = y; } else if (y > lastY + 4) { goingUp = false; lastY = y; }
    var askOpen = askEl && !$('#ask-panel').hidden;
    if (flowed) {
      // phones: both buttons live in the bottom dock, shown once the hero is passed
      totop.classList.toggle('is-on', y > vh);
      askEl.classList.toggle('is-on', askOpen || y > vh * 0.85);
    } else {
      // desktop: back-to-top only while scrolling up; the assistant after the hero
      totop.classList.toggle('is-on', y > vh && goingUp);
      askEl.classList.toggle('is-on', askOpen || y > vh * 0.85);
    }
    renderTimeline(y);
    if (flowed && laptop) {
      var lp = Math.min(Math.max((y + vh * 0.92 - lapTop) / (vh * 0.75), 0), 1);
      // reuse the desktop formulas: tilt settles by .22, the wipe runs .2 to .5
      caseStage.style.setProperty('--p', (lp * 0.52).toFixed(4));
    }
    if (reduce) { renderAuto(7); return; }
    if (flowed) {
      renderAuto(stepAt(Math.min(Math.max((y + stickTop - trackTop) / trackTravel, 0), 1)));
    } else {
      var p = parseFloat(auto.style.getPropertyValue('--sc-p'));
      if (!isNaN(p)) renderAuto(stepAt(p));
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function () { layout(); req(); });
  addEventListener('load', function () { layout(); req(); });
  layout(); renderAuto(reduce ? 7 : 0); req();
  // the engine writes --sc-p on its own frame; poll once more after it settles
  setTimeout(function () { layout(); req(); }, 160);

  /* ------------------------------------------------------- reels -- */
  var pickedAt = 0, player = $('[data-player]'), wrap = player.closest('.phone'), progress = $('[data-progress]');
  var playBtn = $('[data-play]'), muteBtn = $('[data-mute]'), note = $('[data-video-note]'), noteText = note ? note.textContent : '';
  // the poster loads when the player gets near, not with the first screen
  function loadPoster() { if (!player.poster && player.dataset.poster) player.poster = player.dataset.poster; }
  if ('IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { loadPoster(); pio.disconnect(); } }, { rootMargin: '900px 0px' });
    pio.observe(player);
  } else loadPoster();
  function setPlaying(on) {
    wrap.classList.toggle('is-playing', on);
    playBtn.setAttribute('aria-label', on ? 'Pause reel' : 'Play reel');
  }
  function play() {
    loadPoster();
    var pr = player.play();
    if (pr && pr.catch) pr.catch(function () { if (note) note.textContent = 'Couldn’t play the reel. Tap play to try again.'; });
  }
  playBtn.addEventListener('click', function () { if (player.paused) play(); else player.pause(); });
  player.addEventListener('play', function () { setPlaying(true); if (note) note.textContent = noteText; });
  player.addEventListener('pause', function () { setPlaying(false); });
  player.addEventListener('ended', function () { setPlaying(false); });
  player.addEventListener('click', function () { playBtn.click(); });
  player.addEventListener('timeupdate', function () {
    if (progress && player.duration) progress.style.transform = 'scaleX(' + (player.currentTime / player.duration) + ')';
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
      if (progress) progress.style.transform = 'scaleX(0)';
      var r = wrap.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) wrap.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      play();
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
