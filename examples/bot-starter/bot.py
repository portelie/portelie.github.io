"""Мини-бот на чистом Python (без зависимостей): long polling Bot API.

Запуск:
    python bot.py --demo          # офлайн-демо без токена
    python bot.py                 # боевой режим, BOT_TOKEN из .env
"""
import argparse
import json
import os
import time
import urllib.parse
import urllib.request

from app import CALLBACK_LABELS, connect, handle_update

API = "https://api.telegram.org/bot{token}/{method}"


def load_env(path=".env"):
    if not os.path.exists(path):
        return
    for line in open(path, encoding="utf-8", errors="ignore"):
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


def api_call(token, method, payload=None, timeout=40):
    data = urllib.parse.urlencode(payload or {}).encode()
    req = urllib.request.Request(API.format(token=token, method=method), data=data)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode())


def send_answer(token, chat_id, answer):
    payload = {"chat_id": chat_id, "text": answer["text"]}
    if answer.get("reply_markup"):
        payload["reply_markup"] = json.dumps(answer["reply_markup"])
    return api_call(token, "sendMessage", payload)


def run_polling(token, db_path):
    conn = connect(db_path)
    offset = 0
    print("Бот запущен. Ctrl+C — остановить.")
    while True:
        try:
            res = api_call(token, "getUpdates", {"offset": offset, "timeout": 25})
            for update in res.get("result", []):
                offset = update["update_id"] + 1
                answer = handle_update(conn, update)
                if answer:
                    chat_id = (update.get("message") or update.get("callback_query"))["chat"]["id"]
                    if update.get("callback_query"):
                        api_call(token, "answerCallbackQuery", {"callback_query_id": update["callback_query"]["id"]})
                    send_answer(token, chat_id, answer)
        except KeyboardInterrupt:
            break
        except Exception as e:
            print("Ошибка сети:", e)
            time.sleep(2)
    conn.close()


def run_demo(db_path="demo.db"):
    conn = connect(db_path)
    script = [
        {"message": {"from": {"id": 1}, "chat": {"id": 1}, "text": "/start"}},
        {"callback_query": {"id": "1", "from": {"id": 1}, "data": "counter:inc"}},
        {"callback_query": {"id": "2", "from": {"id": 1}, "data": "counter:inc"}},
        {"message": {"from": {"id": 1}, "chat": {"id": 1}, "text": "Купить ключ на 30 дней"}},
        {"callback_query": {"id": "3", "from": {"id": 1}, "data": "stats"}},
    ]
    for update in script:
        answer = handle_update(conn, update)
        if "callback_query" in update:
            label = CALLBACK_LABELS.get(update["callback_query"]["data"], update["callback_query"]["data"])
            print(f"Вы: нажал «{label}»")
        else:
            print(f"Вы: {update['message']['text']}")
        print(f"Бот: {answer['text'] if answer else '(промолчал)'}")
        print()
    conn.close()


def main():
    parser = argparse.ArgumentParser(description="Мини-бот на чистом Python")
    parser.add_argument("--demo", action="store_true", help="офлайн-демо без токена")
    parser.add_argument("--db", default="data/demo.db")
    args = parser.parse_args()
    if args.demo:
        run_demo(args.db)
        return
    load_env()
    token = os.getenv("BOT_TOKEN", "")
    if not token:
        raise SystemExit("BOT_TOKEN не задан: скопируйте .env.example в .env")
    run_polling(token, os.getenv("DB_PATH", args.db))


if __name__ == "__main__":
    main()
