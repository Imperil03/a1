/* Все выводы, исходные числа, изображения и якоря уже находятся в HTML. */
(() => {
  'use strict';

  const article = document.querySelector('.case-story');
  if (!article) return;

  function choices(group, update) {
    const buttons = [...group.querySelectorAll('button')];
    for (const button of buttons) {
      button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        for (const option of buttons) option.setAttribute('aria-pressed', option === button);
        update(button);
      });
    }
    group.hidden = false;
  }

  const comparison = article.querySelector('.case-comparison');
  if (comparison) {
    const channels = [...comparison.querySelectorAll('.case-channel')].map(channel => ({
      label: channel.querySelector('strong'),
      dots: [...channel.querySelectorAll('.case-dots i')]
    }));
    const period = comparison.querySelector('.case-key span:last-child');
    const fullPeriod = period.textContent;
    choices(comparison.querySelector('.case-periods'), button => {
      const counts = button.dataset.counts.split(' ').map(Number);
      period.textContent = button.dataset.period || fullPeriod;
      channels.forEach(({label, dots}, i) => {
        label.textContent = counts[i];
        dots.forEach((dot, n) => dot.classList.toggle('is-empty', n >= counts[i]));
      });
    });
  }
  for (const group of article.querySelectorAll('[data-tabs]')) {
    const items = [...group.querySelectorAll('[data-option]')];
    function choose(button) {
      items.forEach(item => item.hidden = item.dataset.option !== button.dataset.choice);
    }
    const buttons = group.querySelector('.case-segments');
    choices(buttons, choose);
    group.toggleAttribute('data-tabs-ready', true);
    choose(buttons.querySelector('[aria-pressed="true"]'));
  }

  const nav = article.querySelector('.case-index');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  const picker = article.querySelector('.case-picker');
  const select = picker.querySelector('select');
  for (const link of links) select.add(new Option(link.textContent, link.hash));
  select.addEventListener('change', () => links[select.selectedIndex].click());
  picker.hidden = false;
  let current;
  let destination = null;
  let frame = 0;
  document.addEventListener('a1:anchor', ({detail: target}) => {
    destination = target ? sections.indexOf(target) : null;
    queue();
  });
  function sync() {
    frame = 0;
    if (destination === -1) return;
    const index = destination ?? Math.max(0,
      sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .32).length - 1);
    const active = links[index];
    if (current === active) return;
    current?.removeAttribute('aria-current');
    current = active;
    current.setAttribute('aria-current', 'location');
    select.selectedIndex = index;
    picker.querySelector('span').textContent = (index + 1) + ' из ' + links.length;
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  window.addEventListener('scroll', queue, {passive: true});
  window.addEventListener('resize', queue);
  window.addEventListener('pageshow', queue);
  sync();

  // Диаграмма появляется один раз. При отключённом движении она видна сразу.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const plots = article.querySelectorAll('.case-figures, [data-enter]');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.classList.add('is-visible');
    }
  }, {threshold: .16});
  for (const plot of plots) observer.observe(plot);
  function settle() {
    observer.disconnect();
    for (const plot of plots) plot.classList.remove('is-visible');
  }
  reduced.addEventListener('change', settle, {once: true});
  window.addEventListener('pagehide', settle, {once: true});
  window.addEventListener('beforeprint', settle, {once: true});
})();
