// Один запрос проходит путь от списка фраз до заявки. Размер кадра 1080 × 900.
const duration = 25;
const peach = '#ffb07d',
  paper = '#fffcfa',
  plum = '#644d72',
  hot = '#cc4108';
const query = 'угловая кухня на 6 м²';
const title = 'Угловые кухни на 6 м²';
const brand = 'Мастерская кухонь';
const groups = [
  { terms: ['кухня под дерево', 'кухни под дуб'], page: ['Кухни под', 'дерево'] },
  { terms: [query, 'угловая кухня 2 на 3 м'], page: ['Угловые кухни', 'на 6 м²'] },
  { terms: ['цена кухни с установкой', 'сколько стоит кухня'], page: ['Цены', 'на кухни'] },
];
const cuts = [
  [0, 'Собираем ', 'поисковые запросы'],
  [3, 'Группируем запросы ', 'по страницам'],
  [6.8, 'Готовим страницу ', 'под запрос'],
  [11, 'Покупатель ', 'ищет кухню'],
  [13.9, 'С помощью SEO — ', 'на 1-е место'],
  [17.45, 'Покупатель ', 'открывает сайт'],
  [19.15, 'И оставляет ', 'заявку на расчёт'],
  [21.65, 'Мастерская ', 'получает заявку'],
];
const mix = (a, b, f) => a + (b - a) * f;
function entrance(t, start, end) {
  const u = cl((t - start) / (end - start));
  return 1 - (1 - u) ** 4;
}
function focusPointer(t, start, click, x, y, dx, dy) {
  const move = ease(t, start, click - 0.09);
  const alpha = ease(t, start - 0.07, start + 0.21) - ease(t, click + 0.08, click + 0.41);
  clickRing(t, click, x, y);
  if (alpha > 0)
    pointer(
      x + dx * (1 - move),
      y + dy * (1 - move) - 16 * sin(move * pi),
      alpha,
      0.63 - 0.09 * press(t, click)
    );
}
function background(t) {
  const k = sin((t * 2 * pi) / duration);
  c.fillStyle = lin(0, 0, 970, 880, '#371c49', '#482260', '#2c1643');
  c.fillRect(0, 0, 1080, 900);
  c.fillStyle = rad(945, 113 + 42 * k, 875, '#946ce49c', '#7149b148', '#56359300');
  c.fillRect(0, 0, 1080, 900);
  c.fillStyle = rad(40 + 38 * k, 940, 720, '#ff7542ec', '#d7445562', '#90438000');
  c.fillRect(0, 0, 1080, 900);
  for (let y = 24; y < 900; y += 40) {
    for (let x = 20; x < 1080; x += 40) disk(x, y, 1.35, '#ffffff27');
  }
}
function header(t) {
  const reset = ease(t, 24.45, 25);
  txt('Пример для мастерской кухонь', 48, 62, 32, '#f9effc', 500);
  const steps = [0, 3, 6.8, 11, 13.9, 17.45, 21.65, 25];
  steps.slice(0, -1).forEach((a, i) => {
    const x = 588 + 65 * i;
    const p = cl((t - a) / (steps[i + 1] - a)) * (1 - reset);
    rect(x, 45, 55, 8, 4, '#ffffff45');
    if (p > 0.04) rect(x, 45, 55 * p, 8, 4, peach);
  });
  const titles = [...cuts, [24.67, ...cuts[0].slice(1)]];
  titles.forEach(([at, a, b], i) => {
    const enter = !i ? 1 : ease(t, at - 0.08, at + 0.18);
    const end = titles[i + 1]?.[0] ?? 26;
    const leave = ease(t, end - 0.25, end - 0.03);
    if (enter <= leave) return;
    layer(48, 147 + 28 * (1 - enter - leave), 0, 1, enter * (1 - leave));
    txt(a, 0, 0, 55, paper, 620);
    txt(b, c.measureText(a).width, 0, 55, peach, 620);
    pop();
  });
}
function lens(x, y, size, color) {
  layer(x, y, 0, size);
  disk(-3, -3, 13, null, color, 3.6);
  path('M7 7L19 19', color, 3.6);
  pop();
}
function check(x, y, r, f) {
  if (!f) return;
  layer(x, y, 0, (r / 24) * (0.6 + 0.4 * f), f);
  disk(0, 0, 24, hot);
  path('M-11 0L-3 8 12-8', paper, 4.5);
  pop();
}
function sampleIcon(i, x, y) {
  layer(x, y);
  if (i === 0) {
    ['#84522d', '#c39568', '#ecd0a2'].forEach((color, n) => {
      layer(-13, 37, -0.75 + n * 0.52);
      rect(-20, -86, 40, 100, 7, color, white, 3);
      disk(0, -3, 4, '#fff0de');
      pop();
    });
  } else if (i === 1) {
    photo(-53, -54, 106, 108, 12);
  } else {
    rect(-40, -53, 80, 106, 12, ink);
    rect(-30, -42, 60, 32, 5, paper);
    txt('₽', 0, -17, 28, ink, 650, true);
    path('M-23 4h2m20 0h2m20 0h2M-23 21h2m20 0h2M-23 38h2m20 0h2', paper, 9);
    path('M22 21v17', peach, 11);
  }
  pop();
}

// Строки списка расходятся попарно. Каждая пара соединяется со своей страницей.
function map(t) {
  const split = ease(t, 2.62, 3.69);
  const chosen = ease(t, 4.82, 5.39);
  const enlarge = ease(t, 6.45, 7.22);
  const phase = 1 - split;
  layer(0, 0, 0, 1, phase);
  shadow(19, 37);
  rect(69, 199, 942, 625, 35, paper);
  shadow();
  pop();
  groups.forEach(({ terms, page }, i) => {
    const y = 303 + i * 221;
    const selected = i === 1;
    const active = selected ? chosen : 0;
    const fade = (1 - enlarge) * (selected ? 1 : 1 - 0.14 * chosen);
    terms.forEach((label, n) => {
      const j = 2 * i + n;
      const show = entrance(t, 0.21 * j - 0.54, 0.21 * j + 0.22);
      if (!show) return;
      const rowY = mix(254 + j * 103, y + (n ? 49 : -49), split);
      const join = ease(t, 3.24 + 0.22 * i, 3.89 + 0.22 * i);
      if (join > 0) {
        layer(0, 0, 0, 1, fade);
        c.setLineDash([188 * join, 220]);
        path(
          'M551 ' + rowY + ' C612 ' + rowY + ',577 ' + y + ',642 ' + y,
          selected ? peach : '#dbbfea',
          selected ? 6 : 4
        );
        pop();
      }
      layer(mix(102, 42, split) + (1 - show) * 68, rowY, 0, 1, show * fade);
      if (j !== 5 && split < 1) rect(0, 50, 865, 2, 1, 'rgba(84,51,93,' + 0.14 * phase + ')');
      if (split) {
        layer(0, 0, 0, 1, split);
        shadow(8, 18, '#210b3036');
        rect(0, -42, 510, 84, 20, selected ? '#fff2e6' : paper, selected ? '#ff9558' : null, 3);
        shadow();
        pop();
      }
      const mark = ease(t, 1.61, 2.1);
      if (label === query) {
        layer(0, 0, 0, 1, mark);
        rect(58 - 8 * split, -33, (510 - 98 * split) * mark, 66, 12, '#ffcc983f');
        pop();
      }
      lens(26, 0, 1 - 0.22 * split, selected ? hot : plum);
      txt(label, 70 - 18 * split, 14 - 2 * split, 44 - 6 * split, selected ? hot : ink, selected ? 610 : 500);
      check(842, 0, 22, (1 - ease(t, 2.56, 2.95)) * ease(t, 0.29 + 0.24 * j, 0.59 + 0.24 * j));
      pop();
    });
    const arrival = entrance(t, 3.5 + 0.22 * i, 4.28 + 0.22 * i);
    if (!arrival) return;
    const zoom = selected ? enlarge : 0;
    const size = (1 + 0.035 * active) * (1 - press(t, 6.43) * 0.035) + zoom * 0.4;
    layer(mix(835 + 44 * (1 - arrival), 540, zoom), y, 0, size, arrival * (selected ? 1 - zoom : fade));
    shadow(14, 28, '#15042166');
    rect(-192, -90, 384, 180, 23, paper);
    shadow();
    rect(-192, -90, 384, 39, [23, 23, 0, 0], selected ? '#ffe1cc' : '#e6ddeb');
    for (let k = 0; k < 3; k++) disk(-166 + 18 * k, -70, 5, k === 0 ? orange : '#af99b6');
    if (active) rect(-192, -90, 384, 180, 23, null, 'rgba(255,122,44,' + active + ')', 6);
    txt(page[0], -171, 9, 33, ink, 610);
    txt(page[1], -171, 48, 33, ink, 610);
    sampleIcon(i, 122, 18);
    pop();
  });
  focusPointer(t, 5.66, 6.43, 774, 553, 171, 172);
}

// Браузер сохраняет размер при переходе от схемы к сайту и к поиску.
function windowFrame() {
  shadow(24, 50, '#1a062977');
  rect(53, 199, 974, 637, 36, '#fffdfa');
  shadow();
  rect(53, 199, 974, 61, [36, 36, 0, 0], '#ede6f0');
  chrome(96, 229, 889);
  rect(286, 214, 504, 31, 15, '#fffdfc');
}
function site(t, live) {
  const line = '#a693b3';
  const frame = (x, y, w, h) => rect(x, y, w, h, 12, '#faf6fb', line, 3);
  const step = ease(t, 7.27, 7.85);
  const detail = ease(t, 7.55, 8.18);
  if (live) emblem(125, 321, 1.24);
  else frame(95, 291, 60, 60);
  txt(brand, 181, 335, 42, ink, 610);
  path('M908 305h68m-68 16h68m-68 16h68', live ? ink : line, 5);
  rect(90, 378, 900, 2, 1, '#decfe0');
  const y = 411,
    h = 365;
  if (live) {
    photo(556, y, 429, h, 22);
  } else if (step) {
    layer(0, 22 * (1 - step), 0, 1, step);
    frame(556, y, 429, h);
    path('M562 417L979 770M562 770L979 417', '#c4b6cb', 3);
    rect(689, 550, 166, 85, 14, '#f9f4fa');
    txt('Фото', 772, 608, 42, plum, 520, true);
    pop();
  }
  layer(0, 16 * (1 - step), 0, 1, step);
  txt('Угловые кухни', 94, 493, 60, ink, 650);
  txt('на 6 м²', 94, 560, 60, live ? hot : ink, 650);
  pop();
  layer(0, 16 * (1 - detail), 0, 1, detail);
  txt('Проекты и цены', 96, 630, 41, plum, 500);
  const down = press(t, 19.27);
  layer(307, 723, 0, 1 - 0.04 * down);
  if (live) rect(-214, -52, 428, 104, 20, hot);
  else frame(-214, -52, 428, 104);
  txt('Рассчитать цену', -182, 14, 38, live ? paper : ink, 600);
  path('M134 0h46m-16-16 16 16-16 16', live ? paper : line, 5);
  pop();
  pop();
}
function design(t) {
  const reveal = ease(t, 8.37, 9.65);
  const x = 54 + 971 * reveal;
  windowFrame();
  if (reveal < 1) site(t, false);
  if (reveal > 0) {
    c.save();
    rect(48, 265, x - 48, 567, 0);
    c.clip();
    rect(67, 269, 946, 554, 24, '#fffdfa');
    site(t, true);
    pop();
  }
  if (reveal > 0 && reveal < 1) {
    const a = sin(reveal * pi);
    layer(x, 0, 0, 1, Math.min(1, a * 5));
    shadow(5, 24, '#e0541770');
    rect(-4, 266, 8, 558, 4, orange);
    disk(0, 583, 34, hot, paper, 5);
    shadow();
    path('M-8 574l-9 9 9 9M8 574l9 9-9 9', paper, 4);
    pop();
  }
}
function field(t) {
  const progress = cl((t - 11.18) / 1.28);
  const input = query.slice(0, Math.round(progress * query.length));
  const x = 92,
    y = 290;
  rect(x, y, 896, 98, 49, '#fff', '#d7c9df', 3);
  txt(input, x + 40, y + 65, 47, ink, 515);
  if (t < 12.85) rect(x + 43 + c.measureText(input).width, y + 23, 4, 53, 2, orange);
  const f = 1 - 0.15 * press(t, 12.86);
  disk(935, 339, 41 * f, lin(899, 302, 963, 386, '#ff8222', hot));
  lens(933, 338, 1.24 * f, '#fff');
  focusPointer(t, 12.12, 12.86, 928, 347, 24, 124);
}
function result(t, row) {
  const ours = row === 2;
  const enter = entrance(t, 12.94 + 0.1 * row, 13.54 + 0.1 * row);
  if (!enter) return;
  const selected = ease(t, 13.75, 14.34);
  const p = ease(t, 14.54, 15.96);
  const drift = sin(p * pi);
  const index = row + (ours ? -2 : 1) * p;
  const scale = ours ? 1 + 0.035 * selected + 0.04 * drift - 0.025 * press(t, 17.28) : 1 - 0.04 * selected;
  const depth = ours ? selected : 0;
  layer(
    540 + (ours ? -13 : 18) * drift,
    486 + 128 * index + (1 - enter) * 22,
    ours ? -0.03 * drift : 0,
    scale,
    enter
  );
  shadow(6 + 10 * depth, 16 + 18 * depth, ours ? '#39184036' : '#36194014');
  rect(-436, -53, 872, 106, 20, ours ? '#fff' : '#f2eef4');
  shadow();
  if (ours) {
    if (selected) rect(-436, -53, 872, 106, 20, null, 'rgba(242,87,14,' + selected + ')', 5);
    emblem(-386, 0, 1.1);
    txt(title, -332, 15, 46, ink, 650);
    photo(300, -39, 110, 78, 10);
    if (depth) {
      const bounce = sin(pi * cl((t - 15.84) / 0.43));
      layer(228, -54 + 8 * (1 - depth), 0, 1 + 0.09 * bounce, depth);
      rect(-146, -26, 292, 52, 26, hot);
      txt('Ваш сайт · № ' + Math.round(index + 1), 0, 11, 33, 'white', 620, true);
      pop();
    }
  } else {
    disk(-386, 0, 26, '#c3b7d0');
    if (row === 0) path('M-400 11v-23h28v23m-14-23v23m-14 0h28', paper, 3.5);
    else path('M-400 9l26-20m-26 0h26V9', paper, 3.5);
    txt(row === 0 ? 'Кухни от производителя' : 'Мебель на заказ', -332, 14, 42, '#705e7d', 540);
  }
  pop();
}
function search(t) {
  windowFrame();
  field(t);
  for (let i = 0; i < 3; i++) result(t, i);
  focusPointer(t, 16.35, 17.28, 633, 500, 222, 205);
}
function lead(t) {
  const show = ease(t, 19.36, 19.88);
  windowFrame();
  if (show < 1) {
    site(t, true);
    focusPointer(t, 18.26, 19.27, 421, 724, 303, -185);
  }
  if (show > 0) {
    c.save();
    rect(53, 260, 974, 576, [0, 0, 36, 36]);
    c.clip();
    layer(0, 50 * (1 - show), 0, 1, show);
    rect(53, 260, 974, 576, 0, '#fffdfa');
    emblem(125, 322, 1.2);
    txt(brand, 180, 336, 42, ink, 610);
    rect(90, 378, 900, 2, 1, '#decfe0');
    txt('Расчёт стоимости кухни', 101, 466, 56, ink, 640);
    txt(title, 103, 522, 39, plum, 500);
    rect(102, 558, 876, 94, 20, '#f3eef5');
    const n = Math.floor(10 * cl((t - 19.86) / 1.03));
    const digits = '••• ••• •• ••'.slice(0, Math.round((13 * n) / 10));
    txt('+7 ' + digits, 140, 619, 44, ink, 520);
    if (n === 10) check(917, 605, 25, ease(t, 20.8, 21.05));
    layer(540, 736, 0, 1 - 0.043 * press(t, 21.34));
    rect(-438, -50, 876, 100, 22, hot);
    txt('Отправить заявку', 0, 16, 46, '#fff', 600, true);
    pop();
    pop();
    pop();
    focusPointer(t, 20.65, 21.34, 740, 753, 190, -110);
  }
}
function receipt(t) {
  const tick = ease(t, 21.83, 22.32);
  shadow(25, 50, '#1a06296b');
  rect(76, 233, 928, 564, 42, paper);
  shadow();
  layer(540, 263, 0, 0.7 + 0.3 * tick);
  disk(0, 0, 64, hot, paper, 8);
  c.setLineDash([tick * 99, 122]);
  path('M-29 0L-7 23 31-22', paper, 11);
  pop();
  txt('Заявка из поиска', 540, 414, 63, ink, 650, true);
  txt('Рассчитать стоимость угловой кухни', 540, 480, 41, plum, 495, true);
  rect(125, 528, 830, 2, 1, '#ddcfde');
  const show = ease(t, 22.36, 22.83);
  layer(0, (1 - show) * 17, 0, 1, show);
  txt('Что искал покупатель', 540, 606, 39, plum, 485, true);
  rect(158, 642, 764, 99, 50, '#ffe7d9');
  lens(224, 691, 1.22, hot);
  txt(query, 278, 708, 48, hot, 630);
  pop();
}

function draw(t, type) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  background(t);
  header(t);
  const open = ease(t, 6.45, 7.22);
  const find = ease(t, 10.77, 11.29);
  const visit = ease(t, 17.33, 17.99);
  const success = ease(t, 21.45, 21.99);
  const reset = ease(t, 24.34, 25);
  if (open < 1) map(t);
  if (open > 0 && find < 1) {
    layer(835 - 295 * open, 524 - 28 * find, 0, 0.43 + 0.57 * open, open * (1 - find));
    c.translate(-540, -524);
    design(t);
    pop();
  }
  if (find > 0 && visit < 1) {
    layer(540, 524 + 50 * (1 - find), 0, 1 + visit * 0.1, find * (1 - visit));
    c.translate(-540, -524);
    search(t);
    pop();
  }
  if (visit > 0 && success < 1) {
    layer(540, 524 - 52 * (1 - visit) - 28 * success, 0, 0.86 + 0.14 * visit, visit * (1 - success));
    c.translate(-540, -524);
    lead(t);
    pop();
  }
  if (success > 0 && reset < 1) {
    layer(540, 524 - 35 * reset, 0, 0.88 + 0.12 * success, success * (1 - reset));
    c.translate(-540, -524);
    receipt(t);
    pop();
  }
  if (reset > 0) {
    layer(0, 32 * (1 - reset), 0, 1, reset);
    map(0);
    pop();
  }
  return can.toDataURL(type, type === 'image/webp' ? 0.94 : 0.968);
}
