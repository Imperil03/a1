/* «Импульс». Номера этапов и статические дорожки остаются в HTML. */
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

  function prepare(path, rect) {
    const { canvas } = path;
    const scale = 2;
    const width = Math.round(rect.width * scale);
    const height = Math.round(rect.height * scale);
    if (path.traces && canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    path.progress = -1;
    prepareSignal(path);
  }

  function draw(path, progress) {
    if (path.progress === progress) return;
    path.progress = progress;
    const { canvas, pen } = path;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    drawSignal(path, progress);
    if (!canvas.isConnected) path.box.prepend(canvas);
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
      paths.forEach((path, i) => prepare(path, rects[i]));
      resize = false;
    }
    const dt = Math.min(40, now - previousTime || 16);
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
        const delay = .64;
        const ready = goal ? !i || paths[i - 1].phase >= delay : (paths[i + 1]?.phase ?? 0) <= 1 - delay;
        if (ready) path.phase = clamp(path.phase + (goal ? 1 : -1) * dt / 560);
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

  if (visible) paint(performance.now());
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
