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

  /* Scroll progress + header state */
  var head = $('.site-head');
  var progress = $('.scroll-progress');
  if (head && !progress) {
    progress = doc.createElement('span');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    head.appendChild(progress);
  }

  /* Scroll-spy nav */
  var spySections = $$('main section[id]').filter(function (sec) {
    return sec.id && sec.id !== 'top';
  });
  var navLinks = $$('.nav a.nav-link[href^="#"]');

  /* Process steps */
  var stepsWrap = $('.steps');
  var stepEls = stepsWrap ? $$('.step', stepsWrap) : [];
  if (stepEls.length && reduceMotion) stepEls.forEach(function (s) { s.classList.add('is-active'); });

  function updateSpy(st) {
    if (!spySections.length || !navLinks.length) return;
    var y = st + 140;
    var current = '';
    spySections.forEach(function (sec) {
      var top = sec.getBoundingClientRect().top + st;
      if (top <= y) current = sec.id;
    });
    navLinks.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + current;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  function updateSteps() {
    if (!stepEls.length || reduceMotion) return;
    var rect = stepsWrap.getBoundingClientRect();
    var vh = window.innerHeight;
    if (rect.bottom < 0 || rect.top > vh) return;
    var raw = (vh * 0.62 - rect.top) / Math.max(1, rect.height);
    var idx = raw <= 0 ? -1 : Math.min(stepEls.length - 1, Math.floor(Math.min(1, raw) * stepEls.length));
    stepEls.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
  }

  var ticking = false;
  function onScrollFrame() {
    ticking = false;
    var st = window.pageYOffset || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, st / max)) : 0).toFixed(4) + ')';
    if (head) head.classList.toggle('is-scrolled', st > 8);
    updateSpy(st);
    updateSteps();
  }
  function requestScrollFrame() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScrollFrame); }
  }
  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame);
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
          el.style.transitionDelay = Math.min(i, 5) * 55 + 'ms';
        }
      });
      var revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          revealIO.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0.06 });
      revealEls.forEach(function (el) { revealIO.observe(el); });
    }
  }

  /* Count-up numbers */
  function finalCountText(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return null;
    var suffix = el.getAttribute('data-suffix') || '';
    return String(Math.round(target)) + suffix;
  }
  function runCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null;
    var dur = 700;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased) + suffix;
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
        el.textContent = '0' + (el.getAttribute('data-suffix') || '');
        countIO.observe(el);
      });
    }
  }

  /* Hero chat demo */
  var chat = $('[data-chat-demo]');
  var chatReplay = $('[data-chat-replay]');
  if (chat) {
    var chatMsgs = $$('.msg', chat);
    var chatTimers = [];
    var chatStarted = false;
    function clearChatTimers() {
      chatTimers.forEach(function (t) { window.clearTimeout(t); });
      chatTimers = [];
    }
    function finishChat() {
      chat.classList.remove('is-armed');
      chatMsgs.forEach(function (m) { m.classList.add('is-visible'); });
      if (chatReplay) { chatReplay.classList.remove('is-running'); chatReplay.disabled = false; }
    }
    function runChat() {
      if (!chatMsgs.length) return;
      clearChatTimers();
      if (reduceMotion) { finishChat(); return; }
      chat.classList.add('is-armed');
      chatMsgs.forEach(function (m) { m.classList.remove('is-visible'); });
      void chat.offsetWidth;
      if (chatReplay) { chatReplay.classList.add('is-running'); chatReplay.disabled = true; }
      chatMsgs.forEach(function (m, i) {
        chatTimers.push(window.setTimeout(function () {
          m.classList.add('is-visible');
          if (i === chatMsgs.length - 1) {
            chatTimers.push(window.setTimeout(function () {
              if (chatReplay) { chatReplay.classList.remove('is-running'); chatReplay.disabled = false; }
            }, 360));
          }
        }, 180 + i * 420));
      });
    }
    if (!reduceMotion) {
      chat.classList.add('is-armed');
      if ('IntersectionObserver' in window) {
        var chatIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting || chatStarted) return;
            chatStarted = true;
            chatIO.unobserve(entry.target);
            runChat();
          });
        }, { threshold: 0.2 });
        chatIO.observe(chat);
      } else {
        chatStarted = true;
        runChat();
      }
    }
    if (chatReplay) {
      chatReplay.addEventListener('click', function () {
        chatStarted = true;
        runChat();
      });
    }
  }

  /* Screenshot tabs */
  var tabs = $$('.tab');
  var shotImg = $('#shot-img');
  var shotCap = $('#shot-cap');
  var shotPanel = $('#shot-panel');
  function selectTab(tab) {
    tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
    if (shotImg) {
      shotImg.src = tab.dataset.img;
      shotImg.alt = tab.dataset.caption;
    }
    if (shotCap) shotCap.textContent = tab.dataset.caption;
    if (shotPanel) {
      shotPanel.setAttribute('aria-labelledby', tab.id);
      shotPanel.classList.remove('is-swap');
      void shotPanel.offsetWidth;
      shotPanel.classList.add('is-swap');
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(t);
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      next.focus();
      selectTab(next);
    });
  });

  /* Estimate builder */
  var est = $('[data-estimate]');
  if (est) {
    var opts = $$('.est-opt', est);
    var estInputs = $$('[data-est-item]', est);
    var totalEl = $('[data-est-total]', est);
    var daysEl = $('[data-est-days]', est);
    var emptyEl = $('[data-est-empty]', est);
    var copyBtn = $('[data-est-copy]', est);
    var resetBtn = $('[data-est-reset]', est);
    var statusEl = $('[data-est-status]', est);
    var statusTimer = 0;
    var FROM = est.getAttribute('data-from') || '';
    var UNIT = est.getAttribute('data-days-unit') || '';
    var CURRENCY = est.getAttribute('data-currency') || '₽';

    function fmtNum(n) {
      return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
    }
    function fmtMoney(n) {
      return '$€£'.indexOf(CURRENCY) !== -1 ? CURRENCY + fmtNum(n) : fmtNum(n) + '\u00A0' + CURRENCY;
    }
    function dayRange(min, max) {
      return (min === max ? String(min) : min + '–' + max) + ' ' + UNIT;
    }
    function selectedItems() {
      return estInputs.filter(function (i) { return i.checked; });
    }
    function buildCopy(sel) {
      var intro = est.getAttribute('data-copy-intro') || '';
      var footer = est.getAttribute('data-copy-footer') || '';
      var totalLabel = est.getAttribute('data-copy-total') || '';
      var lines = sel.map(function (i) {
        var min = parseInt(i.getAttribute('data-days-min'), 10) || 0;
        var max = parseInt(i.getAttribute('data-days-max'), 10) || 0;
        return '— ' + (i.getAttribute('data-label') || '') + ': ' + (i.getAttribute('data-price-text') || '') + ' (' + dayRange(min, max) + ')';
      });
      var sum = 0, minSum = 0, maxSum = 0;
      sel.forEach(function (i) {
        sum += parseInt(i.getAttribute('data-price'), 10) || 0;
        minSum += parseInt(i.getAttribute('data-days-min'), 10) || 0;
        maxSum += parseInt(i.getAttribute('data-days-max'), 10) || 0;
      });
      var tail = totalLabel + ': ' + FROM + ' ' + fmtMoney(sum);
      if (minSum) tail += ' · ' + dayRange(minSum, maxSum);
      return [intro, lines.join('\n'), tail + (footer ? '\n' + footer : '')].join('\n\n');
    }
    function updateEstimate() {
      var sel = selectedItems();
      opts.forEach(function (opt) {
        var inp = opt.querySelector('input');
        opt.classList.toggle('is-checked', !!(inp && inp.checked));
      });
      var sum = 0, minSum = 0, maxSum = 0;
      sel.forEach(function (i) {
        sum += parseInt(i.getAttribute('data-price'), 10) || 0;
        minSum += parseInt(i.getAttribute('data-days-min'), 10) || 0;
        maxSum += parseInt(i.getAttribute('data-days-max'), 10) || 0;
      });
      if (sel.length) {
        if (totalEl) totalEl.textContent = FROM + ' ' + fmtMoney(sum);
        if (daysEl) daysEl.textContent = dayRange(minSum, maxSum);
        if (emptyEl) emptyEl.hidden = true;
      } else {
        if (totalEl) totalEl.textContent = '—';
        if (daysEl) daysEl.textContent = '—';
        if (emptyEl) emptyEl.hidden = false;
      }
      if (copyBtn) {
        copyBtn.disabled = !sel.length;
        copyBtn.setAttribute('aria-disabled', sel.length ? 'false' : 'true');
      }
    }
    function setStatus(ok) {
      if (!statusEl) return;
      statusEl.textContent = est.getAttribute(ok ? 'data-copied' : 'data-fail') || '';
      statusEl.classList.toggle('is-error', !ok);
      window.clearTimeout(statusTimer);
      statusTimer = window.setTimeout(function () {
        statusEl.textContent = '';
        statusEl.classList.remove('is-error');
      }, 2800);
    }
    function fallbackCopy(text) {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-999px';
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) {}
      doc.body.removeChild(ta);
      setStatus(ok);
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var sel = selectedItems();
        if (!sel.length) return;
        var text = buildCopy(sel);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { setStatus(true); }).catch(function () { fallbackCopy(text); });
        } else {
          fallbackCopy(text);
        }
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        estInputs.forEach(function (i) { i.checked = false; });
        updateEstimate();
        if (statusEl) { statusEl.textContent = ''; statusEl.classList.remove('is-error'); }
      });
    }
    estInputs.forEach(function (i) { i.addEventListener('change', updateEstimate); });
    updateEstimate();
  }
})();
