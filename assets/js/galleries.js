/* Manual galleries. Each track owns its position, keyboard and drag state. */
(() => {
  'use strict';
  const people = document.getElementById('project-people');
  const reviews = document.querySelector('[data-reviews-controller="enhanced"]');
  if (people) mountTeam(people);
  if (reviews) mountReviews(reviews);

  function mountReviews(track) {
    const section = track.closest('section');
    const navigation = section.querySelector('.review-navigation');
    const cards = [...track.children];
    if (!cards.length || !navigation) return;
    const status = navigation.querySelector('[role="status"]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let start = 0;
    let count = 0;
    let pointer = null;

    // Keep the original elements and their reading order, including at wrap-around.
    function show(first, direction = 0) {
      start = (first + cards.length) % cards.length;
      const ordered = cards.slice(start).concat(cards.slice(0, start));
      if (track.firstElementChild !== ordered[0]) track.append(...ordered);
      ordered.forEach((card, i) => {
        card.hidden = i >= count;
        if (card.hidden) card.querySelector('details[open]')?.removeAttribute('open');
      });
      if (!direction) return;
      const visible = ordered.slice(0, count);
      status.textContent = visible.map(card => card.querySelector('strong').textContent).join(', ');
      if (!reduced.matches && track.animate) {
        track.animate([
          { opacity: .4, transform: `translateX(${direction * 12}px)` },
          { opacity: 1, transform: 'none' }
        ], { duration: 230, easing: 'cubic-bezier(.18,.7,.1,1)' });
      }
    }

    function resize() {
      const capacity = Number(getComputedStyle(track).getPropertyValue('--reviews-visible'));
      const size = Math.min(cards.length, capacity || cards.length);
      if (size === count) return;
      count = size;
      navigation.hidden = count === cards.length;
      section.toggleAttribute('data-reviews-ready', !navigation.hidden);
      status.textContent = '';
      const focused = cards.findIndex(card => card.contains(document.activeElement));
      show(focused < 0 ? start : focused);
    }

    function move(direction) {
      if (navigation.hidden) return;
      // In the two-row grid advance one row. A phone advances one review.
      show(start + direction * Math.min(2, count), direction);
    }

    navigation.querySelector('[data-track-prev]').addEventListener('click', () => move(-1));
    navigation.querySelector('[data-track-next]').addEventListener('click', () => move(1));
    track.addEventListener('keydown', event => {
      if (event.target !== track || navigation.hidden) return;
      if (event.key === 'Escape') { cancelPointer(); return; }
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') show(0, -1);
      else if (event.key === 'End') show(cards.length - count, 1);
      else move(event.key === 'ArrowRight' ? 1 : -1);
    });

    function cancelPointer() {
      if (pointer && track.hasPointerCapture(pointer.id)) track.releasePointerCapture(pointer.id);
      pointer = null;
      track.classList.remove('is-dragging');
    }
    track.addEventListener('pointerdown', event => {
      if (navigation.hidden || !event.isPrimary || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          event.target.closest('a, button, summary')) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
    });
    track.addEventListener('pointerup', event => {
      if (event.pointerId !== pointer?.id) return;
      const dx = pointer.x - event.clientX;
      const dy = pointer.y - event.clientY;
      cancelPointer();
      if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.4)) move(Math.sign(dx));
    });
    track.addEventListener('pointercancel', cancelPointer);
    track.addEventListener('lostpointercapture', cancelPointer);
    window.addEventListener('blur', cancelPointer);
    window.addEventListener('resize', resize, { passive: true });
    resize();
  }

  function mountTeam(track) {
    const section = track.closest('section');
    const cards = [...track.children];
    const navigation = section.querySelector('.team-navigation');
    if (!cards.length || !navigation) return;
    const previous = navigation.querySelector('[data-track-prev]');
    const next = navigation.querySelector('[data-track-next]');
    const status = navigation.querySelector('[role="status"]');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const tolerance = 2;
    let targets = [];
    let pendingTarget = null;
    let scrollFrame = 0;
    let settleTimer = 0;
    let lastRange = '';
    let drag = null;
    let suppressDragClick = false;

    function measure() {
      const left = track.getBoundingClientRect().left;
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      targets = cards.map(card => Math.min(max, Math.max(0,
        card.getBoundingClientRect().left - left + track.scrollLeft
      ))).filter((value, index, all) => index === 0 || value - all[index - 1] > tolerance);
    }

    function nearestTarget() {
      return targets.reduce((best, value, index) =>
        Math.abs(value - track.scrollLeft) < Math.abs(targets[best] - track.scrollLeft) ? index : best, 0);
    }

    function updateButtons() {
      const position = pendingTarget === null ? track.scrollLeft : targets[pendingTarget];
      previous.disabled = position <= targets[0] + tolerance;
      next.disabled = position >= targets[targets.length - 1] - tolerance;
    }

    function updatePosition() {
      const viewport = track.getBoundingClientRect();
      // Ignore a partially visible neighbour during a swipe.
      const visible = cards.map((card, index) => ({ box: card.getBoundingClientRect(), index }))
        .filter(({ box }) => Math.min(box.right, viewport.right) - Math.max(box.left, viewport.left) > box.width / 2);
      if (!visible.length) return;
      const first = visible[0].index + 1;
      const last = visible[visible.length - 1].index + 1;
      const range = first === last ? String(first) : `${first}–${last}`;
      if (range === lastRange) return;
      lastRange = range;
      // Announce changes only after the visitor navigates the gallery.
      if (status.getAttribute('aria-live') !== 'polite') {
        status.textContent = '';
        return;
      }
      status.textContent = visible.map(({ index }) => cards[index].querySelector('strong').textContent).join(', ');
    }

    function settle() {
      if (drag) return;
      clearTimeout(settleTimer);
      pendingTarget = null;
      track.classList.remove('review-drag-snap');
      updateButtons();
      updatePosition();
    }

    function goTo(index) {
      status.setAttribute('aria-live', 'polite');
      pendingTarget = Math.max(0, Math.min(targets.length - 1, index));
      track.scrollTo({ left: targets[pendingTarget], behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      updateButtons();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, 180);
    }

    function move(direction, page = false) {
      const count = page ? Math.max(1, Math.floor(track.clientWidth / cards[0].getBoundingClientRect().width)) : 1;
      goTo((pendingTarget ?? nearestTarget()) + direction * count);
    }

    previous.addEventListener('click', () => move(-1, true));
    next.addEventListener('click', () => move(1, true));
    track.addEventListener('keydown', event => {
      if (['Tab', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(event.key)) {
        track.removeAttribute('data-review-pointer-focus');
      }
      if (event.key === 'Escape' && drag) {
        event.preventDefault();
        finishDrag(true);
        return;
      }
      if (event.target !== track) return;
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') goTo(0);
      else if (event.key === 'End') goTo(targets.length - 1);
      else move(event.key === 'ArrowRight' ? 1 : -1);
    });
    function directInteraction() {
      pendingTarget = null;
      status.setAttribute('aria-live', 'polite');
    }
    function startDrag(event) {
      suppressDragClick = false;
      directInteraction();
      if (event.pointerType !== 'mouse' || !event.isPrimary || event.button !== 0 || drag) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (event.target.closest('a, button, input, textarea, select, summary, [contenteditable]')) return;
      if (targets.length < 2) return;
      // Touch keeps native scrolling. Mouse movement is captured even outside
      // the card, and modified clicks retain native text-selection behavior.
      event.preventDefault();
      clearTimeout(settleTimer);
      track.classList.add('review-drag-snap');
      track.scrollTo({ left: track.scrollLeft, behavior: 'auto' });
      drag = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        left: track.scrollLeft,
        target: nearestTarget(),
        active: false,
      };
      track.setPointerCapture(event.pointerId);
      track.classList.add('is-dragging');
      track.setAttribute('data-review-pointer-focus', '');
      track.focus({ preventScroll: true });
    }

    function dragMove(event) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      if (!(event.buttons & 1)) { finishDrag(true); return; }
      const distance = drag.x - event.clientX;
      if (!drag.active) {
        if (Math.abs(event.clientY - drag.y) > Math.max(12, Math.abs(distance))) {
          finishDrag(true);
          return;
        }
        if (Math.abs(distance) < 8) return;
        drag.active = true;
      }
      event.preventDefault();
      track.scrollLeft = drag.left + distance;
    }

    function finishDrag(cancelled = false) {
      if (!drag) return;
      const completed = drag;
      drag = null;
      track.classList.remove('is-dragging');
      if (track.hasPointerCapture(completed.pointerId)) track.releasePointerCapture(completed.pointerId);
      if (cancelled || !completed.active) { settle(); return; }
      suppressDragClick = true;
      const travelled = track.scrollLeft - completed.left;
      const direction = Math.sign(travelled);
      let destination = nearestTarget();
      const adjacent = Math.max(0, Math.min(targets.length - 1, completed.target + direction));
      const step = Math.abs(targets[adjacent] - targets[completed.target]);
      // An intentional short swipe advances one card; a longer drag can cross
      // several. No momentum keeps the review text under the reader's control.
      if (direction && Math.abs(travelled) >= Math.min(64, step * .2)) {
        destination = direction > 0 ? Math.max(destination, adjacent) : Math.min(destination, adjacent);
      }
      goTo(destination);
    }

    track.addEventListener('pointerdown', startDrag);
    track.addEventListener('pointermove', dragMove);
    track.addEventListener('pointerup', event => {
      if (drag?.pointerId === event.pointerId) finishDrag();
    });
    track.addEventListener('pointercancel', () => finishDrag(true));
    track.addEventListener('lostpointercapture', () => finishDrag(true));
    track.addEventListener('blur', () => track.removeAttribute('data-review-pointer-focus'));
    window.addEventListener('blur', () => finishDrag(true));
    track.addEventListener('click', event => {
      if (suppressDragClick && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
      suppressDragClick = false;
    }, true);
    track.addEventListener('dragstart', event => {
      if (drag) event.preventDefault();
    });
    track.addEventListener('wheel', () => {
      finishDrag(true);
      directInteraction();
    }, { passive: true });
    track.addEventListener('scroll', () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        updateButtons();
      });
      clearTimeout(settleTimer);
      if (drag) return;
      settleTimer = setTimeout(settle, 140);
    }, { passive: true });
    track.addEventListener('scrollend', settle);
    function resize() {
      finishDrag(true);
      status.setAttribute('aria-live', 'off');
      pendingTarget = null;
      measure();
      updateButtons();
      updatePosition();
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(track);
    else window.addEventListener('resize', resize, {passive:true});
    resize();
    navigation.hidden = false;
    section.dataset.galleryReady = '';
  }
})();

/* team-entrance */
(() => {
  'use strict';
  const team = document.querySelector('#team');
  if (!team || team.dataset.teamEntrance || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 1800px)');
  if (reduced.matches) return;

  const portraits = [...team.querySelectorAll('.people-grid .person-photo')].map(element => ({
    element,
    cell: element.closest('li') || element,
    image: element.querySelector('img'),
    className: 'is-team-entering',
    animationName: 'team-portrait-in',
    done: false
  }));
  const art = document.querySelector('#director .director-art');
  const director = art ? {
    element: art,
    cell: art,
    image: art.querySelector('img'),
    className: 'is-director-entering',
    animationName: 'director-art-in',
    done: false
  } : null;
  const records = director ? [...portraits, director] : portraits;
  if (!records.length) return;
  team.dataset.teamEntrance = 'ready';
  const byElement = new Map(records.map(record => [record.element, record]));
  let observer;

  function finish(record) {
    record.done = true;
    observer?.unobserve(record.element);
    record.element.classList.remove(record.className);
    record.element.style.removeProperty('--team-enter-delay');
  }

  function finishAll() {
    records.forEach(finish);
    observer?.disconnect();
  }

  function finishRunning() {
    records.forEach(record => {
      if (record.element.classList.contains(record.className)) finish(record);
    });
  }

  function start(record, delay) {
    if (record.done) return;
    if (reduced.matches || document.hidden || !record.image?.complete || !record.image.naturalWidth) {
      finish(record);
      return;
    }
    record.done = true;
    if (record !== director) record.element.style.setProperty('--team-enter-delay', `${delay}ms`);
    record.element.classList.add(record.className);
    // Observe until completion so a fast exit can settle the image immediately.
  }

  function observe(record) {
    if (record.done) return;
    const bounds = record.element.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom <= 0) finish(record);
    else if (bounds.width && bounds.height) observer.observe(record.element);
  }

  observer = new IntersectionObserver(entries => {
    // Grid-cell positions do not move with the portrait's entrance transform.
    const positions = portraits.map(record => ({ record, bounds: record.cell.getBoundingClientRect() }));
    entries.forEach(entry => {
      const record = byElement.get(entry.target);
      if (!record) return;
      if (record === director && !wide.matches) {
        observer.unobserve(record.element);
        return;
      }
      const bounds = entry.boundingClientRect;
      if (record.done) {
        if (!entry.isIntersecting) finish(record);
        return;
      }
      if (bounds.top < 0 || bounds.bottom <= 0) { finish(record); return; }
      if (!entry.isIntersecting || bounds.top >= innerHeight) return;
      if (record === director) {
        if (wide.matches) start(record, 0);
        return;
      }
      const current = positions.find(position => position.record === record);
      const row = positions.filter(position => Math.abs(position.bounds.top - current.bounds.top) < 4)
        .sort((a, b) => a.bounds.left - b.bounds.left);
      const column = row.findIndex(position => position.record === record);
      start(record, Math.min(Math.max(column, 0), 5) * 55);
    });
  }, { rootMargin: '0px 0px -16px 0px', threshold: .01 });

  portraits.forEach(observe);

  function syncDirector() {
    if (!director) return;
    if (!wide.matches) {
      observer.unobserve(director.element);
      if (director.element.classList.contains(director.className)) finish(director);
    } else observe(director);
  }
  syncDirector();

  records.forEach(record => {
    const complete = event => {
      if (event.animationName === record.animationName) finish(record);
    };
    record.element.addEventListener('animationend', complete);
    record.element.addEventListener('animationcancel', complete);
    record.cell.addEventListener('focusin', () => finish(record));
  });

  reduced.addEventListener('change', () => { if (reduced.matches) finishAll(); });
  wide.addEventListener('change', syncDirector);
  window.addEventListener('resize', finishRunning, { passive: true });
  window.addEventListener('pagehide', finishAll);
  window.addEventListener('beforeprint', finishAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishRunning(); });
})();

/* control feedback */
(() => {
  'use strict';
  const root = document.querySelector('.type-study');
  if (!root || typeof Element.prototype.animate !== 'function') return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const arrival = 'cubic-bezier(.16, 1, .3, 1)';
  const running = new Map();

  // No persistent animation styles: cancellation always restores the native state.
  function cancel(target) {
    const animation = running.get(target);
    if (!animation) return;
    running.delete(target);
    animation.cancel();
    visibility?.unobserve(target);
  }
  function cancelAll() {
    [...running.keys()].forEach(cancel);
  }
  const visibility = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
      entries.forEach(entry => { if (!entry.isIntersecting) cancel(entry.target); });
    })
    : null;

  function play(target, frames, duration) {
    if (!target) return;
    cancel(target);
    if (document.hidden || !target.getClientRects().length) return;
    const animation = target.animate(frames, { duration, easing: arrival });
    running.set(target, animation);
    visibility?.observe(target);
    const cleanup = () => {
      if (running.get(target) !== animation) return;
      running.delete(target);
      visibility?.unobserve(target);
    };
    animation.addEventListener('finish', cleanup, { once: true });
    animation.addEventListener('cancel', cleanup, { once: true });
  }

  // Acknowledgment moves only the icon, so hit areas never shrink or shift.
  const buttons = [...root.querySelectorAll('#reviews .track-controls button')];
  if (!root.classList.contains('service-page')) {
    buttons.push(...root.querySelectorAll('.menu-toggle, .showreel-control'));
  }
  function acknowledge(button) {
    if (button.disabled) return;
    const icon = [...button.querySelectorAll(':scope > svg')]
      .find(candidate => candidate.getClientRects().length);
    const frames = reduced.matches
      ? [{ opacity: 1 }, { opacity: .65 }, { opacity: 1 }]
      : [{ scale: '1' }, { scale: '.9', offset: .35 }, { scale: '1' }];
    play(icon, frames, reduced.matches ? 80 : 120);
  }
  buttons.forEach(button => {
    button.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) acknowledge(button);
    }, { passive: true });
    button.addEventListener('click', event => {
      // Pointer clicks already acknowledged at press; keyboard gets the same feedback.
      if (event.detail === 0) acknowledge(button);
    });
  });

  reduced.addEventListener('change', cancelAll);
  window.addEventListener('resize', cancelAll, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAll(); });
  window.addEventListener('pagehide', cancelAll);
  if (!root.classList.contains('service-page')) root.dataset.homeInteractionMotion = 'ready';
})();
