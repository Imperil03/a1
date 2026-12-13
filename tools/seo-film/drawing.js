// Сцена для покадрового рендера. На сайт попадают только готовое видео и постер.
const can = document.querySelector('canvas'),
  c = can.getContext('2d', { alpha: false });
const img = document.querySelector('img');
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const rect = (x, y, w, h, r, b, s, l = 1) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(b, s, l);
};
const disk = (x, y, r, b, s, l) => {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * pi);
  paint(b, s, l);
};
function paint(b, s, l) {
  if (b) {
    c.fillStyle = b;
    c.fill();
  }
  if (s) {
    c.strokeStyle = s;
    c.lineWidth = l;
    c.stroke();
  }
}
function path(d, col, w = 4, fill = null) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (col) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke(p);
  }
}
function stops(g, colors) {
  colors.forEach((t, i) => {
    g.addColorStop(i / (colors.length - 1), t);
  });
  return g;
}
const lin = (x, y, X, Y, ...colors) => stops(c.createLinearGradient(x, y, X, Y), colors);
const rad = (x, y, r, ...colors) => stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
const shadow = (y = 0, blur = 0, b = '#19062175', x = 0) => {
  c.shadowOffsetY = y;
  c.shadowBlur = blur;
  c.shadowOffsetX = x;
  c.shadowColor = b;
};
function txt(str, x, y, size, col, weight = 550, center = false) {
  c.font = weight + ' ' + size + 'px Onest';
  c.textAlign = center ? 'center' : 'left';
  c.fillStyle = col;
  c.letterSpacing = -0.029 * size + 'px';
  c.fillText(str, x, y);
}
function layer(x, y, rot = 0, s = 1, a = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(s, s);
  c.globalAlpha *= a;
}
const pop = () => c.restore(),
  cl = (u) => Math.min(1, Math.max(0, u));
const ease = (t, a, b) => {
  const p = cl((t - a) / (b - a));
  return p * p * p * (10 - 15 * p + 6 * p * p);
};
const ink = '#2b1739',
  orange = '#f45a0c',
  white = '#fffaf5';
function photo(x, y, w, h, r) {
  layer(x + w / 2, y + h / 2);
  rect(-w / 2, -h / 2, w, h, r);
  c.clip();
  const z = Math.max(w / img.width, h / img.height);
  c.scale(z, z);
  c.drawImage(img, -img.width / 2, -img.height / 2);
  pop();
}
function chrome(x, y, w) {
  ['#ff794f', '#ffbc75', '#ae9ac6'].forEach((b, i) => disk(x + i * 30, y, 8, b));
  rect(x + w - 66, y - 12, 36, 24, 5, null, '#bcb3c9', 3);
  rect(x + w - 54, y - 11, 2, 22, 1, '#bcb3c9');
}
function pointer(x, y, k, s) {
  layer(x, y, -0.24, s, k);
  shadow(10, 16, '#29143475');
  path('M0 0L96 70 54 78 80 130 52 143 26 89 0 117Z', '#fff', 7, ink);
  shadow();
  pop();
}

function emblem(x, y, scale = 1) {
  layer(x, y, 0, scale);
  rect(-26, -26, 52, 52, 15, lin(-20, -25, 20, 20, '#ffa448', '#f65a0b', '#c93400'));
  path('M-15 -2L0 -15 15 -2V13H-15ZM-4 13V2H4V13', white, 4);
  pop();
}

function clickRing(t, at, x, y) {
  const v = cl((t - at) / 0.43);
  if (v === 0 || v === 1) return;
  disk(x, y, 12 + 63 * v, null, 'rgba(252,135,47,' + (1 - v) + ')', 8 * (1 - v));
}

function press(t, at) {
  return sin(pi * cl((t - at + 0.13) / 0.27));
}
