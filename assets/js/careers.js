/* Вакансии работают как обычные details, в том числе без сценариев. */
(() => {
  'use strict';

  function showLinkedJob() {
    const job = document.getElementById(location.hash.slice(1));
    if (!job?.matches('details.vacancy')) return;
    job.open = true;
    job.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', showLinkedJob);
  showLinkedJob();

  for (const button of document.querySelectorAll('.job-share')) {
    button.hidden = false;
    const label = button.querySelector('span');
    const initial = label.textContent;
    let timer;
    button.addEventListener('click', async () => {
      const url = new URL(location.pathname, location.href);
      url.hash = button.closest('details').id;
      try {
        await navigator.clipboard.writeText(url.href);
        label.textContent = 'Ссылка скопирована';
        clearTimeout(timer);
        timer = setTimeout(() => { label.textContent = initial; }, 2500);
      } catch {
        window.prompt('Скопируйте ссылку на вакансию', url.href);
      }
    });
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const eyes of document.querySelectorAll('.career-eyes')) {
    const scene = eyes.parentElement;
    const area = scene.closest('section');
    function look(event) {
      if (reduced.matches) return;
      const rect = scene.getBoundingClientRect();
      const dx = event.clientX - rect.left - eyes.offsetLeft - eyes.offsetWidth / 2;
      const dy = event.clientY - rect.top - eyes.offsetTop - eyes.offsetHeight / 2;
      const distance = Math.max(Math.hypot(dx, dy), rect.width * .4);
      eyes.style.translate = `${dx * 28 / distance}% ${dy * 38 / distance}%`;
    }
    function rest() { eyes.style.removeProperty('translate'); }
    area.addEventListener('pointermove', look, { passive: true });
    area.addEventListener('pointerdown', look, { passive: true });
    area.addEventListener('pointerleave', rest);
    reduced.addEventListener('change', rest);
  }

  const dialog = document.querySelector('#career-dialog');
  if (!dialog?.showModal) return;
  const form = dialog.querySelector('form');
  const fields = form.elements;
  const feedback = form.querySelector('.mail-feedback');
  let opener;

  for (const link of document.querySelectorAll('[data-application-role]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      fields.role.value = link.dataset.applicationRole;
      feedback.textContent = '';
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  }
  dialog.querySelector('.career-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));

  function letter() {
    const rows = [];
    for (const field of form.querySelectorAll('input, textarea[name]')) {
      const value = field.value.trim();
      if (!value) continue;
      const label = field.labels[0].firstChild.textContent.trim();
      rows.push(`${label}: ${value}`);
    }
    return rows.join('\r\n');
  }

  const copy = form.querySelector('.copy-email');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    const message = letter();
    if (!message) {
      fields.namedItem('name').focus();
      feedback.textContent = 'Заполните поля, чтобы скопировать текст отклика.';
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      feedback.textContent = 'Текст скопирован. Вставьте его в письмо на hr@a1-reklama.ru.';
    } catch {
      const text = document.createElement('textarea');
      text.readOnly = true;
      text.setAttribute('aria-label', 'Текст отклика для копирования');
      text.value = message;
      feedback.replaceChildren('Выделите и скопируйте текст отклика.', text);
      text.select();
    }
  });
  form.addEventListener('input', () => { feedback.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const role = fields.role.value.trim();
    const subject = role ? 'Отклик на вакансию «' + role + '»' : 'Резюме';
    feedback.textContent = 'Если почта не открылась, скопируйте текст и отправьте письмо на hr@a1-reklama.ru.';
    location.href = form.action + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(letter());
  });
})();
