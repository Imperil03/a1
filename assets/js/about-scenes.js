(() => {
  'use strict';

  const one = sel => document.querySelector(sel);
  const clamp = t => Math.min(1, Math.max(0, t));
  const range = (a, b, x) => clamp((x - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const screen = one('.opening');
  const pin = one('.opening__pin');
  const hero = one('.about-hero');
  const title = one('.about-hero h1');
  const next = one('.scene-next');
  const story = one('.about-story');
  const steps = [...story.querySelectorAll('.studio-step')];
  const experience = one('.about-experience');
  const history = one('.about-history');
  const reel = one('.credentials-group');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 767px)');
  const body = document.body;
  let enhanced = false;
  let step = 1;
  let progress = 0;
  let frame = 0;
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
  let width = 0;
  let height = 0;
  let mast = 0;

  function sizeSignal() {
    width = signal.clientWidth;
    height = signal.clientHeight;
    mast = one('.site-header').offsetHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    signal.width = Math.floor(width * scale);
    signal.height = Math.floor(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function paintSignal(time, exit) {
    pointer.x += (pointer.tx - pointer.x) * .085;
    pointer.y += (pointer.ty - pointer.y) * .085;
    const {sin, cos, floor} = Math;
    const small = width < 760;
    const h = height - mast;
    const pitch = small ? 18 : 26;
    const columns = Math.min(260, Math.ceil(width / (small ? 4 : 7)));
    const rows = small ? 25 : 42;
    const unit = Math.max(1.6, Math.min(4.8, width / (small ? 185 : 430)));
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff25';
    for (let x = (width / 2) % pitch; x < width; x += pitch) {
      for (let y = (height / 2) % pitch; y < height; y += pitch) ctx.fillRect(floor(x), floor(y), 1.25, 1.25);
    }

    dots.forEach(list => { list.length = 0; });
    for (let side = 0; side < 2; side++) {
      const t = time * (side ? -.38 : .42) + side * 1.8;
      for (let i = 0; i < columns; i++) {
        const u = i / columns;
        const cx = -.136 + u * .88;
        const cy = (small ? .69 : .585) + .57 * u + .046 * sin(u * 10 - t * .65);
        const theta = u * 9.8 + t + 1.2;
        const gleam = .79 + .21 * sin(12 * u - t * 2.1);
        for (let j = 0; j < rows; j++) {
          const v = j / (rows - 1);
          const angle = theta + 3.4 * v;
          const depth = cos(angle);
          const offset = sin(angle);
          const bend = .022 * sin(u * 21 + t * 1.4 + v * 5);
          const x = cx + depth * .064 + .043 * v + pointer.x * .04 * depth + exit * .07;
          const y = cy + (small ? .105 : .142) * offset + bend + pointer.y * .036 * depth - exit * .08;
          if (x < 0 || x > 1 || y > 1 || y < 0) continue;
          const margin = small ? .7 : .653;
          const clearNavigation = side ? range(188, 245, (1 - x) * width) : 1;
          const fade = clearNavigation * clamp((y - margin + .12 * (1 - range(0, .14, x))) * 8);
          if (fade === 0) continue;
          const edge = .86 + .14 * cos(v * 19);
          const intensity = ((.67 + .3 * depth) * gleam * edge + .35 * (j % 13 === 0)) * fade;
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
    const w = cut.width = Math.ceil(width / cell);
    const h = cut.height = Math.ceil(height / cell);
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
    const out = smooth(range(.014, .46, p));
    const reading = p >= .46;
    hero.style.visibility = reading ? 'hidden' : 'visible';
    hero.inert = p > .24;
    title.style.opacity = 1 - out;
    title.style.filter = out && out < 1 ? 'blur(' + (out * 8) + 'px)' : '';
    [...title.children].forEach((line,i) => {
      line.style.transform = reading ? '' : 'translateX(' + (out * (i === 1 ? 24 : -24)) + 'vw)';
    });
    one('.site-breadcrumbs').style.opacity = 1 - out;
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
  const years = [...history.querySelectorAll('.about-timeline__year')];
  let shown = '';
  function showYear() {
    if (narrow.matches) return;
    const active = years.filter(year => year.getBoundingClientRect().top < innerHeight * .54).pop() || years[0];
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
    if (!particles.length) return;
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
  logo.src = new URL('../assets/a1-test-mark.svg', document.baseURI).href;

  // Каждый абзац выбирает один готовый рисунок. Граница смены проходит
  // по ячейкам, так что изображение не растягивается и не деформируется.
  const art = one('.studio-art');
  const artCanvas = one('.studio-swap');
  const painter = artCanvas.getContext('2d');
  const plates = [...art.querySelectorAll('img')];
  const cellSize = 16;
  const side = artCanvas.width;
  const cells = [];
  for (let y = 0; y < side; y += cellSize) {
    for (let x = 0; x < side; x += cellSize) {
      const i = cells.length;
      cells.push({x, y, at: (y * .56 + x * .19) / side + hash(i) * .25, ember: hash(i+55) > .62});
    }
  }
  let paintedIndex = -1;
  let swapFrame = 0;
  function drawPlate(index) {
    painter.clearRect(0, 0, side, side);
    painter.drawImage(plates[index], 0, 0, side, side);
  }

  function swapTo(index, instant) {
    const from = paintedIndex;
    if (index === from && !instant) return;
    cancelAnimationFrame(swapFrame);
    paintedIndex = index;
    if (instant || from < 0 || document.hidden) {
      drawPlate(index);
      return;
    }
    const start = performance.now();
    function swap(now) {
      const t = clamp((now - start) / 530);
      if (t === 1 || !visible.has(story)) {
        drawPlate(index);
        swapFrame = 0;
        return;
      }
      const sweep = 1.08 * t;
      drawPlate(from);
      painter.save();
      painter.beginPath();
      for (const {x,y,at} of cells) {
        if ((index > from ? at : 1 - at) < sweep) painter.rect(x,y,cellSize,cellSize);
      }
      painter.clip();
      drawPlate(index);
      painter.restore();
      for (const {x,y,at,ember} of cells) {
        const d = sweep - (index > from ? at : 1 - at);
        if (d < 0 || d > .075 || x < 24 || y < 24 || x > side - 40 || y > side - 40) continue;
        painter.fillStyle = ember ? '#fa5912' : '#fcfbf9';
        painter.fillRect(x, y, cellSize, cellSize);
      }
      swapFrame = requestAnimationFrame(swap);
    }
    swapFrame = requestAnimationFrame(swap);
  }
  function readStudio(instant = false) {
    if (!enhanced || narrow.matches || !painter) {
      cancelAnimationFrame(swapFrame);
      art.classList.remove('is-painted');
      paintedIndex = -1;
      return;
    }
    if (!plates.every(img => img.complete && img.naturalWidth)) return;
    let index = 0;
    steps.forEach((chapter, i) => {
      if (i === 0) return;
      const top = chapter.getBoundingClientRect().top;
      const reveal = range(innerHeight * .86, innerHeight * .53, top);
      chapter.style.setProperty('--read', reveal.toFixed(3));
      if (top < innerHeight * .54) index = i;
    });
    swapTo(index, instant);
    art.classList.add('is-painted');
  }
  for (const image of plates) image.addEventListener('load', () => readStudio(true));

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
  function drawProjects(force = false) {
    if (!lights || projectMetric.querySelector('dt span').textContent !== '300+') return;
    const bounds = projectMetric.getBoundingClientRect();
    const level = enhanced ? smooth(range(innerHeight * 1.05, innerHeight * .60, bounds.top)) : 1;
    if (level === lastLevel && !force) return;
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

  const visible = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    reel.classList.toggle('is-running', visible.has(reel) && !document.hidden && !reduced.matches);
    lastY = -1;
    requestPaint();
  }, {rootMargin: '60px 0px'});
  [screen, story, experience, history, mark, reel].forEach(node => observer.observe(node));

  function requestPaint() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    if (!enhanced || document.hidden) return;
    if (lastY !== scrollY) {
      const previous = progress;
      lastY = scrollY;
      progress = clamp(scrollY / step);
      if (progress !== previous || visible.has(screen)) renderScenes(progress);
      if (visible.has(story)) readStudio();
      if (visible.has(experience)) drawProjects();
      if (visible.has(history)) showYear();
      if (visible.has(mark)) paintMark();
    }
    if (progress < .46 && visible.has(screen)) {
      if (now - lastPaint >= 1000 / 32) {
        paintSignal(now / 1000, progress);
        lastPaint = now;
      }
      requestPaint();
    }
  }

  // Прокрутка остаётся нативной. После окончания короткого жеста
  // доводим до границы только переход от вступления к рассказу.
  let touching = false;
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
    requestPaint();
    if (!enhanced) return;
    if (scrollY !== previousY) direction = Math.sign(scrollY - previousY);
    previousY = scrollY;
    clearTimeout(settle);
    if (glide) return;
    if (scrollY > 0 && scrollY < step && !touching) settle = setTimeout(finishGesture, 115);
  }
  next.addEventListener('click', event => go(1, event.detail === 0));
  window.addEventListener('wheel', cancelSettle, {passive: true});
  window.addEventListener('pointerdown', () => { touching = true; cancelSettle(); }, {passive:true});
  function release() {
    touching = false;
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
    const canPin = !reduced.matches && CSS.supports('height', '100svh')
      && innerHeight >= 450 && hero.firstElementChild.offsetHeight <= innerHeight + 2;
    enhanced = canPin;
    body.classList.toggle('has-scenes', enhanced);
    next.hidden = !enhanced;
    reel.classList.toggle('is-running', !reduced.matches && visible.has(reel) && !document.hidden);
    sizeSignal();
    if (enhanced) {
      step = screen.offsetHeight - pin.offsetHeight;
      sizeCut();
      progress = clamp(scrollY / step);
      renderScenes(progress);
      if (progress < .46) paintSignal(0, 0);
      showYear();
    } else {
      for (const el of [hero, signal, title, ...title.children, story, pin, cut, one('.site-breadcrumbs')]) {
        el.removeAttribute('style');
      }
      hero.inert = false;
      paintSignal(0, 0);
    }
    readStudio(true);
    drawProjects(true);
    paintMark();
    lastY = -1;
    requestPaint();
  }
  let resizeFrame;
  function resize() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(setup);
  }
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('pageshow', resize);
  reduced.addEventListener('change', setup);
  document.addEventListener('visibilitychange', () => {
    cancelSettle();
    reel.classList.toggle('is-running', visible.has(reel) && !document.hidden && !reduced.matches);
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      cancelAnimationFrame(swapFrame);
      swapFrame = 0;
      paintedIndex = -1;
    } else {
      lastY = -1;
      requestPaint();
      if (enhanced) settle = setTimeout(finishGesture, 150);
    }
  });
  if (ctx && digit && mask && sign) {
    body.classList.add('has-script');
    setup();
    document.fonts.ready.then(resize);
  }
})();
