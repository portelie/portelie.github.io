(function () {
  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || root.hasAttribute('data-static');
  root.classList.add('has-js');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* Mobile nav */
  var btn = $('.menu-btn');
  var nav = $('#nav');
  if (btn && nav) {
    function setNav(open) {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    btn.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); btn.focus(); }
    });
    doc.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || btn.contains(e.target)) return;
      setNav(false);
    });
  }

  /* Scroll progress + parallax */
  var progress = $('.scroll-progress');
  var parallaxEls = $$('[data-parallax]');
  var allowParallax = !reduceMotion && window.innerWidth >= 700;
  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    var st = window.pageYOffset || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, st / max)) : 0).toFixed(4) + ')';
    if (!allowParallax || !parallaxEls.length) return;
    var vh = window.innerHeight;
    parallaxEls.forEach(function (el) {
      var host = el.closest('.figure, .gallery-item, .dish-card, .finder-card') || el.parentElement;
      if (!host) return;
      var rect = host.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      var p = ((rect.top + rect.height / 2) - vh / 2) / vh;
      p = Math.max(-1, Math.min(1, p));
      var amp = el.getAttribute('data-parallax') === 'strong' ? 14 : 8;
      el.style.transform = 'translate3d(0,' + (-p * amp).toFixed(1) + 'px,0) scale(1.1)';
    });
  }
  function requestScrollFrame() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScrollFrame); }
  }
  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', function () {
    allowParallax = !reduceMotion && window.innerWidth >= 700;
    requestScrollFrame();
  });
  requestScrollFrame();

  /* Reveal on scroll */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var groupIndex = new WeakMap();
      revealEls.forEach(function (el) {
        var group = el.closest('[data-reveal-group]');
        if (group) {
          var i = groupIndex.get(group) || 0;
          groupIndex.set(group, i + 1);
          el.style.transitionDelay = Math.min(i, 5) * 60 + 'ms';
        }
      });
      var revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          revealIO.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
      revealEls.forEach(function (el) { revealIO.observe(el); });
    }
  }

  /* Count-up numbers */
  function finalCountText(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return null;
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';
    return (decimals ? target.toFixed(decimals) : String(Math.round(target))) + suffix;
  }
  function runCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null;
    var dur = 800;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      var val = target * eased;
      el.textContent = (decimals ? val.toFixed(decimals) : String(Math.round(val))) + suffix;
      if (t < 1) window.requestAnimationFrame(step);
      else el.textContent = finalCountText(el);
    }
    window.requestAnimationFrame(step);
  }
  var countEls = $$('[data-count]');
  if (countEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      countEls.forEach(function (el) { var t = finalCountText(el); if (t !== null) el.textContent = t; });
    } else {
      var countIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          countIO.unobserve(entry.target);
          runCount(entry.target);
        });
      }, { threshold: 0.4 });
      countEls.forEach(function (el) {
        var suffix = el.getAttribute('data-suffix') || '';
        el.textContent = '0' + suffix;
        countIO.observe(el);
      });
    }
  }

  /* Embers canvas over the hero stage */
  var canvas = $('.embers');
  if (canvas && !reduceMotion && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var particles = [];
    var running = false, rafId = 0, inView = true;

    function spawn(initial) {
      return {
        x: Math.random() * W,
        y: initial ? Math.random() * H : H + 6 + Math.random() * 12,
        r: 0.8 + Math.random() * 1.5,
        vy: 0.16 + Math.random() * 0.4,
        drift: (Math.random() - 0.5) * 0.32,
        phase: Math.random() * Math.PI * 2,
        life: 0,
        max: 190 + Math.random() * 220,
        warm: Math.random()
      };
    }
    function seed() {
      var count = Math.max(14, Math.min(38, Math.round(W / 28)));
      particles = [];
      for (var i = 0; i < count; i++) particles.push(spawn(true));
    }
    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function frame() {
      rafId = 0;
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.life++;
        p.y -= p.vy;
        p.phase += 0.016;
        p.x += p.drift + Math.sin(p.phase) * 0.16;
        var fade = 1 - p.life / p.max;
        if (fade <= 0 || p.y < -8) { particles[i] = spawn(false); continue; }
        var a = Math.min(1, fade * 1.15) * (0.38 + 0.3 * Math.sin(p.phase * 2 + p.life * 0.05));
        if (a <= 0.01) continue;
        ctx.beginPath();
        ctx.fillStyle = p.warm > 0.58
          ? 'rgba(242,154,118,' + a.toFixed(3) + ')'
          : 'rgba(224,80,46,' + a.toFixed(3) + ')';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(frame);
    }
    function start() { if (!running && inView && !doc.hidden) { running = true; rafId = window.requestAnimationFrame(frame); } }
    function stop() { running = false; if (rafId) window.cancelAnimationFrame(rafId); rafId = 0; }

    resize();
    seed();
    window.addEventListener('resize', function () { resize(); seed(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          inView = entry.isIntersecting;
          if (inView) start(); else stop();
        });
      }, { threshold: 0.01 }).observe(canvas);
    } else {
      start();
    }
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
  }

  /* Opening hours in Europe/Amsterdam. 0 = Sunday. */
  var SCHEDULE = {
    0: [17 * 60, 22 * 60 + 30],
    1: null,
    2: [18 * 60, 23 * 60 + 30],
    3: [18 * 60, 23 * 60 + 30],
    4: [18 * 60, 23 * 60 + 30],
    5: [18 * 60, 24 * 60 + 30],
    6: [18 * 60, 24 * 60 + 30]
  };
  var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    return pad(Math.floor(mins / 60)) + ':' + pad(mins % 60);
  }
  function fmtDuration(mins) {
    mins = Math.max(0, Math.round(mins));
    if (mins < 60) return mins + ' min';
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return h + ' h' + (m ? ' ' + pad(m) + ' min' : '');
  }
  var clockFormatter = null;
  try {
    clockFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Amsterdam',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  } catch (e) { clockFormatter = null; }
  function amsterdamNow() {
    try {
      if (!clockFormatter) throw new Error('no formatter');
      var parts = clockFormatter.formatToParts(new Date());
      var map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var hour = parseInt(map.hour, 10);
      if (hour === 24) hour = 0;
      return {
        day: days[map.weekday],
        mins: hour * 60 + parseInt(map.minute, 10),
        sec: parseInt(map.second || '0', 10)
      };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes(), sec: d.getSeconds() };
    }
  }
  function openState() {
    var now = amsterdamNow();
    var today = SCHEDULE[now.day];
    if (today && now.mins >= today[0] && now.mins < today[1]) {
      return {
        open: true,
        text: 'Open now · until ' + fmt(today[1]),
        detail: 'Closes in ' + fmtDuration(today[1] - now.mins),
        progress: (now.mins - today[0]) / (today[1] - today[0]),
        now: now
      };
    }
    var yday = (now.day + 6) % 7;
    var yest = SCHEDULE[yday];
    if (yest && yest[1] > 1440 && now.mins < yest[1] - 1440) {
      var end = yest[1] - 1440;
      return {
        open: true,
        text: 'Open now · until ' + fmt(yest[1]),
        detail: 'Closes in ' + fmtDuration(end - now.mins),
        progress: (now.mins + 1440 - yest[0]) / (yest[1] - yest[0]),
        now: now
      };
    }
    for (var offset = 0; offset <= 7; offset++) {
      var d = (now.day + offset) % 7;
      var s = SCHEDULE[d];
      if (!s) continue;
      if (offset === 0 && now.mins >= s[0]) continue;
      var wait = offset * 1440 + s[0] - now.mins;
      var when = offset === 0 ? 'today' : (offset === 1 ? 'tomorrow' : DAY_NAMES[d]);
      return {
        open: false,
        text: 'Closed · opens ' + when + ' ' + fmt(s[0]),
        detail: 'Opens ' + when + ' at ' + fmt(s[0]) + ' · in ' + fmtDuration(wait),
        progress: 0,
        now: now
      };
    }
    return { open: false, text: 'Closed', detail: 'Closed', progress: 0, now: now };
  }

  var statusEls = $$('[data-open-status]');
  var detailEls = $$('[data-open-detail]');
  var clockEls = $$('[data-open-clock]');
  var clockSecEls = $$('[data-open-clock-sec]');
  var progressEls = $$('[data-open-progress]');
  var todayHoursEls = $$('[data-today-hours]');
  var hourLists = $$('[data-hours]');

  function renderOpen() {
    var state = openState();
    statusEls.forEach(function (el) {
      el.textContent = state.text;
      var host = el.closest('.open-chip, .open-panel') || el;
      host.classList.toggle('is-open', state.open);
      host.classList.toggle('is-closed', !state.open);
    });
    detailEls.forEach(function (el) { el.textContent = state.detail; });
    progressEls.forEach(function (el) {
      el.style.transform = 'scaleX(' + (state.open ? Math.max(0, Math.min(1, state.progress)) : 0).toFixed(4) + ')';
    });
    var hm = fmt(state.now.mins);
    clockEls.forEach(function (el) { el.textContent = hm; });
    clockSecEls.forEach(function (el) { el.textContent = hm + ':' + pad(state.now.sec); });
    hourLists.forEach(function (list) {
      $$('li[data-day]', list).forEach(function (li) {
        li.classList.toggle('today', parseInt(li.getAttribute('data-day'), 10) === state.now.day);
      });
    });
    todayHoursEls.forEach(function (el) {
      var s = SCHEDULE[state.now.day];
      el.textContent = s ? 'Today · ' + fmt(s[0]) + '–' + fmt(s[1]) : 'Today · closed';
    });
  }
  if (statusEls.length || clockEls.length || clockSecEls.length || detailEls.length || todayHoursEls.length) {
    renderOpen();
    window.setInterval(renderOpen, clockSecEls.length ? 1000 : 30000);
  }

  /* Sake pairing */
  var PAIRINGS = {
    negima: { dish: 'Negima', name: 'Haru · Junmai Ginjo', type: 'Junmai Ginjo · rice, water, koji', serve: 'Chilled · 10 °C', price: '€9', temp: 10, note: 'Clean and rice-forward, with a little pear on the finish. It cuts through the sweet tare without fighting the smoke.' },
    wagyu: { dish: 'Wagyu skirt', name: 'Kuro · Junmai', type: 'Junmai · fuller body', serve: 'Warm · 40 °C', price: '€11', temp: 92, note: 'Rounder and fuller when warmed. The fat of the skirt and the pepper of sansho both settle down next to it.' },
    hamachi: { dish: 'Hamachi crudo', name: 'Shio · Namazake', type: 'Namazake · unpasteurised, lightly sparkling', serve: 'Chilled · 8 °C', price: '€10', temp: 6, note: 'Fresh and citrusy, with a soft sparkle. It picks up the ponzu and cools the green chili.' },
    shiitake: { dish: 'Shiitake', name: 'Tō · Tokubetsu Junmai', type: 'Tokubetsu Junmai · dry, quiet', serve: 'Cellar cool · 14 °C', price: '€9.50', temp: 34, note: 'Dry and quiet with a faint cedar edge. It lets the brown butter and charred mushroom do the talking.' },
    mochi: { dish: 'Black sesame mochi', name: 'Ume · Umeshu', type: 'Umeshu · plum, sugar, a little salt', serve: 'Room temperature', price: '€8', temp: 60, note: 'Plum sweetness against toasted sesame. A short pour is enough — this one is dessert too.' },
    aubergine: { dish: 'Aubergine', name: 'Haru · Junmai Ginjo', type: 'Junmai Ginjo · rice, water, koji', serve: 'Chilled · 10 °C', price: '€9', temp: 10, note: 'The white miso and sesame need something clean and dry. Haru lifts the sweetness and lets the charred skin show.' }
  };
  var pairRoot = $('[data-pairing]');
  if (pairRoot) {
    var pairCard = $('.pair-card', pairRoot);
    var pairButtons = $$('.pair-btn', pairRoot);
    var tempMarker = $('[data-pc-temp]', pairRoot);
    function placeTempMarker(pct) {
      if (!tempMarker) return;
      var track = tempMarker.parentElement;
      var w = track ? track.getBoundingClientRect().width : 0;
      if (w > 0) tempMarker.style.transform = 'translateX(' + (w * pct / 100).toFixed(1) + 'px) translateX(-50%)';
      else tempMarker.style.left = pct + '%';
    }
    function showPair(key) {
      var p = PAIRINGS[key];
      if (!p || !pairCard) return;
      var set = function (sel, val) {
        var el = $(sel, pairCard);
        if (el) el.textContent = val;
      };
      set('[data-pc-dish]', 'with ' + p.dish);
      set('[data-pc-name]', p.name);
      set('[data-pc-type]', p.type);
      set('[data-pc-serve]', p.serve);
      set('[data-pc-price]', p.price);
      set('[data-pc-note]', p.note);
      placeTempMarker(p.temp);
      pairButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-dish') === key ? 'true' : 'false');
      });
      pairCard.classList.remove('swap');
      void pairCard.offsetWidth;
      pairCard.classList.add('swap');
    }
    pairButtons.forEach(function (b, i) {
      b.addEventListener('click', function () { showPair(b.getAttribute('data-dish')); });
      b.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = pairButtons[(i + 1) % pairButtons.length];
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = pairButtons[(i - 1 + pairButtons.length) % pairButtons.length];
        else if (e.key === 'Home') next = pairButtons[0];
        else if (e.key === 'End') next = pairButtons[pairButtons.length - 1];
        if (!next) return;
        e.preventDefault();
        next.focus();
        showPair(next.getAttribute('data-dish'));
      });
    });
    function activePair() {
      return pairButtons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || pairButtons[0];
    }
    var initialPair = activePair();
    if (initialPair) {
      placeTempMarker((PAIRINGS[initialPair.getAttribute('data-dish')] || {}).temp || 50);
      window.requestAnimationFrame(function () {
        placeTempMarker((PAIRINGS[initialPair.getAttribute('data-dish')] || {}).temp || 50);
      });
    }
    window.addEventListener('resize', function () {
      var active = activePair();
      if (active) placeTempMarker((PAIRINGS[active.getAttribute('data-dish')] || {}).temp || 50);
    });
  }

  /* Charcoal stages */
  var charcoal = $('[data-charcoal]');
  if (charcoal) {
    var STAGES = [
      { temp: 300, pct: 33, note: 'Binchōtan goes in hard and matte. It smokes, it spits, and nothing cooks yet — give it time.' },
      { temp: 600, pct: 66, note: 'The core catches and the edges turn red. The grill starts to hiss: peppers and shiitake go on first.' },
      { temp: 900, pct: 100, note: 'White ash, steady and smokeless. The skewers go on now and stay on until the last ember.' }
    ];
    var stageBtns = $$('.charcoal-btn', charcoal);
    var stageBox = $('.charcoal-stage', charcoal);
    var tempEl = $('[data-charcoal-temp]', charcoal);
    var noteEl = $('[data-charcoal-note]', charcoal);
    var fillEl = $('[data-charcoal-fill]', charcoal);
    var shownTemp = STAGES[0].temp;
    var tempRaf = 0;

    function animateTemp(from, to) {
      if (tempRaf) window.cancelAnimationFrame(tempRaf);
      if (reduceMotion) { tempEl.textContent = to + ' °C'; shownTemp = to; return; }
      var start = null;
      var dur = 420;
      function step(ts) {
        if (start === null) start = ts;
        var t = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        tempEl.textContent = Math.round(from + (to - from) * eased) + ' °C';
        if (t < 1) tempRaf = window.requestAnimationFrame(step);
        else { tempEl.textContent = to + ' °C'; shownTemp = to; tempRaf = 0; }
      }
      tempRaf = window.requestAnimationFrame(step);
    }
    function setStage(i) {
      var s = STAGES[i];
      if (!s) return;
      stageBox.setAttribute('data-stage', String(i));
      animateTemp(shownTemp, s.temp);
      noteEl.textContent = s.note;
      fillEl.style.transform = 'scaleX(' + (s.pct / 100) + ')';
      stageBtns.forEach(function (b, idx) {
        b.setAttribute('aria-pressed', idx === i ? 'true' : 'false');
      });
    }
    stageBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { setStage(i); });
      b.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = stageBtns[(i + 1) % stageBtns.length];
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = stageBtns[(i - 1 + stageBtns.length) % stageBtns.length];
        if (!next) return;
        e.preventDefault();
        next.focus();
        setStage(stageBtns.indexOf(next));
      });
    });
    setStage(2);
  }

  /* Menu filters + search */
  var filterBar = $('[data-filter-bar]');
  if (filterBar) {
    var filterBtns = $$('[data-filter]', filterBar);
    var searchInput = $('[data-menu-search]', filterBar);
    var items = $$('.menu-item');
    var groups = $$('.menu-group');
    var countEl = $('[data-filter-count]');
    var emptyEl = $('[data-menu-empty]');
    var resetBtns = $$('[data-menu-reset]');
    var currentFilter = 'all';

    function matchesDiet(diet, filter) {
      if (filter === 'all') return true;
      if (filter === 'v') return /(^|\s)(v|vg)(\s|$)/.test(diet);
      if (filter === 'vg') return /(^|\s)vg(\s|$)/.test(diet);
      if (filter === 'gf') return /(^|\s)gf(\s|$)/.test(diet);
      if (filter === 'spicy') return /(^|\s)spicy(\s|$)/.test(diet);
      return true;
    }
    function applyFilter() {
      var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
      var shown = 0;
      items.forEach(function (item) {
        var okDiet = matchesDiet(item.getAttribute('data-diet') || '', currentFilter);
        var okQuery = !q || item.textContent.toLowerCase().indexOf(q) !== -1;
        var ok = okDiet && okQuery;
        item.hidden = !ok;
        if (ok) shown++;
      });
      groups.forEach(function (group) {
        var any = $('.menu-item:not([hidden])', group);
        group.hidden = !any;
      });
      filterBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter') === currentFilter ? 'true' : 'false');
      });
      if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + items.length + ' dishes';
      if (emptyEl) emptyEl.hidden = shown !== 0;
      resetBtns.forEach(function (rb) {
        if (rb.closest('.menu-empty')) return;
        rb.hidden = !(currentFilter !== 'all' || q);
      });
    }
    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        currentFilter = b.getAttribute('data-filter');
        applyFilter();
      });
    });
    if (searchInput) {
      searchInput.addEventListener('input', applyFilter);
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { searchInput.value = ''; applyFilter(); }
      });
    }
    resetBtns.forEach(function (rb) {
      rb.addEventListener('click', function () {
        currentFilter = 'all';
        if (searchInput) searchInput.value = '';
        applyFilter();
      });
    });
    applyFilter();
  }

  /* Sake finder (drinks page) */
  var finder = $('[data-finder]');
  if (finder) {
    var SAKES = [
      { id: 'haru', name: 'Haru · Junmai Ginjo', sweet: 2, body: 2, serve: 'Chilled · 10 °C', glass: '€9', note: 'Clean and rice-forward, with a little pear on the finish. It cuts through sweet tare without fighting the smoke.' },
      { id: 'kuro', name: 'Kuro · Junmai', sweet: 2, body: 4, serve: 'Warm · 40 °C', glass: '€11', note: 'Fuller body and a soft umami finish. Warms up beautifully next to the wagyu skirt.' },
      { id: 'shio', name: 'Shio · Namazake', sweet: 3, body: 1, serve: 'Chilled · 8 °C', glass: '€10', note: 'Unpasteurised and lightly sparkling, with citrus on the nose. It loves raw fish and green chili.' },
      { id: 'ume', name: 'Ume · Umeshu', sweet: 5, body: 2, serve: 'Room temperature', glass: '€8', note: 'Plum sweetness with a little salt at the end. A short pour is enough with dessert.' },
      { id: 'to', name: 'Tō · Tokubetsu Junmai', sweet: 1, body: 3, serve: 'Cellar cool · 14 °C', glass: '€9.50', note: 'Dry and quiet, with a faint cedar edge. The most flexible pour on the list.' }
    ];
    var SWEET_WORDS = ['', 'Dry', 'Off-dry', 'Balanced', 'Soft', 'Sweet'];
    var BODY_WORDS = ['', 'Light', 'Medium-light', 'Medium', 'Full', 'Rich'];
    var sweetInput = $('[data-finder-sweet]', finder);
    var bodyInput = $('[data-finder-body]', finder);
    var sweetOut = $('[data-finder-sweet-out]', finder);
    var bodyOut = $('[data-finder-body-out]', finder);
    var outName = $('[data-finder-name]', finder);
    var outServe = $('[data-finder-serve]', finder);
    var outNote = $('[data-finder-note]', finder);
    var outMatch = $('[data-finder-match]', finder);
    var outBar = $('[data-finder-bar]', finder);
    var pickedRows = $$('[data-sake]');

    function updateFinder() {
      var sw = parseInt(sweetInput.value, 10) || 3;
      var bo = parseInt(bodyInput.value, 10) || 3;
      if (sweetOut) sweetOut.textContent = SWEET_WORDS[sw];
      if (bodyOut) bodyOut.textContent = BODY_WORDS[bo];
      var best = SAKES[0];
      var bestScore = Infinity;
      SAKES.forEach(function (s) {
        var d = Math.abs(s.sweet - sw) * 1.1 + Math.abs(s.body - bo);
        if (d < bestScore) { bestScore = d; best = s; }
      });
      var pct = Math.max(52, Math.round(100 - bestScore * 16));
      if (outName) outName.textContent = best.name;
      if (outServe) outServe.textContent = best.serve + ' · ' + best.glass + ' a glass';
      if (outNote) outNote.textContent = best.note;
      if (outMatch) outMatch.textContent = pct + '% match';
      if (outBar) outBar.style.transform = 'scaleX(' + (pct / 100).toFixed(2) + ')';
      pickedRows.forEach(function (row) {
        row.classList.toggle('is-picked', row.getAttribute('data-sake') === best.id);
      });
    }
    if (sweetInput && bodyInput) {
      sweetInput.addEventListener('input', updateFinder);
      bodyInput.addEventListener('input', updateFinder);
      updateFinder();
    }
  }

  /* Temperature filter for the sake list */
  var tempBtns = $$('[data-temp-filter]');
  var sakeList = $('[data-sake-list]');
  if (tempBtns.length && sakeList) {
    var sakeRows = $$('.sake-item', sakeList);
    var tempCount = $('[data-temp-count]');
    function applyTempFilter(value) {
      var shown = 0;
      sakeRows.forEach(function (row) {
        var ok = value === 'all' || row.getAttribute('data-temp') === value;
        row.hidden = !ok;
        if (ok) shown++;
      });
      tempBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-temp-filter') === value ? 'true' : 'false');
      });
      if (tempCount) tempCount.textContent = 'Showing ' + shown + ' of ' + sakeRows.length + ' pours';
    }
    tempBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyTempFilter(b.getAttribute('data-temp-filter')); });
    });
    $$('[data-temp-jump]').forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-temp-jump');
        applyTempFilter(value);
        var target = $('#list');
        if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    });
    applyTempFilter('all');
  }

  /* FAQ search */
  var faqSearch = $('[data-faq-search]');
  if (faqSearch) {
    var faqItems = $$('.faq-item');
    var faqCount = $('[data-faq-count]');
    var faqEmpty = $('[data-faq-empty]');
    var faqInitial = faqItems.map(function (it) { return it.open; });
    function applyFaq() {
      var q = faqSearch.value.trim().toLowerCase();
      var shown = 0;
      faqItems.forEach(function (it, i) {
        var ok = !q || it.textContent.toLowerCase().indexOf(q) !== -1;
        it.hidden = !ok;
        if (ok) {
          shown++;
          if (q) it.open = true;
        } else if (q) {
          it.open = false;
        }
        if (!q) it.open = faqInitial[i];
      });
      if (faqCount) faqCount.textContent = shown + ' of ' + faqItems.length + ' questions';
      if (faqEmpty) faqEmpty.hidden = shown !== 0;
    }
    faqSearch.addEventListener('input', applyFaq);
    faqSearch.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { faqSearch.value = ''; applyFaq(); }
    });
    applyFaq();
  }

  /* Story: live timeline + tare jar age */
  var timeline = $('[data-timeline]');
  if (timeline) {
    var tlItems = $$('li[data-start]', timeline);
    var tlBadge = $('[data-timeline-now]');
    var st = openState();
    var now = st.now;
    var monday = now.day === 1;
    var stageIndex = -1;
    if (!monday) {
      if (now.mins < 30 && (now.day + 6) % 7 !== 1) {
        stageIndex = tlItems.length - 1;
      } else {
        for (var ti = 0; ti < tlItems.length; ti++) {
          if (now.mins >= parseInt(tlItems[ti].getAttribute('data-start'), 10)) stageIndex = ti;
        }
      }
    }
    if (stageIndex >= 0) {
      var activeItem = tlItems[stageIndex];
      activeItem.classList.add('is-now');
      var tag = doc.createElement('span');
      tag.className = 'tl-badge';
      tag.textContent = 'now · ' + fmt(now.mins) + ' Amsterdam';
      var body = activeItem.querySelector('div') || activeItem;
      body.appendChild(tag);
    }
    if (tlBadge) {
      if (monday) tlBadge.textContent = 'Monday: the room rests · the fire is lit again Tuesday at 16:30';
      else if (stageIndex < 0) tlBadge.textContent = 'Before service · the fire is lit at 16:30 · ' + fmt(now.mins) + ' in Amsterdam';
      else {
        var title = activeItem.querySelector('h3');
        tlBadge.textContent = 'Right now at Kōji: ' + (title ? title.textContent.toLowerCase() : 'prep') + ' · ' + fmt(now.mins) + ' in Amsterdam';
      }
    }
  }
  var jarEls = $$('[data-jar-days]');
  if (jarEls.length) {
    var openedAt = Date.UTC(2026, 2, 14);
    var days = Math.max(1, Math.floor((Date.now() - openedAt) / 86400000));
    jarEls.forEach(function (el) { el.textContent = String(days); });
  }

  /* Gallery filter + lightbox */
  var galleryFilterBar = $('[data-gallery-filter-bar]');
  if (galleryFilterBar) {
    var gBtns = $$('[data-gallery-filter]', galleryFilterBar);
    var gItems = $$('[data-gallery] [data-cat]');
    var gCount = $('[data-gallery-count]');
    function applyGallery(cat) {
      var shown = 0;
      gItems.forEach(function (item) {
        var cats = (item.getAttribute('data-cat') || '').split(/\s+/);
        var ok = cat === 'all' || cats.indexOf(cat) !== -1;
        item.hidden = !ok;
        if (ok) shown++;
      });
      gBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-gallery-filter') === cat ? 'true' : 'false');
      });
      if (gCount) gCount.textContent = 'Showing ' + shown + ' of ' + gItems.length + ' photos';
    }
    gBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyGallery(b.getAttribute('data-gallery-filter')); });
    });
    applyGallery('all');
  }

  var lbTriggers = $$('[data-lightbox]');
  if (lbTriggers.length) {
    var lb = doc.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Photo viewer');
    lb.hidden = true;
    lb.innerHTML =
      '<div class="lb-top">' +
        '<span class="lb-count" data-lb-count></span>' +
        '<button class="lb-btn" type="button" data-lb-prev aria-label="Previous photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>' +
        '<button class="lb-btn" type="button" data-lb-next aria-label="Next photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>' +
        '<button class="lb-btn" type="button" data-lb-close aria-label="Close photo viewer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
      '</div>' +
      '<div class="lb-stage"><img class="lb-img" data-lb-img alt=""></div>' +
      '<div class="lb-cap">' +
        '<div class="lb-cap-top"><strong data-lb-title></strong><span data-lb-meta></span></div>' +
        '<p data-lb-caption></p>' +
      '</div>';
    doc.body.appendChild(lb);

    var lbImg = $('[data-lb-img]', lb);
    var lbTitle = $('[data-lb-title]', lb);
    var lbMeta = $('[data-lb-meta]', lb);
    var lbCaption = $('[data-lb-caption]', lb);
    var lbCount = $('[data-lb-count]', lb);
    var lbPrev = $('[data-lb-prev]', lb);
    var lbNext = $('[data-lb-next]', lb);
    var lbClose = $('[data-lb-close]', lb);
    var lbList = [];
    var lbIndex = 0;
    var lbLastFocus = null;
    var lbCloseTimer = 0;

    function visibleTriggers() {
      return lbTriggers.filter(function (t) {
        var hiddenHost = t.closest('[hidden]');
        return !hiddenHost && t.offsetParent !== null;
      });
    }
    function showPhoto(i) {
      lbList = visibleTriggers();
      if (!lbList.length) return;
      lbIndex = ((i % lbList.length) + lbList.length) % lbList.length;
      var t = lbList[lbIndex];
      var innerImg = t.querySelector('img');
      lbImg.src = t.getAttribute('data-src') || (innerImg ? innerImg.getAttribute('src') : '');
      lbImg.alt = t.getAttribute('data-alt') || (innerImg ? innerImg.getAttribute('alt') : '');
      lbTitle.textContent = t.getAttribute('data-title') || '';
      lbMeta.textContent = t.getAttribute('data-meta') || '';
      lbCaption.textContent = t.getAttribute('data-caption') || '';
      lbCount.textContent = (lbIndex + 1) + ' / ' + lbList.length;
      var multi = lbList.length > 1;
      lbPrev.hidden = !multi;
      lbNext.hidden = !multi;
    }
    function openLightbox(t) {
      lbLastFocus = doc.activeElement;
      lbList = visibleTriggers();
      var i = lbList.indexOf(t);
      showPhoto(i < 0 ? 0 : i);
      if (lbCloseTimer) { window.clearTimeout(lbCloseTimer); lbCloseTimer = 0; }
      lb.hidden = false;
      doc.body.classList.add('lb-open');
      window.requestAnimationFrame(function () { lb.classList.add('open'); });
      lbClose.focus();
    }
    function closeLightbox() {
      lb.classList.remove('open');
      doc.body.classList.remove('lb-open');
      function finish() { lb.hidden = true; }
      if (reduceMotion) finish();
      else lbCloseTimer = window.setTimeout(finish, 200);
      if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
    }
    lbTriggers.forEach(function (t) {
      t.addEventListener('click', function () { openLightbox(t); });
    });
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { showPhoto(lbIndex - 1); });
    lbNext.addEventListener('click', function () { showPhoto(lbIndex + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('lb-stage')) closeLightbox();
    });
    doc.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); showPhoto(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); showPhoto(lbIndex + 1); }
      else if (e.key === 'Tab') {
        var focusables = $$('button:not([hidden])', lb);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var touchX = null;
    lb.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) touchX = e.touches[0].clientX;
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 44) showPhoto(lbIndex + (dx < 0 ? 1 : -1));
    });
  }

  /* Print */
  $$('[data-print]').forEach(function (b) {
    b.addEventListener('click', function () { window.print(); });
  });

  /* Copy buttons */
  function fallbackCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    try { doc.execCommand('copy'); } catch (e) {}
    doc.body.removeChild(ta);
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var label = b.getAttribute('data-copy-label') || 'Copied';
      var original = b.textContent.trim();
      function done() {
        b.textContent = label;
        window.setTimeout(function () { b.textContent = original; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
      } else {
        fallbackCopy(text);
        done();
      }
    });
  });
})();
