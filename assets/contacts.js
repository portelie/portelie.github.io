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

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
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
