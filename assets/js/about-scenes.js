(() => {
  'use strict';

  const one = sel => document.querySelector(sel);
  const clamp = t => Math.min(1, Math.max(0, t));
  const range = (a, b, x) => clamp((x - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const screen = one('.opening');
  const pin = one('.opening__pin');
  const header = one('.site-header');
  const hero = one('.about-hero');
  const title = one('.about-hero h1');
  const crumbs = one('.about-hero .site-breadcrumbs');
  const lines = [...title.children];
  const next = one('.scene-next');
  const story = one('.about-story');
  const river = story.querySelector('.studio-river');
  const experience = one('.about-experience');
  const history = one('.about-history');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 767px)');
  const body = document.body;
  let enhanced = false;
  let step = 1;
  let progress = 0;
  let frame = 0;
  let paintTimer = 0;
  let lastPaint = -Infinity;
  let lastY = -1;

  // Две стороны одной ленты. Соседние ряды проходят по спирали со сдвигом
  // фазы, поэтому при повороте появляются более плотные складки.
  const signal = one('.signal');
  const ctx = signal.getContext('2d');
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const shades = ['#301621', '#4d1c22', '#6e221d', '#902b18', '#b73212', '#dc3e0d',
    '#ff4d0b', '#ff6317', '#ff7e31', '#ffa35d', '#ffca89', '#fff0c9'];
  const dots = shades.map(() => []);
  // Поперечный профиль ленты неизменен. На кадре меняется только угол каждого столбца.
  function ribbonRows(count) {
    return Array.from({length: count}, (_, j) => {
      const v = j / (count - 1);
      return {
        x: .043 * v, turnCos: Math.cos(3.4 * v), turnSin: Math.sin(3.4 * v),
        bendCos: .022 * Math.cos(5 * v), bendSin: .022 * Math.sin(5 * v),
        edge: .86 + .14 * Math.cos(v * 19), accent: j % 13 === 0 ? .35 : 0
      };
    });
  }
  const compactRows = ribbonRows(25);
  const fullRows = ribbonRows(42);
  let grid;
  let width = 0;
  let height = 0;
  let mast = 0;

  function sizeSignal() {
    width = signal.clientWidth;
    height = signal.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(width * scale);
    const h = Math.floor(height * scale);
    if (signal.width !== w) signal.width = w;
    if (signal.height !== h) signal.height = h;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const pitch = width < 760 ? 18 : 26;
    grid = new Path2D();
    for (let x = (width / 2) % pitch; x < width; x += pitch) {
      for (let y = (height / 2) % pitch; y < height; y += pitch) {
        grid.rect(Math.floor(x), Math.floor(y), 1.25, 1.25);
      }
    }
  }

  function paintSignal(time, exit) {
    pointer.x += (pointer.tx - pointer.x) * .085;
    pointer.y += (pointer.ty - pointer.y) * .085;
    const {sin, cos, floor} = Math;
    const small = width < 760;
    const h = height - mast;
    const columns = Math.min(260, Math.ceil(width / (small ? 4 : 7)));
    const rows = small ? compactRows : fullRows;
    const unit = Math.max(1.6, Math.min(4.8, width / (small ? 185 : 430)));
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff25';
    ctx.fill(grid);

    dots.forEach(list => { list.length = 0; });
    for (let side = 0; side < 2; side++) {
      const t = time * (side ? -.38 : .42) + side * 1.8;
      for (let i = 0; i < columns; i++) {
        const u = i / columns;
        const cx = -.136 + u * .88;
        const cy = (small ? .69 : .585) + .57 * u + .046 * sin(u * 10 - t * .65);
        const theta = u * 9.8 + t + 1.2;
        const gleam = .79 + .21 * sin(12 * u - t * 2.1);
        const a = cos(theta), b = sin(theta);
        const phase = u * 21 + t * 1.4;
        const bendA = sin(phase), bendB = cos(phase);
        for (const row of rows) {
          const depth = a * row.turnCos - b * row.turnSin;
          const offset = b * row.turnCos + a * row.turnSin;
          const bend = bendA * row.bendCos + bendB * row.bendSin;
          const x = cx + depth * .064 + row.x + pointer.x * .04 * depth + exit * .07;
          const y = cy + (small ? .105 : .142) * offset + bend + pointer.y * .036 * depth - exit * .08;
          if (x < 0 || x > 1 || y > 1 || y < 0) continue;
          const margin = small ? .7 : .653;
          const clearNavigation = side ? range(188, 245, (1 - x) * width) : 1;
          const fade = clearNavigation * clamp((y - margin + .12 * (1 - range(0, .14, x))) * 8);
          if (fade === 0) continue;
          const intensity = ((.67 + .3 * depth) * gleam * row.edge + row.accent) * fade;
          const px = (side ? 1 - x : x) * width;
          const py = mast + (side ? 1 - y : y) * h;
          const size = unit * (.48 + .7 * intensity + .12 * depth);
          dots[Math.min(11, floor(intensity * 11))].push(floor(px), floor(py), size);
        }
      }
    }
    dots.forEach((list, index) => {
      ctx.fillStyle = shades[index];
      for (let i = 0; i < list.length; i += 3) ctx.fillRect(list[i], list[i+1], list[i+2], list[i+2]);
    });
  }

  // Маска с одним физическим пикселем на ячейку. Для прокрутки назад
  // порядок тот же, случайные числа во время отрисовки не нужны.
  const cut = one('.pixel-cut');
  const mask = cut.getContext('2d');
  let thresholds;
  let pixels;
  const hash = i => {
    const f = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return f - Math.floor(f);
  };
  function sizeCut() {
    const cell = Math.max(6, Math.round(width / 165));
    const w = Math.ceil(width / cell);
    const h = Math.ceil(height / cell);
    if (pixels && cut.width === w && cut.height === h) return;
    cut.width = w;
    cut.height = h;
    pixels = mask.createImageData(w, h);
    thresholds = new Float32Array(w * h);
    for (let i = 0; i < thresholds.length; i++) {
      const x = i % w / w - .5;
      const y = Math.floor(i / w) / h - .5;
      thresholds[i] = .61 * Math.hypot(x, y) * 1.41 + .13 * (x - y + 1) + .13 * hash(i);
    }
  }
  function drawCut(p) {
    const t = p;
    cut.style.display = t > .05 && t < .91 ? 'block' : 'none';
    if (cut.style.display === 'none') return;
    const cover = t < .46;
    const front = cover ? range(.05, .44, t) : range(.48, .91, t);
    const data = pixels.data;
    for (let i = 0; i < thresholds.length; i++) {
      const at = thresholds[i];
      const d = cover ? front - at : at - front;
      const k = i * 4;
      const fire = d < .057 && (cover ? front < .96 : front > .04);
      data[k] = fire ? 255 : 17;
      data[k+1] = fire ? 95 + (i % 7) * 8 : 14;
      data[k+2] = fire ? 24 : 22;
      data[k+3] = d > 0 ? 255 : 0;
    }
    mask.putImageData(pixels, 0, 0);
    // Знак связывает кадры в момент, когда текст и фото уже закрыты.
    const crest = Math.min(range(.27, .43, t), range(.65, .49, t));
    if (crest > 0 && particles.length) {
      const w = Math.min(cut.width * .33, cut.height * .52);
      mask.globalAlpha = smooth(crest);
      for (const dot of particles) {
        mask.fillStyle = dot.paint === '#f45b16' ? '#ff671d' : '#fcfbf9';
        mask.fillRect(Math.floor(cut.width / 2 + (dot.x - 360) * w / 624),
          Math.floor(cut.height / 2 + (dot.y - 270) * w / 624), 1, 1);
      }
      mask.globalAlpha = 1;
    }
  }

  function renderScenes(p) {
    // Подгружаем вторую панораму, когда начинается переход к мосту.
    if (p > 0 && nightImage.hidden) nightImage.hidden = false;
    syncSkyButton();
    const out = smooth(range(.014, .46, p));
    const reading = p >= .46;
    hero.style.visibility = reading ? 'hidden' : 'visible';
    hero.inert = p > .24;
    title.style.opacity = 1 - out;
    title.style.filter = out && out < 1 ? 'blur(' + (out * 8) + 'px)' : '';
    lines.forEach((line,i) => {
      line.style.transform = reading ? '' : 'translateX(' + (out * (i === 1 ? 24 : -24)) + 'vw)';
    });
    crumbs.style.opacity = 1 - out;
    // Компенсация смещения только во время раскрытия светлой сцены.
    story.style.transform = reading && p < 1 ? 'translateY(' + ((p - 1) * step * .72) + 'px)' : '';
    next.style.visibility = p < .3 ? 'visible' : 'hidden';
    drawCut(p);
  }

  // Год набран пикселями. Иллюстрация дублирует дату, которая уже есть в каждом h3.
  const clock = one('.history-clock canvas');
  const digit = clock.getContext('2d');
  const numbers = {
    '0': [14,17,17,17,17,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31],
    '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30],
    '6': [14,16,16,30,17,17,14], '7': [31,1,1,2,4,8,8], '8': [14,17,17,14,17,17,14],
    '9': [14,17,17,15,1,1,14]
  };
  // Одна выборка координат управляет и линией хронологии, и крупным годом.
  const timeline = history.querySelector('.about-timeline');
  const events = [...timeline.children];
  const years = Array.from(timeline.querySelectorAll('.about-timeline__year'));
  let shown = '';
  function showYear() {
    const box = timeline.getBoundingClientRect();
    const start = innerHeight * .72;
    const progress = clamp((start - box.top) / Math.max(1, box.height + innerHeight * .40));
    const tops = events.map(event => event.getBoundingClientRect().top);
    let active = years[0];
    if (!narrow.matches && enhanced) {
      for (const year of years) {
        if (year.getBoundingClientRect().top >= innerHeight * .54) break;
        active = year;
      }
    }
    timeline.style.setProperty('--timeline-progress', reduced.matches ? '1' : progress.toFixed(3));
    events.forEach((item, i) => item.classList.toggle('is-reached', reduced.matches || tops[i] <= innerHeight * .64));
    if (narrow.matches || !enhanced) return;
    const year = active.textContent;
    if (year === shown) return;
    digit.clearRect(0, 0, clock.width, clock.height);
    [...year].forEach((value, k) => {
      numbers[value].forEach((line, y) => {
        for (let x = 0; x < 5; x++) {
          digit.fillStyle = (line & (16 >> x)) ? '#d34309' : '#eeeae8';
          digit.fillRect(k * 144 + x * 22, y * 22, 19, 19);
        }
      });
    });
    if (shown && clock.animate) clock.animate([{opacity: .6}, {opacity: 1}], {duration: 220});
    shown = year;
  }

  // Используем настоящий силуэт знака. Резерв при недоступном Canvas — тот же SVG.
  const mark = one('.team-mark');
  const logo = new Image();
  const sign = mark.getContext('2d');
  const particles = [];
  function paintMark() {
    if (!particles.length || mark.parentElement.querySelector('.instant-sheet')) return;
    const rect = mark.getBoundingClientRect();
    const t = enhanced ? 1 - smooth(range(innerHeight, innerHeight * .44, rect.top)) : 0;
    sign.clearRect(0, 0, 720, 540);
    for (const pixel of particles) {
      const v = Math.min(1, t * pixel.speed);
      const x = pixel.x + v * pixel.dx;
      const y = pixel.y + v * pixel.dy;
      sign.fillStyle = pixel.paint;
      const size = 7.4 - v * 4;
      sign.fillRect(x, y, size, size);
    }
  }
  logo.onload = () => {
    const sample = document.createElement('canvas');
    sample.width = 78;
    sample.height = 48;
    const pen = sample.getContext('2d');
    pen.drawImage(logo, 0, 0, 78, 48);
    let rgba;
    try { rgba = pen.getImageData(0, 0, 78, 48).data; } catch { return; }
    for (let i = 0; i < 78 * 48; i++) {
      if (rgba[i * 4 + 3] < 99) continue;
      particles.push({
        x: 48 + i % 78 * 8, y: 78 + Math.floor(i / 78) * 8,
        dx: (hash(i) - .5) * 280, dy: (hash(i+724) - .5) * 390, speed: hash(i+28) + .4,
        paint: rgba[i * 4] > 160 ? '#f45b16' : '#291537'
      });
    }
    if (particles.length) mark.parentElement.classList.add('is-ready');
    paintMark();
  };
  logo.src = new URL('../assets/a1-mark-div4.svg', document.baseURI).href;

  // Неподвижная панорама. Мелкие детали рисуются на координатной сетке
  // иллюстрации независимо от её ширины и частоты обновления дисплея.
  const riverContext = one('.studio-lights').getContext('2d');
  const sky = river.querySelector('.studio-switch');
  const nightImage = river.querySelector('.studio-night');
  let night = false;
  let nightStart = 0;
  let skyTransition;
  let previousRiver = -Infinity;
  function syncSkyButton() {
    // Пока панораму закрывает первый экран, не запускаем подсказку под ним.
    const hidden = !nightImage.naturalWidth || (enhanced && progress < .46);
    if (sky.hidden !== hidden) sky.hidden = hidden;
  }
  nightImage.addEventListener('load', syncSkyButton, {once: true});
  function switchTime() {
    night = !night;
    nightStart = performance.now() / 1000;
    story.classList.toggle('is-night', night);
    sky.setAttribute('aria-pressed', String(night));
    sky.title = night ? 'Вернуть закат' : 'Увидеть северное сияние';
    requestPaint();
  }
  // Меняем фон и текст вместе. Граница между сценами идёт от солнца или луны.
  function stopSky() { skyTransition?.skipTransition(); }
  sky.addEventListener('click', () => {
    if (!document.startViewTransition || reduced.matches) {
      switchTime();
      return;
    }
    if (skyTransition) {
      stopSky();
      return;
    }
    const root = document.documentElement;
    const rect = sky.getBoundingClientRect();
    const area = story.getBoundingClientRect();
    root.style.setProperty('--sun-x', (rect.left + rect.width / 2 - area.left) + 'px');
    root.style.setProperty('--sun-y', (rect.top + rect.height / 2 - area.top) + 'px');
    root.classList.add('changing-sky');
    skyTransition = document.startViewTransition(switchTime);
    skyTransition.finished.finally(() => {
      root.classList.remove('changing-sky');
      root.style.removeProperty('--sun-x');
      root.style.removeProperty('--sun-y');
      skyTransition = null;
    });
  });
  reduced.addEventListener('change', stopSky);

  const stars = Array.from({length: 55}, (_, i) => ({
    x: Math.floor(88 + hash(58 + i) * 940),
    y: Math.floor(58 + hash(127 + i) * 98),
    speed: 1.1 + hash(i)
  }));
  function paintStars(pen, time) {
    for (let i = 0; i < stars.length; i++) {
      const {x, y, speed} = stars[i];
      const light = Math.sin(time * speed + i * 2.7);
      if (light < 0) continue;
      pen.globalAlpha = light * .85;
      pen.fillStyle = i % 2 ? '#fff9df' : '#a2eeff';
      pen.fillRect(x, y, 1, 1);
      if (light > .88 && i % 5 === 0) {
        pen.globalAlpha = (light - .88) * 3.6;
        pen.fillRect(x - 1, y, 3, 1);
        pen.fillRect(x, y - 2, 1, 5);
      }
    }
    // Одна падающая звезда проходит над мостом после переключения.
    const t = (time - nightStart - .6) / 1.4;
    if (t > 0 && t < 1) {
      pen.fillStyle = '#fffbe9';
      for (let i = 0; i < 40; i++) {
        pen.globalAlpha = Math.sin(Math.PI * t) * (1 - i / 40);
        pen.fillRect(Math.round(631 - t * 230 + i * 2), Math.round(61 + t * 89 - i * .77), 2, i < 3 ? 2 : 1);
      }
    }
    pen.globalAlpha = 1;
  }
  const flight = [[0,0],[12,-6],[19,4],[27,-9],[31,7],[40,2]];
  function paintBirds(pen, time) {
    // У птиц общий курс и разные фазы взмаха.
    pen.fillStyle = '#482840';
    const path = (time * 16 + 492) % 1200 - 80;
    for (const [i, [dx, dy]] of flight.entries()) {
      const x = Math.round(path + dx);
      const y = Math.round(98 + 24 * Math.sin(path * .009) + 4 * Math.sin(time * .95 + i) + dy);
      const beat = Math.round(Math.sin(time * 6 + i * 2.6));
      pen.fillRect(x, y, 2, 1);
      for (const wing of [-1, 1]) {
        pen.fillRect(x + wing * 2, y - beat, 2, 1);
        pen.fillRect(x + wing * 3, y - beat * 2, 2, 1);
      }
    }
  }
  // Опорные точки следуют изгибу проезжей части от берега до берега.
  const deck = [[108,240],[235,243],[334,248],[467,254],[586,261],[711,269]];
  const cars = Array.from({length: 8}, (_, i) => ({
    dir: i % 2, offset: hash(i + 84) * 600, speed: 10 + 4 * hash(i + 3)
  }));
  const reflections = Array.from({length: 52}, (_, i) => {
    const y = 284 + Math.floor(hash(i + 14) * 77);
    const x = 741 + (hash(i + 92) - .5) * (118 + (y - 284) * 1.6);
    return {x, y, speed: 1.2 + hash(i + 77), phase: 40 * hash(i + 41)};
  });
  function paintRiver(time) {
    const pen = riverContext;
    pen.clearRect(0, 0, 1086, 362);
    if (night) paintStars(pen, time);
    else paintBirds(pen, time);
    for (const {dir, offset, speed} of cars) {
      const pos = (offset + time * speed) % 603;
      const x = Math.round(dir ? 711 - pos : 108 + pos);
      const k = Math.max(1, deck.findIndex(([end]) => end >= x));
      const [a,h] = deck[k-1], [b,v] = deck[k];
      const y = Math.round(h + (x - a)/(b - a)*(v - h) - 2);
      if (x > 273 && x < 297) continue;
      pen.fillStyle = dir ? '#fff2bb' : '#ff5a10';
      pen.fillRect(x, y, x > 520 ? 2 : 3, 1.5);
    }
    for (let i = 0; i < reflections.length; i++) {
      const {x, y, speed, phase} = reflections[i];
      const fade = Math.sin(time * speed + phase);
      if (fade <= 0) continue;
      pen.globalAlpha = fade * .78;
      pen.fillStyle = night ? (i%2 ? '#b2f7ff' : '#fff1c3') : (i%2 ? '#ffe697' : '#ff9c45');
      pen.fillRect(Math.round(x + fade*4), y, Math.round(3 + fade * (y-261) * .13), 1);
    }
    pen.globalAlpha = 1;
  }

  // У цифр 3, 0, 0 и знака + соответственно 75, 84, 84 и 57 ячеек.
  const projectMetric = one('.metric-projects');
  const panel = projectMetric.querySelector('canvas');
  const lights = panel.getContext('2d');
  const three = ['#######..','########.','#########','......###','......###','...#####.',
    '..#####..','...#####.','......###','......###','#########','########.','#######..'];
  const zero = ['..#####..','.#######.','#########', ...Array(7).fill('###...###'),
    '#########','.#######.','..#####..'];
  const plus = Array.from({length: 11}, (_,r) => r >= 4 && r <= 6 ? '###########' : '....###....');
  const points = [];
  [three,zero,zero,plus].forEach((glyph, n) => {
    glyph.forEach((row,y) => [...row].forEach((cell,x) => {
      if (cell !== '#') return;
      const col = n * 11 + x;
      const line = n === 3 ? y + 1 : y;
      points.push({
        x: 11 + col * 29.4, y: 35 + line * 30,
        delay: col * .008 + line * .01 + hash(points.length) * .22,
        tone: Math.round(91 + (12 - line) * 2.8 + 22 * hash(col * 15 + line)),
      });
    }));
  });
  let lastLevel = -1;
  function drawProjects() {
    if (!lights || projectMetric.querySelector('dt span').textContent !== '300+') return;
    const bounds = projectMetric.getBoundingClientRect();
    const level = enhanced ? smooth(range(innerHeight * 1.05, innerHeight * .60, bounds.top)) : 1;
    if (level === lastLevel) return;
    lastLevel = level;
    lights.clearRect(0,0,panel.width,panel.height);
    // Ритм точек продолжается из первого экрана. У каждой лампы видны торец и фаска.
    for (let x=0; x<44; x++) {
      for (let y=0; y<13; y++) {
        lights.fillStyle = '#42343e';
        lights.fillRect(22 + x * 29.4, 48 + y * 30, 3, 3);
      }
    }
    for (const point of points) {
      const t = smooth(range(point.delay, point.delay + .31, level));
      const x = Math.round(point.x + (1 - t) * 8);
      const y = Math.round(point.y + (1 - t) * 18);
      const size = Math.round(8 + t * 18);
      const offset = Math.round(4 * t);
      lights.fillStyle = t > 0 ? '#ad2e09' : '#66422f';
      lights.fillRect(x, y + offset, size, size + offset);
      lights.fillStyle = 'rgb(' + Math.round(148 + 107 * t) + ',' + Math.round(57 + t * (point.tone - 57)) + ',25)';
      lights.fillRect(x, y, size, size);
      lights.fillStyle = 'rgba(255,211,155,' + (.74 * t) + ')';
      lights.fillRect(x, y, size, 2);
      lights.fillRect(x, y, 1.5, size);
    }
    projectMetric.classList.add('is-painted');
  }

  const quickActions = one('[data-mobile-sticky]');
  const contact = one('#contact');
  const footer = one('#footer');
  let resumeActions = 0;
  let pausedActions = false;
  function updateActions() {
    if (!quickActions) return;
    const show = narrow.matches && !pausedActions
      && screen.getBoundingClientRect().bottom <= 80
      && contact.getBoundingClientRect().top > innerHeight
      && footer.getBoundingClientRect().top > innerHeight;
    quickActions.dataset.visible = String(show);
  }
  function scrollActions(change) {
    if (!narrow.matches || Math.abs(change) <= 3) return;
    clearTimeout(resumeActions);
    pausedActions = change > 0;
    if (pausedActions) {
      resumeActions = setTimeout(() => {
        pausedActions = false;
        updateActions();
      }, 700);
    }
  }

  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    lastY = -1;
    requestPaint();
  }, {rootMargin: '60px 0px'});
  [screen, river, experience, history, mark].forEach(node => observer.observe(node));

  function requestPaint() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  // События прокрутки рисуем в ближайшем кадре. В покое ждём следующего шага сцены.
  function nextPaint(at) {
    clearTimeout(paintTimer);
    paintTimer = setTimeout(requestPaint, Math.max(0, at - performance.now() - 6));
  }
  function paint(now) {
    frame = 0;
    clearTimeout(paintTimer);
    if (document.hidden) return;
    // На широком экране панорама попадает в область наблюдения ещё под первым кадром.
    if (visible.has(river) && (!enhanced || scrollY >= step * .46) && !reduced.matches && riverContext) {
      if (now - previousRiver >= 65) {
        paintRiver(now / 1000);
        previousRiver = now;
      }
      nextPaint(previousRiver + 65);
    }
    if (lastY !== scrollY) {
      updateActions();
      if (!enhanced) {
        lastY = scrollY;
        if (visible.has(history)) showYear();
        return;
      }
      const previous = progress;
      lastY = scrollY;
      progress = clamp(scrollY / step);
      if (progress !== previous || visible.has(screen)) renderScenes(progress);
      if (visible.has(experience)) drawProjects();
      if (visible.has(history)) showYear();
      if (visible.has(mark)) paintMark();
    }
    if (enhanced && progress < .46 && visible.has(screen)) {
      if (now - lastPaint >= 1000 / 32) {
        paintSignal(now / 1000, progress);
        lastPaint = now;
      }
      nextPaint(lastPaint + 1000 / 32);
    }
  }

  // Прокрутка остаётся нативной. После окончания короткого жеста
  // доводим до границы только переход от вступления к рассказу.
  let touching = false;
  let pressY = 0;
  let settle = 0;
  let glide = 0;
  let direction = 1;
  let previousY = scrollY;
  function go(index, keyboard = false) {
    cancelSettle();
    const from = scrollY;
    const target = Math.round(index * step);
    const begin = performance.now();
    const duration = 850 * Math.min(1, Math.abs(target - from) / step) ** .8;
    function advance(now) {
      const t = clamp((now - begin) / Math.max(1, duration));
      window.scrollTo({top: from + (target - from) * smooth(t), behavior: 'instant'});
      if (t < 1) {
        glide = requestAnimationFrame(advance);
      } else {
        glide = 0;
        if (keyboard) {
          one('#studio-title').focus({preventScroll:true});
        }
      }
    }
    glide = requestAnimationFrame(advance);
  }
  function finishGesture() {
    if (!enhanced || touching || scrollY <= 0 || scrollY >= step) return;
    const at = scrollY / step;
    const nearest = Math.round(at);
    if (Math.abs(at - nearest) * step < 3) return;
    const index = direction > 0 ? Math.ceil(at - .035) : Math.floor(at + .035);
    go(index);
  }
  function cancelSettle() {
    cancelAnimationFrame(glide);
    glide = 0;
    clearTimeout(settle);
  }
  function scroll() {
    stopSky();
    scrollActions(scrollY - previousY);
    requestPaint();
    if (scrollY !== previousY) direction = Math.sign(scrollY - previousY);
    previousY = scrollY;
    if (!enhanced) return;
    clearTimeout(settle);
    if (glide) return;
    if (scrollY > 0 && scrollY < step && !touching) settle = setTimeout(finishGesture, 115);
  }
  next.addEventListener('click', event => go(1, event.detail === 0));
  window.addEventListener('wheel', cancelSettle, {passive: true});
  window.addEventListener('pointerdown', () => {
    touching = true;
    pressY = scrollY;
    cancelSettle();
  }, {passive:true});
  function release() {
    if (!touching) return;
    touching = false;
    // После входа по #studio заголовок может стоять чуть выше границы сцен.
    // Обычное нажатие на солнце не должно запускать доводку прокрутки.
    if (Math.abs(pressY - scrollY) < 3) return;
    if (enhanced && !glide && progress > 0 && progress < 1) settle = setTimeout(finishGesture, 180);
  }
  window.addEventListener('pointerup', release, {passive:true});
  window.addEventListener('pointercancel', release, {passive:true});
  window.addEventListener('keydown', event => {
    if (['Home', 'End', 'ArrowUp', 'ArrowDown', 'PageDown', 'PageUp', ' ', 'Tab'].includes(event.key)) cancelSettle();
  });
  window.addEventListener('scroll', scroll, {passive: true});
  screen.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    pointer.tx = (event.clientX / width - .5) * 2;
    pointer.ty = (event.clientY / height - .5) * 2;
  }, {passive: true});
  screen.addEventListener('pointerleave', () => { pointer.tx = pointer.ty = 0; });

  function setup() {
    cancelSettle();
    // При малой высоте или крупном системном шрифте вместо подрезки
    // заголовка выводим обычные секции.
    mast = header.offsetHeight;
    document.documentElement.style.setProperty('--mast', mast + 'px');
    const canPin = !reduced.matches && CSS.supports('height', '100svh')
      && innerHeight >= 450 && hero.firstElementChild.offsetHeight <= innerHeight + 2;
    enhanced = canPin;
    body.classList.toggle('has-scenes', enhanced);
    next.hidden = !enhanced;
    sizeSignal();
    if (reduced.matches) riverContext?.clearRect(0, 0, 1086, 362);
    if (enhanced) {
      step = screen.offsetHeight - pin.offsetHeight;
      sizeCut();
      progress = clamp(scrollY / step);
      renderScenes(progress);
      if (progress < .46) paintSignal(0, 0);
    } else {
      nightImage.hidden = false;
      syncSkyButton();
      for (const el of [hero, signal, title, ...title.children, story, pin, cut, crumbs]) {
        el.removeAttribute('style');
      }
      hero.inert = false;
      paintSignal(0, 0);
    }
    showYear();
    drawProjects();
    paintMark();
    lastY = -1;
    requestPaint();
  }
  let resizeFrame;
  function resize() {
    stopSky();
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(setup);
  }
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('pageshow', event => { if (event.persisted) resize(); });
  reduced.addEventListener('change', setup);
  document.addEventListener('visibilitychange', () => {
    cancelSettle();
    if (document.hidden) {
      cancelAnimationFrame(frame);
      clearTimeout(paintTimer);
      frame = 0;
    } else {
      lastY = -1;
      requestPaint();
      if (enhanced && progress > 0 && progress < .91) settle = setTimeout(finishGesture, 150);
    }
  });
  // Имена и специализации доступны постоянно. На телефоне раскрывается
  // выбранная строка, на компьютере её данные попадают в соседний портрет.
  function teamDirectory() {
    const directory = one('.team-directory');
    const viewer = directory.querySelector('.team-view');
    const pictures = viewer.querySelector('.team-view__photos');
    const name = viewer.querySelector('strong');
    const phrase = viewer.querySelector('p');
    const compact = matchMedia('(max-width: 899px)');
    const list = [...directory.querySelectorAll('.about-person-card')];
    const choices = [];
    const photos = [];
    const details = [];
    let selected = 0;
    let open = -1;
    let hoverTimer = 0;
    const icons = {
      next: 'M10 3h4v4h-4V3ZM6 7h4v4H6V7ZM2 11h4v4H2v-4ZM6 15h4v4H6v-4Zm4 4h4v4h-4v-4ZM6 11h16v4H6z',
      more: 'M10 2h4v8h8v4h-8v8h-4v-8H2v-4h8z',
      less: 'M2 10h20v4H2z'
    };
    function monogram(box, initials) {
      const font = {'Е':[31,16,16,30,16,16,31], 'М':[17,27,21,21,17,17,17], 'С':[14,17,16,16,16,17,14]};
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 460;
      canvas.className = 'person-monogram';
      const pen = canvas.getContext('2d');
      if (!pen || !initials.every(letter => font[letter])) return;
      const dark = initials[0] === 'Е';
      box.style.background = dark ? '#291537' : '#e5d9cc';
      for (let i=0; i<2; i++) {
        font[initials[i]].forEach((row,y) => {
          for (let x=0; x<5; x++) {
            const on = row & (16 >> x);
            pen.fillStyle = on ? (dark ? '#ff8046' : '#381d45') : (dark ? '#3f2c4b' : '#d7c9bc');
            pen.fillRect(99 + i*144 + x*24, 147 + y*24, 22, 22);
          }
        });
      }
      box.append(canvas);
    }
    function render() {
      const mobile = compact.matches;
      viewer.hidden = mobile;
      const index = mobile ? open : selected;
      list.forEach((item, i) => {
        const active = i === index;
        const button = choices[i];
        item.classList.toggle('is-active',active);
        photos[i].classList.toggle('is-active',active);
        photos[i].inert = !active;
        button.removeAttribute(mobile ? 'aria-pressed' : 'aria-expanded');
        button.setAttribute(mobile ? 'aria-expanded' : 'aria-pressed', String(active));
        button.querySelector('path').setAttribute('d', mobile ? (active ? icons.less : icons.more) : icons.next);
        const desc = item.querySelector('.about-person-card__phrase');
        button.setAttribute('aria-describedby', mobile ? 'role-' + i : 'role-' + i + ' ' + desc.id);
        if (mobile) {
          button.setAttribute('aria-controls', desc.id);
          if (active) {
            desc.prepend(photos[i]);
            const img = photos[i].querySelector('img');
            if (img) img.loading = 'eager';
          } else if (photos[i].parentElement === desc) {
            pictures.append(photos[i]);
          }
        } else {
          button.removeAttribute('aria-controls');
          if (photos[i].parentElement !== pictures) pictures.append(photos[i]);
          if (active) {
            name.textContent = button.textContent;
            phrase.textContent = details[i];
          }
        }
      });
    }
    function choose(index) {
      clearTimeout(hoverTimer);
      if (compact.matches || selected === index) return;
      selected = index;
      render();
    }
    list.forEach((item,i) => {
      const head = item.querySelector('h3');
      const role = item.querySelector('.about-person-card__role');
      const description = item.querySelector('.about-person-card__phrase');
      role.id = 'role-' + i;
      description.id = 'profile-' + i;
      details.push(description.textContent);
      const media = item.querySelector('.about-person-card__media');
      const photo = document.createElement('span');
      photo.className = media.className;
      const original = media.querySelector('img');
      if (original) {
        const copy = new Image();
        copy.alt = '';
        copy.loading = 'lazy';
        copy.decoding = 'async';
        copy.src = original.src;
        photo.append(copy);
      } else {
        const initials = head.textContent.trim().split(/\s+/).map(part => part[0]);
        monogram(media,initials);
        monogram(photo,initials);
      }
      const publications = item.querySelector('.person-articles');
      if (publications) {
        photo.append(publications);
        publications.addEventListener('keydown', event => {
          if (event.key !== 'Escape' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          choices[i].focus();
        });
      }
      pictures.append(photo);
      photos.push(photo);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'person-choice';
      button.textContent = head.textContent;
      button.insertAdjacentHTML('beforeend','<svg class="pixel-arrow" aria-hidden="true" viewBox="0 0 24 24"><path/></svg>');
      head.replaceChildren(button);
      choices.push(button);
      item.addEventListener('pointerenter', event => {
        if (compact.matches || event.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => choose(i), 85);
      });
      item.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
      button.addEventListener('focus', () => choose(i));
      button.addEventListener('click', () => {
        if (!compact.matches) {
          choose(i);
          if (button.matches(':focus-visible')) publications?.focus();
          return;
        }
        const previousTop = item.getBoundingClientRect().top;
        open = open === i ? -1 : i;
        selected = i;
        render();
        const delta = item.getBoundingClientRect().top - previousTop;
        if (delta) window.scrollBy({top: delta, behavior:'instant'});
        if (open === i && item.getBoundingClientRect().bottom > innerHeight - 90) {
          item.scrollIntoView({block:'start',behavior:reduced.matches ? 'instant' : 'smooth'});
        }
      });
      button.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' && !compact.matches && publications) {
          event.preventDefault();
          publications.focus();
          return;
        }
        if (event.key === 'Escape' && compact.matches) { open = -1; render(); }
        if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        choices[(i + delta + choices.length) % choices.length].focus();
      });
    });
    directory.classList.add('is-interactive');
    compact.addEventListener('change', () => { open = -1; render(); });
    render();
  }
  teamDirectory();

  if (ctx && digit && mask && sign) {
    setup();
    document.fonts.ready.then(resize);
  }
})();

// В каждом принципе своя деталь. При чтении весь текст доступен сразу.
(() => {
  const drawings = document.querySelectorAll('.principle-art');
  if (!drawings.length || !('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  function draw(art) {
    if (!motion.matches || document.hidden || art.getAnimations?.({subtree: true}).length) return;
    art.classList.remove('is-drawing');
    art.getBoundingClientRect();
    art.classList.add('is-drawing');
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .65) draw(entry.target);
      else if (!entry.isIntersecting) entry.target.classList.remove('is-drawing');
    }
  }, {threshold: [0, .65]});
  for (const art of drawings) {
    observer.observe(art);
    art.closest('article').addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') draw(art);
    });
    art.addEventListener('pointerdown', () => draw(art), {passive: true});
  }
})();

// Альбом сохраняет доступ к оригиналам даже без JavaScript.
(() => {
  'use strict';
  const album = document.querySelector('.office-album');
  if (!album) return;
  const row = album.querySelector('#office-track');
  const shots = [...row.querySelectorAll('.office-shot')];
  const modal = album.querySelector('.office-modal');
  const enlarged = modal.querySelector('.office-enlarged');
  const close = modal.querySelector('.office-close');
  const announcement = modal.querySelector('[aria-live]');
  let index = 0;
  let opener = null;
  let touch = null;

  if (!modal.showModal) return;
  const img = document.createElement('img');
  img.draggable = false;
  for (const button of modal.querySelectorAll('button')) button.hidden = false;
  function show(target) {
    index = (target + shots.length) % shots.length;
    const thumb = shots[index].querySelector('img');
    img.src = thumb.src;
    img.alt = thumb.alt;
    if (!img.isConnected) enlarged.append(img);
    announcement.textContent = (index + 1) + ' из ' + shots.length + '. ' + thumb.alt;
  }
  function openPhoto(i, source) {
    opener = source;
    modal.showModal();
    show(i);
    close.focus({preventScroll:true});
  }
  shots.forEach((shot,i) => {
    shot.setAttribute('aria-haspopup','dialog');
    shot.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPhoto(i, shot);
    });
  });
  close.addEventListener('click', () => modal.close());
  modal.querySelector('.office-prev').addEventListener('click', () => show(index-1));
  modal.querySelector('.office-next').addEventListener('click', () => show(index+1));
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  modal.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  modal.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5*Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
  }, {passive:true});
  modal.addEventListener('close', () => {
    opener?.focus({preventScroll:true});
    opener = null;
    img.remove();
    img.removeAttribute('src');
    announcement.textContent = '';
  });

  // В моментальной камере те же снимки, подписи и просмотр, что в альбоме.
  const scene = document.querySelector('.about-life__gallery');
  const camera = scene.querySelector('.instant-camera');
  const print = scene.querySelector('.instant-open');
  const frame = scene.querySelector('.instant-frame');
  const status = scene.querySelector('[role="status"]');
  const eyes = camera.querySelector('.camera-eyes');
  const moving = matchMedia('(prefers-reduced-motion: no-preference)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const art = camera.querySelector('img');
  let selected = -1;
  let developed = -1;
  if (!shots.length) return;

  function revealCamera() {
    if (!art.naturalWidth) return;
    scene.classList.add('has-camera');
    print.hidden = false;
  }
  camera.hidden = false;
  if (art.complete) revealCamera();
  else art.addEventListener('load', revealCamera, {once: true});

  function takePhoto() {
    selected = (selected + 1) % shots.length;
    const current = selected;
    const source = shots[current].querySelector('img');
    const photo = new Image();
    photo.alt = source.alt;
    photo.onload = () => {
      if (selected !== current) return;
      developed = current;
      const sheet = document.createElement('span');
      sheet.className = 'instant-sheet';
      sheet.append(photo);
      // Новый отпечаток ложится поверх предыдущего, пока внизу остаётся стопка.
      frame.querySelector('.instant-sheet[aria-hidden]')?.remove();
      frame.querySelector('.instant-sheet')?.setAttribute('aria-hidden', 'true');
      frame.prepend(sheet);
      print.setAttribute('aria-label', 'Увеличить фото. ' + photo.alt);
      print.setAttribute('aria-haspopup', 'dialog');
      print.title = 'Увеличить фотографию';
      camera.title = 'Следующий снимок';
      status.textContent = photo.alt;
      if (!moving.matches || document.hidden) return;
      scene.classList.remove('is-printing');
      void scene.offsetWidth;
      scene.classList.add('is-printing');
    };
    photo.onerror = () => {
      if (selected === current) status.textContent = 'Снимок не загрузился. Попробуйте следующий.';
    };
    photo.src = source.src;
  }

  camera.addEventListener('click', takePhoto);
  print.addEventListener('click', () => {
    if (developed < 0) takePhoto();
    else openPhoto(developed, print);
  });
  function rest() { eyes.style.removeProperty('translate'); }
  scene.addEventListener('pointermove', event => {
    if (!moving.matches || !fine.matches || event.pointerType !== 'mouse') return;
    const box = camera.getBoundingClientRect();
    const x = event.clientX - box.left - eyes.offsetLeft - eyes.offsetWidth / 2;
    const y = event.clientY - box.top - eyes.offsetTop - eyes.offsetHeight / 2;
    const distance = Math.max(box.width * .4, Math.hypot(x, y));
    eyes.style.translate = `${x * 28 / distance}% ${y * 38 / distance}%`;
  }, {passive:true});
  scene.addEventListener('pointerleave', rest);
  moving.addEventListener('change', rest);
})();
