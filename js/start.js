/* Улыбашка: вступление «сборка сайта» + 3D-скин в шапке.
   Если WebGL недоступен или что-то пошло не так, сайт просто открывается без скина. */
(function () {
  'use strict';
  var root = document.documentElement;
  var SKIN = 'icons/skin.png';
  var intro = document.getElementById('intro');
  var stage = document.getElementById('skinStage');

  function dropHero() { if (stage) stage.hidden = true; }

  /* подсветка карточек под курсором */
  document.addEventListener('pointermove', function (e) {
    var el = e.target.closest && e.target.closest('.service, .project, .review-quote');
    if (!el) return;
    var r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  var hero = null;
  function startHero() {
    if (!stage || hero || !window.UL3D) { if (!window.UL3D) dropHero(); return; }
    try {
      hero = UL3D.createHero({ canvas: document.getElementById('skinCanvas'), host: stage, skinUrl: SKIN });
      var rs = function () { var r = stage.getBoundingClientRect(); if (r.width > 50) hero.resize(Math.round(r.width), Math.round(r.height)); };
      rs();
      window.addEventListener('resize', rs);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) { hero.setPaused(!en[0].isIntersecting); }).observe(stage);
      }
    } catch (e) { dropHero(); }
  }

  if (!intro || !root.classList.contains('intro-on')) { startHero(); return; }

  /* ---------- вступление: сайт собирается на глазах ----------
     1) тянутся направляющие и рисуются контуры, 2) прицел по очереди «ставит» блоки и на их месте оживают настоящие элементы,
     3) запуск: вспышка, блик по странице, плёнка уходит. Перед стартом всё нужное подгружается, чтобы анимация не лагала. */
  var W = innerWidth, H = innerHeight, NS = 'http://www.w3.org/2000/svg', done = false, started = false, timers = [], trk = [];
  var later = function (f, ms) { timers.push(setTimeout(f, ms)); };
  intro.className = 'intro fxi';
  intro.innerHTML = '<div class="fxi-rays"></div><div class="fxi-bar"></div><div class="fxi-bar b"></div><div class="fxi-grain"></div><div class="fxi-flash"></div>' +
    '<div class="fxi-log mono" id="fxiLog"></div><div class="fxi-tag mono"><b id="fxiN">01</b> <span id="fxiT">каркас</span></div><button class="intro-skip" id="introSkip" type="button">Пропустить</button>';
  document.getElementById('introSkip').addEventListener('click', function () { finish(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Enter') finish(true); });
  var log = document.getElementById('fxiLog'), flash = intro.querySelector('.fxi-flash');
  function scene(n, t) { document.getElementById('fxiN').textContent = n; document.getElementById('fxiT').textContent = t; flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); }

  /* предзагрузка: шрифты, скин и картинки проектов — до старта, чтобы потом ничего не подгружалось посреди анимации */
  var pre = [new Promise(function (r) { var im = new Image(); im.onload = im.onerror = r; im.src = SKIN; })];
  if (document.fonts && document.fonts.ready) pre.push(document.fonts.ready);
  ['img/bear1.jpg', 'img/bear2.jpg', 'img/bear3.jpg', 'img/bear4.jpg', 'img/closha.jpg'].forEach(function (src) { var im = new Image(); im.decoding = 'async'; im.src = src; });
  var go = function () { if (started || done) return; started = true; build(); };
  Promise.all(pre).then(go, go); setTimeout(go, 2200);

  function R(sel, name) {
    return [].slice.call(document.querySelectorAll(sel)).map(function (e) {
      var b = e.getBoundingClientRect();
      return { e: e, x: b.left, y: b.top, w: b.width, h: b.height, n: typeof name === 'function' ? name(e) : name };
    }).filter(function (r) { return r.w > 6 && r.h > 6 && r.y < H && r.x < W; });
  }
  function build() {
    var items = [].concat(
      R('header .logo', 'LOGO'), R('header nav', 'NAV'), R('header .nav-btn', 'CTA'),
      R('.hero-grid > .reveal:not(.skin-col) > *', function (e) { return e.tagName === 'H1' ? 'H1' : e.tagName === 'P' ? 'TEXT' : 'BUTTONS'; }),
      R('#skinStage', '3D · SKIN'));
    trk = items; items.forEach(function (r) { r.e.style.visibility = 'hidden'; });   /* настоящие блоки скрыты — каркас построит их по очереди */
    startHero();                                                                       /* 3D-скин создаётся заранее, под плёнкой, чтобы не было рывка */
    var svg = document.createElementNS(NS, 'svg'), seen = {}, g = 0, T1 = 1500, STEP = 560, T2 = T1 + 300;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
    function el(t, a, c) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (c) e.setAttribute('class', c); svg.appendChild(e); return e; }
    function reveal(r) {
      r.e.style.visibility = '';
      if (r.n === '3D · SKIN') r.e.parentNode.classList.add('fx-drop'); else { r.e.classList.add('fx-pop'); if (r.n === 'H1') r.e.classList.add('fx-go'); }
    }
    /* кадр 1: направляющие вдоль краёв и контуры блоков */
    items.forEach(function (r) {
      [['v', Math.round(r.x)], ['v', Math.round(r.x + r.w)], ['h', Math.round(r.y)], ['h', Math.round(r.y + r.h)]].forEach(function (l) {
        var key = l[0] + Math.round(l[1] / 6); if (seen[key]) return; seen[key] = 1;
        var e = l[0] === 'v' ? el('line', { x1: l[1], y1: 0, x2: l[1], y2: H, pathLength: 1 }, 'ln') : el('line', { x1: 0, y1: l[1], x2: W, y2: l[1], pathLength: 1 }, 'ln');
        e.style.animationDelay = (g++ * 60) + 'ms';
      });
    });
    var cross = el('g', {}, 'cross');
    [[-16, 0, 16, 0], [0, -16, 0, 16]].forEach(function (c) { var l = document.createElementNS(NS, 'line'); l.setAttribute('x1', c[0]); l.setAttribute('y1', c[1]); l.setAttribute('x2', c[2]); l.setAttribute('y2', c[3]); cross.appendChild(l); });
    var rg = document.createElementNS(NS, 'circle'); rg.setAttribute('r', 8); cross.appendChild(rg);
    cross.style.transform = 'translate(' + W / 2 + 'px,' + H / 2 + 'px)';
    var prev = null;
    items.forEach(function (r, i) {
      var rx = Math.min(14, r.h / 3), d = T2 + i * STEP, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      var o = el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, rx: rx, pathLength: 1 }, 'ol'); o.style.animationDelay = (300 + i * 150) + 'ms,' + (d + 420) + 'ms';
      [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].forEach(function (c) { var p = el('circle', { cx: c[0], cy: c[1], r: 3 }, 'dt'); p.style.animationDelay = (500 + i * 150) + 'ms'; });
      if (prev) { var lk = el('path', { d: 'M' + prev[0] + ' ' + prev[1] + ' Q' + ((prev[0] + cx) / 2) + ' ' + (Math.min(prev[1], cy) - 40) + ' ' + cx + ' ' + cy, pathLength: 1 }, 'lk'); lk.style.animationDelay = (d - 380) + 'ms,' + (d + 350) + 'ms'; }   /* провод от прошлого блока к этому */
      prev = [cx, cy];
      /* кадр 2: блок падает на место, кольцо-удар, осколки, подпись */
      var b = el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, rx: rx }, 'bk'); b.style.animationDelay = d + 'ms,' + (d + 480) + 'ms';
      var sh = el('circle', { cx: cx, cy: cy, r: 4 }, 'sh'); sh.style.animationDelay = (d + 140) + 'ms';
      var t = el('text', { x: r.x + 8, y: r.y - 8 }, 'tx'); t.textContent = r.n + ' ' + Math.round(r.w) + '×' + Math.round(r.h); t.style.animationDelay = (d + 100) + 'ms,' + (d + 500) + 'ms';
      for (var k = 0; k < 9; k++) {
        var q = el('rect', { x: cx - 3, y: cy - 3, width: 6, height: 6 }, 'db');
        q.style.setProperty('--dx', ((Math.random() - .5) * Math.min(300, r.w + 100)) + 'px'); q.style.setProperty('--dy', ((Math.random() - .8) * 150) + 'px'); q.style.animationDelay = (d + 120) + 'ms';
      }
      later(function () { cross.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; var li = document.createElement('div'); li.textContent = '✓ ' + r.n.toLowerCase() + '  ' + Math.round(r.w) + '×' + Math.round(r.h); log.appendChild(li); if (log.children.length > 8) log.removeChild(log.firstChild); }, d - 60);
      later(function () { reveal(r); }, d + 420);   /* на месте блока оживает настоящий элемент */
    });
    intro.insertBefore(svg, intro.querySelector('.fxi-bar'));
    /* страница под плёнкой становится видимой, когда начинается сборка */
    later(function () { scene('02', 'блоки'); intro.classList.add('build'); root.classList.remove('intro-on'); root.classList.add('fx-hold'); root.style.overflow = 'hidden'; }, T1);
    var END = T2 + items.length * STEP + 800;
    later(function () { scene('03', 'запуск'); }, END - 500);
    later(function () { finish(false); }, END);
  }

  /* --- запуск: вспышка, блик по странице, плёнка уходит --- */
  function finish(fast) {
    if (done) return;
    done = true; timers.forEach(clearTimeout);
    if (!started) { started = true; startHero(); }
    trk.forEach(function (r) { r.e.style.visibility = ''; if (r.n === 'H1') r.e.classList.add('fx-go'); });
    root.classList.remove('intro-on'); root.classList.remove('fx-hold'); root.style.overflow = ''; startHero();
    if (!fast) { var f = document.createElement('div'); f.className = 'fxi-launch'; var sw = document.createElement('div'); sw.className = 'fxi-sweep'; document.body.appendChild(f); document.body.appendChild(sw); setTimeout(function () { f.remove(); sw.remove(); }, 1400); }
    intro.classList.add('out');
    setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 1000);
  }
})();
