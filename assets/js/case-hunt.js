/* «Поймай кнопку». Только игровая кнопка меняет место, ссылка на Telegram неподвижна. */
(() => {
  'use strict';

  const game = document.getElementById('case-hunt');
  if (!game?.show) return;

  const trigger = document.querySelector('.hunt-trigger');
  const board = game.querySelector('.hunt-board');
  const message = game.querySelector('#hunt-message');
  const score = game.querySelector('.hunt-score');
  const replay = game.querySelector('.hunt-replay');
  const title = game.querySelector('#hunt-title');
  const tidy = game.querySelector('.hunt-tidy');
  const contact = game.querySelector('.hunt-contact');
  const face = trigger.querySelector('.hunt-face');
  game.querySelector('.hunt-buddy').prepend(face.cloneNode(true));
  const runner = game.querySelector('.hunt-runner');
  const trace = game.querySelector('.hunt-trace');
  runner.prepend(face.cloneNode(true));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const prompts = [
    'Вы на месте клиента. Попробуйте нажать «Оставить заявку».',
    'Кнопка сбежала на другую обложку. Попробуйте ещё раз.',
    'И снова ускользнула! Последняя попытка.'
  ];
  const scenes = [...document.querySelectorAll('#cases-list .work')].slice(0, 6).map(card => {
    const cover = card.querySelector('.project-cover');
    const scene = document.createElement('div');
    scene.className = 'hunt-scene';
    return {home: cover.parentElement, cover, scene};
  });
  if (scenes.length < prompts.length) return;

  const visited = [];
  let timer, flight, touchId, pointer, returnY, contactReadyAt;

  // Одна и та же кнопка остаётся в фокусе и при переходе с трёх колонок на две.
  function place(element, index) {
    const cell = cols => (Math.floor(index / cols) + 1) + ' / ' + (index % cols + 1) + ' / span 1 / span 1';
    element.style.setProperty('--wide-cell', cell(3));
    element.style.setProperty('--narrow-cell', cell(2));
  }

  function showRound() {
    const index = visited.length - 1;
    score.textContent = (index + 1) + ' из ' + prompts.length;
    message.textContent = prompts[index];
    place(runner, visited[index]);
  }

  function stopFlight() {
    clearTimeout(timer);
    timer = null;
    touchId = null;
    flight?.cancel();
    flight = null;
    trace.hidden = true;
    runner.classList.remove('is-away');
  }

  function reset() {
    stopFlight();
    visited.length = 0;
    pointer = null;
    for (const {scene} of scenes) scene.getAnimations?.().forEach(animation => animation.cancel());
    delete game.dataset.stage;
    game.setAttribute('aria-labelledby', 'hunt-title');
    game.setAttribute('aria-describedby', 'hunt-message');
    board.inert = false;
    replay.hidden = true;
  }

  function play() {
    reset();
    visited.push(Math.floor(Math.random() * scenes.length));
    showRound();
  }

  // Для побега берём одну из двух самых дальних свободных обложек.
  function destination() {
    const from = scenes[visited.at(-1)].scene.getBoundingClientRect();
    const choices = scenes.map(({scene}, index) => {
      const box = scene.getBoundingClientRect();
      return {index, distance: Math.hypot(box.x - from.x, box.y - from.y)};
    }).filter(item => !visited.includes(item.index));
    choices.sort((a, b) => b.distance - a.distance);
    return choices[Math.floor(Math.random() * Math.min(2, choices.length))].index;
  }

  function flee(event) {
    if (timer || !game.open || game.dataset.stage) return;
    const from = runner.getBoundingClientRect();
    const last = visited.length === prompts.length;
    const next = last ? null : destination();
    touchId = event.pointerType === 'touch' ? event.pointerId : null;
    place(trace, visited.at(-1));
    trace.hidden = false;
    if (last) {
      runner.classList.add('is-away');
      message.textContent = 'Стали бы вы искать кнопку в четвёртый раз?';
    } else {
      place(runner, next);
    }

    // На третьем подходе кнопка ныряет в центр поля, где затем появится герой.
    if (!reduced.matches && runner.animate) {
      const to = last ? board.getBoundingClientRect() : runner.getBoundingClientRect();
      const dx = from.x + from.width / 2 - to.x - to.width / 2;
      const dy = from.y + from.height / 2 - to.y - to.height / 2;
      const arc = Math.min(60, Math.hypot(dx, dy) * .17);
      const offset = last ? 0 : 1;
      const move = progress => 'translate(' + ((offset - progress) * dx) + 'px, ' +
        ((offset - progress) * dy - (progress === .5 ? arc : 0)) + 'px)';
      flight = runner.animate([
        {transform: move(0), opacity: 1},
        {transform: move(.5) + ' rotate(' + (dx > 0 ? -8 : 8) + 'deg)', opacity: 1},
        {transform: move(1) + (last ? ' scale(.18)' : ''), opacity: last ? 0 : 1}
      ], {duration: last ? 510 : 460, easing: 'cubic-bezier(.16, .64, .28, 1)'});
    }

    timer = setTimeout(() => {
      stopFlight();
      if (last) finish();
      else {
        visited.push(next);
        showRound();
      }
    }, last ? 1350 : 500);
  }

  // Мышь ещё на пути к кнопке. Движение от цели и прокрутку не засчитываем.
  board.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || event.buttons || game.dataset.stage) return;
    const prev = pointer;
    pointer = {x: event.clientX, y: event.clientY};
    if (timer) return;
    const box = runner.getBoundingClientRect();
    const gap = point => Math.hypot(
      Math.max(box.left - point.x, point.x - box.right, 0),
      Math.max(box.top - box.height * .6 - point.y, point.y - box.bottom, 0)
    );
    const distance = gap(pointer);
    if (distance < Math.min(46, box.height * .8) && (!prev || distance < gap(prev))) flee(event);
  });
  board.addEventListener('pointerleave', () => { pointer = null; });

  // На сенсорном экране уходим при первом контакте, до отпускания пальца.
  runner.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) flee(event);
  });
  runner.addEventListener('pointercancel', event => {
    if (event.pointerId !== touchId) return;
    stopFlight();
    showRound();
  });
  runner.addEventListener('keydown', event => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
  runner.addEventListener('click', event => {
    if (!event.detail) flee(event); // Enter, пробел или вспомогательные технологии.
  });

  function setStage(stage) {
    const heading = game.querySelector('#hunt-' + stage);
    game.dataset.stage = stage;
    game.setAttribute('aria-labelledby', heading.id);
    game.setAttribute('aria-describedby', heading.nextElementSibling.id);
    heading.focus({preventScroll: true});
    const rect = game.getBoundingClientRect();
    if (rect.top < 0 || heading.getBoundingClientRect().top > innerHeight) {
      game.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  function finish() {
    const animate = !reduced.matches && Element.prototype.animate;
    const before = animate && scenes.map(({scene}) => scene.getBoundingClientRect());
    board.inert = true;
    replay.hidden = false;
    setStage('question');
    if (!animate) return;

    // У тех же обложек меняются колонки и размер. Начинаем переход с прежних мест.
    const after = scenes.map(({scene}) => scene.getBoundingClientRect());
    scenes.forEach(({scene}, i) => {
      const from = before[i], to = after[i];
      scene.animate([
        {transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) ' +
          'scale(' + from.width / to.width + ',' + from.height / to.height + ')'},
        {transform: 'none'}
      ], {duration: 580, easing: 'cubic-bezier(.22, .7, .18, 1)'});
    });
  }

  tidy.addEventListener('click', () => {
    contactReadyAt = performance.now() + 450;
    setStage('ready');
  });
  contact.addEventListener('click', event => {
    // Не открываем мессенджер вторым случайным касанием. Клавиатура доступна сразу.
    if (event.detail && performance.now() < contactReadyAt) event.preventDefault();
  });

  function start() {
    returnY = window.scrollY;
    // На поле временно переносим сами обложки. Ссылки, фильтр и пагинация остаются в каталоге.
    for (const {scene, cover} of scenes) {
      scene.prepend(cover);
      board.append(scene);
    }
    play();
    game.show();
    if (game.getBoundingClientRect().bottom > innerHeight - 20) {
      game.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  function exit() {
    if (!game.open) return;
    reset();
    for (const {home, cover} of scenes) home.prepend(cover);
    game.close();
    trigger.focus({preventScroll: true});
    window.scrollTo({top: returnY, behavior: 'instant'});
  }

  replay.addEventListener('click', () => {
    play();
    title.focus({preventScroll: true});
  });
  game.querySelector('.hunt-close').addEventListener('click', exit);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented) exit();
  });
  window.addEventListener('popstate', exit);
  window.addEventListener('pagehide', exit);
  trigger.addEventListener('click', start);
  trigger.hidden = false;

  // Подсказываем, пока счётчик виден и посетитель ещё не открыл игру.
  if (!('IntersectionObserver' in window)) return;
  let inView = false;
  let hintTimer;

  function peek() {
    const showing = trigger.classList.toggle('is-peeking');
    hintTimer = setTimeout(peek, showing ? 1000 : 2000);
  }

  function syncHint() {
    clearTimeout(hintTimer);
    trigger.classList.remove('is-peeking');
    if (inView && !document.hidden && !reduced.matches) hintTimer = setTimeout(peek, 2000);
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .75;
    syncHint();
  }, {threshold: .75});
  observer.observe(trigger);
  // При смене фильтра сначала даём прочитать новое число.
  const counts = new MutationObserver(syncHint);
  counts.observe(document.querySelector('[data-case-count]'), {childList: true});
  document.addEventListener('visibilitychange', syncHint);
  reduced.addEventListener('change', syncHint);
  trigger.addEventListener('click', () => {
    observer.disconnect();
    counts.disconnect();
    document.removeEventListener('visibilitychange', syncHint);
    reduced.removeEventListener('change', syncHint);
    inView = false;
    syncHint();
  }, {once: true});
})();
