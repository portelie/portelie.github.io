# Портфолио portel

Сайт-портфолио разработчика Telegram-ботов: работы, услуги с ориентирами цен, процесс и контакты. Есть русская, английская и украинская версии (переключатель RU/EN/UK в шапке: `index.html`, `en/index.html`, `uk/index.html`, плюс hreflang-альтернативы). Живёт на GitHub Pages:

- проект: **https://portelie.github.io/portfolio/** (репозиторий `portelie/portfolio`)
- основной адрес: **https://portelie.github.io/** (репозиторий `portelie/portelie.github.io`)

## Что внутри

- `index.html`, `en/index.html`, `uk/index.html` — весь сайт на русском, английском и украинском (HTML + CSS + небольшой JS в одном файле каждой версии).
- `assets/` — скриншоты работ (демо бота-магазина, админ-панели, отчёта парсера, запуска на VPS).
- `examples/` — три открытых учебных примера с исходниками и тестами:
  - `bot-starter/` — мини-бот на чистом Python (long polling, inline-кнопки, SQLite, демо без токена, 5 тестов);
  - `price-watch/` — мини-монитор цен (HTML + JSON-состояние + отчёт, 5 тестов);
  - `mini-app/` — Telegram Mini App «Калькулятор заказа бота», один HTML-файл.
- `LICENSE` — MIT.

## Локальный просмотр

```bash
python3 -m http.server 8099 --bind 127.0.0.1
# открыть http://127.0.0.1:8099/
```

Мини-приложение: `http://127.0.0.1:8099/examples/mini-app/`.

## Примеры

```bash
cd examples/bot-starter && python3 -m unittest -v && python3 bot.py --demo
cd examples/price-watch && python3 -m unittest -v && python3 watch.py --demo
```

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
