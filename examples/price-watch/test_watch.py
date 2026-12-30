import unittest

from watch import diff, format_report, parse_catalog, parse_price


HTML = """
<div class="card"><a class="name" href="/a">Товар A</a><span class="price">1 250,50 ₽</span></div>
<div class="card"><a class="name" href="/b">Товар B</a><span class="price">от 990 руб.</span></div>
"""


class PriceWatchTests(unittest.TestCase):
    def test_parse_price(self):
        self.assertEqual(parse_price("2 990 ₽"), 2990.0)
        self.assertEqual(parse_price("1 250,50 ₽"), 1250.5)
        self.assertEqual(parse_price("от 990 руб."), 990.0)
        self.assertIsNone(parse_price("по запросу"))

    def test_parse_catalog(self):
        items = parse_catalog(HTML)
        self.assertEqual(set(items), {"/a", "/b"})
        self.assertEqual(items["/a"]["title"], "Товар A")
        self.assertEqual(items["/a"]["price"], 1250.5)

    def test_diff(self):
        old = {"/a": {"title": "Товар A", "price": 1000.0}, "/b": {"title": "Товар B", "price": 500.0}}
        new = {"/a": {"title": "Товар A", "price": 900.0}, "/c": {"title": "Товар C", "price": 300.0}}
        res = diff(old, new)
        self.assertEqual(len(res["added"]), 1)
        self.assertEqual(len(res["changed"]), 1)
        self.assertEqual(len(res["removed"]), 1)
        self.assertEqual(res["changed"][0]["new"], 900.0)

    def test_report(self):
        res = {"added": [{"key": "/c", "title": "Товар C", "price": 300.0}],
               "changed": [{"key": "/a", "title": "Товар A", "old": 1000.0, "new": 900.0},
                           {"key": "/b", "title": "Товар B", "old": 500.0, "new": 700.0}],
               "removed": [{"key": "/d", "title": "Товар D", "price": 100.0}]}
        text = format_report(res, total=3)
        self.assertIn("Проверил каталог: 3 товара", text)
        self.assertIn("Новинка: Товар C — 300 ₽", text)
        self.assertIn("Подешевело: Товар A — было 1 000 ₽, стало 900 ₽", text)
        self.assertIn("Подорожало: Товар B — было 500 ₽, стало 700 ₽", text)
        self.assertIn("Пропало из продажи: Товар D", text)

    def test_no_changes(self):
        text = format_report({"added": [], "changed": [], "removed": []}, total=1)
        self.assertIn("1 товар", text)
        self.assertIn("Всё без изменений", text)


if __name__ == "__main__":
    unittest.main()
