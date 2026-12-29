# ОТК — сайт корпоративного транспортного обслуживания

Сайт компании ОТК (otktrans.ru): услуги, автопарк, кейсы, блог, контакты с формой
заявки. Собран на **Astro**; дизайн — «диспетчерская»: светлая «бумага», тёмные
«экраны» со схемой маршрутов и табло, узкие заголовки капителью. Все стили — в
одном файле `src/styles/global.css`, цвета и шрифты меняются через переменные
в `:root`.

## Стек

- **Astro 5** — статическая генерация страниц (SEO, скорость), плюс один
  серверный endpoint для формы (адаптер `@astrojs/node`).
- Обычный CSS без фреймворков; стили встраиваются в каждую страницу.
- Шрифты Sofia Sans Extra Condensed, Onest и Martian Mono лежат в
  `public/fonts/` (лицензия OFL) — сайт не обращается к внешним CDN.

## Разработка

```bash
npm install
npm run dev        # http://localhost:4321
```

## Сборка и запуск

```bash
npm run build      # → dist/client (статика) + dist/server/entry.mjs (Node-сервер)
npm run start      # запускает Node-сервер (по умолчанию порт 4321)
```

Все контентные страницы пререндерятся в статику; `/api/contact/` — серверный
маршрут внутри Node-сервера (адаптер `@astrojs/node`, standalone).

## Деплой (VPS, Yandex Cloud)

Сайт разворачивается на своём сервере в РФ (без внешних CDN). Полная
пошаговая инструкция — **[docs/DEPLOY-YANDEX-VPS.md](docs/DEPLOY-YANDEX-VPS.md)**.

Кратко: Nginx (TLS/gzip/кэш) отдаёт статику из `dist/client` и проксирует
`/api/` в Node-сервер (`systemd`-служба). Секреты Telegram — в `/opt/otk/.env`.
Обновление: `git pull && npm ci && npm run build && sudo systemctl restart otk`.

## Форма заявки → Telegram

Форма на `/kontakty/` отправляет заявку в Telegram через бота. Задайте секреты
в `.env` (см. `.env.example`):

```
TELEGRAM_BOT_TOKEN=токен_от_@BotFather
TELEGRAM_CHAT_ID=id_чата_или_группы
```

- Токен — у [@BotFather](https://t.me/BotFather).
- `chat_id` — напишите боту (или добавьте в группу) и откройте
  `https://api.telegram.org/bot<ТОКЕН>/getUpdates`, возьмите `chat.id`
  (для группы — со знаком минус).

Без заданных секретов endpoint возвращает контролируемую ошибку, а форма
показывает пользователю сообщение «не удалось отправить» (токен не раскрывается).
Проверка: `POST /api/contact/` c JSON `{name, phone|email, company?, task?}`.

## Чат в Telegram

Кнопки сайта открывают бота из `src/lib/site.ts`. При первом обращении клиент
нажимает «Запустить» и пишет своё сообщение. Служба `otk-telegram-inbox` передаёт
его в закрытую группу заявок. Сотрудник выбирает «Ответить» на сообщении клиента
в группе. Ответ уходит в личный диалог с ботом. Обычные сообщения группы и ответы
на заявки из веб-формы остаются внутри группы.

Служба использует Python 3.11+, системный SQLite и те же переменные окружения,
что и форма. На сервере с сайтом в `/opt/otk` установите
`deploy/otk-telegram-inbox.service` в `/etc/systemd/system/`, затем выполните
`systemctl daemon-reload` и `systemctl enable --now otk-telegram-inbox`.
После обновления обработчика перезапустите службу. Запускайте только один
экземпляр для бота без webhook. В SQLite хранятся идентификаторы для ответов
за последние 30 дней. Тексты переписки в базу не записываются.

Проверка без отправки сообщений — `python3 -B -m unittest discover -s scripts`.

## Структура

```
src/
  layouts/      BaseLayout.astro (SEO, JSON-LD, шапка, подвал), ArticleLayout.astro (статья блога)
  components/   Header, Footer, CtaBand (призыв перед подвалом), Sprite (значки и логотип)
  pages/        index, uslugi, uslugi/[slug], avtopark, keysy, o-kompanii, kontakty,
                politika-konfidencialnosti, 404, blog/ (лента + статьи),
                api/contact.ts (заявка → Telegram), sitemap.xml.ts (карта сайта)
  lib/          site.ts (контакты, реквизиты, меню), services.ts (услуги),
                articles.ts (статьи блога), seo.ts (микроразметка), typo.ts (типографика)
  scripts/      site.js (общее), home.js (схема и табло), fleet.js, brief.js (заявка),
                analytics.js (цели Метрики и GA)
  styles/       global.css (вся дизайн-система), fonts.css
public/         fonts/, logo.svg, favicon.svg, og-cover.jpg, robots.txt, llms.txt
docs/           DEPLOY-YANDEX-VPS.md — деплой; SEO-AND-AI.md — поиск и ИИ-ассистенты
```

Что где менять:

- **Телефон, почта, адрес, реквизиты, пункты меню** — `src/lib/site.ts`.
- **Услуга** (тексты, условия, FAQ) — `src/lib/services.ts`; страница услуги,
  подвал, микроразметка и карта сайта обновятся сами. Тексты во вкладках на
  главной (`src/pages/index.astro`) правятся отдельно.
- **Новая статья** — файл `src/pages/blog/<slug>.astro` по образцу соседних
  и запись в `src/lib/articles.ts`; лента, ссылки «Дальше», микроразметка
  и карта сайта подхватят её сами.
- **Карта сайта** собирается при `npm run build` (`/sitemap.xml`), вручную её
  вести не нужно.

URL-схема — русские слаги (`/uslugi/`, `/avtopark/`, `/keysy/`, `/o-kompanii/`,
`/kontakty/`, `/blog/<slug>/`), все адреса заканчиваются на `/`.

Исходный дизайн-экспорт лежит локально в `source/` (в git не коммитится).
