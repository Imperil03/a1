// У каждого этапа своя последовательность. Ручное и автоматическое управление
// вызывают одни и те же переходы, без имитации кликов, ввода или прокрутки.
(() => {
  'use strict';
  const story = document.querySelector('[data-stage-story].is-ready');
  if (!story || !CSS.supports('container-type: inline-size')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = !!Element.prototype.animate;
  const motion = () => canAnimate && !reduced.matches && !document.hidden;

  // Координаты в системе SVG не меняются при ресайзе. Вычисляем их при первом показе пути.
  const pathsCache = new WeakMap();
  function samplePath(path, intervals) {
    const cached = pathsCache.get(path);
    if (cached?.length === intervals + 1) return cached;
    const length = path.getTotalLength();
    const points = Array.from({length: intervals + 1}, (_, i) => path.getPointAtLength(length * i / intervals));
    pathsCache.set(path, points);
    return points;
  }

  function showOne(items, index) {
    for (let i = 0; i < items.length; i++) items[i].hidden = i !== index;
  }

  function update(scene, message, action) {
    showOne(scene.querySelector('[role="status"]').children, message);
    const button = scene.querySelector('.scene-act');
    button.hidden = action < 0;
    showOne(button.querySelectorAll('span'), action);
  }

  function questions(scene) {
    const intro = scene.querySelector('.study-brief');
    const findings = scene.querySelector('.study-findings');
    const rows = findings.querySelectorAll('li');
    let page = 0;
    function show(i) {
      page = i;
      intro.hidden = i > 0;
      findings.hidden = i === 0;
      rows.forEach(row => {
        showOne(row.querySelectorAll('b'), i - 1);
        showOne(row.querySelectorAll('span'), i - 1);
      });
      update(scene, i, i);
    }
    scene.querySelector('button').addEventListener('click', () => show((page + 1) % 3));
    return {reset: () => show(0), steps: [[3500, () => show(1)], [5300, () => show(2)]]};
  }

  function route(scene) {
    const cursor = scene.querySelector('.scene-pointer');
    const paths = scene.querySelectorAll('.route-lines path');
    const places = scene.querySelectorAll('.route-place');
    let direct = false;
    let moves = [];
    function stop() {
      moves.forEach(move => move.cancel());
      moves = [];
    }
    function trace() {
      stop();
      const path = paths[direct ? 1 : 0];
      if (!motion()) return;
      // Проценты сохраняют траекторию при увеличении в середине движения.
      const duration = direct ? 650 : 1870;
      const keys = samplePath(path, 64).map(({x, y}, i) => ({
        left: x + '%', top: y + '%', offset: i / 64 * .92
      }));
      keys.push({offset: 1});
      moves.push(cursor.animate(keys, {duration, easing:'ease-in-out'}));
      moves.push(path.animate([{strokeDasharray:'0 1200'}, {strokeDasharray:'1200 0'}],
        {duration:duration * .92, easing:'ease-in-out'}));
      places.forEach((node, i) => {
        if (direct && i !== 3) return;
        moves.push(node.animate([{backgroundColor:i === 3 ? '#853310' : '#ffc08f', offset:0}],
          {delay: direct ? 380 : [370,770,1050,1460][i], duration:370, easing:'ease-out'}));
      });
    }
    function show(short) {
      direct = short;
      scene.classList.toggle('direct', direct);
      update(scene, +direct, +direct);
      trace();
    }
    scene.querySelector('button').addEventListener('click', () => show(!direct));
    return {start:trace, stop, reset() {
      scene.classList.remove('direct');
      direct = false;
      update(scene, 0, 0);
    }, steps: [[3850, () => show(true)]]};
  }

  function editor(scene) {
    const draft = scene.querySelector('.copy-draft');
    const facts = scene.querySelector('.copy-facts');
    const cliche = scene.querySelector('.copy-cliche');
    const action = scene.querySelector('.scene-act');
    const undo = scene.querySelector('.copy-undo');
    let returns = 0;
    let timer;
    function settle() {
      if (timer) {
        timer.onfinish = null;
        timer.cancel();
        timer = null;
      }
      if (scene.classList.contains('editing')) {
        scene.classList.remove('editing');
        draft.hidden = true;
        facts.hidden = false;
        undo.disabled = false;
        update(scene, 1, 1);
      }
      cliche.hidden = true;
      cliche.classList.remove('is-stamped');
    }
    function edit(event) {
      if (!draft.hidden) {
        if (scene.classList.contains('editing')) return settle();
        scene.classList.add('editing');
        if (motion()) {
          timer = draft.animate([], 510);
          timer.onfinish = settle;
        } else settle();
      } else {
        // Редактор снова вычёркивает штамп, если его пытаются вернуть.
        settle();
        update(scene, 2, 1);
        const stamped = cliche.dataset.stamp && ++returns % 3 === 0;
        cliche.classList.toggle('is-stamped', !!stamped);
        cliche.hidden = false;
        if (stamped && event?.isTrusted) document.dispatchEvent(new Event('a1:stamp'));
        if (motion()) {
          timer = cliche.animate([], stamped ? 2350 : 1650);
          timer.onfinish = settle;
        }
      }
    }
    function reset() {
      settle();
      returns = 0;
      facts.hidden = true;
      draft.hidden = false;
      undo.disabled = true;
      update(scene, 0, 0);
    }
    action.addEventListener('click', edit);
    undo.addEventListener('click', () => {
      const keyboard = undo.matches(':focus-visible');
      reset();
      if (keyboard) action.focus({preventScroll:true});
    });
    return {reset, stop:settle, steps: [[3600, edit]]};
  }

  function phone(scene) {
    const field = scene.querySelector('.phone-field');
    const action = scene.querySelector('.scene-act');
    const submit = scene.querySelector('.phone-submit');
    let page = 0;
    function show(i) {
      page = i;
      scene.classList.toggle('typing', page > 0);
      scene.classList.toggle('fixed', page === 2);
      field.disabled = page > 0;
      showOne(field.children, page ? 1 : 0);
      submit.inert = page !== 2;
      update(scene, page, page - 1);
    }
    show(0);
    field.addEventListener('click', () => {
      const keyboard = field.matches(':focus-visible');
      show(1);
      if (keyboard) action.focus({preventScroll:true});
    });
    action.addEventListener('click', () => {
      const keyboard = action.matches(':focus-visible');
      show(page === 1 ? 2 : 0);
      if (keyboard) (page ? submit : field).focus({preventScroll:true});
    });
    return {reset: () => show(0), steps: [[2550, () => show(1)], [3300, () => show(2)]]};
  }

  function crawler(scene) {
    const modes = scene.querySelectorAll('.scan-modes button');
    const action = scene.querySelector('.scene-act');
    let allowed = false;
    function show(robot) {
      scene.classList.toggle('scanning', robot);
      scene.classList.toggle('allowed', allowed);
      modes[0].setAttribute('aria-pressed', !robot);
      modes[1].setAttribute('aria-pressed', robot);
      update(scene, robot ? (allowed ? 2 : 1) : (allowed ? 3 : 0), allowed ? 1 : robot ? 0 : -1);
    }
    modes.forEach((button, i) => button.addEventListener('click', () => show(i === 1)));
    action.addEventListener('click', () => {
      const keyboard = action.matches(':focus-visible');
      allowed = !allowed;
      show(allowed);
      if (keyboard && !allowed) modes[0].focus({preventScroll:true});
    });
    return {reset() { allowed = false; show(false); }, steps: [
      [2700, () => show(true)],
      [3900, () => { allowed = true; show(true); }]
    ]};
  }

  // Пример обмена данными. Сначала приходит заявка, затем система учёта
  // подтверждает резерв. При втором прогоне ответ возвращается на сайт.
  function lead(scene) {
    const one = selector => scene.querySelector(selector);
    const flow = one('.proof-flow');
    const send = one('.proof-send');
    const next = one('.proof-next');
    const form = one('.proof-form');
    const receipt = one('.proof-thanks');
    const rows = [...scene.querySelectorAll('.proof-row')];
    const diagram = one('.proof-paths');
    const paths = [...diagram.querySelectorAll('path')];
    const badges = rows.map(row => {
      const icon = row.querySelector('.proof-icon');
      icon.insertAdjacentHTML('beforeend', '<svg class="stamp" aria-hidden="true" viewBox="0 0 24 24"><path/></svg>');
      return icon.querySelector('.stamp path');
    });
    let run = 0;
    let step = 0;

    function clear() {
      run++;
      for (const el of [...rows, ...paths]) el.classList.remove('hit', 'lost');
      flow.querySelectorAll('.proof-packet').forEach(packet => packet.remove());
    }
    function reset() {
      clear();
      step = 0;
      form.hidden = false;
      receipt.hidden = true;
      update(scene, 0, -1);
    }
    function receive(i, failed) {
      const state = failed ? 'lost' : 'hit';
      rows[i].classList.add(state);
      paths[i].classList.add(state);
      badges[i].setAttribute('d', failed ? 'M7 7l10 10M17 7 7 17' : 'M6 12l4 4 8-8');
    }
    // Конверты следуют по геометрии соединительных линий в текущем размере схемы.
    function deliver(points, delay, back = false) {
      const packet = document.createElement('span');
      packet.className = back ? 'proof-packet returning' : 'proof-packet';
      flow.append(packet);
      const move = packet.animate(back ? [...points].reverse() : points,
        {duration: 490, delay, easing:'cubic-bezier(.38,0,.27,1)'});
      return move.finished.catch(() => {}).finally(() => packet.remove());
    }
    async function test(connected) {
      const trigger = connected ? next : send;
      const keyboard = trigger.matches(':focus-visible');
      clear();
      const current = run;
      step = connected ? 2 : 1;
      rows[2].querySelector('b + span').textContent = connected ? 'В резерве' : 'Резерва нет';
      form.hidden = true;
      receipt.hidden = false;
      receipt.querySelector('strong').textContent = 'Спасибо!';
      receipt.querySelector('span').textContent = 'Заявка принята';
      update(scene, connected ? 4 : 3, -1);
      if (motion()) {
        // Конверты и SVG занимают одну колонку. Размеры пути меняются вместе с ней.
        const tracks = paths.map(path => samplePath(path, 20).map(({x, y}) => ({
          opacity: 1, left: x + '%', top: y / 3 + '%'
        })));
        const requests = tracks.map(async (track, i) => {
          await deliver(track, 90 + i * 235);
          if (run === current) receive(i, !connected && i === 2);
        });
        if (connected) requests.push(deliver(tracks[2], 1110, true));
        await Promise.all(requests);
      } else {
        rows.forEach((_, i) => receive(i, !connected && i === 2));
      }
      if (run !== current) return;
      if (connected) {
        receipt.querySelector('strong').textContent = 'Готово!';
        receipt.querySelector('span').textContent = 'Бронь подтверждена';
      }
      update(scene, step, step - 1);
      // В статичном режиме фокус ещё может оставаться на только что скрытой кнопке.
      if (keyboard && (document.activeElement === trigger || document.activeElement === document.body)) {
        next.focus({preventScroll:true});
      }
    }

    send.addEventListener('click', () => test(false));
    next.addEventListener('click', () => {
      if (step === 1) test(true);
      else {
        const keyboard = next.matches(':focus-visible');
        reset();
        if (keyboard) send.focus({preventScroll:true});
      }
    });
    reset();
    function stop() {
      for (const packet of flow.querySelectorAll('.proof-packet')) {
        for (const move of packet.getAnimations()) move.finish();
      }
    }
    return {reset, stop, steps: [[2450, () => test(false)], [5300, () => test(true)]]};
  }

  const controls = {
    play: ['Продолжить показ', 'M8 5v14l11-7Z'],
    pause: ['Приостановить показ', 'M8 5v14M16 5v14'],
    replay: ['Показать сначала', 'M4 4v6h6M4 10a8.5 8.5 0 1 1 .8 6']
  };

  // Линия времени служит и таймером. При потере видимости останавливаем
  // её и уже запущенные движения в кадре, не начиная показ заново при возврате.
  function player(scene, example) {
    const host = scene.parentElement;
    const live = scene.querySelector('[role="status"]');
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'scene-toggle';
    control.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
    const progress = document.createElement('span');
    progress.className = 'scene-progress';
    progress.setAttribute('aria-hidden', 'true');
    host.append(control, progress);
    const frames = [...example.steps, [2250, null]];
    const duration = frames.reduce((total, [ms]) => total + ms, 0);
    const icon = control.querySelector('path');
    let state, timer, started = false, visible = false, held = [];
    function setState(value) {
      state = value;
      const [label, path] = controls[value];
      control.setAttribute('aria-label', label);
      control.title = label;
      icon.setAttribute('d', path);
      live.setAttribute('aria-live', value === 'pause' ? 'off' : 'polite');
      progress.hidden = value === 'replay';
    }
    function frame(index, elapsed) {
      const [ms, advance] = frames[index];
      const scale = time => 'scaleX(' + time / duration + ')';
      timer = progress.animate([{transform:scale(elapsed)}, {transform:scale(elapsed + ms)}],
        {duration:ms, fill:'both'});
      timer.onfinish = () => {
        if (!advance) return stop();
        timer.cancel();
        advance();
        frame(index + 1, elapsed + ms);
        if (!visible || state !== 'pause') hold();
      };
    }
    function hold() {
      timer?.pause();
      for (const animation of scene.getAnimations({subtree:true})) {
        if (animation.playState === 'running') {
          animation.pause();
          held.push(animation);
        }
      }
    }
    function resume() {
      for (const animation of held) {
        if (animation.playState === 'paused') animation.play();
      }
      held = [];
      timer?.play();
    }
    function stop() {
      if (timer) {
        timer.onfinish = null;
        timer.cancel();
        timer = null;
      }
      resume();
      scene.classList.remove('presenting');
      setState('replay');
    }
    function start() {
      started = true;
      scene.classList.add('presenting');
      setState('pause');
      example.start?.();
      frame(0, 0);
    }
    function sync(inView) {
      const automatic = !reduced.matches && canAnimate && 'IntersectionObserver' in window;
      if (!automatic) {
        if (!control.hidden) {
          control.hidden = true;
          stop();
          example.stop?.();
        }
        return;
      }
      if (control.hidden) control.hidden = false;
      if (visible === inView) return;
      visible = inView;
      if (!visible) {
        if (timer) hold();
        else example.stop?.();
      } else if (!started && state === 'pause') start();
      else if (state === 'pause') resume();
    }

    control.addEventListener('click', () => {
      if (state === 'replay') {
        example.reset();
        start();
      } else if (state === 'pause') {
        hold();
        setState('play');
      } else {
        setState('pause');
        resume();
      }
    });
    // При ручном просмотре сценарий больше не меняет кадр за читателя.
    function takeOver(event) {
      if (state !== 'replay' && event.target.closest('button, a')) stop();
    }
    scene.addEventListener('pointerdown', takeOver, {passive:true});
    scene.addEventListener('click', takeOver, true);
    scene.addEventListener('focusin', takeOver);
    setState('pause');
    scene.hidden = false;
    return sync;
  }

  const modules = {questions, route, editor, phone, lead, crawler};
  const players = new Map();
  const nearby = new Set();
  const modal = story.parentElement.querySelector('.process-dialog');
  function refresh() {
    for (const [host, sync] of players) {
      const visible = modal.open ? modal.contains(host) : nearby.has(host);
      sync(visible && !host.inert && !document.hidden);
    }
  }
  // Одновременно в поле зрения несколько закреплённых схем, но активна только одна.
  const changes = new MutationObserver(refresh);
  const viewport = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .55) nearby.add(entry.target);
      else nearby.delete(entry.target);
    }
    refresh();
  }, {threshold:.55, rootMargin:'-60px 0px 0px'});
  for (const scene of story.querySelectorAll('.scene-host > [data-example]')) {
    const host = scene.parentElement;
    players.set(host, player(scene, modules[scene.dataset.example](scene)));
    changes.observe(host, {attributes:true, attributeFilter:['inert']});
    if (viewport) viewport.observe(host);
  }
  changes.observe(modal, {attributes:true, attributeFilter:['open']});
  reduced.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
