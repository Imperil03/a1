/* Передача четырёх задач с листа в макет. Без JS сразу виден готовый сайт. */
(() => {
  'use strict';

  const scene = document.querySelector('[data-delivery-demo]');
  if (!scene || !('IntersectionObserver' in window)) return;

  const tasks = [...scene.querySelectorAll('.demo-tasks li')];
  const blocks = [...scene.querySelectorAll('.demo-unit')];
  if (!tasks.length || tasks.length !== blocks.length) return;

  const paper = scene.querySelector('.demo-note');
  const preview = scene.querySelector('.demo-browser');
  const path = scene.querySelector('.demo-wire path');
  const dot = scene.querySelector('.demo-wire circle');
  const wire = path.parentNode;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stepTime = 1850;
  const holdTime = 5200;
  let visible = false;
  let running = false;
  let step = 0;
  let timer = 0;
  let frame = 0;
  let length = 0;

  function connect() {
    length = 0;
    if (!running || step >= tasks.length || !wire.clientWidth) return;
    const sceneBox = scene.getBoundingClientRect();
    const from = tasks[step].getBoundingClientRect();
    const to = blocks[step].getBoundingClientRect();
    const x = paper.getBoundingClientRect().right - sceneBox.left - 1;
    const y = from.top + from.height / 2 - sceneBox.top;
    const endX = to.left - sceneBox.left + 2;
    const endY = to.top + to.height / 2 - sceneBox.top;
    const bend = (endX - x) * .48;
    path.setAttribute('d', `M${x} ${y}C${x + bend} ${y} ${endX - bend} ${endY} ${endX} ${endY}`);
    length = path.getTotalLength();
  }

  function ease(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function send() {
    const task = tasks[step];
    const block = blocks[step];
    task.classList.add('is-current');
    scene.classList.add('is-connecting');
    connect();
    const start = performance.now();
    let applied = false;
    function draw(time) {
      const phase = (time - start) / stepTime;
      if (phase < .7 && length) {
        const part = ease((phase - .02) / .45);
        const point = path.getPointAtLength(length * part);
        wire.style.opacity = ease(phase / .1) * (1 - ease((phase - .47) / .2));
        path.style.strokeDashoffset = 1 - part;
        dot.setAttribute('cx', point.x);
        dot.setAttribute('cy', point.y);
      }
      if (!applied && phase >= .49) {
        applied = true;
        task.classList.remove('is-current');
        task.classList.add('is-done');
        block.classList.add('is-done', 'is-current');
      }
      if (phase < .7) {
        if (length) {
          frame = requestAnimationFrame(draw);
        } else {
          // На телефоне линия скрыта. Достаточно двух моментов смены состояния задачи.
          const next = applied ? .7 : .49;
          timer = setTimeout(() => draw(performance.now()), Math.ceil((next - phase) * stepTime));
        }
        return;
      }
      wire.style.opacity = 0;
      scene.classList.remove('is-connecting');
      timer = setTimeout(() => {
        block.classList.remove('is-current');
        step++;
        if (step < tasks.length) send();
        else timer = setTimeout(begin, holdTime);
      }, Math.max(0, (1 - phase) * stepTime));
    }
    if (length) frame = requestAnimationFrame(draw);
    else draw(start);
  }

  function reset() {
    step = 0;
    for (const el of [...tasks, ...blocks]) el.classList.remove('is-current', 'is-done');
  }

  function begin() {
    reset();
    timer = setTimeout(send, 830);
  }

  function sync() {
    scene.classList.toggle('is-animated', !reduced.matches);
    const play = visible && !document.hidden && !reduced.matches;
    if (play === running) return;
    running = play;
    scene.classList.toggle('is-running', play);
    if (play) {
      begin();
    } else {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      scene.classList.remove('is-connecting');
      wire.style.opacity = 0;
      reset();
    }
  }

  // На телефоне список идёт выше макета. Запускаем показ, когда видны
  // 85% самого макета. На низком экране учитываем доступную высоту окна.
  let observer;
  let startRatio;
  function watchPreview() {
    const ratio = Math.min(.85, .8 * window.innerHeight / Math.max(1, preview.offsetHeight));
    if (startRatio === ratio) return;
    startRatio = ratio;
    observer?.disconnect();
    observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting && (visible || entry.intersectionRatio >= startRatio);
      sync();
    }, {threshold: [0, startRatio]});
    observer.observe(preview);
  }

  sync();
  watchPreview();
  if ('ResizeObserver' in window) new ResizeObserver(() => {
    watchPreview();
    connect();
  }).observe(preview);
  window.addEventListener('resize', watchPreview, {passive: true});
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
