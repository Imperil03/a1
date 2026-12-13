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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const goal = 3;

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
  let found, timer, returnY;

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
    player.append(trigger.querySelector('svg').cloneNode(true));
    return {cover, scene, player, clue};
  }

  function hide() {
    if (found) rounds[found - 1].player.remove();
    const {cover, player} = rounds[found];
    board.dataset.round = found + 1;
    cover.prepend(player);
    message.textContent = [
      'Я прячусь на обложках. Поймай меня три раза!',
      'Попался! А теперь где я?',
      'Остался один раз. Смотри внимательно!'
    ][found];
    timer = null;
  }

  function play() {
    const pool = [...scenes];
    for (const {player} of rounds) player.remove();
    board.inert = false;
    rounds = [];
    // Первое укрытие всегда за предметом. В одной партии обложки не повторяются.
    while (rounds.length < goal) {
      const target = pick(rounds.length ? pool : pool.filter(item => item.id !== 'kozha'));
      rounds.push(hideout(target));
      pool.splice(pool.indexOf(target), 1);
    }
    found = 0;
    score.textContent = '0 из ' + goal;
    hint.hidden = false;
    replay.hidden = true;
    hide();
  }

  function search(event, scene) {
    if (timer || found === goal) return;
    const {scene: target, player} = rounds[found];
    if (scene !== target) {
      message.textContent = 'Здесь меня нет. Попробуй другую обложку!';
      return;
    }

    // Для касания оставляем запас вокруг глаз. С клавиатуры выбирают обложку.
    if (event.detail) {
      const rect = player.querySelector('svg').getBoundingClientRect();
      const radius = Math.max(26, rect.width * .72);
      if (Math.hypot(event.clientX - rect.left - rect.width / 2,
                     event.clientY - rect.top - rect.height / 2) > radius) {
        message.textContent = 'Теплее! Нажми прямо на меня.';
        return;
      }
    }

    player.classList.add('is-found');
    found++;
    score.textContent = found + ' из ' + goal;
    if (found === goal) {
      // В финале вспоминаем все три тайника этой партии.
      for (const previous of rounds.slice(0, -1)) {
        previous.player.className = 'hunt-plane is-remembered';
        previous.cover.prepend(previous.player);
      }
      board.inert = true;
      message.textContent = 'Вот все три моих тайника. Сыграем ещё?';
      hint.hidden = true;
      replay.hidden = false;
      if (!event.detail) replay.focus({preventScroll: true});
    } else {
      message.textContent = 'Нашли! Прячусь снова…';
      timer = setTimeout(hide, reduced.matches ? 400 : 740);
    }
  }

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
    clearTimeout(timer);
    for (const {player} of rounds) player.remove();
    for (const {home, cover} of scenes) home.prepend(cover);
    game.close();
    trigger.focus({preventScroll: true});
    window.scrollTo({top: returnY, behavior: 'instant'});
  }

  hint.addEventListener('click', () => {
    if (timer) return;
    const {player, clue} = rounds[found];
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
