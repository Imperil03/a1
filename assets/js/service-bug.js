/* Пасхалки разработки. Автоматически показываем только короткую подсказку на печати. */
(() => {
  'use strict';
  const template = document.getElementById('service-bug');
  if (!template) return;
  const head = document.querySelector('[data-service-inspect]');
  const seal = document.querySelector('[data-warranty-bug]');
  const hero = head?.closest('.service-opening');
  const card = seal?.closest('.delivery-warranty');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let playing = null;
  let muted = false;

  function bug(helmet) {
    const sprite = template.content.firstElementChild.cloneNode(true);
    sprite.classList.toggle('has-helmet', helmet);
    return sprite;
  }

  // Один постоянный жук за печатью, без интервала и без опроса позиции при прокрутке.
  const hint = seal && bug(false);
  if (seal) seal.prepend(hint);
  function sync() {
    if (playing && (document.hidden || !visible.has(playing.area))) finish();
    seal?.classList.toggle('can-peek', visible.has(seal) && !document.hidden && !muted && playing?.area !== seal);
  }
  function finish() {
    if (!playing) return;
    clearTimeout(playing.timeout);
    for (const animation of playing.animations) animation.cancel();
    for (const node of playing.nodes) node.remove();
    hero?.classList.remove('is-inspecting');
    playing = null;
  }

  function add(parent, node) {
    node.setAttribute('aria-hidden', 'true');
    playing.nodes.push(node);
    parent.append(node);
    return node;
  }
  function draw(parent, name) {
    const node = document.createElement('span');
    node.className = name;
    return add(parent, node);
  }
  function animate(node, frames, duration, delay = 0, easing = 'linear') {
    playing.animations.push(node.animate(frames, {duration, delay, easing, fill:'both'}));
  }

  // Опорные точки: доля времени, x, y, наклон, высота прыжка, масштаб.
  // Между точками считаем дугу один раз. Воспроизведение меняет только transform.
  function travel(node, poses, duration, delay = 0, steps = false) {
    let j = 1;
    const frames = Array.from({length:121}, (_, i) => {
      const t = i / 120;
      while (j < poses.length - 1 && t > poses[j][0]) j++;
      const [from, x1, y1, a1, , s1 = 1] = poses[j - 1];
      const [to, x2, y2, a2, arc = 0, s2 = 1] = poses[j];
      const p = (t - from) / (to - from);
      const ease = p * p * (3 - 2 * p);
      const x = x1 + (x2 - x1) * ease;
      const y = y1 + (y2 - y1) * p - 4 * arc * p * (1 - p);
      const bob = steps ? Math.abs(Math.sin(15 * Math.PI * t)) * 2 : 0;
      const angle = a1 + (a2 - a1) * ease;
      const scale = s1 + (s2 - s1) * ease;
      return {transform: `translate3d(${x}px,${y-bob}px,0) rotate(${angle}deg) scale(${scale})`};
    });
    animate(node, frames, duration, delay);
  }
  function run(sprite, poses, duration, delay) {
    const {width, height} = sprite.getBoundingClientRect();
    travel(sprite, poses.map(([t,x,y,a,arc]) => [t,x-width/2,y-height,a,arc]), duration, delay, true);
  }
  function sparks(parent, x, y, radius, delay) {
    const colors = ['#ff7d30','#ffcc4d','#48c9e7','#84e3ac'];
    for (let i = 0; i < 10; i++) {
      const particle = draw(parent, 'bug-spark');
      const angle = Math.PI * (.08 + .84 * i / 9);
      const distance = radius * (.53 + (i * 7 % 11) / 22);
      Object.assign(particle.style, {
        left: x + 'px', top: y + 'px', width: (4 + i*5%6) + 'px', background: colors[i%4]
      });
      const frames = Array.from({length:20}, (_, k) => {
        const t = k / 19;
        const dx = Math.cos(angle) * distance * t;
        const dy = distance * (1.38*t*t - 1.85*t*Math.sin(angle));
        return {transform: `translate(${dx}px,${dy}px) rotate(${t*280}deg)`, opacity: t ? Math.min(1,(1-t)*2.3) : 0};
      });
      animate(particle, frames, 495 + i%3 * 57, delay);
    }
  }

  function inspect(helmet) {
    const layout = hero.querySelector('.hero-layout');
    const slot = head.parentElement;
    const origin = layout.getBoundingClientRect();
    const targets = ['.hero-title h1','.hero-description','.service-action','.service-reel video']
      .map(selector => layout.querySelector(selector)).filter(Boolean)
      .map(node => [node.localName, node.getBoundingClientRect()]);
    hero.classList.add('is-inspecting');
    targets.forEach(([tag, box], i) => {
      const frame = draw(layout, 'code-frame');
      const gap = tag === 'video' ? 0 : 4;
      frame.dataset.node = tag;
      Object.assign(frame.style, {
        left: box.left-origin.left-gap+'px', top: box.top-origin.top-gap+'px',
        width: box.width+2*gap+'px', height: box.height+2*gap+'px'
      });
      if (playing.motion) animate(frame, [
        {opacity:0}, {opacity:1, offset:.08}, {opacity:1, offset:.92}, {opacity:0}
      ], 3030 - i*90, 130 + i*90);
    });
    const sprite = add(slot, bug(helmet));
    if (!playing.motion) {
      sprite.style.left = '30%';
      sprite.style.transform = 'translateY(-100%)';
      return;
    }
    animate(head, [
      {translate:'0 0', rotate:'0deg'}, {translate:'0 17%', rotate:'5deg',offset:.26},
      {translate:'0 -8%', rotate:'-6deg',offset:.52}, {translate:'0 2%', rotate:'3deg',offset:.79},
      {translate:'0 0',rotate:'0deg'}
    ], 580, 0, 'ease-in-out');
    animate(head, [
      {rotate:'0deg'}, {rotate:'-14deg',offset:.35}, {rotate:'-14deg',offset:.82}, {rotate:'0deg'}
    ], 1900, 630, 'ease-in-out');
    const w = slot.clientWidth, h = sprite.clientHeight, x = w*.30;
    run(sprite, [
      [0,w*.64,h+6,-6], [.15,w*.64-22,0,-12,h*.72], [.33,x,0,7],
      [.42,x,0,-6], [.46,x+3,0,6], [.52,x-2,0,-5], [.61,x+18,0,11,6],
      [.8,w*.11,0,-7], [.97,w*.16,h+18,147,h*1.52], [1,w*.16,h+20,153]
    ], 2380, 275);
    sparks(slot, w*.16, -1, Math.min(38,w*.11), 2520);
  }

  function catchBug(helmet, start) {
    const box = card.getBoundingClientRect();
    const face = seal.getBoundingClientRect();
    const size = face.width;
    const cx = face.left - box.left + size/2, cy = face.top - box.top + size/2;
    // Под узкой карточкой и над ней есть текст, оставляем погоню у верхней кромки.
    const compact = matchMedia('(max-width:960px)').matches;
    const x = box.width * (compact ? (helmet ? .49 : .60) : (helmet ? .31 : .45));
    const edge = compact ? 15 : -2;
    const mark = draw(card, 'bug-check');
    mark.innerHTML = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 5 5L20 6"/></svg>';
    mark.style.left = x + 'px';
    mark.style.top = edge + 'px';
    if (!playing.motion) return;

    const sprite = add(card, bug(helmet));
    // Нажали на выбежавшего жука — продолжаем с его фактической позиции.
    const sx = start.left - box.left + start.width/2;
    const sy = start.top - box.top + start.height;
    const stop = box.width * (compact ? .68 : .58);
    run(sprite, [
      [0,sx,sy,12], [.16,cx-size*.36,edge,-6,24], [.31,stop,edge,5],
      [.40,stop,edge,0], [.5,stop+8,edge,8,6], [.70,x,edge,-4], [.79,x,edge,4],
      [.90,x,edge,-4,8], [1,x,edge,0]
    ],1690,95);
    animate(sprite,[{opacity:1},{opacity:0}],35,1745);
    const lift = compact ? 12 : Math.min(size*.76,108);
    const hit = compact ? Math.min(.76,64/size) : .77;
    const dx = x-cx, dy = (compact ? 6 : -Math.min(26,size*.1))-cy;
    travel(seal.querySelector('img'), [
      [0,0,0,8], [.06,0,4,0,0,.97], [.15,6,-size*.54,21,size*.14],
      [.31,0,0,7,size*.06], [.38,0,0,-7,0,.95],
      [.53,dx,dy-lift*.25,-18,lift*.78,hit], [.60,dx,dy,1,0,hit],
      [.64,dx,dy-6,5,4,hit], [.68,dx,dy,1,0,hit], [.79,dx,dy,2,0,hit],
      [.95,0,0,11,lift*.94], [.98,0,-3,6,6], [1,0,0,8]
    ],2910);
    sparks(card, x, edge, compact ? 38 : Math.min(110,size*.74), 1745);
    animate(mark, [
      {opacity:0,transform:'scale(.4)'}, {opacity:1,transform:'scale(1.16) rotate(-10deg)',offset:.19},
      {opacity:1,transform:'scale(1)',offset:.33}, {opacity:1,transform:'scale(1)',offset:.72},
      {opacity:0,transform:'scale(.86) translateY(-12px)'}
    ],1240,2110);
  }

  function enable(button, area, effect) {
    if (!button) return;
    let helmet = false;
    if (watch) watch.observe(area);
    else visible.add(area);
    button.disabled = false;
    button.addEventListener('click', () => {
      if (playing?.area === area) return;
      finish();
      const start = area === seal ? hint.getBoundingClientRect() : null;
      playing = {area, motion:!reduced.matches && !!button.animate, animations:[], nodes:[]};
      seal?.classList.remove('can-peek');
      playing.timeout = setTimeout(() => { finish(); sync(); }, 3500);
      effect(helmet, start);
      helmet = !helmet;
    });
  }

  const watch = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      const seen = entry.isIntersecting && (entry.target !== seal || entry.intersectionRatio >= .5);
      if (seen) visible.add(entry.target);
      else {
        visible.delete(entry.target);
        if (entry.target === seal) muted = false;
      }
    }
    sync();
  }, {threshold:[0,.5], rootMargin:'-64px 0px 0px'});
  enable(head, hero, inspect);
  enable(seal, seal, catchBug);
  sync();
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (visible.has(seal)) muted = true;
    finish();
    sync();
  });
  window.addEventListener('pagehide', () => { finish(); seal?.classList.remove('can-peek'); });
  window.addEventListener('pageshow', sync);
  reduced.addEventListener('change', () => { finish(); sync(); });
  let width = innerWidth;
  window.addEventListener('resize', () => {
    if (innerWidth === width) return;
    width = innerWidth;
    finish();
    sync();
  }, {passive:true});
})();
