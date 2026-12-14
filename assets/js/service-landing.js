/* Увеличиваем те же экраны, которые видны в разделе. У макетов нет настоящих полей и ссылок. */
(() => {
  'use strict';

  const section = document.querySelector('.service-landing');
  const dialog = section?.querySelector('.landing-zoom');
  if (!dialog?.showModal) return;
  const examples = [...section.querySelectorAll('.landing-examples .landing-view')];
  const title = dialog.querySelector('#landing-zoom-title');
  const body = dialog.querySelector('.landing-zoom__body');
  let owner, index;

  function display(next) {
    index = (next + examples.length) % examples.length;
    const example = examples[index];
    const panel = example.closest('.sc-solution');
    const label = panel.closest('details')?.querySelector('summary') ||
      document.getElementById(panel.getAttribute('aria-labelledby'));
    title.textContent = label.textContent.trim();

    const enlarged = example.cloneNode(true);
    enlarged.querySelector('.art-zoom').remove();
    body.replaceChildren(enlarged);
    body.scrollTop = 0;
  }

  examples.forEach((example, number) => {
    const trigger = example.querySelector('.art-zoom');
    trigger.hidden = false;
    example.addEventListener('click', event => {
      if (!event.target.closest('.art-zoom, .draw-art')) return;
      owner = trigger;
      display(number);
      dialog.showModal();
    });
  });

  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.hasAttribute('data-step')) display(index + Number(button.dataset.step));
    else if (button || event.target === dialog) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    display(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
  dialog.addEventListener('close', () => {
    body.replaceChildren();
    owner.focus({preventScroll: true});
  });
})();
