// Контакты: сборщик запроса. Посетитель выбирает услугу, класс, смену и срок,
// справа собирается готовый текст запроса. Отправить его можно двумя путями:
// заявкой с сайта (POST /api/contact/, приходит в Telegram-чат компании) или
// сообщением в Telegram с уже подставленным текстом.
import { goal } from './analytics.js';

const $ = (s, r = document) => r.querySelector(s);

const form = $('#brief'),
  out = $('#b-out'),
  tg = $('#b-tg'),
  status = $('#b-status'),
  cars = $('#b-cars');

if (form && out && tg) {
  const telegramChat = tg.href;
  /* ── Текст запроса ── */
  const val = (n) => {
    const r = form.querySelector(`input[name="${n}"]:checked`);
    return r ? r.value : '';
  };
  const compose = () => {
    const k = +cars.value,
      many = k >= 50;
    $('#b-cars-out').textContent = many ? '50+' : k;
    const lines = [
      'Здравствуйте! Нужен расчёт транспортного обслуживания.',
      'Услуга: ' + val('svc'),
      'Класс автомобиля: ' + val('cls'),
      'Смена: ' + val('shift'),
      'Автомобилей: ' + (many ? '50 и больше' : k),
      'Срок договора: ' + val('term'),
      'География: ' + val('geo'),
    ];
    const note = $('#b-note').value.trim();
    if (note) lines.push('Комментарий: ' + note);
    const text = lines.join('\n');
    out.textContent = text;
    tg.href = telegramChat + '?text=' + encodeURIComponent(text);
    status.textContent = '';
  };
  form.addEventListener('input', compose);
  form.addEventListener('change', compose);
  compose();

  $('#b-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(out.textContent);
      status.textContent = 'Текст скопирован — вставьте его в письмо или мессенджер.';
    } catch {
      const r = document.createRange();
      r.selectNodeContents(out);
      const g = getSelection();
      g.removeAllRanges();
      g.addRange(r);
      status.textContent = 'Текст выделен — скопируйте его сочетанием Ctrl+C или ⌘C.';
    }
    goal('brief_copy');
  });

  /* ── Заявка с сайта ── */
  const err = $('#lead-error'),
    submit = $('#lead-submit'),
    sent = $('#lead-sent'),
    field = (n) => form.elements[n].value.trim();
  const fail = (msg) => {
    err.textContent = msg;
    err.hidden = false;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const data = {
      name: field('name'),
      company: field('company'),
      phone: field('phone'),
      email: field('email'),
      task: out.textContent,
      website: form.elements.website.value, // ловушка для ботов, человек её не видит
    };
    if (!data.name || (!data.phone && !data.email)) {
      fail('Укажите имя и хотя бы один способ связи — телефон или почту.');
      form.elements[data.name ? 'phone' : 'name'].focus();
      return;
    }

    const label = submit.innerHTML;
    submit.disabled = true;
    submit.textContent = 'Отправляем…';
    try {
      const res = await fetch('/api/contact/', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) throw new Error(body.error || 'error');
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
      goal('lead_form');
    } catch {
      fail('Не удалось отправить заявку. Попробуйте ещё раз или напишите нам в Telegram.');
    } finally {
      submit.disabled = false;
      submit.innerHTML = label;
    }
  });

  $('#lead-reset').addEventListener('click', () => {
    form.reset();
    compose();
    sent.hidden = true;
    form.hidden = false;
  });
}
