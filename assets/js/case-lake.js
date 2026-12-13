(() => {
  'use strict';
  const article = document.querySelector('.lake-study .case-story');
  if (!article) return;
  const one = (s) => article.querySelector(s);
  const money = (n) => format(n) + ' ₽';
  const format = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  const gallery = one('.lake-gallery');
  const scenes = Array.from(gallery.querySelectorAll('img'));
  const controls = gallery.querySelector('.lake-arrows');
  const [back, next] = controls.querySelectorAll('button');
  let slide = 0;
  function move(delta) {
    slide = (slide + delta + scenes.length) % scenes.length;
    scenes.forEach((image, i) => (image.hidden = i !== slide));
  }
  controls.hidden = false;
  back.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  gallery.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    move(e.key === 'ArrowLeft' ? -1 : 1);
  });
  let origin;
  const pictures = one('.lake-pictures');
  pictures.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && e.isPrimary) origin = [e.clientX, e.clientY];
  });
  pictures.addEventListener('pointercancel', () => (origin = null));
  pictures.addEventListener('pointerup', (e) => {
    if (!origin) return;
    const dx = e.clientX - origin[0];
    const dy = e.clientY - origin[1];
    origin = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.6) move(dx > 0 ? -1 : 1);
  });

  const booking = one('.lake-booking');
  const house = one('[name=house]');
  const dates = one('[name=dates]');
  const dog = one('[name=dog]');
  function calculateBill() {
    const room = house.selectedOptions[0];
    const price = +room.dataset.rate;
    const nights = +dates.value;
    const fee = dog.checked ? +booking.dataset.fee : 0;
    const weekday = +room.dataset.weekday;
    const extra = nights - 2;
    const total = price * 2 + weekday * extra + fee;
    const advance = Math.round((total * +booking.dataset.deposit) / 100);
    one('.lake-room strong').textContent = room.textContent;
    one('.lake-room p').textContent = room.dataset.description;
    const img = one('.lake-room img');
    if (img.alt !== room.textContent) {
      img.src = one('[data-scene="' + room.dataset.photo + '"]').src;
      img.alt = room.textContent;
    }
    one('#stay').textContent = money(price) + ' × 2 ночи';
    one('#rental').textContent = money(2 * price);
    one('#extra-charge').hidden = !extra;
    one('#extra-stay').textContent = money(weekday) + (extra === 1 ? ' × 1 ночь' : ' × 2 ночи');
    one('#extra-price').textContent = money(extra * weekday);
    one('#pet-charge').hidden = !dog.checked;
    one('#bill').textContent = money(total);
    one('#deposit').textContent = money(advance);
    one('#rest').textContent = money(total - advance);
  }
  booking.addEventListener('change', calculateBill);
  one('.lake-options').hidden = false;
  calculateBill();
  for (const link of article.querySelectorAll('[data-trip]')) {
    link.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      house.value = link.dataset.trip;
      dog.checked = link.dataset.pet === '1';
      dates.value = '2';
      calculateBill();
      requestAnimationFrame(() => house.focus({ preventScroll: true }));
    });
  }

  const calculator = one('.lake-calculator');
  const sliders = [...calculator.querySelectorAll('input[type=range]')];
  one('[data-checkout]').addEventListener('click', () => one('.lake-compare [data-choice="2"]').click());
  function compute() {
    const [count, bill, rate] = sliders.map((slider) => {
      const v = slider.valueAsNumber;
      const percentage = ((v - +slider.min) * 100) / (+slider.max - +slider.min);
      slider.style.setProperty('--ratio', percentage + '%');
      const output = format(v) + slider.dataset.suffix;
      slider.setAttribute('aria-valuetext', output);
      calculator.querySelector('output[for="' + slider.id + '"]').textContent = output;
      return v;
    });
    const savings = Math.round((count * bill * rate) / 100);
    one('#budget').textContent = money(savings);
    one('#formula').textContent = count + ' × ' + money(bill) + ' × ' + rate + '%';
  }
  one('#restore').addEventListener('click', () => {
    sliders.forEach((input) => (input.value = input.defaultValue));
    compute();
  });
  calculator.hidden = false;
  calculator.addEventListener('input', compute);
  compute();
})();
