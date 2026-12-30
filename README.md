# Портфолио portel

Сайт-портфолио разработчика Telegram-ботов: работы, услуги с ориентирами цен, процесс и контакты. Есть русская, английская и украинская версии (переключатель RU/EN/UA в шапке: `index.html`, `en/index.html`, `uk/index.html`, плюс hreflang-альтернативы). Живёт на GitHub Pages:

- проект: **https://portelie.github.io/portfolio/** (репозиторий `portelie/portfolio`)
- основной адрес: **https://portelie.github.io/** (репозиторий `portelie/portelie.github.io`)

## Что внутри

- `index.html`, `en/index.html`, `uk/index.html` — главная на русском, английском и украинском (HTML + CSS + небольшой JS в одном файле каждой версии).
- `contacts/index.html`, `en/contacts/index.html`, `uk/contacts/index.html` — отдельная страница контактов: визитка, три канала связи с копированием, шаблон первого сообщения (общие `assets/contacts.css` и `assets/contacts.js`).
- `assets/demo-*.jpg` — скриншоты демо-сайтов для карточек в разделе «Примеры сайтов».
- `assets/` — скриншоты работ (демо бота-магазина, админ-панели, отчёта парсера, запуска на VPS).
- `examples/` — открытые примеры и учебные проекты с исходниками:
  - `bot-starter/` — мини-бот на чистом Python (long polling, inline-кнопки, SQLite, демо без токена, 5 тестов);
  - `price-watch/` — мини-монитор цен (HTML + JSON-состояние + отчёт, 5 тестов);
  - `mini-app/` — Telegram Mini App «Калькулятор заказа бота», один HTML-файл;
  - `restaurant/` — демо-лендинг бистро с открытой кухней: меню на кухонных тикетах, план зала, бронирование с живым тикетом (один HTML-файл);
  - `koji/` — полноценный клиентский сайт ресторана KŌJI (EN): главная, меню с фильтрами и печатью, саке-карта с подбором, история, визит с картой и FAQ, 404, общие стили и скрипты, robots.txt и sitemap.xml. Без онлайн-заказа и бронирования;
  - `minecraft/` — лендинг Minecraft-сервера в стиле титульного экрана: копирование IP, чек-лист первого вечера, режимы, правила и команды, расписание событий, FAQ (один HTML-файл).
- `LICENSE` — MIT.

## Локальный просмотр

```bash
python3 -m http.server 8099 --bind 127.0.0.1
# открыть http://127.0.0.1:8099/
```

Мини-приложение: `http://127.0.0.1:8099/examples/mini-app/`. Демо-сайты: `http://127.0.0.1:8099/examples/restaurant/`, `http://127.0.0.1:8099/examples/koji/` и `http://127.0.0.1:8099/examples/minecraft/`.

## Примеры

```bash
cd examples/bot-starter && python3 -m unittest -v && python3 bot.py --demo
cd examples/price-watch && python3 -m unittest -v && python3 watch.py --demo
```

## Страницы

- Главная: `/` (RU), `/en/`, `/uk/`
- Контакты: `/contacts/` (RU), `/en/contacts/`, `/uk/contacts/`
- Примеры: `/examples/restaurant/`, `/examples/koji/`, `/examples/minecraft/`, `/examples/mini-app/`

## Контакты

- FunPay: https://funpay.com/users/12035071/
- Telegram: https://t.me/portelie (@portelie)
- GitHub: https://github.com/portelie

## Дизайн

Направление: инженерный чертёж и мастерская — тёплая бумага, тёмные чернила, синь как единственный акцент, чертёжная сетка и штамп-спецификация под окном продукта.

## English

English version of the site: `/en/` (on the project site — https://portelie.github.io/portfolio/en/).

## Українська

Українська версія сайту: `/uk/` (на проектному сайті — https://portelie.github.io/portfolio/uk/).
