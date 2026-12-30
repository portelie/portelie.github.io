(function () {
  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || root.hasAttribute('data-static');
  root.classList.add('has-js');

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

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

  /* Scroll progress, header state and reveal */
  var head = $('.site-head');
  var progress = $('.scroll-progress');
  if (head && !progress) {
    progress = doc.createElement('span');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    head.appendChild(progress);
  }
  var ticking = false;
  function onScrollFrame() {
    ticking = false;
    var st = window.pageYOffset || root.scrollTop;
    var max = root.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, Math.max(0, st / max)) : 0).toFixed(4) + ')';
    if (head) head.classList.toggle('is-scrolled', st > 8);
  }
  function requestScrollFrame() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScrollFrame); }
  }
  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame);
  requestScrollFrame();

  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
    } else {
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

  /* Live working-hours status in Kyiv time */
  var onlineBlocks = $$('[data-online]');
  var onlineTags = $$('[data-online-tag]');
  var kyivFormatter = null;
  try {
    kyivFormatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Kyiv',
      hour: '2-digit',
      hour12: false
    });
  } catch (e) { kyivFormatter = null; }

  function isOnlineNow() {
    try {
      if (!kyivFormatter) throw new Error('no formatter');
      var parts = kyivFormatter.formatToParts(new Date());
      var hour = 0;
      parts.forEach(function (p) { if (p.type === 'hour') hour = parseInt(p.value, 10); });
      if (hour === 24) hour = 0;
      return hour >= 10 && hour < 23;
    } catch (e) {
      var h = new Date().getHours();
      return h >= 10 && h < 23;
    }
  }
  function renderOnline() {
    var online = isOnlineNow();
    onlineBlocks.forEach(function (block) {
      var text = block.getAttribute(online ? 'data-online-on' : 'data-online-off');
      var status = $('[data-online-status]', block);
      if (status && text) status.textContent = text;
      block.classList.toggle('is-off', !online);
    });
    onlineTags.forEach(function (tag) {
      var text = tag.getAttribute(online ? 'data-tag-on' : 'data-tag-off');
      if (text) tag.textContent = text;
      tag.classList.toggle('is-off', !online);
    });
  }
  if (onlineBlocks.length || onlineTags.length) {
    renderOnline();
    window.setInterval(renderOnline, 60000);
  }

  var status = document.getElementById('copyStatus');
  var statusText = status ? status.getAttribute('data-copied-text') || 'Copied' : 'Copied';
  var failText = status ? status.getAttribute('data-fail-text') || 'Copy failed' : 'Copy failed';

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  }

  $$('[data-copy]').forEach(function (b) {
    var original = b.textContent.trim();
    var label = b.getAttribute('data-copy-label') || 'Copied';
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      copyText(text).then(function () {
        b.classList.add('copied');
        b.textContent = label;
        if (status) status.textContent = statusText + ': ' + text;
        clearTimeout(b._t);
        b._t = setTimeout(function () {
          b.classList.remove('copied');
          b.textContent = original;
          if (status) status.textContent = '';
        }, 1800);
      }).catch(function () {
        if (status) status.textContent = failText;
      });
    });
  });
})();
