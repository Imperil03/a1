(() => {
  const story = document.querySelector('[data-stage-story]');
  if (!story) return;
  // Иллюстрации для сравнения на странице предпросмотра. По умолчанию остаётся исходный комплект.
  if (new URLSearchParams(location.search).get('stages') === '2') {
    for (const image of story.querySelectorAll('img[data-trial-src]')) {
      image.alt = image.dataset.trialAlt;
      image.src = image.dataset.trialSrc;
    }
  }
  const steps = [...story.querySelectorAll('.beat')];
  const pictures = steps.map(step => step.querySelector('.hero-image'));
  const texts = steps.map(step => step.querySelector('.chapter'));
  const modal = story.parentElement.querySelector('dialog');
  const view = document.createElement('img');
  let owner, active = -1, pending = false;
  const desktop = matchMedia('(min-width:960px) and (min-height:580px)');
  const select = () => {
    pending = false;
    if (modal.open) return;
    const guide = innerHeight * .46;
    const index = desktop.matches ? texts.findIndex(item => item.getBoundingClientRect().bottom > guide) : -2;
    const next = index === -1 ? steps.length-1 : index;
    if (next === active) return;
    active = next;
    steps.forEach((step,i) => {
      step.classList.toggle('is-current',i === active);
      pictures[i].inert = desktop.matches && active !== i;
    });
  };
  const queue = () => {
    if (!pending) { pending = true; requestAnimationFrame(select); }
  };
  story.classList.add('is-ready');
  select();
  document.fonts.ready.then(queue);
  desktop.addEventListener('change',queue);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(story);

  pictures.forEach(button => button.addEventListener('click', () => {
    owner = button;
    const src = button.querySelector('img');
    view.alt = src.alt;
    view.src = src.src;
    modal.append(view);
    modal.setAttribute('aria-label',src.alt);
    modal.showModal();
  }));
  modal.addEventListener('click', () => modal.close());
  modal.addEventListener('close', () => {
    view.remove();
    view.removeAttribute('src');
    owner?.focus({preventScroll:true});
    queue();
  });
})();
