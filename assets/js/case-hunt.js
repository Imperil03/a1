/* «Найди меня». Координаты привязаны к предметам на переднем плане обложек. */
(() => {
  'use strict';

  const game = document.getElementById('case-hunt');
  if (!game?.show) return;

  const trigger = document.querySelector('.hunt-trigger');
  const board = game.querySelector('.hunt-board');
  const message = game.querySelector('#hunt-message');
  const score = game.querySelector('.hunt-score');
  const hint = game.querySelector('.hunt-hint');
  const replay = game.querySelector('.hunt-replay');
  const title = game.querySelector('#hunt-title');
  const tidy = game.querySelector('.hunt-tidy');
  const contact = game.querySelector('.hunt-contact');
  const face = trigger.querySelector('.hunt-face');
  game.querySelector('.hunt-buddy').prepend(face.cloneNode(true));
  const remark = document.createElement('span');
  remark.className = 'hunt-remark';
  remark.setAttribute('aria-hidden', 'true');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reactions = ['Упс!', 'Почти!', 'Улизнул!'];
  const goal = reactions.length;

  // x и y в процентах от слоя с предметом, у постера — от всей фотографии.
  const spots = {
    kozha: [
      [24, 100, 'top', 'Присмотрись к нижнему краю обложки «Кожи».'],
      [0, 75, 'right', 'Я выглядываю слева под логотипом «Кожи».']
    ],
    svarsib: [
      [23, 28, 'top', 'Я на балке станка, левее лазера.'],
      [76.5, 20, 'right', 'Загляни за станок справа.']
    ],
    apparelboats: [
      [58, 39, 'top', 'Ищи меня за бортом катера.'],
      [15, 25, 'left', 'Смотри слева от кабины катера.']
    ],
    nadja: [
      [19.7, 14, 'left', 'Выглядываю из-за монитора аппарата УЗИ.'],
      [70, 39.5, 'top', 'Загляни за кушетку в кабинете врача.']
    ],
    algoritmika: [
      [10.7, 43, 'left', 'Я слева от экрана ноутбука.'],
      [65, 30, 'right', 'Ищи меня справа от экрана с ракетой.']
    ],
    koreamarket: [
      [5.5, 43, 'left', 'Я прячусь за тормозным диском.'],
      [55, 14, 'top', 'Проверь крышу автомобиля.']
    ]
  };

  const scenes = [...document.querySelectorAll('#cases-list .work')]
    .filter(card => Object.hasOwn(spots, card.id))
    .map(card => {
      const cover = card.querySelector('.project-cover');
      const scene = document.createElement('div');
      scene.className = 'hunt-scene';
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', card.querySelector('h2').textContent);
      button.addEventListener('click', event => search(event, scene));
      scene.append(button);
      return {id: card.id, home: cover.parentElement, cover, scene};
    });
  if (scenes.length < goal) return;

  let rounds = [];
  let attempt, timer, returnY, contactReadyAt;

  function pick(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function hideout({id, cover, scene}) {
    const [x, y, side, clue] = pick(spots[id]);
    const player = document.createElement('span');
    player.className = 'hunt-plane';
    player.dataset.side = side;
    player.style.setProperty('--x', x + '%');
    player.style.setProperty('--y', y + '%');
    player.append(face.cloneNode(true));
    return {cover, scene, player, clue};
  }

  function showRound() {
    const {cover, player} = rounds[attempt];
    board.dataset.round = attempt + 1;
    score.textContent = (attempt + 1) + ' из ' + goal;
    cover.prepend(player);
    message.textContent = [
      'Я прячусь на обложках. Попробуй меня поймать!',
      'Я уже на другой обложке. Где я теперь?',
      'Последняя попытка! Смотри внимательно.'
    ][attempt];
  }

  function reset() {
    clearTimeout(timer);
    timer = null;
    remark.remove();
    for (const {player} of rounds) player.remove();
    for (const {scene} of scenes) scene.getAnimations?.().forEach(animation => animation.cancel());
    delete game.dataset.stage;
    game.setAttribute('aria-labelledby', 'hunt-title');
    game.setAttribute('aria-describedby', 'hunt-message');
    board.inert = false;
    hint.hidden = false;
    replay.hidden = true;
  }

  function play() {
    reset();
    const pool = [...scenes];
    rounds = [];
    // Первое укрытие всегда за предметом. В одной партии обложки не повторяются.
    while (rounds.length < goal) {
      const target = pick(rounds.length ? pool : pool.filter(item => item.id !== 'kozha'));
      rounds.push(hideout(target));
      pool.splice(pool.indexOf(target), 1);
    }
    attempt = 0;
    showRound();
  }

  function search(event, scene) {
    if (timer || attempt === goal) return;
    const {scene: target, player} = rounds[attempt];
    if (scene !== target) {
      message.textContent = 'Здесь меня нет. Попробуй другую обложку!';
      return;
    }

    // Для касания оставляем запас вокруг глаз. С клавиатуры выбирают обложку.
    const rect = player.querySelector('svg').getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    if (event.detail && Math.hypot(event.clientX - x, event.clientY - y) > Math.max(26, rect.width * .72)) {
      message.textContent = 'Теплее! Нажми прямо на меня.';
      return;
    }

    // Персонаж уходит за тот край, из-за которого выглядывал. До клика он неподвижен.
    player.classList.remove('is-hinted');
    player.classList.add('is-escaping');
    const box = scene.getBoundingClientRect();
    remark.style.setProperty('--at-x', (x - box.left) / box.width * 100 + '%');
    remark.style.setProperty('--at-y', (y - box.top) / box.height * 100 + '%');
    remark.textContent = reactions[attempt];
    scene.append(remark);
    message.textContent = ['Ускользнул в последний момент!', 'Опять спрятался!', 'А если бы я был кнопкой?'][attempt];
    timer = setTimeout(() => {
      timer = null;
      player.remove();
      remark.remove();
      attempt++;
      if (attempt === goal) finish();
      else showRound();
    }, attempt === goal - 1 ? 1350 : 900);
  }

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
    hint.hidden = true;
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

  hint.addEventListener('click', () => {
    if (timer || attempt === goal) return;
    const {player, clue} = rounds[attempt];
    message.textContent = clue;
    player.classList.add('is-hinted');
  });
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
