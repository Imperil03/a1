// Первый экран SEO. Общие функции рисования загружаются из drawing.js.
const duration = 24;
const initialRank = 12;
const plum = '#695375';
function back() {
  c.fillStyle = lin(100, 200, 840, 980, '#35184b', '#4e2565', '#321944');
  c.fillRect(0, 0, 960, 1200);
  c.fillStyle = rad(780, 155, 851, '#9769e1b8', '#8a61e36f', '#593b9c00');
  c.fillRect(0, 0, 960, 1200);
  c.fillStyle = rad(0, 1210, 830, '#fc654bf8', '#db425563', '#cd427200');
  c.fillRect(0, 0, 960, 1200);
  for (let y = 23; y < 1200; y += 48) for (let x = 22; x < 960; x += 48) disk(x, y, 1.6, '#fbe9ff30');
}
function magnifier(x, y, s, a, t) {
  if (!a) return;
  layer(x, y, 0, s, a);
  const r = 177;
  c.save();
  c.rotate(-0.62 + 0.08 * sin((t * 2 * pi) / duration));
  shadow(27, 30, '#200923a9', 8);
  const metal = lin(-37, 0, 37, 0, '#625474', '#e6deec', '#fff', '#b8aaba', '#655573', '#2a1f31', '#f8c39b');
  rect(-32, 155, 64, 108, 17, metal);
  shadow();
  rect(-40, 212, 80, 51, 13, metal);
  rect(-39, 231, 78, 8, 2, '#31203292');
  shadow(35, 40, '#1b0926a8', 15);
  rect(
    -51,
    254,
    101,
    278,
    43,
    lin(-47, 0, 47, 0, '#fa5a10', '#ff9636', '#ff711b', '#f44a04', '#bd2901', '#ff7122')
  );
  shadow();
  rect(-46, 254, 92, 34, 10, lin(-46, 0, 46, 0, '#b42b00', '#ff8e3d', '#ff762c', '#cc2900', '#7d1c04'));
  rect(-36, 307, 9, 166, 5, '#fff5dc5a');
  rect(-39, 254, 78, 7, 3, '#ffcb8075');
  pop();
  shadow(30, 40, '#1a081eb0', 11);
  disk(7, 12, r + 18, null, '#a63411', 38);
  shadow();
  disk(5, 9, r + 21, null, lin(-150, -150, 170, 170, '#ffa646', '#fe6a15', '#802008', '#df420b'), 37);
  c.save();
  disk(0, 0, r);
  c.clip();
  const f = (r * s) / 1.31;
  c.drawImage(can, x - f, y - f, 2 * f, 2 * f, -r, -r, r * 2, r * 2);
  disk(0, 0, r, rad(0, 0, r, '#e2faff00', '#f2ebff08', '#ecdfff10', '#b0b6ff27', '#321a4c5b'));
  c.rotate(-0.45 + 0.13 * sin((t * 2 * pi) / duration));
  c.beginPath();
  c.arc(0, 0, r - 0.5, 3.23, 5.54);
  c.bezierCurveTo(100, -85, -132, -123, -177, 10);
  c.fillStyle = '#fffaff65';
  c.fill();
  c.beginPath();
  c.arc(0, 0, r - 14, 0.26, 1.1);
  paint(null, '#fff9eaac', 6);
  pop();
  const gold = stops(c.createConicGradient(-2.25 + 0.33 * sin((t * 2 * pi) / duration), 0, 0), [
    '#ffb972',
    '#ff5b10',
    '#ffc961',
    '#ff8a22',
    '#ff4d09',
    '#ffc270',
    '#ff6c10',
    '#ff4719',
    '#ffb972',
  ]);
  disk(0, 0, r + 16, null, gold, 37);
  disk(0, 0, r + 35, null, lin(-120, -174, 100, 198, '#fff1c4', '#ffba75', '#f95b01', '#d74921'), 3);
  disk(0, 0, r + 9, null, rad(0, 0, 204, '#ffb22400', '#ff6f0e09', '#e9310f3f'), 19);
  disk(
    0,
    0,
    r - 1,
    null,
    stops(c.createConicGradient(0.33 * sin((t * 2 * pi) / duration), 0, 0), [
      '#8b5229',
      '#fff7c8',
      '#fff',
      '#614968',
      '#fff',
      '#a0715c',
      '#5e2d2d',
      '#eee',
      '#8b5229',
    ]),
    9
  );
  c.beginPath();
  c.arc(0, 0, r + 28, 3.72, 4.59);
  paint(null, '#fff8da86', 5);
  pop();
}
// Один и тот же запрос, цвет и знак мастерской связывают все пять сцен.
const query = 'угловые кухни на заказ';
const peach = '#ffac72';
const scenes = [
  [0, 'Покупатель вводит', 'запрос в поиске'],
  [4.55, 'Сайт мастерской', `на ${initialRank}-м месте`],
  [6.32, 'С помощью SEO выводим', 'сайт на первое место'],
  [10.05, 'Покупатель открывает', 'сайт мастерской'],
  [14.9, 'Оставляет заявку', 'на расчёт стоимости'],
  [20.45, 'Мастерская получает', 'заявку из поиска'],
];

// Исходная позиция и подъём в выдаче — две подписи одного этапа.
const cuts = [0, scenes[1][0], scenes[3][0], scenes[4][0], scenes[5][0], duration];
const captions = scenes.concat([[duration - 0.28, ...scenes[0].slice(1)]]);

function caption(t) {
  const reset = ease(t, duration - 0.75, duration - 0.05);
  txt('Пример', 65, 80, 32, '#f4e6f5', 560);
  for (let i = 0; i < 5; i++) {
    const x = 224 + i * 138;
    const part = cl((t - cuts[i]) / (cuts[i + 1] - cuts[i])) * (1 - reset);
    rect(x, 63, 122, 7, 4, '#ffffff46');
    if (part > 0.03) rect(x, 63, 122 * part, 7, 4, peach);
  }
  captions.forEach(([start, a, b], i) => {
    const incoming = i === 0 ? 1 : ease(t, start - 0.07, start + 0.2);
    const outgoing =
      i + 1 === captions.length ? 0 : ease(t, captions[i + 1][0] - 0.27, captions[i + 1][0] - 0.035);
    if (incoming === outgoing) return;
    layer(62, 160 + (1 - incoming) * 36 - outgoing * 30, 0, 1, incoming * (1 - outgoing));
    txt(a, 0, 0, 61, white, 600);
    txt(b, 0, 66, 61, peach, 600);
    pop();
  });
}

function search(t) {
  const loading = ease(t, 4.06, 4.84);
  const entered = cl((t - 0.6) / 2.55);
  const n = Math.round(entered * query.length);
  const y = 452 - 14 * loading;
  layer(480, y, 0, 1 - 0.035 * loading);
  shadow(13, 23, '#120a2f65');
  rect(-387, -57, 774, 114, 57, white);
  shadow();
  txt(query.slice(0, n), -344, 14, 46, ink, 535);
  const length = c.measureText(query.slice(0, n)).width;
  if (t < 3.42 && (n > 0 || cos(t * 11) > 0)) rect(-339 + length, -29, 4, 53, 2, orange);
  if (!n) txt('Поиск', -325, 15, 44, '#807388', 470);
  layer(329, 0, 0, 1 - 0.12 * press(t, 4.06));
  disk(0, 0, 45, lin(-28, -37, 20, 34, '#ff8823', '#f4550e', '#d83f00'));
  disk(-5, -5, 16, null, white, 6);
  path('M7 7L23 23', white, 6);
  pop();
  pop();
  const leave = ease(t, 3.12, 4.31);
  if (leave < 1) {
    // Чертёж служит иллюстрацией запроса. Реальные строки выдачи появляются после клика.
    layer(480, 772 + 45 * leave, 0, 1, 1 - leave);
    const line = '#c3addb';
    path(
      'M-301 155V-142H305V155M-301 -7H305M-301 150H305M-301 36H305M-200 -141V-7M-100 -141V-7M1 -141V-7M100 -141V-7M200 -141V-7M-155 36V149M1 36V149M155 36V149',
      line,
      3
    );
    path(
      'M-155 77H1M-155 114H1M140 32V-17Q140 -43 169 -43Q195 -43 195 -17M118 33H229M-260 33V16H-199V33M-250 13H-210M-278 -29H-260M-184 -29H-166M-79 -29H-61M20 -29H38M122 -29H140M219 -29H237',
      peach,
      5
    );
    pop();
    magnifier(
      311 + 161 * ease(t, 0, 3.8) + 458 * leave,
      725 + 20 * cos(t * 1.4) + 84 * leave,
      0.78,
      1 - leave,
      t
    );
  }
  const move = ease(t, 3.04, 3.83);
  clickRing(t, 4.06, 798, 456);
  if (t < 4.49)
    pointer(641 + 167 * move, 645 - 181 * move, move - ease(t, 4.15, 4.49), 0.83 - 0.13 * press(t, 4.06));
}

// Результаты прокручиваются за выделенным сайтом. В кадре остаются
// только его соседи, а метки показывают реальные позиции в списке.
const otherSites = [
  'Кухни от производителя',
  'Дизайн кухни',
  'Проекты кухонь',
  'Мебель на заказ',
  'Кухни по размерам',
  'Каталог кухонь',
];

function competitor(t, site, position, y, moving) {
  const delay = 0.18 * (site - (initialRank - 2));
  const appear = ease(t, 4.29 + delay, 4.74 + delay);
  if (!appear || y < 424 || y > 1185) return;
  const depth = ease(t, 5, 5.66);
  const fade = 1 - 0.19 * depth - 0.43 * moving;
  layer(480, y + 31 * (1 - appear), 0, 1 - 0.045 * depth, appear * fade);
  shadow(8, 12, '#15092260');
  rect(-366, -83, 732, 166, 24, '#eae4f0');
  shadow();
  txt('№ ' + position, -328, -20, 35, plum, 620);
  rect(-211, -45, 130 + (site % 3) * 37, 20, 10, '#c3b8cb');
  txt(otherSites[(site - 1) % otherSites.length], -330, 46, 40, '#594865', 560);
  c.save();
  rect(203, -54, 130, 108, 14);
  c.clip();
  c.globalAlpha *= 0.75;
  c.drawImage(img, 46 + (site % 4) * 138, 59 + (site % 3) * 74, 338, 280, 203, -54, 130, 108);
  pop();
  pop();
}

function workshop(t, rank, slot, moving) {
  const appear = ease(t, 4.65, 5.14);
  if (!appear) return;
  const focus = ease(t, 4.88, 5.44);
  const landing = sin(pi * cl((t - 8.8) / 0.46));
  const size = 0.96 + 0.04 * appear + 0.045 * focus + 0.03 * moving + 0.017 * landing;
  layer(480 - 10 * moving, 606 + 186 * slot + 30 * (1 - appear), -0.025 * moving, size, appear);
  shadow(8 + 20 * focus, 12 + 30 * focus, '#15092277');
  rect(-366, -83, 732, 166, 24, '#fffdf9');
  shadow();
  rect(-366, -83, 732, 166, 24, null, 'rgba(255,108,32,' + focus + ')', 7);
  emblem(-304, -25, 0.91);
  txt('Мастерская кухонь', -264, -12, 32, '#554560');
  photo(192, -43, 143, 105, 14);
  txt('Угловые кухни на заказ', -329, 49, 42, ink, 640);
  layer(151, -76 + 11 * (1 - focus), 0, 1 + 0.038 * landing, focus);
  rect(-188, -32, 376, 64, 32, '#c93a04');
  txt('Сайт клиента  ·  № ' + rank, 0, 12, 34, 'white', 640, true);
  pop();
  pop();
}

function results(t) {
  search(t);
  if (t < 4.29) return;
  // Два подъёма с остановкой на 6-м месте. Строка меняет и номер, и положение в окне.
  const middle = ease(t, 6.38, 7.4);
  const top = ease(t, 7.89, 8.92);
  const rank = initialRank - (initialRank - 6) * middle - 5 * top;
  const slot = 2 - middle - top;
  const moving = sin(pi * middle) + sin(pi * top);
  const first = rank - slot;
  c.save();
  rect(78, 503, 804, 568, 26);
  c.clip();
  for (let site = 1; site < initialRank; site++) {
    const offset = ease(site, rank - 1, rank);
    const y = 606 + 186 * (site + offset - first);
    competitor(t, site, site + Math.round(offset), y, moving);
  }
  pop();
  workshop(t, Math.round(rank), slot, moving);
  const hover = ease(t, 9.16, 10.11);
  clickRing(t, 10.52, 564, 653);
  if (t >= 9.16)
    pointer(
      755 - 191 * hover,
      879 - 222 * hover,
      hover - ease(t, 10.49, 10.98),
      0.92 - 0.14 * press(t, 10.52)
    );
}

function button(y, title, down) {
  layer(480, y, 0, 1 - 0.035 * down);
  shadow(7, 15, '#8b290a40');
  rect(-345, -55, 690, 110, 21, lin(-164, -54, 14, 56, '#f96715', '#d94505', '#c33600'));
  shadow();
  txt(title, -302, 15, 46, '#fff', 590);
  path('M243 0h49m-22 -22 22 22-22 22', white, 5);
  pop();
}
function form(t, v) {
  const phone = '+7 (•••) •••-••-••';
  layer(0, 50 * (1 - v), 0, 1, v);
  txt('Заявка на расчёт', 133, 552, 62, ink, 650);
  txt('Тип кухни', 136, 627, 35, '#71647a', 460);
  rect(135, 651, 690, 87, 16, '#f2edf2');
  txt('Угловая', 166, 709, 40, ink, 530);
  path('M757 688l14 14 14 -14', ink, 4);
  txt('Ваш телефон', 136, 810, 35, '#71647a', 460);
  rect(135, 834, 690, 92, 16, '#fff', t > 16.24 && t < 18.94 ? orange : '#cbbfd3', 3);
  const count = Math.round(2 + cl((t - 16.4) / 2.07) * (phone.length - 2));
  txt(phone.slice(0, count), 166, 894, 43, ink, 520);
  const w = c.measureText(phone.slice(0, count)).width;
  if (t > 16.24 && t < 18.94) rect(172 + w, 858, 3, 46, 1, orange);
  button(1014, 'Отправить заявку', press(t, 19.74));
  pop();
}
function shop(t) {
  const f = ease(t, 15.12, 15.83);
  emblem(164, 417, 1.12);
  txt('Мастерская кухонь', 216, 431, 42, ink, 640);
  path('M766 403h52m-52 16h52m-52 16h52', ink, 4);
  if (f < 1) {
    layer(0, -40 * f, 0, 1, 1 - f);
    photo(134, 483, 692, 300, 22);
    txt('Угловые кухни на заказ', 133, 889, 58, ink, 640);
    button(1014, 'Получить расчёт', press(t, 14.95));
    pop();
  }
  form(t, f);
  const q = ease(t, 13.15, 14.55);
  const u = ease(t, 18.72, 19.41);
  const vis = q - ease(t, 15.1, 15.5) + u - ease(t, 19.92, 20.26);
  clickRing(t, 14.95, 655, 1029);
  clickRing(t, 19.74, 655, 1029);
  if (vis > 0)
    pointer(
      802 - 147 * (q + u) + 147 * ease(t, 15.53, 16.53),
      806 + 223 * (q + u) - 223 * ease(t, 15.53, 16.53),
      vis,
      0.81 - 0.11 * (press(t, 14.95) + press(t, 19.74))
    );
}
function receipt(t) {
  const tick = ease(t, 20.44, 20.94);
  layer(480, 517, 0, 0.83 + 0.17 * tick);
  disk(0, 0, 78, '#e1f0e4');
  c.setLineDash([125 * tick, 188]);
  path('M-39 0l27 27 51-56', '#24613f', 12);
  pop();
  txt('Заявка отправлена', 480, 681, 58, ink, 640, true);
  rect(133, 746, 694, 268, 24, '#f5eff6');
  txt('Источник', 171, 816, 35, '#6e5d78', 480);
  txt('Поиск', 630, 818, 40, '#bd3e0d', 620);
  rect(171, 849, 607, 2, 1, '#dbd3de');
  txt('Запрос', 171, 904, 35, '#6e5d78', 480);
  txt(query, 171, 961, 41, ink, 580);
}

function browser(t) {
  const page = ease(t, 10.68, 11.39);
  const received = ease(t, 19.99, 20.56);
  const bg = lin(40, 270, 850, 1125, '#4a345f', '#251633', '#3c264e');
  shadow(40, 60, '#10072585', 11);
  rect(76, 307, 822, 815, 46, '#896e9a');
  shadow();
  rect(69, 300, 822, 814, 46, bg, '#c6afd8', 3);
  c.save();
  rect(70, 301, 820, 812, 46);
  c.clip();
  if (page) {
    layer(0, 0, 0, 1, page);
    rect(70, 301, 820, 812, 46, '#fffbf8');
    pop();
  }
  rect(70, 301, 820, 61, [45, 45, 0, 0], '#665075');
  chrome(114, 332, 736);
  pop();
  if (page < 1) {
    layer(480, 615, 0, 1 + page * 0.12, 1 - page);
    c.translate(-480, -615);
    results(t);
    pop();
  }
  if (page > 0 && received < 1) {
    layer(0, 29 * (1 - page) - 22 * received, 0, 1, page * (1 - received));
    shop(t);
    pop();
  }
  if (received > 0) {
    layer(0, 32 * (1 - received), 0, 1, received);
    receipt(t);
    pop();
  }
}

function draw(t, type) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  back();
  caption(t);
  const reset = ease(t, duration - 0.56, duration);
  if (reset < 1) {
    layer(0, -45 * reset, 0, 1, 1 - reset);
    browser(t);
    pop();
  }
  if (reset > 0) {
    layer(0, 40 * (1 - reset), 0, 1, reset);
    browser(0);
    pop();
  }
  return can.toDataURL(type, type === 'image/webp' ? 0.94 : 0.968);
}
