(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.from((el || document).querySelectorAll(s)); };

  function post(form) {
    return fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { 'X-Requested-With': 'fetch' }
    });
  }

  // Theme
  $('[data-theme-toggle]').addEventListener('click', function () {
    var dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) { /* storage blocked */ }
  });

  // Copy email
  $$('[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var done = function (text) {
        btn.textContent = text;
        setTimeout(function () { btn.textContent = label; }, 2500);
      };
      if (!navigator.clipboard) { done(btn.dataset.copy); return; }
      navigator.clipboard.writeText(btn.dataset.copy).then(
        function () { done('Copied'); },
        function () { done(btn.dataset.copy); }
      );
    });
  });

  // Clock
  var clock = $('[data-clock]');
  if (clock) {
    var tick = function () {
      clock.textContent = new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit'
      });
    };
    tick();
    setInterval(tick, 15000);
  }

  // Skills
  var skills = $$('[data-skill]');
  skills.forEach(function (btn) {
    btn.addEventListener('click', function () {
      skills.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      $('[data-skill-name]').textContent = btn.textContent;
      $('[data-skill-about]').textContent = btn.dataset.about;
      var used = $('[data-skill-projects]');
      used.textContent = 'Used in ' + btn.dataset.projects;
      used.hidden = !btn.dataset.projects;
    });
  });

  // Contact form
  $$('[data-contact]').forEach(function (form) {
    var note = $('[data-form-note]', form);
    var btn = $('.btn', form);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      btn.disabled = true;
      btn.textContent = 'Sending';
      note.textContent = '';
      note.classList.remove('ok');
      $$('[data-error]', form).forEach(function (p) {
        p.textContent = '';
        form.elements[p.dataset.error].removeAttribute('aria-invalid');
      });
      post(form).then(function (r) { return r.json(); }).then(function (data) {
        if (data.ok) {
          form.reset();
          note.classList.add('ok');
          note.textContent = 'Message sent. I will reply by email.';
          return;
        }
        var first = null;
        Object.keys(data.errors).forEach(function (name) {
          var slot = $('[data-error="' + name + '"]', form);
          if (!slot) { note.textContent = data.errors[name].join(' '); return; }
          slot.textContent = data.errors[name].join(' ');
          form.elements[name].setAttribute('aria-invalid', 'true');
          first = first || form.elements[name];
        });
        if (first) first.focus();
      }).catch(function () {
        note.textContent = 'The message did not send. Check your connection and send it again.';
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = 'Send message';
      });
    });
  });

  // Project filter
  var filter = $('[data-filter]');
  if (filter) {
    var chips = $$('[data-folder]', filter);
    var search = $('input', filter);
    var apply = function () {
      var folder = (chips.find(function (c) { return c.getAttribute('aria-pressed') === 'true'; }) || chips[0]).dataset.folder;
      var words = search.value.trim().toLowerCase();
      var shown = 0;
      $$('[data-project]').forEach(function (card) {
        var match = (folder === 'all' || card.dataset.folder === folder) && card.dataset.text.includes(words);
        card.hidden = !match;
        shown += match;
      });
      $('[data-empty]').hidden = shown > 0;
      var url = new URL(location);
      if (folder === 'all') url.searchParams.delete('folder'); else url.searchParams.set('folder', folder);
      if (words) url.searchParams.set('q', words); else url.searchParams.delete('q');
      history.replaceState(null, '', url);
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        apply();
      });
    });
    search.addEventListener('input', apply);
    filter.addEventListener('submit', function (e) { e.preventDefault(); });
    apply();
  }

  // GitHub loads only when it is about to be seen
  var github = $('[data-load]');
  if (github) {
    new IntersectionObserver(function (entries, seen) {
      if (!entries[0].isIntersecting) return;
      seen.disconnect();
      fetch(github.dataset.load).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (html) { github.innerHTML = html; }).catch(function () { /* the plain link stays */ });
    }, { rootMargin: '500px' }).observe(github);
  }

  // Assistant
  var ask = $('#ask');
  var askForm = $('#ask-form');
  var log = $('#ask-log');
  var say = function (text, cls) {
    var p = document.createElement('p');
    p.textContent = text;
    if (cls) p.className = cls;
    log.append(p);
    log.scrollTop = log.scrollHeight;
    return p;
  };
  $('[data-open-ask]').addEventListener('click', function () { ask.showModal(); $('#ask-input').focus(); });
  $('[data-close-ask]').addEventListener('click', function () { ask.close(); });
  ask.addEventListener('click', function (e) {
    if (e.target === ask && e.clientX < ask.getBoundingClientRect().left) ask.close();
  });
  $$('.ask-starters .chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      if ($('.btn', askForm).disabled) return;
      askForm.elements.message.value = chip.textContent;
      askForm.requestSubmit();
    });
  });
  askForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('.btn', askForm);
    if (btn.disabled) return;
    var sending = post(askForm);
    say(askForm.elements.message.value, 'me');
    askForm.reset();
    btn.disabled = true;
    var reply = say('Thinking');
    sending.then(function (r) { return r.json(); }).then(function (data) {
      reply.textContent = data.answer || data.error;
      reply.classList.toggle('err', !data.answer);
    }).catch(function () {
      reply.textContent = 'No answer came back. Check your connection and ask again.';
      reply.className = 'err';
    }).finally(function () {
      btn.disabled = false;
      log.scrollTop = log.scrollHeight;
    });
  });
})();
