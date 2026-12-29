(function () {
  'use strict';
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (form.dataset.confirm && !window.confirm(form.dataset.confirm)) { e.preventDefault(); return; }
    if (!('toggle' in form.dataset)) return;
    e.preventDefault();
    var btn = form.querySelector('button');
    btn.disabled = true;
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'X-Requested-With': 'fetch' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        btn.textContent = data.label;
        btn.setAttribute('aria-pressed', String(data.on));
        btn.disabled = false;
      })
      // Fall back to a normal form post, which also shows a sign-in page if needed.
      .catch(function () { form.submit(); });
  });
})();
