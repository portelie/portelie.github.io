import unittest

from app import add_note, change_counter, connect, get_counter, handle_update, notes_count


class BotStarterTests(unittest.TestCase):
    def setUp(self):
        self.conn = connect(":memory:")

    def tearDown(self):
        self.conn.close()

    def test_start_returns_menu(self):
        ans = handle_update(self.conn, {"message": {"from": {"id": 1}, "chat": {"id": 1}, "text": "/start"}})
        self.assertIn("демо-бот", ans["text"])
        self.assertIn("Записать заметку", str(ans["reply_markup"]))
        self.assertIn("inline_keyboard", ans["reply_markup"])

    def test_counter_buttons(self):
        upd = {"callback_query": {"id": "1", "from": {"id": 7}, "data": "counter:inc"}}
        self.assertIn("Счётчик: 1", handle_update(self.conn, upd)["text"])
        self.assertIn("Счётчик: 2", handle_update(self.conn, upd)["text"])
        dec = {"callback_query": {"id": "2", "from": {"id": 7}, "data": "counter:dec"}}
        self.assertIn("Счётчик: 1", handle_update(self.conn, dec)["text"])
        self.assertEqual(get_counter(self.conn, 7), 1)

    def test_counter_is_per_user(self):
        change_counter(self.conn, 1, 5)
        self.assertEqual(get_counter(self.conn, 1), 5)
        self.assertEqual(get_counter(self.conn, 2), 0)

    def test_text_saves_note(self):
        ans = handle_update(self.conn, {"message": {"from": {"id": 3}, "chat": {"id": 3}, "text": "Позвонить клиенту"}})
        self.assertIn("Записал: «Позвонить клиенту»", ans["text"])
        self.assertIn("Всего заметок: 1", ans["text"])
        self.assertEqual(notes_count(self.conn, 3), 1)

    def test_stats_command(self):
        add_note(self.conn, 4, "a")
        ans = handle_update(self.conn, {"message": {"from": {"id": 4}, "chat": {"id": 4}, "text": "/stats"}})
        self.assertIn("заметок — 1", ans["text"])


if __name__ == "__main__":
    unittest.main()
