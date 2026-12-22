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
    try { localStorage.setItem('bv-theme2', t); } catch (e) {}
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
  // step n turns on at cutoffs[n-1]; on a phone the first message is already there.
  // After step 7 the act holds, then the leads sheet zooms to fill the screen (Val, 22 Dec).
  var cutoffs = flowed ? [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.43] : [0.03, 0.1, 0.17, 0.24, 0.31, 0.38, 0.47];
  var zoomAt = flowed ? [0.52, 0.66] : [0.56, 0.7];
  var sheet = $('.sheet', auto), dim = $('.auto__dim', auto), autoStage = $('.auto__stage', auto), zoomSheet = null, sheetBox = null;
  if (flowed && sheet && phoneEl) {
    // on a phone the sheet slides up inside the phone, like the owner opening it from the alert
    zoomSheet = sheet.cloneNode(true);
    zoomSheet.classList.add('sheet--zoom');
    zoomSheet.removeAttribute('role'); zoomSheet.setAttribute('aria-hidden', 'true');
    var zt = $('.toast', zoomSheet); if (zt) zt.remove();
    var zn = $('.sheet__new', zoomSheet); zn.classList.add('is-on'); zn.removeAttribute('data-step');
    // the full-screen sheet shows the week so far, so the new row lands among real-looking history
    var older = [['Mia', 'Brownies ×6', 'Thu 18', '$18'], ['Sam', 'Cupcakes ×24', 'Thu 18', '$68'], ['Zoe', 'Birthday cake', 'Fri 19', '$65'], ['Ivy', 'Tart, large', 'Fri 19', '$32']];
    var zb = $('tbody', zoomSheet), zfirst = zb.children[1];
    older.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td class="sheet__rn"></td><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td><td><span class="st st--ok">Paid</span></td>';
      zb.insertBefore(tr, zfirst);
    });
    Array.prototype.forEach.call(zb.children, function (tr, i) { tr.firstElementChild.textContent = i + 1; });
    var note = document.createElement('p'); note.className = 'sheet__zoomnote'; note.textContent = 'Every chat becomes a row: name, order, date, total and status. Nobody types it in.';
    $('.sheet__tabs', zoomSheet).before(note);
    phoneEl.appendChild(zoomSheet);
  }
  var autoSt = $$('[data-auto-st]');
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
    // the customer books at step 7: the quote in the sheet becomes a booking
    autoSt.forEach(function (el) { el.textContent = n >= 7 ? 'Booked' : 'Quoted'; el.classList.toggle('st--ok', n >= 7); el.classList.toggle('st--wait', n < 7); });
    // the banner inside the phone names the step that just ran
    if (nowEl && flowed) {
      var k = Math.min(Math.max(n, 1), 6), node = nodes[k - 1];
      nowI.textContent = n >= 7 ? '✓' : String(k);
      nowT.textContent = n >= 7 ? 'Booked and logged' : $('b', node).textContent;
      nowO.textContent = n >= 7 ? 'The owner never picked up the phone' : $('.flow__out', node).textContent;
      if (!reduce) { nowEl.classList.remove('is-new'); void nowEl.offsetWidth; nowEl.classList.add('is-new'); }
    }
  }
  function smooth(z) { z = Math.min(Math.max(z, 0), 1); return z * z * (3 - 2 * z); }
  // desktop: where the sheet must travel to sit centred and large on the pinned stage
  function layoutSheet() {
    if (flowed || !sheet || !autoStage) return;
    sheet.style.transform = '';
    var r = sheet.getBoundingClientRect(), st = autoStage.getBoundingClientRect();
    var bh = bar.offsetHeight + 24, endH = 96, availH = st.height - bh - endH - 24, availW = st.width * 0.82;
    var sc = Math.min(availW / r.width, availH / r.height, 2.6);
    sheetBox = { s: sc, tx: st.width / 2 - (r.left - st.left + r.width / 2), ty: bh + availH / 2 - (r.top - st.top + r.height / 2) };
  }
  var lastZ = -1;
  function renderZoom(z) {
    var e = smooth(z);
    if (Math.abs(e - lastZ) < 0.001) return; lastZ = e;
    if (zoomSheet) { zoomSheet.style.setProperty('--z', e.toFixed(4)); return; }
    if (!sheetBox) return;
    sheet.style.transform = e ? 'translate(' + (sheetBox.tx * e).toFixed(1) + 'px,' + (sheetBox.ty * e).toFixed(1) + 'px) scale(' + (1 + (sheetBox.s - 1) * e).toFixed(4) + ')' : '';
    dim.style.opacity = (e * 0.9).toFixed(3);
    auto.classList.toggle('is-zoom', e > 0.002);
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
  // On a phone the device sticks under the header while the three beats scroll up beneath it,
  // and that sticky stretch plays the same timeline as the desktop pin: tilt, wipe, scroll.
  var caseStage = $('#work .case__stage'), caseDev = $('#work .case__device'), casePin = null, caseA = 0, caseB = 1;
  if (flowed && caseDev) {
    casePin = document.createElement('i'); casePin.className = 'case__pin'; casePin.setAttribute('aria-hidden', 'true');
    caseDev.parentNode.insertBefore(casePin, caseDev);
  }
  function layoutCase() {
    if (!casePin) return;
    var stick = parseFloat(getComputedStyle(caseDev).top) || 0;
    var padB = parseFloat(getComputedStyle(caseStage).paddingBottom) || 0;
    var start = casePin.getBoundingClientRect().top + scrollY - stick;
    var end = caseStage.getBoundingClientRect().bottom + scrollY - padB - caseDev.offsetHeight - stick;
    caseA = start - vh * 0.4;               // begin flattening while it rises into place
    caseB = start + (end - start) * 0.86;   // finish a little before it lets go
  }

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
    layoutTrack(); layoutCase(); layoutSheet(); lastZ = -1;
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
    if (casePin) caseStage.style.setProperty('--p', reduce ? 1 : Math.min(Math.max((y - caseA) / Math.max(caseB - caseA, 1), 0), 1).toFixed(4));
    if (reduce) { renderAuto(7); return; }
    var ap = flowed ? Math.min(Math.max((y + stickTop - trackTop) / trackTravel, 0), 1) : parseFloat(auto.style.getPropertyValue('--sc-p'));
    if (!isNaN(ap)) { renderAuto(stepAt(ap)); renderZoom((ap - zoomAt[0]) / (zoomAt[1] - zoomAt[0])); }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function () { layout(); req(); });
  addEventListener('load', function () { layout(); req(); });
  layout(); renderAuto(reduce ? 7 : 0); req();
  // the engine writes --sc-p on its own frame; poll once more after it settles
  setTimeout(function () { layout(); req(); }, 160);

  /* ----------------------------------------------- live build mocks --
     The three build panels run on their own while they are on screen:
     the upload completes, a packet runs the X workflow, the scanner sweeps. */
  var lives = [], liveRaf = 0;
  function addLive(el, step) { if (el) { var L = { el: el, step: step, on: false, t0: 0, s: {} }; el._live = L; lives.push(L); } }
  function liveFrame(now) {
    liveRaf = 0; var any = false;
    lives.forEach(function (L) { if (L.on) { any = true; if (!L.t0) L.t0 = now; L.step(now - L.t0, L); } else L.t0 = 0; });
    if (any) liveRaf = requestAnimationFrame(liveFrame);
  }
  function clock(min) { var h = 9 + Math.floor(min / 60), m = min % 60; return pad(h) + ':' + pad(m); }

  var fm = $('[data-live="form"]');
  if (fm) {
    var fmBar = $('.form-mock__bar i', fm), fmProg = $('.form-mock__prog b', fm), fmPct = $('[data-fm-pct]', fm), fmCv = $('[data-fm-cv]', fm), fmRv = $('[data-fm-rv]', fm);
    addLive(fm, function (t, L) {
      var P = 1500, k = Math.floor(t / P) % 5, f = (t % P) / P;
      if (k !== L.s.k) {
        L.s.k = k; fm.dataset.state = k;
        fmCv.className = k >= 4 ? 'on' : 'cur'; fmRv.className = k >= 4 ? 'cur' : '';
        fmBar.style.setProperty('--f', [0.5, 0.56, 0.68, 0.68, 1][k]);
        if (k !== 1) fmPct.textContent = 'Uploaded';
      }
      if (k === 1) { fmProg.style.setProperty('--up', f.toFixed(3)); fmPct.textContent = Math.round(f * 100) + '%'; }
    });
  }

  var fl = $('[data-live="flow"]');
  if (fl) {
    var flNodes = $$('.node', fl), pkt = $('.flow-mock__packet', fl), flA = $('[data-fl-a]', fl), flB = $('[data-fl-b]', fl), flN = $('[data-fl-n]', fl);
    var PTS = [[70, 80], [250, 80], [440, 80], [440, 200], [250, 200], [70, 200]], DW = 520, TR = 560, CYC = 6 * (DW + TR) + 300;
    addLive(fl, function (t, L) {
      var c = Math.floor(t / CYC), u = t % CYC, i = Math.min(Math.floor(u / (DW + TR)), 5), w = u - i * (DW + TR), x = PTS[i][0], yy = PTS[i][1], act = i;
      if (i < 5 && w > DW) {
        var f = (w - DW) / TR; f = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        x += (PTS[i + 1][0] - PTS[i][0]) * f; yy += (PTS[i + 1][1] - PTS[i][1]) * f; act = -1;
      }
      pkt.setAttribute('cx', x.toFixed(1)); pkt.setAttribute('cy', yy.toFixed(1));
      if (act !== L.s.a) {
        L.s.a = act;
        flNodes.forEach(function (n, j) { n.classList.toggle('node--on', j === act); });
        var min = c * 15;
        if (act === 1) flA.textContent = clock(min) + '  fetched 3 posts';
        if (act === 4) flB.textContent = clock(min + 1) + '  posted to @account_a · @account_b';
        if (act === 5) flN.textContent = 'posts today: ' + (6 + 2 * (c + 1));
      }
    });
  }

  var sc = $('[data-live="scan"]');
  if (sc) {
    var scLine = $('.scan-mock__line', sc), scBand = $('.scan-mock__band', sc);
    var scPts = $$('.scan-mock__pts circle', sc).map(function (c) { return [c, +c.getAttribute('cy')]; });
    var scLogs = $$('[data-fc-l]'), scVals = scLogs.map(function (l) { return $('[data-fc-v]', l); });
    var SWEEP = 2400, CHECK = SWEEP * 4;
    var busy = ['Checking…', 'Matching…', 'Checking in…'];
    addLive(sc, function (t, L) {
      var yy = 150 - 108 * Math.cos(Math.PI * t / SWEEP);
      scLine.setAttribute('y1', yy.toFixed(1)); scLine.setAttribute('y2', yy.toFixed(1)); scBand.setAttribute('y', (yy - 24).toFixed(1));
      scPts.forEach(function (pp) { pp[0].classList.toggle('hit', Math.abs(pp[1] - yy) < 13); });
      var c = Math.floor(t / CHECK), ph = Math.floor((t % CHECK) / CHECK * 4);
      if (ph !== L.s.ph) {
        L.s.ph = ph;
        var done = ['Passed', 'Enrolled member', 'Checked in ' + clock(2 + c)];
        scLogs.forEach(function (li, j) {
          var isDone = j < ph, isBusy = j === ph;
          li.classList.toggle('is-done', isDone); li.classList.toggle('is-busy', isBusy);
          scVals[j].textContent = isDone ? done[j] : isBusy ? busy[j] : 'Waiting';
        });
      }
    });
  }
  if (!reduce && 'IntersectionObserver' in window) {
    var lio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var L = e.target._live; L.on = e.isIntersecting; L.el.classList.toggle('is-live', L.on);
        if (L.on && !liveRaf) liveRaf = requestAnimationFrame(liveFrame);
      });
    }, { threshold: 0.2 });
    lives.forEach(function (L) { lio.observe(L.el); });
  }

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
  $('[data-ask-close]', panel).addEventListener('click', function () { panel.hidden = true; askBtn.setAttribute('aria-expanded', 'false'); askBtn.focus(); });

  /* spotlight marks light up as they scroll in */
  var hls = $$('mark.hl');
  if ('IntersectionObserver' in window) {
    var hio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-lit'); hio.unobserve(e.target); } }); }, { rootMargin: '0px 0px -18% 0px' });
    hls.forEach(function (m) { hio.observe(m); });
  } else hls.forEach(function (m) { m.classList.add('is-lit'); });
})();
