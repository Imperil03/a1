/* Сцены Директа запускаются только нажатием. Ход времени в секундах. */
(() => {
  'use strict';

  const template = document.getElementById('ad-secrets');
  if (!template) return;
  const pick = selector => template.content.querySelector(selector);
  const lines = JSON.parse(template.dataset.lines);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const status = pick('.ad-status');
  template.after(status);

  const phase = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const ease = (t, a, b) => {
    const x = phase(t, a, b);
    return x * x * (3 - 2 * x);
  };
  const pop = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
  const blink = (t, at) => 1 - .95 * Math.sin(Math.PI * phase(t, at, at + .17));
  function gaze(eyes, x, y, scale = 1) {
    eyes.style.transform = `translate(${x * 49}%, ${y * 40}%) scaleY(${scale})`;
  }
  function appear(node, t, a, b, distance = 18) {
    const n = pop(phase(t, a, b));
    node.style.opacity = phase(t, a, a + (b - a) * .5);
    node.style.transform = `translateY(${(1 - n) * distance}%) scale(${.86 + .14 * n})`;
  }

  // У каждой кнопки свой счётчик. Ни очередь анимаций, ни постоянный таймер не нужны.
  let current;
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && current?.stage === entry.target) stop();
    }
  });
  function stop() {
    if (!current) return;
    const {stage, scene, frame, timer} = current;
    current = null;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    if (observer) observer.disconnect();
    stage.removeAttribute('data-joke');
    scene.clear();
    status.textContent = '';
  }

  function bind(button, stage, sequences, start) {
    let next = 0;
    button.disabled = false;
    button.addEventListener('click', () => {
      stop();
      // На телефоне кнопка над роликом бывает видна раньше самой сцены.
      const bounds = stage.getBoundingClientRect();
      const index = document.querySelector('.service-index')?.getBoundingClientRect();
      const top = index && index.top <= 1 ? index.bottom : 0;
      if (bounds.top < top || bounds.bottom > innerHeight) {
        stage.scrollIntoView({block: 'center', behavior: 'instant'});
      }
      const round = next;
      next = (next + 1) % sequences.length;
      const scene = start(round, sequences[round]);
      const state = {scene, stage};
      current = state;
      stage.setAttribute('data-joke', '');
      if (observer) observer.observe(stage);
      status.textContent = scene.text;
      if (reduced.matches) {
        scene.draw(scene.still);
        state.timer = setTimeout(stop, 5500);
        return;
      }
      const since = performance.now();
      function tick(now) {
        if (current !== state) return;
        const t = (now - since) / 1000;
        if (t >= scene.duration) return stop();
        scene.draw(t);
        state.frame = requestAnimationFrame(tick);
      }
      tick(since);
    });
  }

  // Обычным автозапуском по-прежнему управляет service.js. Во время поиска
  // сохраняем текущий кадр и не запускаем ранее остановленное видео.
  function holdVideo(film) {
    let resume = !film.paused;
    const hold = () => {
      resume = true;
      film.pause();
    };
    film.addEventListener('play', hold);
    film.pause();
    return () => {
      film.removeEventListener('play', hold);
      if (!resume || document.hidden || reduced.matches || navigator.connection?.saveData) return;
      const r = film.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) film.play().catch(() => {});
    };
  }

  function initSearch() {
    const button = document.querySelector('[data-service-search]');
    const slot = button?.closest('.hero-reel-slot');
    const reel = slot?.querySelector('.service-reel');
    const film = reel?.querySelector('video');
    if (!film) return;

    const scene = pick('.ad-search');
    const query = scene.querySelector('.ad-query');
    const typed = query.querySelector('span');
    const answer = scene.querySelector('.ad-answer');
    const guest = scene.querySelector('.ad-seeker');
    const actor = guest.querySelector('.ad-fuzz');
    const eyes = actor.querySelector('i');
    const arrow = scene.querySelector('.ad-pointer');
    const stroke = arrow.querySelector('path');
    const reply = scene.querySelector('.ad-bubble');
    bind(button, slot, lines.search, (round, [question, found, comment]) => {
      if (!scene.isConnected) reel.append(scene);
      const resume = holdVideo(film);
      const glint = scene.querySelector(round ? '.ad-question' : '.ad-spark');
      scene.dataset.round = round;
      answer.textContent = found;
      answer.style.fontSize = round ? '7.4cqi' : '9cqi';
      reply.textContent = comment;
      typed.textContent = '';
      return {
        duration: 5.75,
        still: 3.84,
        text: [question, found, comment].join(' '),
        draw(t) {
          scene.style.opacity = ease(t, .03, .36) * (1 - ease(t, 5.25, 5.75));
          const progress = pop(phase(t, .13, .62));
          query.style.transform = `translateY(${-150 * (1 - progress)}%) rotate(${-2 * progress}deg)`;
          const count = Math.floor(question.length * phase(t, .54, 1.62));
          if (count !== typed.textContent.length) typed.textContent = question.slice(0, count);

          // Сначала герой ныряет с рупором за ролик, затем появляется в наушниках.
          const entrance = pop(phase(t, .37, 1.05));
          const nod = ease(t, 2.8, 3.1) - ease(t, 3.1, 3.42);
          const x = -.92 * ease(t, .97, 1.28) + 1.9 * ease(t, 1.34, 1.76)
            - 1.02 * ease(t, 1.94, 2.2) + .86 * (ease(t, 2.42, 2.69) - ease(t, 2.96, 3.25));
          const y = 128 * (1 - entrance) + nod * 5 + ease(t, 5.04, 5.55) * 124 + 1.4 * Math.sin(3.4 * t);
          const angle = -3 + 9 * x + .8 * Math.sin(3 * t) + nod * 5;
          guest.style.transform = `translate(${-4 * x}%, ${y}%) rotate(${angle}deg)`;
          const look = -.85 + 1.65 * ease(t, 2.45, 2.76) - .68 * ease(t, 3.01, 3.29);
          gaze(eyes, x, look, blink(t, 1.88) * blink(t, 3.16) * blink(t, 4.62));
          actor.classList.toggle('amused', !round && t > 3.26 && t < 4.72);
          appear(answer, t, 2, 2.38, 27);
          arrow.style.opacity = round ? 0 : ease(t, 2.27, 2.38) * (1 - ease(t, 4.95, 5.22));
          stroke.style.strokeDashoffset = 1 - ease(t, 2.26, 2.75);
          const size = pop(phase(t, 2.43, 2.77));
          glint.style.opacity = size * (1 - ease(t, 4.3, 4.62));
          glint.style.transform = `scale(${size * (.95 + .09 * Math.sin(t * 7))}) rotate(${(round ? -14 : 16) * size}deg)`;
          appear(reply, t, 3.05, 3.44, -45);
          reply.style.opacity = ease(t, 3.02, 3.22) * (1 - ease(t, 4.9, 5.17));
        },
        clear() {
          actor.classList.remove('amused');
          resume();
        }
      };
    });
  }

  function initFunnel() {
    const flow = document.querySelector('.service-quality .lead-flow');
    const ticket = flow?.querySelector('.lead-ticket');
    if (!ticket) return;
    const check = ticket.querySelector('.flow-check');
    const zone = pick('.ad-funnel');
    const bubble = zone.querySelector('.ad-bubble');
    const bird = pick('.ad-duck');
    const head = bird.querySelector('.duckhead');
    const eyes = bird.querySelector('.duckeyes');
    const bill = bird.querySelector('.lower');
    flow.replaceWith(zone);
    zone.prepend(flow);
    ticket.before(bird);

    bind(zone.querySelector('button'), zone, lines.funnel, (round, line) => {
      const qualified = round === 2;
      const exit = qualified ? 3.58 : 2.95;
      zone.dataset.round = round;
      bubble.textContent = line;
      return {
        duration: qualified ? 5.65 : 4.45,
        still: 2.04,
        text: line,
        draw(t) {
          const drop = phase(t, 0, .64);
          const emerge = phase(t, .62, 1.13);
          const talk = phase(t, 1.12, 1.95);
          const out = phase(t, exit, exit + .97);
          const direction = round === 1 ? -1 : 1;
          const nod = t > .67 ? 1.9 * Math.sin(6.4 * (t - .67)) : 0;
          let angle = direction * (23 * (1 - emerge) + 6 * Math.sin(4 * t));
          let x = -direction * 52 * (1 - drop);
          let y = -53 + 107 * drop * drop - 54 * pop(emerge) + nod;

          // Две попытки заканчиваются отскоком. При третьей появляется карточка.
          if (qualified) {
            y += out * out * 240;
            angle += out * 34;
          } else {
            x += direction * (104 * out + 14 * Math.sin(out * 3));
            y += out * 75 - 4 * out * (1 - out) * 78;
            angle += direction * 344 * out;
          }
          const size = qualified ? 1 - .9 * ease(out, .2, .8) : 1 - .58 * ease(out, .65, 1);
          bird.style.transform = `translate(${x}%, ${y}%) rotate(${angle}deg) scale(${size})`;
          bird.style.opacity = ease(t, .02, .27) * (1 - (qualified ? ease(out, .44, .75) : ease(out, .74, 1)));
          const bounce = ease(t, .48, .67) - ease(t, .67, .96);
          const recoil = ease(t, exit - .18, exit) - ease(t, exit, exit + .3);
          const tilt = Math.sin(18 * t) * bounce * 6 - recoil * direction * 8;
          flow.style.transform = `translateY(${bounce * 4 + 3.7 * recoil}%) rotate(${tilt}deg)`;
          head.style.transform = `rotate(${(qualified ? -8 : 6) * Math.sin(5 * t)}deg)`;
          eyes.style.transform = `scaleY(${blink(t, .75) * blink(t, 2.3) * blink(t, 3.15)})`;
          bill.style.transform = `rotate(${-20 * Math.abs(Math.sin(talk * Math.PI * 5))}deg)`;
          appear(bubble, t, .96, 1.23, 20);
          bubble.style.opacity = ease(t, .95, 1.16) * (1 - ease(t, exit - .28, exit + .04));
          if (qualified) {
            ticket.style.opacity = ease(t, 4.13, 4.49) * (1 - ease(t, 5.36, 5.65));
            ticket.style.transform = `translateY(${-116 * (1 - pop(phase(t, 4.05, 4.58)))}%)`;
            check.style.opacity = ease(t, 4.39, 4.6);
            check.style.transform = `scale(${pop(phase(t, 4.41, 4.86))})`;
          }
        },
        clear() {
          delete zone.dataset.round;
          for (const el of [flow, ticket, check, bird, head, eyes, bill, bubble]) {
            el.style.removeProperty('transform');
            el.style.removeProperty('opacity');
          }
        }
      };
    });
  }

  function initChase() {
    const fold = document.getElementById('retargeting');
    const link = fold?.querySelector('.channel-example');
    if (!link) return;
    const holder = pick('.ad-chase');
    const stage = holder.querySelector('.ad-race');
    const actor = stage.querySelector('.ad-runner');
    const eyes = actor.querySelector('i');
    const follower = stage.querySelector('.ad-follower');
    const front = stage.querySelector('.ad-first');
    const back = stage.querySelector('.ad-second');
    const bubble = stage.querySelector('.ad-bubble');
    const speed = stage.querySelector('.ad-speed');
    link.replaceWith(holder);
    stage.before(link);
    fold.addEventListener('toggle', () => {
      if (!fold.open && current?.stage === holder) stop();
    });
    link.addEventListener('click', stop);

    bind(holder.querySelector('button'), holder, lines.chase, (round, [offer, answer, next]) => {
      holder.dataset.round = round;
      front.querySelector('span > span').textContent = offer;
      back.querySelector('span > span').textContent = next;
      bubble.textContent = answer;
      return {
        duration: 6.35,
        still: 4.72,
        text: [offer, answer, next].join(' '),
        draw(t) {
          stage.style.opacity = ease(t, .03, .3) * (1 - ease(t, 5.75, 6.35));
          const start = ease(t, .12, 1.25);
          const approach = ease(t, 1.73, 2.63);
          const leap = ease(t, 2.95, 3.13) - ease(t, 3.13, 3.38);
          const run = 1 - ease(t, 2.37, 2.68);
          const x = 1.08 - .81 * start - .18 * ease(t, 1.54, 2.46) - .45 * ease(t, 5.48, 6.22);
          const hop = run * Math.abs(Math.sin(t * 11)) * 33 + leap * 22 + Math.abs(Math.sin(Math.max(0, t - 5.4) * 10)) * 28;
          const angle = run * (-11 + 9 * Math.sin(t * 11)) + 6 * leap - 12 * ease(t, 4.42, 4.71);
          actor.style.transform = `translate(${x * 100}cqi, ${-hop}%) rotate(${angle}deg)`;
          gaze(eyes, (1 - 2 * ease(t, 5.15, 5.42)) * .94, -.22 - .6 * leap, blink(t, 1.45) * blink(t, 3.84) * blink(t, 4.73));
          const adX = .51 - .44 * ease(t, .67, 1.7) - .13 * approach - .35 * ease(t, 5.9, 6.35);
          const tilt = (-9 + 6 * Math.sin(t * 11)) * (1 - approach) + 9 * leap;
          follower.style.transform = `translate(${adX * 100}cqi, ${-21 - 4 * Math.sin(3 * t)}%) rotate(${tilt}deg)`;
          const flip = pop(phase(t, 3.76, 4.35)) * 180;
          front.style.transform = `rotateY(${flip}deg)`;
          back.style.transform = `rotateY(${flip - 180}deg)`;
          appear(bubble, t, 2.87, 3.2, 36);
          bubble.style.opacity = ease(t, 2.87, 3.11) * (1 - ease(t, 5.21, 5.48));
          speed.style.opacity = ease(t, .23, .56) * (1 - ease(t, 2.18, 2.56));
          speed.style.transform = `translateX(${(x + .26) * 100}cqi)`;
        },
        clear() { delete holder.dataset.round; }
      };
    });
  }

  initSearch();
  initFunnel();
  initChase();
  document.addEventListener('keydown', event => { if (event.key === 'Escape') stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  reduced.addEventListener('change', stop);
})();
