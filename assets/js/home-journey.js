/* Один показ при входе. Клавиши запускают выбранный фрагмент отдельно. */
(() => {
  'use strict';
  const figure = document.querySelector('#system .system-example');
  if (!figure || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const find = selector => figure.querySelector(selector);
  const keys = [...figure.querySelectorAll('input[name="journey"]')];
  const form = find('#journey-form-view');
  const cost = find('#journey-cost-view');
  const control = find('.journey-playback');
  const controlLabel = control.querySelector('span');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const labels = {
    playing: ['Пауза', 'Пауза в показе пути клиента'],
    paused: ['Продолжить', 'Продолжить показ пути клиента'],
    finished: ['Сначала', 'Показать путь клиента сначала'],
  };

  // Время в миллисекундах. Подчёркивание клавиши охватывает все её кадры.
  const chapters = [
    [{ name: 'search', duration: 4400, draw: search }],
    [{ name: 'landing', duration: 2200, draw: landing },
     { name: 'form', duration: 2550, draw: application },
     { name: 'sent', duration: 1250, draw: confirmation }],
    [{ name: 'path', duration: 3100, draw: report },
     { name: 'cost', duration: 4000, draw: calculation }],
  ];
  const animations = [];
  let visible = false;
  let single = false;

  function animate(selector, frames, delay, duration, easing = 'cubic-bezier(.18,.7,.25,1)') {
    const target = typeof selector === 'string' ? find(selector) : selector;
    const animation = target.animate(frames, { delay, duration, easing, fill: 'both' });
    animations.push(animation);
    return animation;
  }

  function appear(selector, delay, duration = 260) {
    animate(selector, [
      { transform: 'translateY(1.6cqw)', opacity: 0 }, { transform: 'none', opacity: 1 },
    ], delay, duration);
  }

  function type(selector, delay, duration) {
    const length = find(selector).textContent.length;
    return animate(selector, { clipPath: ['inset(0 100% 0 0)', 'inset(0)'] },
      delay, duration, 'steps(' + length + ')');
  }

  function point(selector, from, delay, duration) {
    animate('.journey-cursor', [
      { transform: from, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 },
    ], delay, duration, 'ease-in-out');
    const click = delay + duration + 240;
    animate('.journey-cursor', { scale: [1, .78, 1] }, click, 220);
    animate('.journey-click', { opacity: [0, 1, 0] }, click, 330);
    animate(selector, { scale: [1, .96, 1] }, click, 240);
  }

  function search() {
    type('.journey-query span', 60, 1050);
    appear('.journey-ad', 1070);
    appear('.journey-organic', 1210);
    appear('.journey-organic:last-child', 1350);
    point('.journey-ad', 'translate(14cqw, 19cqw)', 2040, 1310);
    animate('.journey-ad', { backgroundColor: ['#45254c', '#602e46'] }, 3180, 230);
  }

  function landing() {
    animate('.journey-page', { transform: ['scale(.86)', 'none'] }, 0, 330);
    appear('.journey-reply', 380);
    point('.journey-landing .journey-action', 'translate(16cqw, -16cqw)', 250, 1190);
  }

  function application() {
    animate('.journey-form', { clipPath: ['inset(63% 20% 14% 8% round 1cqw)', 'inset(0)'] }, 0, 250);
    type('.journey-field span', 300, 340);
    type('.journey-field + .journey-field span', 710, 760);
    point('.journey-form .journey-action', 'translate(9cqw, -13cqw)', 1250, 580);
  }

  function confirmation() {
    animate('.journey-letter', { scale: [.45, 1] }, 0, 360);
    appear('.journey-sent strong', 110);
  }

  function report() {
    // Координаты первого ключа совпадают с положением конверта после отправки.
    const start = 'translate(35.1cqw, -20cqw) scale(3.6)';
    animate('.journey-letter', { transform: [start, 'translate(10cqw, -18cqw) scale(2)', 'none'] },
      0, 700, 'ease-in-out');
    appear('.journey-report strong', 300);
    figure.querySelectorAll('.journey-report div').forEach((row, index) => {
      appear(row, 540 + index * 230);
    });
  }

  function calculation() {
    figure.setAttribute('data-calculating', '');
    appear('.journey-cost strong', 0);
    appear('.journey-equation div:first-child', 160);
    type('[data-spend]', 240, 520);
    appear('.journey-equation > span', 640);
    appear('.journey-equation div:last-child', 740);
    appear('[data-leads]', 900);
    appear('.journey-price', 1270);
    type('[data-price]', 1450, 520).onfinish = () => figure.removeAttribute('data-calculating');
  }

  function clear() {
    for (const animation of animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations.length = 0;
    figure.removeAttribute('data-calculating');
    delete figure.dataset.frame;
  }

  function playback(state) {
    if (figure.dataset.playback === state) return;
    const [label, description] = labels[state];
    figure.dataset.playback = state;
    controlLabel.textContent = label;
    control.setAttribute('aria-label', description);
    control.title = description;
    control.hidden = false;
  }

  function show(chapter, index = 0) {
    clear();
    const frames = chapters[chapter];
    const frame = frames[index];
    keys[chapter].checked = true;
    form.checked = frame.name === 'form' || frame.name === 'sent';
    cost.checked = frame.name === 'cost';
    figure.dataset.frame = frame.name;
    playback('playing');
    const sum = (n, item) => n + item.duration;
    const length = frames.reduce(sum, 0);
    const start = frames.slice(0, index).reduce(sum, 0);
    const clock = animate('input[name="journey"]:checked + label i', {
      transform: [start, start + frame.duration].map(t => 'scaleX(' + t / length + ')')
    }, 0, frame.duration, 'linear');
    clock.onfinish = () => {
      if (index + 1 < frames.length) show(chapter, index + 1);
      else if (!single && chapter + 1 < chapters.length) show(chapter + 1);
      else playback('finished');
    };
    frame.draw();
    syncAnimations();
  }

  function syncAnimations() {
    const running = visible && !document.hidden && figure.dataset.playback === 'playing';
    for (const animation of animations) {
      if (running && animation.playState === 'paused') animation.play();
      if (!running && animation.playState === 'running') animation.pause();
    }
  }

  function sync() {
    if (!motion.matches) {
      clear();
      delete figure.dataset.playback;
      control.hidden = true;
      return;
    }
    if (visible && !document.hidden && !figure.dataset.playback) {
      single = false;
      show(keys.findIndex(key => key.checked));
    } else {
      syncAnimations();
    }
  }

  keys.forEach((key, index) => key.addEventListener('click', () => {
    if (!motion.matches) {
      form.checked = cost.checked = false;
      return;
    }
    single = true;
    show(index);
  }));
  for (const view of [form, cost]) view.addEventListener('change', clear);

  control.addEventListener('click', () => {
    if (figure.dataset.playback === 'finished') {
      single = false;
      show(0);
    } else {
      playback(figure.dataset.playback === 'playing' ? 'paused' : 'playing');
      syncAnimations();
    }
  });

  // При входе по якорю браузер может прислать два положения за один кадр.
  new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting && entry.intersectionRatio >= .35;
    sync();
  }, {threshold: .35}).observe(find('.journey-monitor'));
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
})();
