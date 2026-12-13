/* «Чей результат?» использует весь каталог независимо от фильтра и страницы. */
(() => {
  'use strict';

  const dialog = document.getElementById('case-quiz');
  if (!dialog?.showModal) return;

  const trigger = document.querySelector('.quiz-trigger');
  const round = dialog.querySelector('.quiz-round');
  const question = dialog.querySelector('.quiz-question');
  const options = dialog.querySelector('.quiz-options');
  const option = dialog.querySelector('template').content.firstElementChild;
  const status = dialog.querySelector('[role="status"]');
  const next = dialog.querySelector('.quiz-controls button');
  const finish = dialog.querySelector('.quiz-finish');

  // Одинаковые показатели с одинаковыми подписями не должны конкурировать в вопросе.
  const projects = new Map();
  for (const card of document.querySelectorAll('#cases-list .work')) {
    const result = card.querySelector('.case-result strong').textContent;
    const caption = card.querySelector('.case-result span').textContent;
    projects.set(result + ' ' + caption, {
      result, caption,
      title: card.querySelector('h2').textContent,
      cover: card.querySelector('.project-cover')
    });
  }
  if (projects.size < 3) return;

  const pool = [...projects.values()];
  let questions, index, score;

  function draw(items, count) {
    const deck = [...items];
    const selected = [];
    while (selected.length < count && deck.length) {
      selected.push(deck.splice(Math.floor(Math.random() * deck.length), 1)[0]);
    }
    return selected;
  }

  function answer(choice, correct) {
    for (const button of options.children) button.disabled = true;
    correct.classList.add('is-correct');
    if (choice === correct) {
      score++;
      status.textContent = 'Верно!';
    } else {
      choice.classList.add('is-missed');
      status.textContent = 'Верный ответ — ' + questions[index].title;
    }
    next.disabled = false;
    next.focus();
  }

  function showQuestion() {
    const project = questions[index];
    const others = draw(pool.filter(item => item !== project), 2);
    status.textContent = 'Вопрос ' + (index + 1) + ' из ' + questions.length;
    question.querySelector('strong').textContent = project.result;
    question.querySelector('.quiz-caption').textContent = project.caption;
    next.disabled = true;
    next.textContent = index === questions.length - 1 ? 'Итоги' : 'Дальше';
    options.replaceChildren();

    let correct;
    for (const item of draw([project, ...others], 3)) {
      const button = option.cloneNode(true);
      if (item === project) correct = button;
      // Копируем только статичную часть обложки, включая постер видео.
      const cover = document.createElement('span');
      cover.className = [...item.cover.classList].filter(name => name.startsWith('project-cover')).join(' ');
      const poster = item.cover.querySelector('img').cloneNode();
      poster.loading = 'eager';
      cover.append(poster);
      button.prepend(cover);
      button.querySelector('.quiz-name').textContent = item.title;
      button.addEventListener('click', () => answer(button, correct));
      options.append(button);
    }
    dialog.scrollTop = 0;
    if (dialog.open) question.focus({preventScroll: true});
  }

  function start() {
    questions = draw(pool, 6);
    index = 0;
    score = 0;
    finish.hidden = true;
    round.hidden = false;
    showQuestion();
    if (!dialog.open) dialog.showModal();
  }

  function showScore() {
    round.hidden = true;
    finish.hidden = false;
    const total = finish.querySelector('p');
    total.textContent = 'Угадано ' + score + ' из ' + questions.length;
    const cast = document.querySelector('.footer-critters__poster');
    if (cast && !finish.querySelector('img')) finish.append(cast.cloneNode());
    status.textContent = score === questions.length ? 'Без промахов!' : '';
    next.textContent = 'Сыграть ещё';
    total.focus();
  }

  next.addEventListener('click', () => {
    if (!finish.hidden) start();
    else if (++index < questions.length) showQuestion();
    else showScore();
  });

  trigger.addEventListener('click', start);
  dialog.querySelector('.quiz-close').addEventListener('click', () => dialog.close());
  trigger.hidden = false;

  // Подсказываем, пока счётчик виден и посетитель ещё не открыл игру.
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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
