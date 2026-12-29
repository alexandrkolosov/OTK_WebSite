// Автопарк: шесть классов автомобилей стоят в ряд, раскрыт всегда один.
// Мышью класс раскрывается по наведению, с клавиатуры и на телефоне — по нажатию.
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];

const cls = $$('.cls');
const openCls = (c) =>
  cls.forEach((x) => {
    const on = x === c;
    x.classList.toggle('is-on', on);
    $('.cls-tab', x).setAttribute('aria-expanded', on);
  });
cls.forEach((c) => {
  $('.cls-tab', c).addEventListener('click', () => openCls(c));
  c.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') openCls(c);
  });
});
