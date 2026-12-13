// «На волне». Ракурсы из FuzzyCritterScene, лицензия и описание в README.md.
// Строки WebP — герои, колонки — повороты влево, прямо и вправо.
const casts = [
  [
    { label: 'жёлтое облако', size: 1.08, foot: .446, x: .506, y: .510, gap: .082, radius: .021, length: .071, tilt: 1.2 },
    { label: 'голубой кубик', size: 1.22, foot: .470, x: .492, y: .528, gap: .071, radius: .030, length: .060, turn: .074 },
    { label: 'розовый цветок', size: .86, foot: .430, x: .459, y: .509, gap: .054, radius: .022, length: .033 },
  ],
  [
    { label: 'зелёного героя', size: .96, foot: .310, x: .453, y: .525, gap: .061, radius: .037, length: .060 },
    { label: 'красный треугольник', size: 1.05, foot: .430, x: .469, y: .623, gap: .054, radius: .022, length: .033 },
    { label: 'сиреневую тучку', size: .95, foot: .330, x: .491, y: .553, gap: .071, radius: .030, length: .060 },
  ],
];
const lanes = [.205, .496, .797];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const tau = 2 * Math.PI;

// Два полёта с одной гравитацией. Второй отскок заметно ниже первого.
function jump(ms) {
  if (ms < 0 || ms >= 600) return 0;
  if (ms < 440) return ms * (440 - ms) / 48400;
  return (ms - 440) * (600 - ms) / 48400;
}

function center(u, ms) {
  const a = u * tau;
  const ripple = Math.sin(a * 1.45 - ms * .011) * Math.max(0, 1 - ms / 740) ** 2;
  return .715 + .085 * Math.cos(a - .1) + .029 * Math.sin(2 * a + .5) + ripple * .078;
}

// Поворот ленты и цвета точек рассчитываются один раз.
function ribbon() {
  const dots = [];
  for (let col = -9; col < 116; col++) {
    const u = col / 107;
    const a = u * tau;
    const angle = a * 1.03 - 1.48 + .22 * Math.cos(2 * a);
    const line = [];
    for (let row = -9; row <= 9; row++) {
      const v = row / 9;
      const z = Math.sin(angle) * v;
      const x = u + .055 * z + .014 * Math.cos(a * 1.1);
      const y = v * .15 * Math.cos(angle) + .032 * (v * v - .35) * Math.sin(2 * a - .9);
      const k = (.5 + .5 * Math.sin(a * 1.56 + 1.66 + v * .52)) ** .65;
      const color = `rgb(${43 + 205 * k} ${21 + 66 * k} ${58 - 39 * k} / ${.83 * (.76 + .23 * z)})`;
      line.push({ x, y, color, size: (.408 + .1 * z) / 107 });
    }
    dots.push({ u, line });
  }
  return dots;
}

function drawFriend(ctx, atlas, row, actor, x, y, size, rotation, look, lift, time) {
  const cell = atlas.naturalWidth / 3;
  const turn = Math.abs(look);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(size, size);
  ctx.translate(-.5, -.5);
  ctx.drawImage(atlas, cell, row * cell, cell, cell, 0, 0, 1, 1);
  if (turn > .01) {
    ctx.globalAlpha = turn;
    ctx.drawImage(atlas, look < 0 ? 0 : 2 * cell, row * cell, cell, cell, 0, 0, 1, 1);
    ctx.globalAlpha = 1;
  }
  const blink = clamp((time - 355) / 122, 0, 1);
  ctx.strokeStyle = 'white';
  ctx.lineWidth = actor.radius * 2;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(actor.x + side * actor.gap + look * ((actor.turn || .05) + .013), actor.y + lift * .04);
    ctx.scale(1, 1 - .9 * Math.sin(blink * Math.PI));
    ctx.rotate(actor.tilt || 0);
    ctx.beginPath();
    ctx.moveTo(0, -actor.length / 2);
    ctx.lineTo(0, actor.length / 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function mountWave(host) {
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || navigator.connection?.saveData;
  const paths = [host.dataset.cube, host.dataset.triangle];
  const images = [];
  const dots = ribbon();
  const buttons = lanes.map((u, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.hidden = true;
    button.style.left = u * 100 + '%';
    button.addEventListener('click', () => play(i));
    host.append(button);
    return button;
  });
  let active = false;
  let team = 0;
  let width = 0, height = 0, top = 0, unit = 0;
  let frame = 0, start = 0, until = 0, selected = -1;
  let look = 0, lift = 0, targetX = 0, targetY = 0;

  function measure() {
    if (!active || !ctx) return;
    width = host.clientWidth;
    height = Math.min(host.clientHeight, 280);
    top = (host.clientHeight - height) * .42;
    unit = Math.min(width * .237, height * .53, 110);
    const ratio = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(host.clientHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, top * ratio);
    casts[team].forEach((actor, i) => {
      const size = unit * actor.size;
      const button = buttons[i];
      button.style.top = top + center(lanes[i], 740) * height - actor.foot * size + 'px';
      button.style.width = button.style.height = size * .96 + 'px';
      button.setAttribute('aria-label', 'Подбросить ' + actor.label);
      button.hidden = still() || !images[team]?.naturalWidth;
    });
    update(0);
  }

  function draw(now) {
    frame = 0;
    if (!active || document.hidden || !width || !height) return;
    const quiet = still();
    const ms = quiet ? 1200 : Math.max(0, now - start);
    look = quiet ? 0 : look + (targetX - look) * .25;
    lift = quiet ? 0 : lift + (targetY - lift) * .25;
    ctx.clearRect(0, -top, width, host.clientHeight);
    for (const { u, line } of dots) {
      const cy = center(u, ms);
      for (const dot of line) {
        const size = dot.size * width;
        ctx.fillStyle = dot.color;
        ctx.fillRect(dot.x * width, (cy + dot.y) * height, size, size);
      }
    }
    const atlas = images[team];
    if (atlas?.naturalWidth) {
      casts[team].forEach((actor, i) => {
        const u = lanes[i];
        const at = ms - (selected < 0 ? i * 65 : Math.abs(selected - i) * 86);
        const hop = jump(at) * (selected < 0 || selected === i ? 1 : .27);
        const size = unit * actor.size;
        const ground = center(u, ms) * height;
        const mid = ground - actor.foot * size;
        const rise = Math.max(0, Math.min(height * .265, mid - size * .47 - 3));
        const x = u * width + Math.sin(at * .012) * hop * 4;
        const roll = [-.135, .06, .135][i] + Math.sin(at * .012) * hop * .15;
        ctx.save();
        ctx.translate(x, ground);
        ctx.scale(size * .57 * (1 - hop * .24), size * .094);
        const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        shadow.addColorStop(0, `rgb(45 21 58 / ${.22 - hop * .13})`);
        shadow.addColorStop(1, 'transparent');
        ctx.fillStyle = shadow;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
        drawFriend(ctx, atlas, i, actor, x, mid - rise * hop, size, roll,
          clamp((look - u + .5) * .71, -1, 1), lift, at);
      });
    }
    if (!quiet && now < until) frame = requestAnimationFrame(draw);
  }

  function update(duration) {
    if (!active || !ctx || document.hidden) return;
    until = Math.max(until, performance.now() + duration);
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function play(index) {
    selected = index;
    start = performance.now();
    update(770);
  }
  function rest() {
    targetX = targetY = 0;
    update(240);
  }
  function track(event) {
    if (!active || still()) return;
    const rect = host.getBoundingClientRect();
    targetX = clamp((event.clientX - rect.left - width / 2) / (width * .45), -1, 1);
    targetY = clamp((event.clientY - rect.top - top - height / 2) / 145, -1, 1);
    update(220);
  }
  host.addEventListener('pointermove', track, { passive: true });
  host.addEventListener('pointerdown', track, { passive: true });
  host.addEventListener('pointerleave', rest);
  const observer = new ResizeObserver(measure);
  reduced.addEventListener('change', measure);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else measure();
  });
  return {
    show(index) {
      active = true;
      team = index;
      if (!images[team]) {
        const image = new Image();
        images[team] = image;
        image.onload = () => {
          if (active && team === index) { measure(); play(-1); }
        };
        image.onerror = () => { images[index] = null; };
        image.src = paths[team];
      }
      observer.observe(host);
      measure();
      play(-1);
    },
    hide() {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      look = lift = targetX = targetY = 0;
    }
  };
}
