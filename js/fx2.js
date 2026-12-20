/* Улыбашка FX2: гид-персонаж, симулятор бота, рентген сайта, физика текста, калькулятор. Чистый JS. */
(function () {
  'use strict';
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(pointer: fine)').matches;
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var vis = function (el, on, off, th) { if (!('IntersectionObserver' in window)) { on(); return; } new IntersectionObserver(function (e) { e[0].isIntersecting ? on() : (off && off()); }, { threshold: th || .3 }).observe(el); };

  /* ================= 4. ТИПОГРАФИКА ================= */
  /* заголовки: буквы выезжают из маски снизу вверх; внутри обёртка .sk, которая наклоняется от скорости скролла */
  function splitHeading(h) {
    var t = h.textContent; h.setAttribute('aria-label', t); h.textContent = '';
    var sk = document.createElement('span'); sk.className = 'sk'; h.appendChild(sk); var n = 0;
    t.split(/(\s+)/).forEach(function (w) {
      if (/^\s+$/.test(w)) { sk.appendChild(document.createTextNode(' ')); return; } if (!w) return;
      var ws = document.createElement('span'); ws.className = 'sp-w'; ws.setAttribute('aria-hidden', 'true');
      w.split('').forEach(function (c) { var m = document.createElement('span'), i = document.createElement('span'); m.className = 'sp-m'; i.className = 'sp-c'; i.textContent = c; i.style.transitionDelay = (n++ * 32) + 'ms'; m.appendChild(i); ws.appendChild(m); });
      sk.appendChild(ws);
    });
    if (RM) { h.classList.add('sp-on'); return; }
    vis(h, function () { h.classList.add('sp-on'); }, null, .5);
  }
  $('.section h2').forEach(splitHeading);
  $('.service h3, .project-text h3, .review-quote p').forEach(function (e) { var s = document.createElement('span'); s.className = 'sk b'; while (e.firstChild) s.appendChild(e.firstChild); e.appendChild(s); });
  /* пункты меню: буквы «перекатываются» вверх при наведении */
  $('#nav ul a').forEach(function (a) {
    var t = a.textContent; a.setAttribute('aria-label', t); a.textContent = '';
    t.split('').forEach(function (c, i) { var m = document.createElement('span'); m.className = 'rl'; m.setAttribute('aria-hidden', 'true'); m.style.setProperty('--i', i); m.innerHTML = '<i>' + (c === ' ' ? '&nbsp;' : c) + '</i><i>' + (c === ' ' ? '&nbsp;' : c) + '</i>'; a.appendChild(m); });
  });

  /* ================= 2. СИМУЛЯТОР TELEGRAM-БОТА ================= */
  var rows = $('.service');
  var FLOW = {
    start: ['Привет! Я бот-магазин. Что показать?', ['🛒 Каталог', '📊 Админка', '💳 Оплата']],
    '🛒 Каталог': ['Каталог:\n• Футболка — 1 200 ₽\n• Кружка — 450 ₽', ['Футболка', 'Кружка', '⬅ Назад']],
    'Футболка': ['Футболка в корзине ✅', ['💳 Оплата', '🛒 Каталог']], 'Кружка': ['Кружка в корзине ✅', ['💳 Оплата', '🛒 Каталог']],
    '📊 Админка': ['Сегодня: 12 заказов, выручка 18 400 ₽.\nНовая заявка от @client.', ['✅ Подтвердить', '⬅ Назад']],
    '✅ Подтвердить': ['Заказ подтверждён, клиенту ушло уведомление.', ['📊 Админка', '⬅ Назад']],
    '💳 Оплата': ['Счёт на 1 650 ₽. Оплата картой через платёжный API:', ['Оплатить', '⬅ Назад']],
    'Оплатить': ['Оплата прошла ✅ Чек отправлен в чат.', ['🛒 Каталог', '📊 Админка']]
  };
  function botSim(host) {
    var d = document.createElement('div'); d.className = 'tgs';
    d.innerHTML = '<div class="tgs-head"><i></i><b>Магазин-бот</b><span>онлайн</span></div><div class="tgs-body"></div><div class="tgs-btns"></div>'; host.appendChild(d);
    var body = d.querySelector('.tgs-body'), btns = d.querySelector('.tgs-btns'), busy = false;
    function bubble(t, me) { var b = document.createElement('div'); b.className = 'tgs-m' + (me ? ' me' : ''); b.textContent = t; body.appendChild(b); body.scrollTop = body.scrollHeight; }
    function show(key) {
      var f = FLOW[key] || FLOW.start; btns.innerHTML = ''; busy = true;
      var ty = document.createElement('div'); ty.className = 'tgs-m typing'; ty.innerHTML = '<i></i><i></i><i></i>'; body.appendChild(ty); body.scrollTop = body.scrollHeight;
      setTimeout(function () {
        ty.remove(); bubble(f[0], false);
        f[1].forEach(function (l) { var b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.addEventListener('click', function () { if (busy) return; bubble(l, true); show(l === '⬅ Назад' ? 'start' : l); }); btns.appendChild(b); });
        busy = false;
      }, 650);
    }
    var started = false; vis(d, function () { if (!started) { started = true; show('start'); } }, null, .4);
  }
  if (rows[1]) { cap(rows[1].firstElementChild, 'Пример: бот в работе, нажимай кнопки и смотри ответ'); botSim(rows[1].firstElementChild); }

  /* ================= 3. РЕНТГЕН: код под курсором ================= */
  var CODE = ['<!DOCTYPE html>', '<html lang="ru">', '<head>', '  <meta name="viewport" content="width=device-width, initial-scale=1">', '  <link rel="stylesheet" href="css/style.css">', '</head>', '<body>',
    '  <header class="nav">', '    <a class="logo" href="/">Студия</a>', '    <nav><a href="#work">Работы</a><a href="#price">Цены</a><a href="#contact">Связь</a></nav>', '  </header>',
    '  <section class="hero">', '    <h1>Заголовок, который цепляет с первого экрана</h1>', '    <p>Короткое описание: чем занимаюсь и чем могу помочь вашему проекту</p>', '    <a class="btn" href="https://t.me/you">Заказать сайт</a>', '  </section>',
    '  <section class="cards"><article class="card">…</article><article class="card">…</article></section>', '</body>',
    '.hero { display: grid; gap: 24px; padding: clamp(40px, 8vw, 120px) 24px; place-items: start; }',
    '.card { border-radius: 16px; background: var(--card); transition: transform .3s ease; }',
    '.card:hover { transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,.4); }',
    '.btn { padding: 14px 24px; border-radius: 12px; background: var(--accent); color: #1c1406; }',
    '@media (max-width: 700px) { .hero { padding: 32px 16px; } .cards { grid-template-columns: 1fr; } }',
    "const btn = document.querySelector('.btn');", "btn.addEventListener('click', () => send({ type: 'order', from: location.href }));",
    'const io = new IntersectionObserver((e) => e[0].isIntersecting && show(e[0].target));', "document.querySelectorAll('.card').forEach((c) => io.observe(c));"];
  function hl(l) {   /* подсветка синтаксиса через временные маркеры, чтобы теги не ломали друг друга */
    var s = l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    s = s.replace(/(&lt;\/?[a-zA-Z0-9!]+|\/?&gt;)/g, '\u0001$1\u0002').replace(/("[^"]*"|'[^']*')/g, '\u0003$1\u0004').replace(/\b(const|document|function|display|grid|gap|padding|border-radius|background|transition|transform|box-shadow|color|place-items|grid-template-columns)\b/g, '\u0005$1\u0006');
    return s.replace(/\u0001/g, '<b class="c-t">').replace(/\u0003/g, '<b class="c-s">').replace(/\u0005/g, '<b class="c-k">').replace(/[\u0002\u0004\u0006]/g, '</b>');
  }
  function xray(host) {
    var page = '<div class="mk-nav"><b></b><i></i><i></i><i></i></div><div class="mk-hero"><div class="mk-h"></div><div class="mk-h s"></div><div class="mk-p"></div><div class="mk-p s"></div><div class="mk-btn"></div></div><div class="mk-cards"><div></div><div></div><div></div></div>';
    var code = CODE.concat(CODE).map(hl).join('\n');
    var x = document.createElement('div'); x.className = 'xr';
    x.innerHTML = '<div class="xr-page">' + page + '</div><div class="xr-code"><div class="xr-wire">' + page + '</div><pre>' + code + '</pre></div><span class="xr-lens"></span>'; host.appendChild(x);
    var px = 0, py = 0, pend = false, apply = function () { pend = false; x.style.setProperty('--x', px + 'px'); x.style.setProperty('--y', py + 'px'); };
    var set = function (e) { var r = x.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; if (!pend) { pend = true; requestAnimationFrame(apply); } };  /* позиция линзы — один раз за кадр, без лишних перерисовок */
    if (!FINE) {
      var raf = 0, run = function (t) { var r = x.getBoundingClientRect(); px = r.width * (.5 + .34 * Math.sin(t * .0011)); py = r.height * (.5 + .3 * Math.sin(t * .0016 + 1)); apply(); raf = requestAnimationFrame(run); };
      vis(x, function () { x.classList.add('on'); cancelAnimationFrame(raf); raf = requestAnimationFrame(run); }, function () { cancelAnimationFrame(raf); x.classList.remove('on'); }, .4);
    } else {
      x.addEventListener('pointerenter', function (e) { set(e); x.classList.add('on'); });
      x.addEventListener('pointermove', set); x.addEventListener('pointerleave', function () { x.classList.remove('on'); });
    }
  }
  if (rows[0]) xray(rows[0].firstElementChild);

  function cap(h, t) { var p = document.createElement('p'); p.className = 'ex mono'; p.textContent = t; h.appendChild(p); }

  /* ================= 5. КАЛЬКУЛЯТОР ================= */
  /* Базовые цены берутся из карточек «Что делаю» (.price), так что меняешь там — меняется и здесь.
     Опции и сроки ниже — примерные, правь под себя. Формат: [название, +цена, +дней]. */
  var CALC = {
    rush: 1.7,                       /* «Срочно»: цена × 1.7, срок ~ на 40% короче (минимум 3 дня) */
    days: { 'Сайт / лендинг': 5, 'Telegram-бот': 4, 'Плагин / мод Minecraft': 6 },
    opts: {
      'Сайт / лендинг': [['Нужна админка', 600, 2], ['3D-анимация', 1200, 3], ['Несколько страниц', 500, 2], ['Форма заявки в Telegram', 200, 0], ['SEO и скорость', 300, 1], ['Две языковые версии', 400, 1], ['Домен и хостинг под ключ', 300, 1]],
      'Telegram-бот': [['Нужна админка', 600, 2], ['База данных', 500, 1], ['Рассылки', 300, 1], ['Google Таблицы', 400, 1], ['Парсер', 600, 2], ['Модерация чата', 500, 2]],
      'Плагин / мод Minecraft': [['Конфиг-файл', 300, 1], ['Команды и права', 400, 1], ['Свои предметы и блоки', 800, 2], ['Своё меню (GUI)', 900, 3], ['Несколько версий игры', 600, 2], ['Доработка чужого проекта', 500, 1]]
    },
    common: [['Поддержка после сдачи', 300, 0], ['Срочно (быстрее)', 0, 0, true]]
  };
  Object.keys(CALC.opts).forEach(function (k) { CALC.opts[k] = CALC.opts[k].map(function (o) { return o[3] ? o : [o[0], o[1] >= 800 ? o[1] - 100 : o[1], o[2]]; }); });
  CALC.common = CALC.common.map(function (o) { return o; });
  var sel = document.getElementById('type'), budget = document.getElementById('budget'), desc = document.getElementById('desc'), left = document.querySelector('.order-layout > .reveal');
  if (sel && desc && left) {
    var prices = $('.service .price').map(function (e) { return parseInt(e.textContent.replace(/\D/g, ''), 10) || 0; });
    CALC.base = { 'Сайт / лендинг': prices[0] || 1300, 'Telegram-бот': prices[1] || 1500, 'Плагин / мод Minecraft': prices[2] || 2000 };
    var c = document.createElement('div'); c.className = 'calc';
    c.innerHTML = '<div class="calc-t">Собери задачу</div><div class="calc-types"></div><div class="calc-opts"></div><div class="calc-res"><div><span class="calc-price">0</span><small> ₽ примерно</small></div><div class="calc-time">—</div></div>';
    left.appendChild(c);
    var types = c.querySelector('.calc-types'), opts = c.querySelector('.calc-opts'), price = c.querySelector('.calc-price'), time = c.querySelector('.calc-time'), cur = 'Сайт / лендинг', on = {}, shown = 0, auto = true;
    Object.keys(CALC.base).forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip type'; b.textContent = k.split(' ')[0] === 'Плагин' ? 'Мод Minecraft' : k.split(' /')[0]; b.setAttribute('data-k', k); types.appendChild(b); });
    var list = function () { return (CALC.opts[cur] || []).concat(CALC.common); };
    function renderOpts() { /* набор опций зависит от типа проекта */
      opts.innerHTML = ''; var names = list().map(function (o) { return o[0]; });
      Object.keys(on).forEach(function (k) { if (names.indexOf(k) < 0) delete on[k]; });
      list().forEach(function (o, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = o[0]; b.setAttribute('data-o', o[0]); b.style.animationDelay = (i * 30) + 'ms'; opts.appendChild(b); });
    }
    function calc() {
      var p = CALC.base[cur] || 0, d = CALC.days[cur] || 0, rush = false;
      list().forEach(function (o) { if (!on[o[0]]) return; if (o[3]) rush = true; else { p += o[1]; d += o[2]; } });
      if (rush) { p = Math.round(p * CALC.rush / 50) * 50; d = Math.max(3, Math.round(d * .6)); }
      return { p: p, d: d, rush: rush };
    }
    function sync() {
      var r = calc(), tags = list().filter(function (o) { return on[o[0]]; }).map(function (o) { return o[0]; });
      $('.chip.type', c).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === cur); });
      $('.chip[data-o]', c).forEach(function (b) { b.classList.toggle('on', !!on[b.getAttribute('data-o')]); });
      var t0 = performance.now(), from = shown; (function step(now) { var k = clamp((now - t0) / 500, 0, 1), e = 1 - Math.pow(1 - k, 3); shown = Math.round(from + (r.p - from) * e); price.textContent = shown.toLocaleString('ru-RU'); if (k < 1) requestAnimationFrame(step); })(t0);
      time.textContent = 'срок ~' + r.d + ' ' + (r.d === 1 ? 'день' : r.d < 5 ? 'дня' : 'дней') + (r.rush ? ' · срочно' : '');
      var line = '[Конструктор] Тип: ' + cur + (tags.length ? '; опции: ' + tags.join(', ') : '') + '; оценка: от ' + r.p.toLocaleString('ru-RU') + ' ₽, ~' + r.d + ' дн.';
      desc.value = /^\[Конструктор\][^\n]*\n?/.test(desc.value) ? desc.value.replace(/^\[Конструктор\][^\n]*/, line) : line + '\n' + desc.value;
      if (budget && (auto || !budget.value)) { budget.value = 'от ' + r.p.toLocaleString('ru-RU') + ' ₽'; auto = true; }
    }
    c.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      if (b.hasAttribute('data-k')) { cur = b.getAttribute('data-k'); sel.value = cur; renderOpts(); } else { var k = b.getAttribute('data-o'); on[k] = !on[k]; }
      sync();
    });
    var fromSelect = function () { if (CALC.base[sel.value] && sel.value !== cur) { cur = sel.value; renderOpts(); sync(); } };
    sel.addEventListener('change', fromSelect);
    if (budget) budget.addEventListener('input', function () { auto = false; });
    document.addEventListener('click', function (e) { var l = e.target.closest && e.target.closest('.order-link'); if (l) setTimeout(fromSelect, 30); });
    renderOpts(); sync();
  }

  /* ================= 3в. КЛОША: живой сайт в рамке (включается кликом, чтобы не мешал скроллу) ================= */
  (function () {
    var a = document.querySelector('.shot'); if (!a || !FINE || innerWidth < 900 || RM) return;
    var v = a.parentNode, w = document.createElement('div'); w.className = 'live';
    w.innerHTML = '<div class="shot-bar"><i></i><i></i><i></i><span>ylubawka.github.io/closha</span></div><div class="live-view"><img src="img/closha.jpg" alt="Главная страница сайта Клоши"><div class="live-hit"><span>Нажми, чтобы попробовать</span></div></div>';
    v.replaceChild(w, a);
    var view = w.querySelector('.live-view'), hit = w.querySelector('.live-hit'), fr = null;
    var fit = function () { if (fr) fr.style.transform = 'scale(' + (view.clientWidth / 1280) + ')'; };
    hit.addEventListener('click', function () {
      if (!fr) { fr = document.createElement('iframe'); fr.src = 'https://ylubawka.github.io/closha/'; fr.title = 'Сайт Клоши'; fr.setAttribute('referrerpolicy', 'no-referrer'); fr.addEventListener('load', function () { view.classList.add('ready'); }); view.insertBefore(fr, hit); fit(); }
      view.classList.add('act');
    });
    view.addEventListener('pointerleave', function () { view.classList.remove('act'); });
    addEventListener('resize', fit);
  })();

  /* ================= 1. ГИД-ПЕРСОНАЖ ================= */
  var POSE = {
    web: { la: [-.15, .15], ra: [-.55, -.3], yaw: -.18, sw: [.04, .08, 1.6, 0] },
    bots: { la: [-.5, .55], ra: [-.5, -.55], yaw: 0, sw: [.22, .22, 2.4, Math.PI] },
    mods: { la: [-.2, .35], ra: [-.2, -.35], yaw: -.12, sw: [.06, .06, 2, Math.PI] },
    happy: { la: [-.1, .45], ra: [-.1, -.45], sw: [.08, .08, 2.8, Math.PI] },
    point: { la: [0, .1], ra: [-1.4, -.08], yaw: -.5, sw: [.02, .03, 1.5, 0] },
    wave: { la: [0, .1], ra: [-.2, -2.5], yaw: -.15, wave: 1 },
    peek: { la: [0, .1], ra: [-.9, -.1], yaw: -.55, sw: [.02, .04, 1.4, 0] }
  };
  var G = null, gMode = '', gw = 0, waveUntil = 0;
  function guideSize() { return Math.min(210, (innerWidth - 1056) / 2 - 8); }
  function makeGuide() {
    if (G || RM || !window.UL3D) return;
    var el = document.createElement('div'); el.className = 'guide'; el.setAttribute('aria-hidden', 'true');
    var orb = ['✉', '⚙', '➤', '▣'].map(function (s, i) { return '<span style="animation-delay:' + (-i * 1.5) + 's">' + s + '</span>'; }).join('');
    var xp = ''; for (var i = 0; i < 7; i++) xp += '<i style="left:' + (10 + i * 12) + '%;animation-delay:' + (-i * .6) + 's"></i>';
    el.innerHTML = '<canvas id="guideCanvas"></canvas><div class="gp gp-bots">' + orb + '</div><div class="gp gp-mods">' + xp + '</div>';
    document.body.appendChild(el);
    gw = guideSize();
    try {
      var hero = UL3D.createHero({ canvas: el.querySelector('canvas'), host: el, skinUrl: 'icons/skin.png' });
      G = { el: el, hero: hero, lift: 0 };
      sizeGuide();
    } catch (e) { el.remove(); }
  }
  function sizeGuide() {
    if (!G) return; gw = guideSize();
    if (gw < 110) { G.el.style.display = 'none'; return; }
    G.el.style.display = ''; G.el.style.setProperty('--gw', gw + 'px'); G.el.style.width = gw + 'px'; G.el.style.height = Math.round(gw * 1.55) + 'px'; G.hero.resize(Math.round(gw), Math.round(gw * 1.55));
  }
  addEventListener('resize', sizeGuide);
  function pickMode() {
    var y = innerHeight * .55, heroEl = document.querySelector('.hero');
    if (heroEl && heroEl.getBoundingClientRect().bottom > innerHeight * .35) return '';
    var m = '', modes = ['web', 'bots', 'mods'], inR = function (e) { var r = e.getBoundingClientRect(); return r.top <= y && r.bottom >= y; };
    var svc = document.getElementById('services'); if (svc && inR(svc)) { m = 'web'; rows.forEach(function (r, i) { if (inR(r)) m = modes[i] || m; }); if (rows[2] && rows[2].getBoundingClientRect().top <= y) m = 'mods'; return m; }
    var pr = document.getElementById('projects'); if (pr && inR(pr)) return 'peek'; /* в горизонтальном портфолио выглядывает с края, не закрывая карточки */
    var rv = document.getElementById('review'); if (rv && inR(rv)) return 'happy';
    var od = document.getElementById('order'); if (od && inR(od)) return performance.now() < waveUntil ? 'wave' : 'point';
    return gMode;  /* между секциями остаёмся в прежней позе — маскот не исчезает */
  }
  var msg = document.getElementById('formMsg');
  if (msg && 'MutationObserver' in window) new MutationObserver(function () { if (msg.classList.contains('ok')) waveUntil = performance.now() + 4000; }).observe(msg, { attributes: true, attributeFilter: ['class'] });

  /* ================= 6. ТЕЛЕФОН: плавающая кнопка Telegram ================= */
  var mcta = document.createElement('a'); mcta.className = 'm-cta'; mcta.href = 'https://t.me/ylubawka'; mcta.target = '_blank'; mcta.rel = 'noopener'; mcta.textContent = 'Написать в Telegram →'; document.body.appendChild(mcta);
  var mq = matchMedia('(max-width: 700px)');
  function ctaState() {
    var hero = document.querySelector('.hero'), od = document.getElementById('order'), ft = document.querySelector('footer'), show = mq.matches && hero && hero.getBoundingClientRect().bottom < 0;
    [od, ft].forEach(function (e) { if (e && e.getBoundingClientRect().top < innerHeight * .8) show = false; });
    mcta.classList.toggle('show', !!show);
  }

  /* ================= общий цикл: наклон от скорости скролла + гид ================= */
  var lastY = scrollY, vel = 0, root = document.documentElement, lastSk = 0, skEls = $('.sk');
  function loop() {
    var dy = scrollY - lastY; lastY = scrollY; vel += (dy - vel) * .14;
    if (!RM) { var sk = clamp(vel * -.11, -3.2, 3.2); if (Math.abs(sk) < .04) sk = 0;
      if (Math.abs(sk - lastSk) > .03 || (sk === 0 && lastSk !== 0)) { lastSk = sk; var tr = sk ? 'skewY(' + sk.toFixed(2) + 'deg)' : ''; skEls.forEach(function (e) { e.style.transform = tr; }); } }
    ctaState();
    var m = pickMode(), p = m && !RM && guideSize() >= 110;
    if (p && !G) makeGuide();
    if (G) {
      if (m !== gMode) { gMode = m; if (m) G.hero.setPose(POSE[m] || {}); G.el.setAttribute('data-m', m); }
      G.el.classList.toggle('show', !!p && !!m);
      var ft = document.querySelector('footer'); if (ft) { var lift = Math.max(0, innerHeight - ft.getBoundingClientRect().top); G.lift += (lift - G.lift) * .2; G.el.style.bottom = G.lift.toFixed(1) + 'px'; } /* у футера встаёт на его край, а не на текст */
      if (G.hero) G.hero.setPaused(!(p && m));
    }
    requestAnimationFrame(loop);
  }
  loop();

  /* ================= 7. ДУДЛ-ДЖАМП ================= */
  var FROG = ['.KW..WK.', '.WW..WW.', 'GGGGGGGG', 'GGGGGGGG', 'GGGGGGGG', 'GGGGGGGG', 'GGPPPPGG', '.G....G.'];
  var FCOL = { G: '#5fa83a', W: '#f4f4f4', K: '#111', P: '#e58a8a' }, DJ_BEST = 0;
  function drawPix(g, rows, s, x, y) { rows.forEach(function (row, r) { for (var c = 0; c < row.length; c++) { var ch = row[c]; if (ch === '.') continue; g.fillStyle = FCOL[ch]; g.fillRect(x + c * s, y + r * s, s + .5, s + .5); } }); }
  function doodle(kind) {
    if (document.querySelector('.dj')) return;
    var ov = document.createElement('div'); ov.className = 'dj';
    ov.innerHTML = '<div class="dj-box"><div class="dj-top"><b class="mono dj-score">0</b><span class="mono">рекорд <i class="dj-best">' + DJ_BEST + '</i></span><button type="button" class="dj-x" aria-label="Закрыть">✕</button></div><canvas></canvas><p class="dj-hint mono">двигай мышью или пальцем · прыгай по блокам · после проигрыша тап — заново</p></div>';
    document.body.appendChild(ov);
    var cv = ov.querySelector('canvas'), g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    var W = Math.min(360, innerWidth - 32), H = Math.min(520, innerHeight - 140), S = 3, PW = 8 * S;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var img = new Image(); img.src = 'icons/skin.png';
    var px, py, vy, tx, keys = 0, plats, cam, score, alive, raf = 0, last = 0, scoreEl = ov.querySelector('.dj-score'), bestEl = ov.querySelector('.dj-best');
    function reset() {
      plats = [{ x: W / 2 - 60, y: 0, w: 120 }]; px = W / 2; tx = W / 2; py = 0; vy = -700; cam = py - H * .6; score = 0; alive = true;
    }
    function ensure() {
      var top = Math.min.apply(null, plats.map(function (p) { return p.y; }));
      while (top > cam - H) { top -= 62 + Math.random() * 50; plats.push({ x: Math.random() * (W - 90), y: top, w: 70 + Math.random() * 50 }); }
      plats = plats.filter(function (p) { return p.y - cam < H + 200; });
    }
    function update(dt) {
      if (keys) tx = Math.max(0, Math.min(W, tx + keys * 420 * dt));
      px += (tx - px) * Math.min(1, 12 * dt);
      var prev = py; vy += 1900 * dt; py += vy * dt;
      if (vy > 0) for (var i = 0; i < plats.length; i++) { var p = plats[i]; if (prev <= p.y && py >= p.y && px + PW / 2 > p.x && px - PW / 2 < p.x + p.w) { vy = -1000; py = p.y; break; } }
      if (px < -PW / 2) px = W + PW / 2; if (px > W + PW / 2) px = -PW / 2;
      cam = Math.min(cam, py - H * .6);
      score = Math.max(score, Math.round(-py / 10));
      ensure();
      if (py - cam > H + 40) { alive = false; if (score > DJ_BEST) { DJ_BEST = score; bestEl.textContent = DJ_BEST; } }
    }
    function draw() {
      var grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#15132a'); grd.addColorStop(1, '#2e2a4f');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.6)';
      for (var s = 0; s < 40; s++) { var sx = (s * 97) % W, sy = ((s * 53) % H + cam * .05) % H; if (sy < 0) sy += H; g.fillRect(sx, sy, 1.5, 1.5); }
      plats.forEach(function (p) {
        var sy = p.y - cam; if (sy < -20 || sy > H + 20) return;
        g.fillStyle = '#5fa83a'; g.fillRect(p.x, sy, p.w, 6);
        g.fillStyle = '#7a5230'; g.fillRect(p.x, sy + 6, p.w, 8);
      });
      var fy = py - cam, x = px - PW / 2, y = fy - PW;
      if (kind === 'me' && img.complete && img.naturalWidth) { g.imageSmoothingEnabled = false; g.drawImage(img, 8, 8, 8, 8, x, y, PW, PW); g.drawImage(img, 40, 8, 8, 8, x, y, PW, PW); }
      else drawPix(g, FROG, S, x, y);
      if (!alive) {
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#f4f4f4'; g.font = '700 22px system-ui,sans-serif'; g.textAlign = 'center';
        g.fillText('Игра окончена', W / 2, H / 2 - 10);
        g.fillStyle = '#e8a33d'; g.font = '700 16px system-ui,sans-serif'; g.fillText('счёт ' + score + ' · тап — заново', W / 2, H / 2 + 22);
      }
      g.fillStyle = '#f4f4f4'; g.font = '700 14px Courier New,monospace'; g.textAlign = 'left'; g.fillText('высота ' + score, 12, 22);
      scoreEl.textContent = score;
    }
    function frame(t) { var dt = last ? Math.min(.03, (t - last) / 1000) : .016; last = t; if (alive) update(dt); draw(); raf = requestAnimationFrame(frame); }
    var pt = function (e) { var r = cv.getBoundingClientRect(); tx = Math.max(0, Math.min(W, e.clientX - r.left)); };
    cv.addEventListener('pointermove', pt);
    cv.addEventListener('pointerdown', function (e) { pt(e); if (!alive) reset(); });
    var kd = function (e) { if (e.key === 'ArrowLeft') { keys = -1; e.preventDefault(); } if (e.key === 'ArrowRight') { keys = 1; e.preventDefault(); } if (e.key === 'Escape') close(); };
    var ku = function () { keys = 0; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    function close() { cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ov.remove(); }
    ov.querySelector('.dj-x').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    reset(); raf = requestAnimationFrame(frame);
  }

  /* ================= 7б. СВОЯ ИГРА: «Лови алмазы» (тап по скину в первом экране) ================= */
  var SPR = {
    diamond: ['..CCCC..', '.CcCCCC.', 'CcCCCCCC', 'CCCCCCCC', '.CCCCCC.', '..CCCC..', '...CC...', '........'],
    gold: ['........', '.YYYYYY.', 'YyYYYYYY', 'YYYYYYYY', 'YYYYYYYY', '.YYYYYY.', '........', '........'],
    emerald: ['..EEEE..', '.EeEEEE.', 'EeEEEEEE', 'EEEEEEEE', '.EEEEEE.', '..EEEE..', '...EE...', '........'],
    creeper: ['GGGGGGGG', 'GgGGGGgG', 'GBBGGBBG', 'GBBGGBBG', 'GGGBBGGG', 'GGBBBBGG', 'GGBGGBGG', 'GgGGGGgG'],
    bug: ['.R....R.', '..R..R..', '.RRRRRR.', 'RRrRRrRR', 'RRRRRRRR', '.RRRRRR.', 'R.R..R.R', '........']
  };
  var MBEST = 0;
  FCOL.C = '#5be3d7'; FCOL.c = '#c9fff9'; FCOL.Y = '#e8c24a'; FCOL.y = '#fff0a8'; FCOL.E = '#3ddc84'; FCOL.e = '#c2ffdc'; FCOL.R = '#d94040'; FCOL.r = '#ff9a9a'; FCOL.B = '#111'; FCOL.g = '#3d7a28';
  function mine() {
    if (document.querySelector('.dj')) return;
    var ov = document.createElement('div'); ov.className = 'dj';
    ov.innerHTML = '<div class="dj-box"><div class="dj-top"><b class="mono dj-score">0</b><span class="mono">рекорд <i class="dj-best">' + MBEST + '</i></span><button type="button" class="dj-x" aria-label="Закрыть">✕</button></div><canvas></canvas><p class="dj-hint mono">двигай мышью или пальцем · лови алмазы, золото и изумруды · обходи криперов и баги</p></div>';
    document.body.appendChild(ov);
    var cv = ov.querySelector('canvas'), g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    var W = Math.min(360, innerWidth - 32), H = Math.min(520, innerHeight - 140), S = 4, IT = 8 * S, PS = 40;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var img = new Image(); img.src = 'icons/skin.png';
    var px, tx, items, score, lives, alive, spawn, t = 0, raf = 0, last = 0, keys = 0, pops, scoreEl = ov.querySelector('.dj-score'), bestEl = ov.querySelector('.dj-best');
    function reset() { px = W / 2; tx = W / 2; items = []; pops = []; score = 0; lives = 3; alive = true; spawn = 0; t = 0; }
    function addItem() {
      var r = Math.random(), type = r < .5 ? 'diamond' : r < .68 ? 'gold' : r < .76 ? 'emerald' : r < .9 ? 'creeper' : 'bug';
      items.push({ x: 8 + Math.random() * (W - IT - 16), y: -IT, type: type, vy: 150 + Math.min(260, score * 5) + Math.random() * 60, rot: 0 });
    }
    function update(dt) {
      t += dt; if (keys) tx = Math.max(0, Math.min(W, tx + keys * 480 * dt));
      px += (tx - px) * Math.min(1, 16 * dt);
      spawn -= dt; if (spawn <= 0) { addItem(); spawn = Math.max(.32, .75 - score * .012); }
      var py = H - PS - 6;
      items = items.filter(function (it) {
        it.y += it.vy * dt;
        var hit = it.y + IT > py && it.y < py + PS && it.x + IT > px - PS / 2 + 4 && it.x < px + PS / 2 - 4;
        if (hit) {
          if (it.type === 'creeper' || it.type === 'bug') { lives--; pops.push({ x: it.x, y: it.y, t: 0, s: '−1', c: '#ff6b6b' }); if (lives <= 0) { alive = false; if (score > MBEST) { MBEST = score; bestEl.textContent = MBEST; } } }
          else { var v = it.type === 'emerald' ? 3 : 1; score += v; pops.push({ x: it.x, y: it.y, t: 0, s: '+' + v, c: it.type === 'gold' ? '#ffe08a' : '#7ff0e6' }); }
          return false;
        }
        return it.y < H + 10;
      });
      pops = pops.filter(function (p) { p.t += dt; return p.t < .7; });
    }
    function draw() {
      var grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1d1a16'); grd.addColorStop(1, '#0f0d0b'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.05)'; for (var y = 0; y < H; y += 32) g.fillRect(0, y, W, 1);
      items.forEach(function (it) { drawPix(g, SPR[it.type], S, it.x, it.y); });
      var py = H - PS - 6; g.imageSmoothingEnabled = false;
      if (img.complete && img.naturalWidth) { g.drawImage(img, 8, 8, 8, 8, px - PS / 2, py, PS, PS); g.drawImage(img, 40, 8, 8, 8, px - PS / 2, py, PS, PS); } else { g.fillStyle = '#e8a33d'; g.fillRect(px - PS / 2, py, PS, PS); }
      pops.forEach(function (p) { g.globalAlpha = 1 - p.t / .7; g.fillStyle = p.c; g.font = '700 16px Courier New,monospace'; g.textAlign = 'center'; g.fillText(p.s, p.x + IT / 2, p.y - p.t * 40); g.globalAlpha = 1; });
      g.fillStyle = '#ff6b6b'; g.font = '700 16px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(new Array(Math.max(0, lives) + 1).join('♥ '), W - 10, 24);
      g.fillStyle = '#f4f4f4'; g.textAlign = 'left'; g.font = '700 14px Courier New,monospace'; g.fillText('счёт ' + score, 12, 24);
      if (!alive) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, W, H); g.fillStyle = '#f4f4f4'; g.font = '700 22px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('Игра окончена', W / 2, H / 2 - 10); g.fillStyle = '#e8a33d'; g.font = '700 16px system-ui,sans-serif'; g.fillText('счёт ' + score + ' · тап — заново', W / 2, H / 2 + 22); }
      scoreEl.textContent = score;
    }
    function frame(ts) { var dt = last ? Math.min(.03, (ts - last) / 1000) : .016; last = ts; if (alive) update(dt); draw(); raf = requestAnimationFrame(frame); }
    var pt = function (e) { var r = cv.getBoundingClientRect(); tx = Math.max(0, Math.min(W, e.clientX - r.left)); };
    cv.addEventListener('pointermove', pt); cv.addEventListener('pointerdown', function (e) { pt(e); if (!alive) reset(); });
    var kd = function (e) { if (e.key === 'ArrowLeft') { keys = -1; e.preventDefault(); } if (e.key === 'ArrowRight') { keys = 1; e.preventDefault(); } if (e.key === 'Escape') close(); }, ku = function () { keys = 0; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    function close() { cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); ov.remove(); }
    ov.querySelector('.dj-x').addEventListener('click', close); ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    reset(); raf = requestAnimationFrame(frame);
  }
  var stage = document.getElementById('skinStage');
  if (stage) {
    stage.style.cursor = 'pointer';
    stage.title = 'Нажми, чтобы сыграть в лабиринт';
    stage.addEventListener('click', function () { window.ULPacman.open(); });
  }

})();
