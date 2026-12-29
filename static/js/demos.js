// Small working models of real projects. Everything runs in the page; nothing is sent.
(function () {
  'use strict';
  var stage = document.querySelector('.stage');
  if (!stage) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var one = function (el, s) { return el.querySelector(s); };

  // Tabs
  var tabs = Array.from(stage.querySelectorAll('[role="tab"]'));
  function choose(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById('demo-' + t.dataset.demo).hidden = !on;
    });
    stage.dataset.stage = tab.dataset.demo;
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { choose(tab); });
    tab.addEventListener('keydown', function (e) {
      var step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      var next = tabs[(i + step + tabs.length) % tabs.length];
      choose(next);
      next.focus();
    });
  });

  // Haven Health: a held slot is locked until it is confirmed or runs out.
  function booking(root) {
    var HOLD = 20;
    var times = ['9:00', '9:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
    var words = { free: 'Free', taken: 'Taken', held: 'Held for you', yours: 'Yours' };
    var grid = one(root, '[data-slots]');
    var status = one(root, '[data-status]');
    var bar = one(root, '[data-bar]');
    var confirm = one(root, '[data-confirm]');
    var state, held, left, timer, tried;

    var buttons = times.map(function (time, i) {
      var b = document.createElement('button');
      var label = document.createElement('span');
      b.type = 'button';
      b.append(time, label);
      b.addEventListener('click', function () { pick(i); });
      grid.append(b);
      return b;
    });

    function draw() {
      buttons.forEach(function (b, i) {
        b.dataset.state = state[i];
        b.lastChild.textContent = words[state[i]];
        b.setAttribute('aria-disabled', String(state[i] !== 'free'));
      });
      confirm.disabled = held === null;
      bar.style.transform = 'scaleX(' + (held === null ? 0 : left / HOLD) + ')';
    }
    function stop() { clearInterval(timer); timer = null; }
    function reset() {
      stop();
      state = times.map(function (_, i) { return i === 1 || i === 6 ? 'taken' : 'free'; });
      held = null;
      status.textContent = 'Pick a time.';
      draw();
    }
    function pick(i) {
      if (state.includes('yours')) { status.textContent = 'You are booked. Start over to try again.'; return; }
      if (state[i] === 'taken') { status.textContent = times[i] + ' is gone. Pick a free one.'; return; }
      if (state[i] !== 'free') return;
      if (held !== null) state[held] = 'free';
      held = i;
      state[i] = 'held';
      left = HOLD;
      tried = false;
      status.textContent = times[i] + ' is locked to you for ' + HOLD + ' seconds.';
      draw();
      stop();
      timer = setInterval(tick, 1000);
    }
    function tick() {
      // Time stands still while the visitor is on another tab.
      if (root.closest('[hidden]') || document.hidden) return;
      left -= 1;
      if (left <= 0) {
        status.textContent = 'Time ran out, so ' + times[held] + ' went to the next patient.';
        state[held] = 'taken';
        held = null;
        stop();
      } else if (left === HOLD - 4 && !tried) {
        tried = true;
        status.textContent = 'Someone else just tried ' + times[held] + '. They were turned away.';
      } else if (left === HOLD - 9 || left === HOLD - 14) {
        var free = state.map(function (s, i) { return s === 'free' ? i : -1; }).filter(function (i) { return i >= 0; });
        if (free.length) {
          var gone = free[Math.floor(Math.random() * free.length)];
          state[gone] = 'taken';
          status.textContent = 'Another patient took ' + times[gone] + '. Yours is still held.';
        }
      }
      draw();
    }
    confirm.addEventListener('click', function () {
      if (held === null) return;
      stop();
      state[held] = 'yours';
      status.textContent = 'Booked for ' + times[held] + '. Nobody else can take it.';
      held = null;
      draw();
    });
    one(root, '[data-reset]').addEventListener('click', reset);
    reset();
  }

  // Kala Studio: the owner's edits show up in the shop at once.
  function shop(root) {
    var stock = 3;
    var name = one(root, '[data-name]');
    var price = one(root, '[data-price]');
    var front = one(root, '.front');
    var buy = one(root, '[data-buy]');
    function draw() {
      var rupees = '₹' + Number(price.value).toLocaleString('en-IN');
      one(root, '[data-out-name]').textContent = name.value.trim() || 'Untitled dress';
      one(root, '[data-out-price]').textContent = rupees;
      price.setAttribute('aria-valuetext', rupees);
      one(root, '[data-stock]').textContent = stock;
      one(root, '[data-less]').disabled = stock === 0;
      one(root, '[data-out-stock]').textContent = stock === 0 ? 'Back soon' : stock === 1 ? 'Last one' : stock + ' left';
      buy.disabled = stock === 0;
      buy.textContent = stock === 0 ? 'Sold out' : 'Buy';
      front.classList.toggle('sold-out', stock === 0);
      front.dataset.cloth = one(root, '[name="cloth"]:checked').value;
    }
    root.addEventListener('input', draw);
    one(root, '[data-less]').addEventListener('click', function () { stock = Math.max(0, stock - 1); draw(); });
    one(root, '[data-more]').addEventListener('click', function () { stock = Math.min(99, stock + 1); draw(); });
    buy.addEventListener('click', function () { stock = Math.max(0, stock - 1); draw(); });
    draw();
  }

  // Aurelia Estates: a building that turns, with floors that slide out.
  function tower(root) {
    var NS = 'http://www.w3.org/2000/svg';
    var W = 75, D = 50, H = 27, SLIDE = 225, CX = 165, CY = 272;
    var sold = [[0, 1, 2, 3], [0, 2], [1], [0, 1, 3], [], [2, 3], [0]];
    var svg = one(root, '[data-building]');
    var turn = one(root, '[data-turn]');
    var note = one(root, '[data-floor-note]');
    var angle = Number(turn.value) * Math.PI / 180;
    var open = null;
    var out = sold.map(function () { return 0; });
    var frame = null;

    function point(x, y, z, shift) {
      var c = Math.cos(angle), s = Math.sin(angle);
      return (CX + shift + x * c - y * s).toFixed(1) + ',' + (CY + (x * s + y * c) * 0.5 - z).toFixed(1);
    }
    function shape(parent, cls, points) {
      var p = document.createElementNS(NS, 'polygon');
      p.setAttribute('class', cls);
      p.setAttribute('points', points.join(' '));
      parent.append(p);
    }
    var walls = [
      { a: [-W, D], b: [W, D], nx: 0, ny: 1, n: 5, cls: 'wall-a' },
      { a: [W, -D], b: [W, D], nx: 1, ny: 0, n: 3, cls: 'wall-b' },
      { a: [-W, -D], b: [W, -D], nx: 0, ny: -1, n: 5, cls: 'wall-a' },
      { a: [-W, -D], b: [-W, D], nx: -1, ny: 0, n: 3, cls: 'wall-b' }
    ];
    var units = [[-W, -D, 0, 0], [0, -D, W, 0], [-W, 0, 0, D], [0, 0, W, D]];

    function draw() {
      svg.textContent = '';
      sold.forEach(function (gone, f) {
        var g = document.createElementNS(NS, 'g');
        var z = f * H, shift = out[f] * SLIDE;
        g.setAttribute('class', 'floor-g' + (open === f ? ' open' : ''));
        g.dataset.floor = f;
        walls.forEach(function (w) {
          if (w.nx * Math.sin(angle) + w.ny * Math.cos(angle) <= 0) return;
          var at = function (t, up) {
            return point(w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t, z + up, shift);
          };
          shape(g, w.cls, [at(0, 0), at(1, 0), at(1, H), at(0, H)]);
          for (var i = 0; i < w.n; i++) {
            var t0 = (i + 0.24) / w.n, t1 = (i + 0.76) / w.n;
            shape(g, 'pane', [at(t0, 7), at(t1, 7), at(t1, 20), at(t0, 20)]);
          }
        });
        if (open === f && out[f] > 0.1) {
          units.forEach(function (u, i) {
            shape(g, gone.includes(i) ? 'unit-sold' : 'unit-free', [
              point(u[0], u[1], z + H, shift), point(u[2], u[1], z + H, shift),
              point(u[2], u[3], z + H, shift), point(u[0], u[3], z + H, shift)
            ]);
          });
        } else {
          shape(g, 'roof', [point(-W, -D, z + H, shift), point(W, -D, z + H, shift), point(W, D, z + H, shift), point(-W, D, z + H, shift)]);
        }
        svg.append(g);
      });
    }
    function move() {
      var busy = false;
      out = out.map(function (v, f) {
        var goal = open === f ? 1 : 0;
        if (calm.matches || Math.abs(goal - v) < 0.005) return goal;
        busy = true;
        return v + (goal - v) * 0.17;
      });
      draw();
      frame = busy ? requestAnimationFrame(move) : null;
    }
    var buttons = sold.map(function (_, f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = f + 1;
      b.setAttribute('aria-label', 'Floor ' + (f + 1));
      b.addEventListener('click', function () { show(open === f ? null : f); });
      one(root, '[data-floors]').append(b);
      return b;
    });
    function show(f) {
      open = f;
      buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(i === f)); });
      if (f === null) {
        note.textContent = 'Every floor is closed. Open one to see which homes are free.';
      } else {
        var free = 4 - sold[f].length;
        note.textContent = 'Floor ' + (f + 1) + ': ' + (free === 0 ? 'all four homes are sold.' : free + ' of 4 homes free, shown in green.');
      }
      if (!frame) move();
    }
    turn.addEventListener('input', function () {
      angle = turn.value * Math.PI / 180;
      if (!frame) draw();
    });

    var drag = null;
    svg.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('[data-floor]');
      drag = { x: e.clientX, from: Number(turn.value), moved: false, floor: g ? Number(g.dataset.floor) : null };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) drag.moved = true;
      if (!drag.moved) return;
      turn.value = (((drag.from - dx * 0.7) % 360) + 360) % 360;
      angle = turn.value * Math.PI / 180;
      if (!frame) draw();
    });
    svg.addEventListener('pointerup', function () {
      if (drag && !drag.moved && drag.floor !== null) show(open === drag.floor ? null : drag.floor);
      drag = null;
    });
    svg.addEventListener('pointercancel', function () { drag = null; });
    show(5);
  }

  // AI lead CRM: score messages, then reorder them.
  function leads(root) {
    var list = one(root, '[data-list]');
    var input = one(root, 'input');
    var data = [
      ['Bakery', 'Just looking around for ideas'],
      ['Dental clinic', 'Booking site needed this month, budget ₹1,50,000'],
      ['Student', 'Can you do my homework for free?'],
      ['Gym owner', 'Want a members page, budget ₹40,000'],
      ['Restaurant', 'Our site is down today, please call, urgent'],
      ['Boutique', 'How much is a shop with payments and stock control?']
    ].map(function (d) { return { who: d[0], text: d[1] }; });

    function score(text) {
      var points = 25, why = [];
      var money = text.match(/(?:₹|rs\.?|inr|\$|budget)\D{0,4}([\d,]+)\s*(k|lakh)?/i);
      if (money) {
        var sum = Number(money[1].replace(/,/g, '')) * ({ k: 1e3, lakh: 1e5 }[(money[2] || '').toLowerCase()] || 1);
        points += sum >= 100000 ? 40 : sum >= 30000 ? 28 : 12;
        why.push('has a budget');
      }
      if (/urgent|today|asap|this week|this month|tomorrow|down\b/i.test(text)) { points += 25; why.push('needs it soon'); }
      if (/book|shop|payment|stock|member|site|app|crm|dashboard/i.test(text)) { points += 9; why.push('says what they need'); }
      if (/free|homework|just looking/i.test(text)) { points -= 20; why.push('unlikely to buy'); }
      return { points: Math.max(1, Math.min(99, points)), why: why.join(', ') || 'not much to go on' };
    }
    function row(lead) {
      var li = document.createElement('li');
      var b = document.createElement('b');
      var small = document.createElement('small');
      b.textContent = lead.text;
      small.textContent = lead.who;
      li.append(b, small);
      lead.li = li;
      return li;
    }
    data.forEach(function (lead) { list.append(row(lead)); });

    function sort() {
      var before = data.map(function (l) { return l.li.getBoundingClientRect().top; });
      var was = new Map(data.map(function (l, i) { return [l, before[i]]; }));
      data.forEach(function (l) {
        var s = score(l.text);
        l.points = s.points;
        one(l.li, 'small').textContent = l.who + ': ' + s.why;
        var num = one(l.li, '.score');
        if (!num) {
          num = document.createElement('span');
          num.className = 'score';
          l.li.append(num);
        }
        num.textContent = s.points;
      });
      data.sort(function (a, b) { return b.points - a.points; });
      data.forEach(function (l, i) {
        l.li.classList.toggle('first', i === 0);
        list.append(l.li);
      });
      if (calm.matches) return;
      data.forEach(function (l) {
        var dy = was.get(l) - l.li.getBoundingClientRect().top;
        if (dy) l.li.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
    }
    one(root, '[data-sort]').addEventListener('click', sort);
    one(root, '[data-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) { input.focus(); return; }
      // Keep the list at six rows so the page does not jump.
      var mine = data.findIndex(function (l) { return l.who === 'You'; });
      var old = data.splice(mine >= 0 ? mine : data.length - 1, 1)[0];
      old.li.remove();
      var lead = { who: 'You', text: text };
      data.push(lead);
      list.append(row(lead));
      input.value = '';
      sort();
    });
  }

  [['[data-booking]', booking], ['[data-shop]', shop], ['[data-tower]', tower], ['[data-leads]', leads]].forEach(function (d) {
    var root = one(stage, d[0]);
    if (root) d[1](root);
  });
})();
