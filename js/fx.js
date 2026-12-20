/* Улыбашка FX — чистый JS, без библиотек и сборки. Подключается к существующему сайту. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = matchMedia('(pointer: fine)').matches;
  var $ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var mk = function (c, tag, p) { var e = document.createElement(tag || 'div'); e.className = c; (p || document.body).appendChild(e); return e; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var mx = innerWidth / 2, my = innerHeight / 2;

  /* полоска прогресса скролла */
  var bar = mk('fx-progress');

  /* заголовок героя по буквам: вылет + прыжок буквы при наведении */
  var h1 = document.querySelector('.hero h1');
  if (h1 && !RM) {
    var n = 0;
    (function split(node) {
      [].slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (w) {
            if (/^\s+$/.test(w) || !w) { f.appendChild(document.createTextNode(w)); return; }
            var ws = document.createElement('span'); ws.className = 'fx-w';
            w.split('').forEach(function (ch) { var s = document.createElement('span'); s.className = 'fx-ch'; s.textContent = ch; s.style.setProperty('--i', n++); ws.appendChild(s); });
            f.appendChild(ws);
          });
          node.replaceChild(f, c);
        } else if (c.nodeType === 1) split(c);
      });
    })(h1);
    var last = h1.querySelectorAll('.fx-ch'); last = last[last.length - 1];
    h1.addEventListener('animationend', function (e) { if (e.target === last) h1.classList.add('fx-done'); });
  }

  /* буквы заголовка: под курсором — яркая, соседние слева и справа — на треть; потом плавно гаснут */
  var h1b = document.querySelector('.hero h1');
  if (h1b && FINE && !RM) {
    var chs = [].slice.call(h1b.querySelectorAll('.fx-ch')), curI = -1;
    var lit = function (i) {
      if (i === curI) return; curI = i;
      chs.forEach(function (c, k) { c.classList.toggle('l0', k === i); c.classList.toggle('l1', i >= 0 && Math.abs(k - i) === 1); });
    };
    h1b.addEventListener('pointermove', function (e) { var c = e.target.closest && e.target.closest('.fx-ch'); lit(c ? chs.indexOf(c) : -1); });
    h1b.addEventListener('pointerleave', function () { lit(-1); });
  }

  /* заголовки секций: «расшифровка» при появлении */
  var G = '▮▯░▒#@%&*+';
  function scramble(el) {
    var t = el.textContent, t0 = performance.now(), D = 800;
    (function s(now) {
      var p = clamp((now - t0) / D, 0, 1), o = '';
      for (var i = 0; i < t.length; i++) o += (t[i] === ' ' || i < p * t.length) ? t[i] : G[Math.random() * G.length | 0];
      el.textContent = o; if (p < 1) requestAnimationFrame(s); else el.textContent = t;
    })(t0);
  }
  if (!RM && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { scramble(x.target); io.unobserve(x.target); } }); }, { threshold: .6 });
    /* заголовки секций анимируются в fx2.js (побуквенный выезд из маски) */
  }

  /* кнопки: мягко и плавно тянутся к курсору, при наведении чуть растут, при клике вспыхивают */
  if (FINE && !RM) $('.btn,.nav-btn,.order-link,.project-link').forEach(function (b) {
    var s = 'scale(1.06)';
    b.addEventListener('pointerenter', function () { b.style.transform = s; });
    b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + (e.clientX - r.left - r.width / 2) * .1 + 'px,' + (e.clientY - r.top - r.height / 2) * .14 + 'px) ' + s; });
    b.addEventListener('pointerleave', function () { b.style.transform = ''; });
  });
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.btn,.nav-btn,.order-link,.project-link'); if (!b) return;
    b.classList.remove('fx-click'); void b.offsetWidth; b.classList.add('fx-click');
    setTimeout(function () { b.classList.remove('fx-click'); }, 650);
  });

  /* 3D-наклон превью и отзывов */
  if (FINE && !RM) $('.project .visual,.review-quote').forEach(function (c) {
    c.classList.add('fx-tilt');
    c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = 'perspective(800px) rotateY(' + x * 10 + 'deg) rotateX(' + -y * 10 + 'deg) scale(1.02)'; });
    c.addEventListener('pointerleave', function () { c.style.transform = ''; });
  });

  /* фон: парящие воксели + взрыв блоков по клику (как ломаешь блок в Minecraft) */
  var cv = mk('fx-bg', 'canvas'), cx = cv.getContext('2d'), W, H, dpr = Math.min(2, devicePixelRatio || 1), P = [], B = [];
  function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); addEventListener('resize', size);
  for (var i = 0; i < (RM ? 0 : (innerWidth < 700 ? 18 : 42)); i++) P.push({ x: Math.random() * W, y: Math.random() * H, s: 6 + Math.random() * 22, z: .2 + Math.random(), r: Math.random() * 6, vr: (Math.random() - .5) * .006, a: .04 + Math.random() * .14 });
  addEventListener('pointerdown', function (e) {
    if (RM) return;
    for (var j = 0; j < 14; j++) B.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * 9, vy: -Math.random() * 8 - 2, s: 3 + Math.random() * 6, l: 1, c: Math.random() < .5 ? '232,163,61' : '236,230,218' });
  });
  function cube(x, y, s, r, a, c) {
    cx.save(); cx.translate(x, y); cx.rotate(r); cx.fillStyle = 'rgba(' + c + ',' + a + ')'; cx.fillRect(-s / 2, -s / 2, s, s);
    cx.fillStyle = 'rgba(255,255,255,' + a * .6 + ')'; cx.fillRect(-s / 2, -s / 2, s, s * .22); cx.restore();
  }


  /* ---------- анимации внутри проектов — по теме каждого проекта ---------- */
  function whenVisible(el, on, off) {
    if (!('IntersectionObserver' in window)) { on(); return; }
    new IntersectionObserver(function (en) { en[0].isIntersecting ? on() : off(); }, { threshold: .4 }).observe(el);
  }
  /* Bear Classification Bot: настоящие фото из твоего бота, рамка и класс — как в его ответе */
  var BEARS = [
    { src: 'img/bear1.jpg', cls: 'Бурый', p: 100, conf: '99.98', box: [.3363, .0286, .6607, .7143] },
    { src: 'img/bear2.jpg', cls: 'Белый', p: 89, conf: '86.07', box: [.4344, .605, .7375, .855] },
    { src: 'img/bear3.jpg', cls: 'Бурый', p: 98, conf: '99.93', box: [.2006, .3581, .503, .7174] },
    { src: 'img/bear4.jpg', cls: 'Белый', p: 93, conf: '99.92', box: [.02, .07, .98, .97] }
  ];
  function detector(v) {
    v.innerHTML = '<div class="det"><div class="det-frame">' + BEARS.map(function (b) { return '<img src="' + b.src + '" alt="" decoding="async">'; }).join('') +
      '<div class="det-scan"></div><div class="det-box"><span class="det-chip"></span></div></div>' +
      '<div class="det-res">Найдены объекты:<br><b></b></div><div class="det-rows">' + ['Бурый', 'Белый'].map(function (n) { return '<div class="ml-bar"><i style="width:0"></i></div><div class="ml-row"><span>' + n + '</span><b>0%</b></div>'; }).join('') + '</div></div>';
    var root = v.firstChild, imgs = [].slice.call(root.querySelectorAll('img')), box = root.querySelector('.det-box'), chip = root.querySelector('.det-chip'), res = root.querySelector('.det-res b'),
      bars = [].slice.call(root.querySelectorAll('.ml-bar i')), vals = [].slice.call(root.querySelectorAll('.ml-row b')), rows = [].slice.call(root.querySelectorAll('.ml-row')), i = 0, tm = [], live = false;
    var T = function (f, ms) { tm.push(setTimeout(f, ms)); };
    function cycle() {
      if (!live) return; var s = BEARS[i % BEARS.length], k = s.cls === 'Бурый' ? 0 : 1;
      root.classList.remove('on', 'scan'); res.textContent = ''; chip.textContent = ''; bars.forEach(function (x) { x.style.width = 0; }); vals.forEach(function (x) { x.textContent = '0%'; }); rows.forEach(function (r) { r.classList.remove('top'); });
      imgs.forEach(function (im, n) { im.classList.toggle('on', n === i % BEARS.length); });
      box.style.left = (s.box[0] * 100) + '%'; box.style.top = (s.box[1] * 100) + '%'; box.style.width = ((s.box[2] - s.box[0]) * 100) + '%'; box.style.height = ((s.box[3] - s.box[1]) * 100) + '%';
      box.classList.toggle('in', s.box[1] < .1);
      T(function () { root.classList.add('scan'); }, 600);
      T(function () { root.classList.add('on'); chip.textContent = 'bear : ' + s.conf + '%'; }, 1500);
      T(function () { res.textContent = 'Класс: ' + s.cls + ', вероятность: ' + s.p + '%'; var p = [0, 0]; p[k] = s.p; p[1 - k] = 100 - s.p; bars.forEach(function (x, n) { x.style.width = p[n] + '%'; vals[n].textContent = p[n] + '%'; }); rows[k].classList.add('top'); }, 2300);
      T(function () { root.classList.remove('on'); }, 5300);
      i++; T(cycle, 6000);
    }
    whenVisible(v, function () { if (!live) { live = true; cycle(); } }, function () { live = false; tm.forEach(clearTimeout); tm = []; });
  }
  /* Curse Timer: как в игре — полоса босса с таймером, рулетка на весь экран, салют */
  var MOBS = ['Зомби', 'Скелет', 'Крипер', 'Паук', 'Эндермен', 'Ведьма', 'Слизень', 'Фантом'];
  function cursed(v) {
    v.innerHTML = '<div class="mc"><div class="mc-boss"><div class="mc-boss-t">Следующее проклятие через <b>00:05</b></div><div class="mc-boss-bar"><i></i></div></div>' +
      '<div class="mc-title"><span></span></div><div class="mc-sub"></div><div class="mc-fw"></div>' +
      '<div class="mc-chat">&gt; /curse timer start 5</div><div class="mc-ground"></div><div class="mc-hotbar">' + new Array(10).join('<i></i>') + '</div></div>';
    var root = v.firstChild, bar = root.querySelector('.mc-boss-bar i'), tt = root.querySelector('.mc-boss-t b'), ti = root.querySelector('.mc-title span'), sub = root.querySelector('.mc-sub'), fw = root.querySelector('.mc-fw'), N = 5, tm = [], live = false;
    var T = function (f, ms) { tm.push(setTimeout(f, ms)); };
    function burst() {
      var cols = ['#e8a33d', '#ffe9b0', '#5fe08a', '#ffffff', '#b04ad6'];
      for (var n = 0; n < 26; n++) { var p = document.createElement('i'), a = Math.random() * 6.28, d = 50 + Math.random() * 90; p.style.cssText = '--dx:' + Math.cos(a) * d + 'px;--dy:' + Math.sin(a) * d + 'px;background:' + cols[n % 5]; fw.appendChild(p); }
      T(function () { fw.innerHTML = ''; }, 1200);
    }
    function cycle() {
      if (!live) return; tm.forEach(clearTimeout); tm = [];
      root.classList.remove('land'); ti.textContent = ''; sub.textContent = ''; bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; tt.textContent = '00:0' + N; void bar.offsetWidth;
      bar.style.transition = 'transform ' + N + 's linear'; bar.style.transform = 'scaleX(0)';
      for (var s = 1; s <= N; s++) (function (s) { T(function () { tt.textContent = '00:0' + (N - s); }, s * 1000); })(s);
      var steps = 17, t = N * 1000 + 250, pick = MOBS[Math.random() * MOBS.length | 0];
      for (var k = 0; k < steps; k++) (function (k) { T(function () { ti.textContent = k === steps - 1 ? pick : MOBS[Math.random() * MOBS.length | 0]; ti.parentNode.classList.remove('tick'); void ti.offsetWidth; ti.parentNode.classList.add('tick'); }, t); })(k), t += 55 + k * k * 1.15;
      T(function () { root.classList.add('land'); sub.textContent = 'новая черта и новое проклятие'; burst(); bar.style.transition = 'transform .9s ease'; bar.style.transform = 'scaleX(1)'; }, t + 100);
      T(cycle, t + 3300);
    }
    whenVisible(v, function () { if (!live) { live = true; cycle(); } }, function () { live = false; tm.forEach(clearTimeout); tm = []; });
  }
  $('#projects .project').forEach(function (p) {
    var h = p.querySelector('h3'), v = p.querySelector('.visual'); if (!h || !v || RM) return;
    if (/Bear/i.test(h.textContent)) detector(v); else if (/Curse/i.test(h.textContent)) cursed(v);
  });

  /* проекты: на десктопе страница при скролле едет не вниз, а вправо (липкая секция + горизонтальный трек) */
  var sec = document.getElementById('projects'), wrapEl = sec && sec.querySelector('.wrap'), HS = null;
  if (sec && wrapEl && !RM) {
    var panels = $('#projects .project'), sticky = mk('hs-sticky', 'div', sec), intro = document.createElement('div');
    intro.className = 'hs-intro';
    while (wrapEl.firstChild && !(wrapEl.firstChild.classList && wrapEl.firstChild.classList.contains('project'))) intro.appendChild(wrapEl.firstChild);
    wrapEl.insertBefore(intro, wrapEl.firstChild);
    wrapEl.className = 'hs-track'; sticky.appendChild(wrapEl);
    var ui = mk('hs-ui', 'div', sticky); ui.innerHTML = '<span class="mono" id="hsNum">01</span><div class="hs-line"><i id="hsBar"></i></div><span class="mono">0' + (panels.length + 1) + '</span>';
    HS = { track: wrapEl, items: [intro].concat(panels), cur: 0, on: false, num: document.getElementById('hsNum'), bar: document.getElementById('hsBar') };
    $('#projects .reveal').forEach(function (e) { e.classList.add('in'); });
  }
  function hsFrame() {
    var on = innerWidth >= 900;
    if (!on) { if (HS.on) { sec.style.height = ''; HS.track.style.transform = ''; HS.items.forEach(function (e) { e.style.scale = ''; }); HS.on = false; } return; }
    var dist = Math.max(0, HS.track.scrollWidth - innerWidth);
    var hh = (dist + innerHeight) + 'px'; if (sec.style.height !== hh) sec.style.height = hh; HS.on = true;
    var r = sec.getBoundingClientRect(); if (r.bottom < -300 || r.top > innerHeight + 300) return;   /* далеко от экрана — не считаем
    */
    var p = clamp(-r.top / Math.max(1, dist), 0, 1);
    HS.cur += (p - HS.cur) * .12;
    HS.track.style.transform = 'translate3d(' + (-HS.cur * dist) + 'px,0,0)';
    var best = 0, bd = 9;
    HS.items.forEach(function (e, i) {
      var b = e.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - innerWidth / 2) / innerWidth;
      e.style.scale = (1 - Math.min(.1, d * .1)).toFixed(3); if (d < bd) { bd = d; best = i; }
    });
    HS.num.textContent = '0' + (best + 1); HS.bar.style.transform = 'scaleX(' + HS.cur + ')';
  }
  function loop() {
    if (HS) hsFrame();
    var sy = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? sy / max : 0) + ')';
    cx.clearRect(0, 0, W, H);
    P.forEach(function (p) {
      p.r += p.vr; p.y -= .12 * p.z; if (p.y < -40) { p.y = H + 40; p.x = Math.random() * W; }
      var dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy), ox = d < 160 ? dx / d * (160 - d) * .25 : 0, oy = d < 160 ? dy / d * (160 - d) * .25 : 0;
      cube(p.x + ox + (mx - W / 2) * .03 * p.z, ((p.y + oy - sy * .25 * p.z) % (H + 80) + H + 80) % (H + 80) - 40, p.s, p.r, p.a, '232,163,61');
    });
    B = B.filter(function (b) { b.x += b.vx; b.y += b.vy; b.vy += .45; b.l -= .022; if (b.l > 0) cube(b.x, b.y, b.s, 0, b.l, b.c); return b.l > 0; });
    requestAnimationFrame(loop);
  }
  loop();
})();
