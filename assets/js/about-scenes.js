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
  const river = story.querySelector('.studio-river');
  const experience = one('.about-experience');
  const history = one('.about-history');
  const reels = [one('.credentials-group'), one('.clients-group')];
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

  // Неподвижная панорама. Мелкие детали рисуются на координатной сетке
  // иллюстрации независимо от её ширины и частоты обновления дисплея.
  const riverContext = one('.studio-lights').getContext('2d');
  let previousRiver = -Infinity;
  const flight = [[0,0],[12,-6],[19,4],[27,-9],[31,7],[40,2]];
  function paintRiver(time) {
    const pen = riverContext;
    pen.clearRect(0, 0, 1086, 362);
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
    // Опорные точки следуют изгибу проезжей части от берега до берега.
    const deck = [[108,240],[235,243],[334,248],[467,254],[586,261],[711,269]];
    for (let i=0; i<8; i++) {
      const dir = i % 2;
      const pos = (hash(i+84) * 600 + time * (10 + 4 * hash(i+3))) % 603;
      const x = Math.round(dir ? 711 - pos : 108 + pos);
      const k = Math.max(1, deck.findIndex(([end]) => end >= x));
      const [a,h] = deck[k-1], [b,v] = deck[k];
      const y = Math.round(h + (x - a)/(b - a)*(v - h) - 2);
      if (x > 273 && x < 297) continue;
      pen.fillStyle = dir ? '#fff2bb' : '#ff5a10';
      pen.fillRect(x, y, x > 520 ? 2 : 3, 1.5);
    }
    for (let i=0; i<52; i++) {
      const fade = Math.sin(time * (1.2 + hash(i+77)) + 40 * hash(i+41));
      if (fade <= 0) continue;
      const y = 284 + Math.floor(hash(i + 14) * 77);
      const x = 741 + (hash(i + 92) - .5) * (118 + (y - 284)*1.6);
      pen.globalAlpha = fade * .78;
      pen.fillStyle = i%2 ? '#ffe697' : '#ff9c45';
      pen.fillRect(Math.round(x + fade*4), y, Math.round(3 + fade * (y-261) * .13), 1);
    }
    pen.globalAlpha = 1;
  }

  function updateReels() {
    for (const group of reels) {
      group.classList.toggle('is-running', visible.has(group) && !document.hidden && !reduced.matches);
    }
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
    updateReels();
    lastY = -1;
    requestPaint();
  }, {rootMargin: '60px 0px'});
  [screen, river, experience, history, mark, ...reels].forEach(node => observer.observe(node));

  function requestPaint() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function paint(now) {
    frame = 0;
    if (document.hidden) return;
    if (visible.has(river) && !reduced.matches && riverContext) {
      if (now - previousRiver >= 65) {
        paintRiver(now / 1000);
        previousRiver = now;
      }
      requestPaint();
    }
    if (!enhanced) return;
    if (lastY !== scrollY) {
      const previous = progress;
      lastY = scrollY;
      progress = clamp(scrollY / step);
      if (progress !== previous || visible.has(screen)) renderScenes(progress);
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
    updateReels();
    sizeSignal();
    if (reduced.matches) riverContext?.clearRect(0, 0, 1086, 362);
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
    updateReels();
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else {
      lastY = -1;
      requestPaint();
      if (enhanced) settle = setTimeout(finishGesture, 150);
    }
  });
  // У двух лент независимые кнопки. Управление сертификатами остаётся
  // у общего сценария, здесь добавляется только встречная лента клиентов.
  const clients = one('.clients-group');
  const clientToggle = clients.querySelector('[data-clients-toggle]');
  const clientTrack = clients.querySelector('.marquee__track');
  const repeat = clientTrack.firstElementChild.cloneNode(true);
  repeat.setAttribute('aria-hidden','true');
  clientTrack.append(repeat);
  clientToggle.addEventListener('click', () => {
    const pause = clients.dataset.paused !== 'true';
    clients.dataset.paused = String(pause);
    clientToggle.setAttribute('aria-pressed', String(pause));
    clientToggle.setAttribute('aria-label', (pause ? 'Продолжить' : 'Остановить') + ' движение логотипов клиентов');
    clientToggle.querySelector('[data-clients-pause-icon]').toggleAttribute('hidden', pause);
    clientToggle.querySelector('[data-clients-play-icon]').toggleAttribute('hidden', !pause);
  });

  // При ручной прокрутке расстояние, пройденное анимацией, становится
  // позицией прокрутки ленты. При возобновлении сохраняем это место.
  for (const group of reels) {
    const belt = group.querySelector('.marquee');
    const track = belt.firstElementChild;
    function syncBelt() {
      const manual = !reduced.matches && (group.dataset.paused === 'true' || belt.matches(':focus-visible'));
      if (manual === belt.classList.contains('manual-track')) return;
      if (manual) {
        const offset = belt.getBoundingClientRect().left - track.getBoundingClientRect().left;
        belt.classList.add('manual-track');
        belt.scrollLeft = Math.max(0, offset);
      } else {
        const position = belt.scrollLeft;
        belt.scrollLeft = 0;
        belt.classList.remove('manual-track');
        const animation = track.getAnimations?.()[0];
        if (!animation || !track.offsetWidth) return;
        const timing = animation.effect.getTiming();
        const fraction = (position / (track.offsetWidth / 2)) % 1;
        animation.currentTime = timing.duration * (timing.direction === 'reverse' ? 1 - fraction : fraction);
      }
    }
    group.querySelector('button').addEventListener('click', syncBelt);
    belt.addEventListener('focus', syncBelt);
    belt.addEventListener('blur', syncBelt);
    reduced.addEventListener('change', syncBelt);
  }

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
      photo.setAttribute('aria-hidden','true');
      const original = media.querySelector('img');
      if (original) {
        const copy = original.cloneNode();
        copy.alt = '';
        photo.append(copy);
      } else {
        const initials = head.textContent.trim().split(/\s+/).map(part => part[0]);
        monogram(media,initials);
        monogram(photo,initials);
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
        if (!compact.matches) { choose(i); return; }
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
    body.classList.add('has-script');
    setup();
    document.fonts.ready.then(resize);
  }
})();

// Альбом сохраняет доступ к оригиналам даже без JavaScript.
(() => {
  'use strict';
  const album = document.querySelector('.office-album');
  if (!album) return;
  const row = album.querySelector('#office-track');
  const shots = [...row.querySelectorAll('.office-shot')];
  const previous = album.querySelector('.office-window .office-prev');
  const next = album.querySelector('.office-window .office-next');
  const modal = album.querySelector('.office-modal');
  const enlarged = modal.querySelector('.office-enlarged');
  const close = modal.querySelector('.office-close');
  const announcement = modal.querySelector('[aria-live]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let opener = null;
  let touch = null;

  function updateArrows() {
    const end = row.scrollWidth - row.clientWidth;
    previous.disabled = row.scrollLeft <= 2;
    next.disabled = row.scrollLeft >= end - 2;
    previous.hidden = next.hidden = end <= 2;
  }
  function align(i, instant = false) {
    const start = row.getBoundingClientRect().left;
    const left = row.scrollLeft + shots[i].getBoundingClientRect().left - start;
    row.scrollTo({left, behavior: instant || reduce.matches ? 'instant' : 'smooth'});
  }
  function step(direction) {
    const edge = row.getBoundingClientRect().left;
    const offsets = shots.map(shot => shot.getBoundingClientRect().left - edge);
    if (direction > 0) {
      const target = offsets.findIndex(x => x > 3);
      if (target !== -1) align(target);
    } else {
      let target = offsets.length - 1;
      while (target > 0 && offsets[target] >= -3) target--;
      align(target);
    }
  }
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  row.addEventListener('keydown', event => {
    if (event.target !== row) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });
  row.addEventListener('scroll', updateArrows, {passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(updateArrows).observe(row);
  window.addEventListener('resize', updateArrows, {passive:true});
  updateArrows();
  album.classList.add('is-ready');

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
  shots.forEach((shot,i) => {
    shot.setAttribute('aria-haspopup','dialog');
    shot.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = shot;
      modal.showModal();
      show(i);
      close.focus({preventScroll:true});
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
})();
