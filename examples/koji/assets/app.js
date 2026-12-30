(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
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

  function amsterdamNow() {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Amsterdam',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      var map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        day: days[map.weekday],
        mins: parseInt(map.hour, 10) * 60 + parseInt(map.minute, 10)
      };
    } catch (e) {
      var d = new Date();
      return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function fmt(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function openState() {
    var now = amsterdamNow();
    var today = SCHEDULE[now.day];
    if (today && now.mins >= today[0] && now.mins < today[1]) {
      return { open: true, text: 'Open now · until ' + fmt(today[1]) };
    }
    var yday = (now.day + 6) % 7;
    var yest = SCHEDULE[yday];
    if (yest && yest[1] > 1440 && now.mins < yest[1] - 1440) {
      return { open: true, text: 'Open now · until ' + fmt(yest[1]) };
    }
    for (var offset = 0; offset <= 7; offset++) {
      var d = (now.day + offset) % 7;
      var s = SCHEDULE[d];
      if (!s) continue;
      if (offset === 0 && now.mins >= s[0]) continue;
      var when = offset === 0 ? 'today' : (offset === 1 ? 'tomorrow' : DAY_NAMES[d]);
      return { open: false, text: 'Closed · opens ' + when + ' ' + fmt(s[0]) };
    }
    return { open: false, text: 'Closed' };
  }

  var state = openState();
  Array.prototype.forEach.call(document.querySelectorAll('[data-open-status]'), function (el) {
    el.textContent = state.text;
    var host = el.closest('.open-chip, .open-panel') || el;
    host.classList.toggle('is-open', state.open);
    host.classList.toggle('is-closed', !state.open);
  });

  var now = amsterdamNow();
  Array.prototype.forEach.call(document.querySelectorAll('[data-hours] li[data-day]'), function (li) {
    if (parseInt(li.getAttribute('data-day'), 10) === now.day) li.classList.add('today');
  });

  /* Sake pairing */
  var PAIRINGS = {
    negima: { dish: 'Negima', name: 'Haru · Junmai Ginjo', type: 'Junmai Ginjo · rice, water, koji', serve: 'Chilled · 10 °C', price: '€9', note: 'Clean and rice-forward, with a little pear on the finish. It cuts through the sweet tare without fighting the smoke.' },
    wagyu: { dish: 'Wagyu skirt', name: 'Kuro · Junmai', type: 'Junmai · fuller body', serve: 'Warm · 40 °C', price: '€11', note: 'Rounder and fuller when warmed. The fat of the skirt and the pepper of sansho both settle down next to it.' },
    hamachi: { dish: 'Hamachi crudo', name: 'Shio · Namazake', type: 'Namazake · unpasteurised, lightly sparkling', serve: 'Chilled · 8 °C', price: '€10', note: 'Fresh and citrusy, with a soft sparkle. It picks up the ponzu and cools the green chili.' },
    mochi: { dish: 'Black sesame mochi', name: 'Ume · Umeshu', type: 'Umeshu · plum, sugar, a little salt', serve: 'Room temperature', price: '€8', note: 'Plum sweetness against toasted sesame. A short pour is enough — this one is dessert too.' },
    aubergine: { dish: 'Aubergine', name: 'Haru · Junmai Ginjo', type: 'Junmai Ginjo · rice, water, koji', serve: 'Chilled · 10 °C', price: '€9', note: 'The white miso and sesame need something clean and dry. Haru lifts the sweetness and lets the charred skin show.' }
  };
  var pairRoot = document.querySelector('[data-pairing]');
  if (pairRoot) {
    var card = pairRoot.querySelector('.pair-card');
    var buttons = Array.prototype.slice.call(pairRoot.querySelectorAll('.pair-btn'));
    function showPair(key) {
      var p = PAIRINGS[key];
      if (!p || !card) return;
      var set = function (sel, val) {
        var el = card.querySelector(sel);
        if (el) el.textContent = val;
      };
      set('[data-pc-dish]', 'with ' + p.dish);
      set('[data-pc-name]', p.name);
      set('[data-pc-type]', p.type);
      set('[data-pc-serve]', p.serve);
      set('[data-pc-price]', p.price);
      set('[data-pc-note]', p.note);
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-dish') === key ? 'true' : 'false');
      });
      card.classList.remove('swap');
      void card.offsetWidth;
      card.classList.add('swap');
    }
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { showPair(b.getAttribute('data-dish')); });
    });
  }

  /* Menu filters */
  var filterBar = document.querySelector('[data-filter-bar]');
  if (filterBar) {
    var filterBtns = Array.prototype.slice.call(filterBar.querySelectorAll('[data-filter]'));
    var items = Array.prototype.slice.call(document.querySelectorAll('.menu-item'));
    var countEl = document.querySelector('[data-filter-count]');
    function matches(diet, filter) {
      if (filter === 'all') return true;
      if (filter === 'v') return /(^|\s)(v|vg)(\s|$)/.test(diet);
      if (filter === 'vg') return /(^|\s)vg(\s|$)/.test(diet);
      if (filter === 'gf') return /(^|\s)gf(\s|$)/.test(diet);
      if (filter === 'spicy') return /(^|\s)spicy(\s|$)/.test(diet);
      return true;
    }
    function applyFilter(filter) {
      var shown = 0;
      items.forEach(function (item) {
        var ok = matches(item.getAttribute('data-diet') || '', filter);
        item.hidden = !ok;
        if (ok) shown++;
      });
      Array.prototype.forEach.call(document.querySelectorAll('.menu-group'), function (group) {
        var any = group.querySelector('.menu-item:not([hidden])');
        group.hidden = !any;
      });
      filterBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter') === filter ? 'true' : 'false');
      });
      if (countEl) countEl.textContent = 'Showing ' + shown + ' of ' + items.length + ' dishes';
    }
    filterBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); });
    });
    applyFilter('all');
  }

  /* Print */
  Array.prototype.forEach.call(document.querySelectorAll('[data-print]'), function (b) {
    b.addEventListener('click', function () { window.print(); });
  });

  /* Copy buttons */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      var label = b.getAttribute('data-copy-label') || 'Copied';
      var original = b.textContent.trim();
      function done() {
        b.textContent = label;
        setTimeout(function () { b.textContent = original; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      }
    });
  });
})();
