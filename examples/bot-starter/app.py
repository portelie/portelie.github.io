"""Логика мини-бота: меню, счётчик в SQLite, обработка текста.

Чистые функции без сети — их можно тестировать и запускать в демо-режиме.
"""
import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS counters (
    user_id INTEGER PRIMARY KEY,
    value INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    text TEXT NOT NULL
);
"""

MENU = {
    "inline_keyboard": [
        [{"text": "Плюс", "callback_data": "counter:inc"}, {"text": "Минус", "callback_data": "counter:dec"}],
        [{"text": "Записать заметку", "callback_data": "note:new"}, {"text": "Показать статистику", "callback_data": "stats"}],
    ]
}

CALLBACK_LABELS = {
    "counter:inc": "Плюс",
    "counter:dec": "Минус",
    "note:new": "Записать заметку",
    "stats": "Показать статистику",
}


def connect(db_path):
    path = Path(db_path)
    if path.parent and not path.parent.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def get_counter(conn, user_id):
    row = conn.execute("SELECT value FROM counters WHERE user_id = ?", (user_id,)).fetchone()
    return row["value"] if row else 0


def change_counter(conn, user_id, delta):
    value = get_counter(conn, user_id) + delta
    conn.execute(
        "INSERT INTO counters (user_id, value) VALUES (?, ?) "
        "ON CONFLICT(user_id) DO UPDATE SET value = excluded.value",
        (user_id, value),
    )
    conn.commit()
    return value


def add_note(conn, user_id, text):
    cur = conn.execute("INSERT INTO notes (user_id, text) VALUES (?, ?)", (user_id, text))
    conn.commit()
    return cur.lastrowid


def notes_count(conn, user_id):
    row = conn.execute("SELECT COUNT(*) AS c FROM notes WHERE user_id = ?", (user_id,)).fetchone()
    return row["c"]


def handle_start(conn, user_id):
    return {
        "text": "Привет! Я небольшой демо-бот. Могу считать до бесконечности, записывать заметки и показывать статистику. Что попробуем?",
        "reply_markup": MENU,
    }


def handle_update(conn, update):
    """Принимает update в формате Telegram Bot API, возвращает ответ или None."""
    message = update.get("message")
    callback = update.get("callback_query")

    if message:
        user_id = message["from"]["id"]
        text = (message.get("text") or "").strip()
        if text.startswith("/start"):
            return handle_start(conn, user_id)
        if text.startswith("/stats"):
            return _stats(conn, user_id)
        if text:
            add_note(conn, user_id, text)
            count = notes_count(conn, user_id)
            return {"text": f"Записал: «{text}». Всего заметок: {count}."}
        return None

    if callback:
        user_id = callback["from"]["id"]
        data = callback.get("data", "")
        if data == "counter:inc":
            value = change_counter(conn, user_id, 1)
            return {"text": f"Счётчик: {value}. Так держать!", "reply_markup": MENU}
        if data == "counter:dec":
            value = change_counter(conn, user_id, -1)
            return {"text": f"Счётчик: {value}.", "reply_markup": MENU}
        if data == "note:new":
            return {"text": "Напишите заметку следующим сообщением — сохраню её за вами."}
        if data == "stats":
            return _stats(conn, user_id)
    return None


def _stats(conn, user_id):
    return {
        "text": f"Сейчас у вас так: счётчик — {get_counter(conn, user_id)}, заметок — {notes_count(conn, user_id)}.",
        "reply_markup": MENU,
    }
