// Общие мелочи для всех страниц: счётчики, подсветка карточек, мобильное меню
// в старых браузерах и цели аналитики. Без этого файла сайт остаётся рабочим:
// числа, ссылки и меню есть в разметке.
import { goal } from './analytics.js';

const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ── Счётчики: в разметке стоит итоговое число, скрипт только «докручивает» его ── */
if (!reduce) {
  const cnt = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        cnt.unobserve(e.target);
        const el = e.target,
          raw = el.dataset.count,
          to = +raw,
          dec = (raw.split('.')[1] || '').length,
          t0 = performance.now();
        const run = (t) => {
          const k = Math.min(1, (t - t0) / 1200),
            val = k < 1 ? to * (1 - Math.pow(1 - k, 4)) : to;
          el.textContent = val.toFixed(dec).replace('.', ',');
          if (k < 1) requestAnimationFrame(run);
        };
        requestAnimationFrame(run);
      }),
    { threshold: 0.6 },
  );
  $$('[data-count]').forEach((el) => cnt.observe(el));
}

/* ── Подсветка карточек под курсором ── */
document.addEventListener(
  'pointermove',
  (e) => {
    const c = e.target.closest && e.target.closest('.spot');
    if (!c) return;
    const b = c.getBoundingClientRect();
    c.style.setProperty('--mx', e.clientX - b.left + 'px');
    c.style.setProperty('--my', e.clientY - b.top + 'px');
  },
  { passive: true },
);

/* ── Мобильное меню: браузеры без popover открывают его классом ── */
const menu = $('#menu'),
  burger = $('.burger');
if (menu && burger && !('popover' in HTMLElement.prototype)) {
  const set = (on) => {
    menu.classList.toggle('is-open', on);
    burger.setAttribute('aria-expanded', on);
  };
  burger.addEventListener('click', () => set(!menu.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
}

/* ── Цели аналитики: звонок, Telegram, почта ── */
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (href.startsWith('tel:')) goal('phone_click');
  else if (href.includes('t.me/')) goal('telegram_click');
  else if (href.startsWith('mailto:')) goal('email_click');
});
