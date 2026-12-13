/* Маршрут проекта на главной. Три варианта используют одинаковые номера и порядок этапов. */
(() => {
  'use strict';
  const list = document.querySelector('#process .project-process');
  if (!list || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 960px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const steps = [...list.children];
  const textProgress = steps.map(() => 0);
  const paths = [...list.querySelectorAll('.process-path')].map(box => {
    const canvas = document.createElement('canvas');
    return { box, canvas, pen: canvas.getContext('2d') };
  });
  if (paths.some(path => !path.pen)) return;

  // Тот же рисунок 5×7, что у дат в «Истории компании». Сам номер остаётся текстом.
  const digits = [
    [14,17,17,17,17,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31],
    [30,1,1,14,1,1,30], [2,6,10,18,31,2,2], [31,16,16,30,1,1,30], [14,16,16,30,17,17,14],
    [31,1,1,2,4,8,8], [14,17,17,14,17,17,14], [14,17,17,15,1,1,14]
  ];
  // Показатели первого экрана собираются из той же сетки. Исходный текст остаётся доступным.
  function drawFact(number) {
    const glyphs = [...number.textContent].map(value => value === '+' ? [0,4,4,31,4,4,0] : digits[value]);
    if (!glyphs.length || glyphs.some(glyph => !glyph)) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${glyphs.length * 6 - 1} 7`);
    svg.setAttribute('aria-hidden', 'true');
    glyphs.forEach((glyph, i) => glyph.forEach((bits, y) => {
      for (let col = 0; col < 5; col++) {
        if (!(bits & (16 >> col))) continue;
        const x = i * 6 + col;
        const pixel = document.createElementNS(ns, 'path');
        pixel.setAttribute('d', `M${x} ${y}h.89v.89h-.89Z`);
        pixel.style.setProperty('--at', `${(x * 7 + y * 11) % 19 * 17}ms`);
        pixel.style.setProperty('--dx', `${((y * 7 + x) % 9 - 4) * .47}px`);
        pixel.style.setProperty('--dy', `${((y * 3 + x) % 7 - 3) * .6}px`);
        svg.append(pixel);
      }
    }));
    const label = document.createElement('span');
    label.textContent = number.textContent;
    number.replaceChildren(label, svg);
  }
  document.querySelectorAll('#hero .hero-facts b').forEach(drawFact);

  function drawNumber(number) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 13 7');
    svg.setAttribute('aria-hidden', 'true');
    let ink = 'M12 6h.88v.88H12Z';
    let paper = '';
    for (const [index, value] of [...number.textContent.slice(0, 2)].entries()) {
      digits[value].forEach((bits, row) => {
        for (let col = 0; col < 5; col++) {
          const cell = 'M' + (index * 6 + col) + ' ' + row + 'h.86v.86h-.86Z';
          if (bits & (16 >> col)) ink += cell;
          else paper += cell;
        }
      });
    }
    svg.innerHTML = '<path fill="#eeeae8" d="' + paper + '"/><path d="' + ink + '"/>';
    number.append(svg);
  }

  let variant;

  // Дорожки заданы теми же точками, что и статическая схема в HTML.
  // Скругляем углы после перевода в размеры экрана, сохраняя радиус на поворотах.
  function makeLine(points, width, height, radius) {
    const xy = [...points].map(p => [p.x * width / 100, p.y * height / 100]);
    const near = ([x, y], [toX, toY]) => {
      const dx = toX - x, dy = toY - y;
      const t = Math.min(.5, radius / Math.hypot(dx, dy));
      return [x + dx * t, y + dy * t];
    };
    let d = 'M' + xy[0];
    for (let i = 1; i < xy.length - 1; i++) {
      const corner = xy[i];
      d += 'L' + near(corner, xy[i - 1]) + 'Q' + corner + ' ' + near(corner, xy[i + 1]);
    }
    d += 'L' + xy.at(-1);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', d);
    return { shape: new Path2D(d), line, length: line.getTotalLength() };
  }

  function prepareSignal(path) {
    const { width, height } = path.canvas;
    const desktop = wide.matches;
    const unit = desktop ? Math.max(1.4, width / 145) : Math.max(1.2, width / 60);
    const group = document.getElementById(desktop ? 'signal-wide' : 'signal-narrow');
    path.traces = [...group.children].map(({ points }, i) => {
      const trace = makeLine(points, width, height, unit * (desktop ? 3.5 : 4));
      const main = i === 2;
      const stop = i ? .66 : .34;
      return {
        ...trace, unit, main,
        weight: unit * (main ? 3.55 : desktop ? 1.12 : 1.75),
        delay: main ? 0 : i ? .2 : .1,
        stop, pin: !main && trace.line.getPointAtLength(trace.length * stop)
      };
    });
  }

  function drawSignal({ pen, traces }, phase) {
    const circle = (point, radius, fill) => {
      pen.beginPath();
      pen.arc(point.x, point.y, radius, 0, Math.PI * 2);
      pen.fillStyle = fill;
      pen.fill();
    };
    pen.globalAlpha = 1;
    pen.lineCap = 'round';
    traces.forEach(({ shape, line, length, unit, weight, main, pin, stop, delay }) => {
      const t = clamp((phase - delay) / .8);
      const progress = t * t * (3 - 2 * t);
      const distance = length * progress;
      const active = main ? '#f45b16' : '#523561';
      pen.lineWidth = weight;
      pen.strokeStyle = main ? '#dfd9d3' : '#e8e5e0';
      pen.stroke(shape);
      if (progress > 0) {
        pen.strokeStyle = active;
        pen.setLineDash([distance, length * 2]);
        pen.stroke(shape);
        pen.setLineDash([]);
      }
      if (pin) {
        const radius = unit * (wide.matches ? 3.2 : 5);
        circle(pin, radius, progress > stop ? active : '#d8d2cd');
        circle(pin, radius - weight, '#fcfbf9');
      }
      if (t === 0 || t === 1) return;
      // Светлый хвост идёт по самой дорожке, в том числе в поворотах.
      const head = line.getPointAtLength(distance);
      const tailLength = Math.min(distance, unit * 52);
      const tail = line.getPointAtLength(distance - tailLength);
      const light = pen.createLinearGradient(tail.x, tail.y, head.x, head.y);
      light.addColorStop(0, 'rgba(244, 91, 22, 0)');
      light.addColorStop(.62, '#ff6317');
      light.addColorStop(1, '#ffbf70');
      pen.strokeStyle = light;
      pen.lineWidth = weight * 1.65;
      pen.setLineDash([tailLength, length * 2]);
      pen.lineDashOffset = tailLength - distance;
      pen.stroke(shape);
      pen.setLineDash([]);
      pen.lineDashOffset = 0;
      const r = unit * (main ? 4.85 : 3.65);
      circle(head, r * 1.85, 'rgba(244, 91, 22, .15)');
      circle(head, r, '#f45b16');
      circle(head, r * .58, '#fff0c9');
    });
  }

  // Фиксируем разлёт при расчёте сетки, чтобы те же пиксели двигались и на обратном пути.
  function random(seed) {
    const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  // У номеров волна сужается. Её контур, плотность и цвет задаются на сетке
  // до начала анимации. На телефоне длинная ось идёт вдоль текста.
  function wave(columns, rows, index, add) {
    const desktop = wide.matches;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const x = (col + .5) / columns;
        const y = (row + .5) / rows;
        if (desktop && (x < .04 || x > .96)) continue;
        const t = desktop ? (x - .04) / .92 : y;
        const arc = Math.sin(Math.PI * t);
        const twist = Math.sin(t * Math.PI * 2.6 + index * 1.4);
        const center = desktop
          ? .008 + .984 * t + .074 * Math.sin(2 * Math.PI * t)
          : .8 - .37 * Math.pow(arc, .7);
        const radius = desktop ? .075 + .22 * arc : .16 + .27 * arc;
        const offset = ((desktop ? y : x) - center) / radius - .28 * twist * arc;
        if (Math.abs(offset) >= 1) continue;

        const crest = Math.cos(Math.PI * (t * 3 + offset * 1.32) + index);
        const density = (1 - offset * offset) * (.78 + .22 * crest);
        const tone = clamp(.49 + .32 * crest + .19 * offset);
        add(col, row, t, .18 + .68 * density, tone);
      }
    }
  }

  // У ломаной есть толщина: одну ячейку может занимать только один пиксель.
  function mosaic(columns, rows, index, add) {
    const stops = [...document.getElementById(wide.matches ? 'process-wide' : 'process-narrow').points]
      .map(p => [p.x * columns / 100, p.y * rows / 100]);
    const half = wide.matches ? 3.7 : 2.6;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        let distance = Infinity;
        let position = 0;
        for (let k = 1; k < stops.length; k++) {
          const [x, y] = stops[k - 1];
          const dx = stops[k][0] - x;
          const dy = stops[k][1] - y;
          const t = clamp(((i + .5 - x) * dx + (j + .5 - y) * dy) / (dx * dx + dy * dy));
          const range = Math.hypot(i + .5 - x - t * dx, j + .5 - y - t * dy);
          if (range < distance) {
            distance = range;
            position = (k - 1 + t) / (stops.length - 1);
          }
        }
        const r = random(i + j * columns + index * 71);
        const taper = Math.min(1, (j + .5) * 7 / rows, (rows - j - .5) * 7 / rows);
        if (distance > half * (.48 + taper * .52)) continue;
        const tone = clamp(.2 + .44 * (1 - distance / half) + r * .29);
        add(i, j, position, .84, tone);
      }
    }
  }

  const shades = ['#b73212', '#dc3e0d', '#ed4e0b', '#f45b16', '#ff6317', '#ff7e31', '#ffa35d'];

  function prepare(path, rect, index) {
    const { canvas } = path;
    const scale = 2;
    const width = Math.round(rect.width * scale);
    const height = Math.round(rect.height * scale);
    if ((path.cells || path.traces) && canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    path.progress = -1;
    if (variant === 'signal') {
      prepareSignal(path);
      return;
    }
    // Целый шаг сохраняет зазоры между соседними квадратами.
    const count = variant === 'wave' ? 50 : 40;
    const pitch = scale * Math.max(3, Math.round(rect.width / (wide.matches ? count : 12)));
    const columns = Math.floor(width / pitch);
    const rows = Math.floor(height / pitch);
    const cells = [];
    const artwork = variant === 'wave' ? wave : mosaic;
    artwork(columns, rows, index, (i, j, t, size, tone) => {
      const seed = i + j * columns + 723 * index;
      const x = (i + .5) * pitch + (width % pitch) / 2;
      const y = (j + .5) * pitch + (height % pitch) / 2;
      cells.push({
        x, y,
        dx: (width * random(seed) - x) * .86,
        dy: (height * random(seed + 143) - y) * .91,
        delay: t * .31 + random(seed + 290) * .13,
        size: Math.max(1, Math.round(size * pitch)),
        color: shades[Math.round(tone * (shades.length - 1))]
      });
    });
    path.cells = cells;
  }

  function draw(path, progress) {
    if (path.progress === progress) return;
    path.progress = progress;
    const { canvas, pen } = path;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    if (path.traces) drawSignal(path, progress);
    else drawPixels(path, progress);
    if (!canvas.isConnected) path.box.prepend(canvas);
  }

  function drawPixels({ pen, cells }, progress) {
    for (const cell of cells) {
      const t = clamp((progress - cell.delay) / .56);
      if (t === 0) {
        const dot = Math.max(1, Math.round(cell.size * .42));
        pen.globalAlpha = 1;
        pen.fillStyle = '#e8e5e0';
        pen.fillRect(Math.round(cell.x - dot / 2), Math.round(cell.y - dot / 2), dot, dot);
        continue;
      }
      const flight = (1 - t) ** 2;
      const side = Math.max(1, Math.round(cell.size * (1 - .56 * flight)));
      pen.globalAlpha = Math.min(1, t * 3);
      pen.fillStyle = cell.color;
      pen.fillRect(Math.round(cell.x + cell.dx * flight - side / 2),
        Math.round(cell.y + cell.dy * flight - side / 2), side, side);
    }
  }

  // При прямой ссылке готовим маршрут к первому кадру, до ответа наблюдателя.
  let visible = location.hash.startsWith('#process');
  let frame = 0;
  let previousTime;
  let resize = true;

  function paint(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const rects = paths.map(path => path.box.getBoundingClientRect());
    if (resize) {
      paths.forEach((path, i) => prepare(path, rects[i], i));
      resize = false;
    }
    const dt = Math.min(40, now - previousTime || 16);
    const signal = variant === 'signal';
    previousTime = now;
    let moving = false;
    paths.forEach((path, i) => {
      const { top, height, bottom } = rects[i];
      // На границе экрана небольшой запас защищает от дрожания при смене направления.
      path.reached = reduced.matches || top + height * .6 < innerHeight * (path.reached ? .86 : .80);
      const goal = path.reached ? 1 : 0;
      if (reduced.matches || bottom <= innerHeight * .25 || top >= innerHeight) path.phase = goal;
      path.phase ??= 0;
      if (path.phase !== goal) {
        // Соседний участок стартует с небольшим сдвигом. Начатая сборка доходит до конца
        // самостоятельно, даже когда прокрутка остановилась.
        const delay = signal ? .64 : .27;
        const ready = goal ? !i || paths[i - 1].phase >= delay : (paths[i + 1]?.phase ?? 0) <= 1 - delay;
        if (ready) path.phase = clamp(path.phase + (goal ? 1 : -1) * dt / (signal ? 560 : 640));
        if (path.phase !== goal) moving = true;
      }
      draw(path, path.phase);
    });

    // Перед первым номером нет дорожки. Он проявляется при входе в область чтения.
    const first = reduced.matches ? 1 : clamp((.96 - rects[0].top / innerHeight) / .16);
    steps.forEach((step, index) => {
      const arrival = index ? clamp((paths[index - 1].phase - .65) / .35) : first;
      step.style.setProperty('--arrival', arrival.toFixed(3));

      // Даём тексту проявиться до конца даже после остановки прокрутки.
      // При переходе по якорю и быстрой прокрутке верхние этапы уже прочитываются.
      const top = index ? rects[index - 1].bottom : rects[0].top;
      const target = arrival > 0 ? 1 : 0;
      const instant = reduced.matches || top <= innerHeight * .25 || top >= innerHeight;
      const progress = instant ? target : clamp(textProgress[index] + (target ? dt / 390 : -dt / 180));
      textProgress[index] = progress;
      step.style.setProperty('--text-progress', progress.toFixed(3));
      if (progress !== target) moving = true;
    });
    list.classList.toggle('is-tracing', !reduced.matches);
    if (moving) schedule();
  }

  function schedule() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function measure() {
    resize = true;
    schedule();
  }

  function select(mode) {
    variant = ['wave', 'wide'].includes(mode) ? mode : 'signal';
    list.dataset.path = variant;
    textProgress.fill(0);
    for (const path of paths) {
      path.phase = 0;
      path.progress = -1;
      path.reached = false;
      path.traces = path.cells = null;
      const id = variant === 'signal' ? '#signal-' : '#process-';
      path.box.querySelector('.process-path-wide').setAttribute('href', id + 'wide');
      path.box.querySelector('.process-path-narrow').setAttribute('href', id + 'narrow');
    }
    resize = true;
    if (visible && !frame) paint(performance.now());
  }

  select(new URLSearchParams(location.search).get('preview'));
  if (window.frameElement?.hasAttribute('data-process-review')) {
    list.addEventListener('process-preview', event => select(event.detail));
  }

  list.querySelectorAll('.process-number').forEach(drawNumber);
  new IntersectionObserver(entries => {
    // При загрузке по якорю в одной пачке бывают положения до и после перехода.
    visible = entries.at(-1).isIntersecting;
    schedule();
  }, { rootMargin: '120px 0px' }).observe(list);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(list);
  reduced.addEventListener('change', () => {
    previousTime = undefined;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('pageshow', measure);
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', () => { if (!reduced.matches) schedule(); }, { passive: true });
})();
