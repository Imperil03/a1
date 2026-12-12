export async function prepare() {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1200;
  const c = canvas.getContext('2d', { alpha: false });
  const face = new FontFace('Onest', 'url(/assets/onest-variable.woff2)', { weight: '100 900' });
  document.fonts.add(await face.load());
  const pi = Math.PI,
    { sin, cos, pow, exp } = Math;
  const setStops = (g, colors) => {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  };
  const grad = (x, y, x2, y2, ...cols) => setStops(c.createLinearGradient(x, y, x2, y2), cols);
  const shine = (x, y, r, color) => {
    c.fillStyle = setStops(c.createRadialGradient(x, y, 0, x, y, r), [color, color.slice(0, 7) + '00']);
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  function rect(x, y, w, h, r, color, edge, sw = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (color) {
      c.fillStyle = color;
      c.fill();
    }
    if (edge) {
      c.lineWidth = sw;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function circle(x, y, r, col, stroke, width) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * pi);
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }
  function path(d, stroke, w = 2, fill) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function text(label, x, y, size, color, weight = 570, align = 'left') {
    c.font = weight + ' ' + size + 'px Onest';
    c.fillStyle = color;
    c.textAlign = align;
    c.letterSpacing = -size * 0.032 + 'px';
    c.fillText(label, x, y);
  }
  function shadow(x, y, blur, color, draw) {
    c.save();
    c.shadowColor = color;
    c.shadowOffsetX = x;
    c.shadowOffsetY = y;
    c.shadowBlur = blur;
    draw();
    c.restore();
  }
  function box(w, h, r, dx, depth, bg, edge, trim) {
    const x = -w / 2,
      y = -h / 2;
    shadow(dx, depth + 30, 48, '#0e001f80', () => rect(x, y, w, h, r, '#351b48'));
    for (let z = depth; z > 0; z--) rect(x + (dx * z) / depth, y + z, w, h, r, edge);
    rect(x, y, w, h, r, bg, trim, 3);
    rect(x + 3, y + 3, w - 6, h - 6, r - 3, null, grad(0, y, 0, -y, '#ffffff90', '#ffffff07', '#ffffff2c'), 2);
  }
  const clamp = (x) => Math.max(0, Math.min(x, 1));
  const ease = (x) => 1 - pow(1 - clamp(x), 3);
  const wave = (p, x, w) => exp(-pow((p - x) / w, 2));
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = grad(0, 0, 900, 1200, '#351d4d', '#4d2455', '#2a163d');
  c.fillRect(0, 0, 960, 1200);
  shine(732, 94, 850, '#885edbee');
  shine(60, 1180, 567, '#f45939f0');
  shine(950, 1100, 690, '#622ca899');
  for (let x = 18; x < 960; x += 46) for (let y = 18; y < 1200; y += 46) circle(x, y, 1.3, '#fff3');
  const bg = new OffscreenCanvas(960, 1200);
  bg.getContext('2d').drawImage(canvas, 0, 0);
  const chairs = await Promise.all(
    Array.from({ length: 62 }, async (_, i) => {
      const img = new Image();
      img.src = '/chairs/' + i + '.webp';
      await img.decode();
      return img;
    }),
  );
  const ink = '#291537',
    muted = '#715f75',
    accent = '#cf3d05',
    lilac = '#f0ebf5',
    orange = '#ff965b',
    white = '#ffffff',
    green = '#21724d';
  const times = [0, 3.4, 8.4, 13.4, 17.6, 21.6, 26.2, 31, 36];
  c.imageSmoothingQuality = 'high';
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  function layer(x, y, a, z, draw, opacity = 1) {
    if (opacity <= 0 || z <= 0.001) return;
    c.save();
    c.globalAlpha *= clamp(opacity);
    c.translate(x, y);
    c.rotate(a);
    c.scale(z, z);
    draw();
    c.restore();
  }
  function chair(x, y, w, n) {
    const shape = chairs[Math.round(Math.max(0, Math.min(61, n)))];
    layer(x, y + w * 0.39, 0, w / 500, () => {
      c.scale(1, 0.21);
      shine(0, 0, 241, '#30133265');
      shine(0, 18, 163, '#48213642');
    });
    c.drawImage(shape, x - w / 2, y - w / 2, w, w);
  }
  function sheet(w, h, bg = white, r = 38) {
    box(w, h, r, 2, 8, bg, grad(-w / 2, 0, w / 2, 0, '#9275af', '#cbbada', '#9175bd'), '#ffffffbb');
  }
  function title(channel, a, b) {
    text(channel, 480, 105, 40, orange, 600, 'center');
    text(a, 480, 199, 68, white, 640, 'center');
    if (b) text(b, 480, 271, 68, white, 640, 'center');
  }
  function topbar(w, h, lbl) {
    const x = -w / 2,
      y = -h / 2;
    rect(x + 2, y + 2, w - 4, 78, [35, 35, 0, 0], lilac);
    ['#eb7442', '#f8b858', '#9f83b9'].forEach((col, i) => circle(x + 42 + i * 27, y + 42, 8, col));
    text(lbl, 0, y + 52, 33, muted, 550, 'center');
    path('M' + (w / 2 - 63) + ' ' + (y + 29) + 'l25 25m0-25 -25 25', muted, 4);
  }
  function btn(x, y, w, label, pressed = 0, done = false) {
    layer(x + w / 2, y + 48, 0, 1 - pressed * 0.047, () => {
      rect(-w / 2, -48, w, 96, 23, done ? '#daf3e4' : grad(0, -48, 0, 48, '#f6590b', '#cf3d04'));
      const col = done ? green : white;
      text(label, -w / 2 + 34, 14, 43, col, 640);
      layer(w / 2 - 57, 0, 0, 1, () =>
        path(done ? 'M-18 0l14 15 26-30' : 'M-20 0h41m-17 -17 17 17-17 17', col, 5),
      );
    });
  }
  function cursor(x, y, t, click, opacity = 1) {
    const wave1 = wave(t, click, 0.115),
      pulse = clamp((t - click) / 0.52);
    layer(
      x,
      y,
      -0.1,
      1 - wave1 * 0.16,
      () => {
        if (pulse > 0 && pulse < 1) circle(0, 0, 5 + 59 * pulse, null, 'rgba(255,119,40,' + (1 - pulse) + ')', 7);
        shadow(3, 7, 10, '#27182e68', () => path('M0 0L18 86 37 60 56 94 75 82 54 50 85 46 Z', white, 5, ink));
      },
      opacity,
    );
  }
  const paths = {
    search: 'M9 9l15 15',
    ads: 'M-18 -21L-7 23 3 8 16 23 24 16 9 1 24 -5Z',
    web: 'M-26 -9H26M-17 -16h1m8 0h1M-14 3H12M-14 12H2',
    map: 'M0 24C-30 -5 -18 -24 0 -24S30 -5 0 24Z',
    content: 'M-19 -23H8L20 -11V23H-19ZM7 -23V-10H20M-9 -1H9M-9 9H5',
    crm: 'M-22 19C-22 -3 22 -3 22 19M13 -3l6 6 11-13',
    data: 'M-20 18V5M0 18V-8M20 18V-21',
    ok: 'M-19 0l13 13 26-29',
  };
  function symbol(type, x, y, col, s = 1) {
    layer(x, y, 0, s, () => {
      if (type === 'search') circle(-5, -5, 16, null, col, 5);
      if (type === 'web') rect(-26, -22, 52, 44, 6, null, col, 4);
      if (type === 'map') circle(0, -6, 6.5, null, col, 4);
      if (type === 'crm') circle(-3, -13, 9, null, col, 4);
      path(paths[type], col, type === 'data' ? 9 : 4.6, type === 'ads' ? col : null);
    });
  }
  const nodes = [
    ['SEO', 'search', 218, 351, 243, -0.118],
    ['Контент', 'content', 699, 352, 312, 0.088],
    ['Карты', 'map', 148, 643, 246, -0.047],
    ['Реклама', 'ads', 775, 609, 304, 0.114],
    ['Сайт', 'web', 195, 915, 233, 0.098],
    ['CRM', 'crm', 744, 893, 225, -0.083],
    ['Аналитика', 'data', 456, 1030, 347, -0.027],
  ];
  // Восемь сцен. В каждую передаётся время в секундах от её начала.
  function cover(t) {
    const angle = (t * 2 * pi) / 3.4;
    text('Пример для мебельного салона', 480, 100, 42, '#ffb68a', 540, 'center');
    text('От поиска до покупки', 480, 204, 78, white, 655, 'center');
    const points = nodes.map(([label, id, x, y, w, a], i) => [
      label,
      id,
      x,
      y + 10 * sin(angle + i * 0.96),
      w,
      a + 0.014 * cos(angle + i),
    ]);
    for (let i = 0; i < points.length; i++) {
      const [, type, x, y] = points[i],
        start = clamp((t - i * 0.13) / 0.85);
      const sx = 463,
        sy = 681,
        mid = (sx + x) / 2;
      const d = 'M' + sx + ' ' + sy + 'C' + [mid, sy, mid, y, x, y].join(' ');
      path(d, '#ebd9ff8a', 3);
      if (start > 0 && start < 1) {
        const p = 1 - start,
          xx = sx + (0.5 * p * (3 - 3 * p) + p * p * p) * (x - sx),
          yy = sy + smooth(p) * (y - sy);
        shine(xx, yy, 44, '#f88953db');
        circle(xx, yy, 9, white);
      }
    }
    chair(469, 657, 562, 7 + 33 * smooth(t / 3.4));
    points.forEach(([label, id, x, y, w, a], i) => {
      const strong = i === 3 || i === 6,
        blue = i === 5 || i === 1;
      layer(x, y, a, 1 + 0.05 * wave(t, 0.4 + i * 0.16, 0.23), () => {
        const bg = strong
          ? grad(-84, -66, 66, 73, '#ffaf68', '#ff6413', '#ec3d01')
          : blue
            ? grad(-70, -55, 110, 55, '#ba9bff', '#9660e7', '#6741ac')
            : grad(0, -60, 40, 67, '#fff', '#eee3ff');
        const border = strong ? '#c24105' : blue ? '#50278e' : '#af96ce';
        box(w, 106, 32, 4, 10, bg, border, strong ? '#ffa367' : blue ? '#d1b9ff' : white);
        symbol(id, -w / 2 + 58, 0, strong || blue ? white : '#854ac3', 0.92);
        text(label, 30, 15, 46, blue || strong ? white : ink, 650, 'center');
      });
    });
  }
  function discover(t) {
    title('SEO и контент', 'Покупатель ищет', 'кресло для чтения');
    const q = 'кресло для чтения',
      k = clamp((t - 0.12) / 1.27);
    layer(480, 414, 0, 1, () => {
      sheet(812, 125, white, 60);
      symbol('search', -340, 0, muted, 1);
      const start = -282;
      const s = q.slice(0, Math.floor(k * q.length));
      text(s, start, 16, 50, ink, 500);
      if (t < 1.57) rect(start + c.measureText(s).width + 4, -29, 4, 58, 2, accent);
      circle(343, 0, 51, accent);
      symbol('search', 343, 0, white);
    });
    const p = ease((t - 1.42) / 0.6);
    layer(
      480,
      813 + 64 * (1 - p),
      -0.025 * (1 - p),
      1,
      () => {
        sheet(809, 526);
        text('Советы по выбору мебели', -353, -178, 36, '#776084', 515);
        text('Как выбрать кресло', -353, -96, 54, '#7345ab', 650);
        text('для чтения', -353, -34, 54, '#7345ab', 650);
        chair(243, 50, 306, 5);
        text('Высокая спинка', -348, 56, 40, ink, 520);
        text('и мягкие подлокотники', -348, 108, 36, ink, 520);
        text('Смотреть модель', -349, 209, 42, accent, 660);
        path('M38 195h45m-17-17 17 17-17 17', accent, 5);
      },
      p,
    );
    const m = smooth((t - 2.24) / 1.6);
    cursor(841 - 418 * m, 435 + 572 * m, t, t < 2 ? 1.47 : 4.45, ease((t - 0.67) / 0.5));
  }
  function catalog(t) {
    const orangeOn = t > 1.67;
    title('Сайт', 'Выбирает цвет,', 'но уходит без заказа');
    layer(480, 705, -0.012, 1, () => {
      sheet(764, 776);
      topbar(764, 776, 'Каталог');
      text('Кресло для чтения', 0, -220, 55, ink, 660, 'center');
      chair(0, -5, 408, orangeOn ? 10 + 20 * smooth((t - 1.72) / 2.1) : 61);
      text(orangeOn ? 'Терракота' : 'Шалфей', -321, 277, 44, ink, 570);
      [0, 1].forEach((n) => {
        const x = 143 + 122 * n;
        circle(x, 258, 40, n ? '#e9692b' : '#719582');
        if (Number(orangeOn) === n) {
          circle(x, 258, 52, null, ink, 4);
          symbol('ok', x, 258, white, 0.86);
        }
      });
      if (t > 3.6) circle(331, -345, 33, '#f449122b');
    });
    const x = smooth((t - 0.22) / 1.17),
      y = smooth((t - 2.8) / 1.17);
    cursor(864 - 127 * x + 69 * y, 1077 - 109 * x - 613 * y, t, t < 2.8 ? 1.67 : 4.35, ease(t / 0.55));
  }
  function reminder(t) {
    title('Контекстная реклама', 'Объявление напоминает', 'о выбранном кресле');
    layer(480, 704, 0.027 - 0.035 * smooth(t / 4.2), 1, () => {
      sheet(770, 758);
      rect(-384, -378, 768, 471, [37, 37, 0, 0], grad(-310, -320, 170, 210, '#ffefe4', '#ffe3c2', '#ecc8be'));
      text('Реклама', -326, -300, 35, '#6c4d58', 560);
      chair(14, -146, 471, 3 + 24 * smooth(t / 4.2));
      text('Попробуйте кресло в салоне', 0, 191, 47, ink, 650, 'center');
      btn(-328, 241, 656, 'Найти салон', wave(t, 3.48, 0.13));
    });
    const k = smooth((t - 1.56) / 1.46);
    cursor(832 - 123 * k, 1126 - 116 * k, t, 3.48, k);
  }
  function geo(t) {
    title('Геомаркетинг', 'Находит ближайший', 'салон на карте');
    layer(480, 666, 0, 1, () => {
      sheet(798, 680);
      c.save();
      c.beginPath();
      c.roundRect(-398, -339, 796, 678, 37);
      c.clip();
      rect(-400, -340, 800, 680, 0, '#e8e2ef');
      const f = smooth((t - 0.05) / 1.34);
      layer((f - 1) * 90, 0, 0, 0.86 + 0.14 * f, () => {
        layer(0, 0, -0.24, 1, () => {
          for (let i = -4; i < 5; i++)
            for (let j = -4; j < 5; j++) {
              rect(184 * i + 24, 135 * j + 16, 149, 102, 13, (j * 3 + i) % 5 === 0 ? '#bfdfcc' : '#d7cce2');
              if ((j * 3 + i) % 5 !== 0) {
                rect(184 * i + 38, 135 * j + 30, 56, 72, 5, '#c7b8d6');
                rect(184 * i + 108, 135 * j + 31, 50, 38, 5, '#c7b8d6');
              }
            }
          for (let i = -3; i < 4; i++) {
            path('M' + (i * 184 + 4) + ' -600v1200', '#fff', 20);
            path('M-620 ' + i * 135 + 'h1240', '#fff', 20);
          }
          const d = 'M-288 135h116q-9 0-9-9V11q0-11 11-11H0';
          path(d, '#fff', 25);
          c.setLineDash([438 * f, 650]);
          path(d, '#8a57cc', 14);
          c.setLineDash([]);
          circle(-288, 135, 21, '#6a3bbb', white, 6);
        });
        const z = ease((t - 0.44) / 0.57);
        layer(0, -194 * (1 - z), -0.06 * (1 - z), z, () => {
          shadow(3, 20, 22, '#52233365', () =>
            path(
              'M0 0C-33 -37 -93 -97 -93 -157A93 93 0 1 1 93 -157C93 -97 33 -37 0 0Z',
              '#ffab6f',
              3,
              grad(-90, -230, 75, -8, '#ffb468', '#ff6809', '#d13200'),
            ),
          );
          circle(0, -159, 62, '#fff8ef');
          chair(0, -157, 109, 7);
        });
      });
      c.restore();
    });
    const p = ease((t - 1.06) / 0.6);
    layer(
      480,
      948 + 60 * (1 - p),
      0,
      1,
      () => {
        sheet(712, 280);
        text('Мебельный салон', -296, -45, 47, ink, 670);
        symbol('map', 287, -67, accent, 1);
        btn(-298, 1, 596, 'Записаться на визит', wave(t, 3.4, 0.11));
      },
      p,
    );
    const k = smooth((t - 2.03) / 1.02);
    cursor(818 - 138 * k, 1124 - 112 * k, t, 3.4, k);
  }
  function booking(t) {
    title('Сайт', 'Выбирает время', 'и отправляет заявку');
    const selected = t > 1.51,
      done = t > 3.37;
    layer(480, 704, 0, 1, () => {
      sheet(764, 768);
      text('Запись в салон', -319, -278, 57, ink, 690);
      rect(-328, -220, 656, 211, 24, lilac);
      chair(-207, -112, 195, 5);
      text('Кресло для чтения', -82, -129, 40, ink, 630);
      text('Терракота', -82, -67, 38, muted);
      text('Завтра', -320, 74, 39, ink, 620);
      ['11:00', '14:00', '18:00'].forEach((s, i) => {
        const active = selected && i === 2;
        rect(-327 + i * 226, 109, 201, 84, 18, active ? ink : white, active ? ink : '#d8cfdf', 3);
        text(s, -226 + i * 226, 165, 41, active ? white : ink, 600, 'center');
      });
      btn(-328, 244, 656, done ? 'Заявка отправлена' : 'Оставить заявку', wave(t, 3.33, 0.13), done);
    });
    const k = smooth((t - 0.1) / 1.08),
      m = smooth((t - 1.9) / 1.04);
    cursor(
      842 - 120 * k - 29 * m,
      1063 - 207 * k + 151 * m,
      t,
      t < 2 ? 1.51 : 3.33,
      k * (1 - smooth((t - 3.5) / 0.36)),
    );
  }
  function crm(t) {
    title('CRM', 'Менеджер ведёт заявку', 'до покупки');
    layer(480, 706, -0.018 + 0.032 * smooth(t / 4.8), 1, () => {
      sheet(766, 772);
      text('Запись в салон', -318, -290, 53, ink, 660);
      chair(228, -235, 238, 6);
      text('Кресло для чтения', -318, -197, 41, ink, 550);
      text('Терракота', -318, -139, 39, muted, 480);
      path('M-321 -87H320', '#e6dee8', 3);
      const vals = [0.43, 1.85, 3.3];
      path('M-266 7V262', '#e1dae7', 8);
      path('M-266 7v' + 255 * smooth((t - 0.49) / 2.86), accent, 8);
      ['Заявка с сайта', 'Визит в 18:00', 'Кресло куплено'].forEach((s, i) => {
        const e = ease((t - vals[i]) / 0.4),
          y = 7 + i * 127;
        circle(-266, y, 34, '#e9e3ed');
        if (e > 0) {
          circle(-266, y, 35 * e, i < 2 ? accent : green);
          symbol('ok', -266, y, white, 0.76 * e);
        }
        text(s, -192, y + 15, 47, e > 0.5 ? (i === 2 ? green : ink) : '#8b7e94', 625);
      });
    });
  }
  function report(t) {
    title('Аналитика', 'Видим, что привело', 'к покупке');
    layer(480, 698, 0, 1, () => {
      sheet(786, 770);
      const steps = [
        ['search', 'Поиск', 'Статья'],
        ['content', 'Сайт', 'Выбор цвета'],
        ['ads', 'Реклама', 'Возврат'],
        ['map', 'Карты', 'Салон'],
        ['web', 'Заявка', 'Визит'],
        ['crm', 'CRM', 'Покупка'],
      ];
      path('M-310 -286v574', '#ded1e4', 6);
      path('M-310 -286v' + 574 * smooth(t / 3.12), accent, 7);
      steps.forEach(([sym, a, b], i) => {
        let y = -286 + i * 114.5,
          k = ease((t - i * 0.485) / 0.39),
          end = i === 5;
        if (end) rect(-241, y - 48, 580, 96, 20, k > 0.3 ? '#e3f4e4' : '#eee9f2');
        circle(-310, y, 41, lilac);
        circle(-310, y, 41 * k, end ? green : accent);
        symbol(sym, -310, y, k > 0.55 ? white : muted, 0.83);
        text(a, -218, y + 15, 43, ink, 605);
        text(b, 305, y + 15, 41, end ? green : muted, 545, 'right');
      });
    });
  }
  const scenes = [cover, discover, catalog, reminder, geo, booking, crm, report];
  function frame(t, webp = false) {
    c.drawImage(bg, 0, 0);
    let i = times.findIndex((n) => n > t) - 1;
    if (i < 0) i = 0;
    const u = t - times[i],
      left = times[i + 1] - t;
    const z = smooth((0.37 - left) / 0.37),
      next = (i + 1) % scenes.length;
    layer(-230 * z, 72 * z, -0.042 * z, 1 - 0.115 * z, () => scenes[i](u), 1 - z);
    if (z > 0) layer(240 * (1 - z), 94 * (1 - z), 0.039 * (1 - z), 0.91 + 0.09 * z, () => scenes[next](0), z);
    return canvas.toDataURL(webp ? 'image/webp' : 'image/png', 0.94).split(',')[1];
  }
  // Иллюстрации к четырём задачам бизнеса и пяти этапам.
  function task(n) {
    c.clearRect(0, 0, 960, 1200);
    c.save();
    c.fillStyle = '#f3f0ec';
    c.fillRect(0, 0, 960, 640);
    const offsetShadow = (draw) => shadow(8, 22, 29, '#35184934', draw);
    function panel(w, h, r = 30, col = white) {
      offsetShadow(() => rect(-w / 2 + 2, 7 - h / 2, w, h, r, '#d1c8c0'));
      rect(-w / 2, -h / 2, w, h, r, col, '#fff9', 3);
    }
    function tile(x, y, ico, lbl, angle = 0, w = 248, dark = false) {
      layer(x, y, angle, 1, () => {
        panel(w, 106, 27, dark ? ink : white);
        symbol(ico, -w / 2 + 54, 0, dark ? white : accent, 0.88);
        text(lbl, 27, 15, 42, dark ? white : ink, 630, 'center');
      });
    }
    if (n === 1) {
      layer(447, 315, -0.058, 1, () => {
        panel(657, 428);
        rect(-327, -213, 654, 68, [30, 30, 0, 0], '#e4dee9');
        ['#f35219', '#faac63', '#b4a8c4'].forEach((col, i) => circle(-281 + i * 27, -180, 8, col));
        text('Каталог', -283, -49, 56, ink, 640);
        rect(-282, -5, 218, 17, 8, '#c7becf');
        rect(-282, 36, 161, 17, 8, '#e1dce4');
        chair(144, 18, 320, 2);
        rect(-279, 98, 232, 66, 17, accent);
        text('Выбрать', -162, 143, 34, white, 625, 'center');
      });
      layer(661, 486, 0.055, 1, () => {
        panel(405, 120, 31, ink);
        circle(-137, 0, 36, white);
        symbol('ok', -137, 0, accent, 0.77);
        text('Заявка', 32, 17, 53, white, 630, 'center');
      });
      cursor(377, 465, 1, 2);
    }
    if (n === 2) {
      layer(433, 309, -0.055, 1, () => {
        panel(616, 412);
        text('Расходы', -245, -114, 49, ink, 640);
        for (let i = 0; i < 4; i++) path('M-249 ' + (-47 + 62 * i) + 'h494', '#eee6ef', 3);
        [88, 154, 125, 201, 137, 147].forEach((h, i) => {
          const x = -241 + i * 85;
          rect(
            x,
            137 - h,
            49,
            h,
            10,
            grad(x, 137 - h, x + 45, 137, i === 3 ? '#ff9953' : '#bea2eb', i === 3 ? '#db3800' : '#7050a5'),
          );
        });
      });
      layer(610, 304, -0.07, 1, () => {
        shadow(11, 18, 17, '#31193e4f', () => path('M85 88l154 182', ink, 53));
        path('M95 99l134 157', '#6b4b70', 10);
        shadow(0, 13, 14, '#28113538', () => circle(0, 0, 145, '#fdf8f3e6', ink, 24));
        circle(0, 0, 130, null, '#9c879e', 8);
        circle(0, 0, 100, grad(-51, -72, 54, 90, '#ffad59', '#ff6212', '#df4200'));
        text('₽', 0, 49, 140, white, 720, 'center');
      });
    }
    if (n === 3) {
      for (const y of [135, 315, 495]) {
        path('M365 ' + y + 'C530 ' + y + ' 440 315 603 315', '#eb7433', 7);
      }
      tile(235, 135, 'search', 'SEO', -0.05, 280);
      tile(244, 315, 'ads', 'Реклама', -0.05, 329);
      tile(235, 495, 'map', 'Карты', -0.05, 280);
      layer(706, 316, 0.045, 1, () => {
        panel(301, 263, 40, ink);
        rect(-72, -88, 144, 105, 27, white);
        path('M-39 4v40L4 10', white, 2, white);
        [-31, 0, 31].forEach((x) => circle(x, -35, 8, accent));
        text('Заявки', 0, 96, 45, white, 610, 'center');
      });
    }
    if (n === 4) {
      layer(470, 346, -0.08, 1, () => {
        panel(693, 391, 34, '#e0d8ec');
        c.save();
        c.beginPath();
        c.roundRect(-345, -195, 690, 390, 35);
        c.clip();
        c.rotate(-0.34);
        for (let i = -4; i < 4; i++)
          for (let j = -4; j < 4; j++)
            rect(155 * i + 13, 121 * j + 15, 130, 89, 10, (i + j) % 4 === 0 ? '#bad9cc' : '#cec3dc');
        for (let i = -4; i < 4; i++) {
          path('M' + i * 155 + ' -500v1000', '#fff', 16);
          path('M-510 ' + i * 121 + 'h1020', '#fff', 16);
        }
        path('M-155 121V0H155', '#7943ad', 15);
        circle(-155, 121, 19, ink, white, 6);
        c.restore();
      });
      layer(613, 286, 0.08, 1, () => {
        shadow(1, 19, 27, '#9322164d', () =>
          path(
            'M0 0C-32 -36 -92 -102 -92 -152A92 92 0 1 1 92 -152C92 -102 32 -36 0 0Z',
            '#ffb463',
            3,
            grad(-82, -232, 70, -15, '#ffac6b', '#ff560b', '#bd3900'),
          ),
        );
        circle(0, -152, 44, white);
      });
      tile(452, 476, 'search', 'Новый регион', 0.018, 418, true);
    }
    c.restore();
    const frame = document.createElement('canvas');
    frame.width = 960;
    frame.height = 640;
    frame.getContext('2d').drawImage(canvas, 0, 0);
    return frame.toDataURL('image/webp', 0.93).split(',')[1];
  }
  function lightPanel(f) {
    c.save();
    c.translate(536, 371);
    c.rotate(-0.048);
    sheet(811, 494);
    f();
    c.restore();
  }
  function sticker(x, y, label, sym, angle = -0.025) {
    layer(x, y, angle, 1, () => {
      const w = label.length * 26 + 116;
      box(w, 102, 27, 4, 8, grad(0, -58, 0, 64, '#ff8c39', '#eb4900'), '#b73700', '#ffbe8e');
      symbol(sym, 47 - w / 2, 0, white, 0.85);
      text(label, 26, 15, 43, white, 640, 'center');
    });
  }
  function example(n) {
    const canvas2 = document.createElement('canvas');
    canvas2.width = 1120;
    canvas2.height = 716;
    const o = canvas2.getContext('2d');
    o.drawImage(bg, 0, 225, 960, 614, 0, 0, 1120, 716);
    c.clearRect(0, 0, 960, 1200);
    c.save();
    c.scale(960 / 1120, 960 / 1120);
    c.drawImage(canvas2, 0, 0);

    if (n === 1) {
      lightPanel(() => {
        text('Мебельный салон', -339, -135, 52, ink, 666);
        text('Задача', -337, -28, 39, muted, 580);
        text('Получать заявки', -339, 39, 46, ink, 630);
        text('на визит в салон', -339, 99, 46, ink, 630);
      });
      chair(825, 381, 466, 8);
      sticker(265, 576, 'Бриф', 'content', 0.048);
    }
    if (n === 2) {
      lightPanel(() => {
        topbar(811, 494, 'Каталог');
        chair(-209, 37, 345, 12);
        text('Кресло', 11, -59, 54, ink, 650);
        text('Терракота', 11, 1, 39, muted);
        circle(43, 80, 29, '#97ad9b');
        circle(125, 80, 29, '#e46022');
        circle(125, 80, 39, null, ink, 3);
      });
      layer(655, 561, 0.045, 1, () => {
        sheet(777, 131);
        symbol('search', -315, 0, accent);
        text('Где посмотреть кресло?', -246, 16, 45, ink, 620);
      });
    }
    if (n === 3) {
      lightPanel(() => {
        text('План работ', -327, -137, 58, ink, 650);
        ['Обновить карточку на карте', 'Добавить запись на сайте', 'Передать заявки в CRM'].forEach(
          (label, i) => {
            let y = -36 + 95 * i;
            rect(-331, y - 22, 47, 47, 10, lilac);
            symbol('ok', -308, y, accent, 0.68);
            text(label, -247, y + 16, 41, ink, 550);
          },
        );
      });
      layer(849, 155, 0.103, 1, () => {
        box(168, 151, 30, 3, 10, grad(-75, -70, 50, 80, '#ffb076', '#fc5b09', '#e54706'), '#bc3f07', '#ffad7a');
        rect(-44, -34, 88, 74, 12, null, white, 7);
        path('M-42 -10H42M-24 -45v19M24 -45v19M-13 13l9 8 17-17', white, 7);
      });
    }
    if (n === 4) {
      lightPanel(() => {
        chair(-220, -12, 338, 16);
        text('Визит в салон', -33, -127, 48, ink, 620);
        text('Завтра', -33, -58, 39, muted, 515);
        ['14:00', '18:00'].forEach((s, i) => {
          rect(-33 + i * 188, -9, 163, 75, 17, i ? ink : lilac);
          text(s, 47 + i * 188, 42, 34, i ? white : ink, 570, 'center');
        });
        btn(-57, 104, 408, 'Записаться');
      });
      cursor(835, 511, 0, 0, 1);
    }
    if (n === 5) {
      lightPanel(() => {
        text('Путь покупателя', -341, -141, 55, ink, 650);
        path('M-285 0H264', accent, 6);
        [
          ['web', 'Заявка'],
          ['map', 'Визит'],
          ['ok', 'Покупка'],
        ].forEach(([icon, lbl], i) => {
          let x = (i - 1) * 270;
          circle(x, 0, 62, i === 2 ? green : accent);
          symbol(icon, x, 0, white, 1.36);
          text(lbl, x, 134, 43, ink, 625, 'center');
        });
      });
      sticker(841, 146, 'CRM', 'data', 0.074);
    }
    c.restore();
    o.drawImage(canvas, 0, 0, 960, 614, 0, 0, 1120, 716);
    return canvas2.toDataURL('image/webp', 0.94).split(',')[1];
  }
  return { frame, task, example, duration: times.at(-1) };
}
