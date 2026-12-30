"""Мини-монитор цен на чистом Python: разбор карточек, сравнение, отчёт.

Запуск:
    python watch.py --demo
    python watch.py --url https://example.com/catalog --item-class card --title-class name --price-class price
"""
import argparse
import json
import os
import re
import urllib.request
from html.parser import HTMLParser

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"


class CardParser(HTMLParser):
    """Собирает карточки товаров по CSS-классам item/title/price."""

    def __init__(self, item_class, title_class, price_class):
        super().__init__(convert_charrefs=True)
        self.item_class = item_class
        self.title_class = title_class
        self.price_class = price_class
        self.depth = 0
        self.item_depth = None
        self.field = None
        self.buf = []
        self.current = None
        self.items = []

    def _has(self, attrs, name):
        classes = dict(attrs).get("class", "").split()
        return name in classes

    def handle_starttag(self, tag, attrs):
        self.depth += 1
        if self.item_depth is None:
            if self._has(attrs, self.item_class):
                self.item_depth = self.depth
                self.current = {"title": "", "price": None, "link": ""}
                if tag == "a":
                    self.current["link"] = dict(attrs).get("href", "")
            return
        if self.current is None:
            return
        if self.field is None:
            if tag == "a" and not self.current["link"]:
                self.current["link"] = dict(attrs).get("href", "")
            if self._has(attrs, self.title_class):
                self.field, self.buf = "title", []
            elif self._has(attrs, self.price_class):
                self.field, self.buf = "price", []

    def handle_data(self, data):
        if self.field is not None:
            self.buf.append(data)

    def handle_endtag(self, tag):
        if self.item_depth is None:
            return
        if self.field is not None and self.depth == self.item_depth + 1:
            text = " ".join("".join(self.buf).split())
            if self.field == "title":
                self.current["title"] = text
            else:
                self.current["price"] = parse_price(text)
            self.field = None
        if self.depth == self.item_depth:
            if self.current and (self.current["title"] or self.current["price"] is not None):
                self.items.append(self.current)
            self.current = None
            self.item_depth = None
        self.depth -= 1


PRICE_RE = re.compile(r"\d[\d\s\u00a0.,]*")


def parse_price(text):
    if text is None:
        return None
    m = PRICE_RE.search(str(text))
    if not m:
        return None
    num = m.group(0).strip().replace("\u00a0", "").replace(" ", "").replace(",", ".")
    if num.count(".") > 1:
        head, _, tail = num.rpartition(".")
        num = head.replace(".", "") + "." + tail
    try:
        return round(float(num), 2)
    except ValueError:
        return None


def parse_catalog(html, item_class="card", title_class="name", price_class="price"):
    parser = CardParser(item_class, title_class, price_class)
    parser.feed(html or "")
    parser.close()
    result = {}
    for item in parser.items:
        key = item["link"] or item["title"]
        if key:
            result[key] = {"title": item["title"], "price": item["price"]}
    return result


def fmt_price(price):
    if price is None:
        return "—"
    text = f"{price:,.2f}".rstrip("0").rstrip(".").replace(",", " ")
    return text + " ₽"


def diff(old, new):
    added, removed, changed = [], [], []
    for key, item in new.items():
        if key not in old:
            added.append({"key": key, **item})
        elif old[key]["price"] != item["price"]:
            changed.append({"key": key, "title": item["title"] or old[key]["title"],
                            "old": old[key]["price"], "new": item["price"]})
    for key, item in old.items():
        if key not in new:
            removed.append({"key": key, **item})
    return {"added": added, "removed": removed, "changed": changed}


def _change_line(item):
    title = item["title"] or item["key"]
    old, new = item["old"], item["new"]
    if old is None:
        return f"  Появилась цена: {title} — {fmt_price(new)}"
    if new is None:
        return f"  Пропала цена: {title} — было {fmt_price(old)}"
    if new < old:
        return f"  Подешевело: {title} — было {fmt_price(old)}, стало {fmt_price(new)}"
    return f"  Подорожало: {title} — было {fmt_price(old)}, стало {fmt_price(new)}"


def format_report(result, total=None, title=None):
    added, changed, removed = result["added"], result["changed"], result["removed"]
    if total is None:
        total = len(added) + len(changed) + len(removed)
    head = f"Проверил каталог: {total} {_plural(total, 'товар', 'товара', 'товаров')}."
    if not (added or changed or removed):
        return f"{head} Всё без изменений — цены и наличие те же."
    lines = [f"{head} Нашёл изменения:"]
    for it in added:
        lines.append(f"  Новинка: {it['title'] or it['key']} — {fmt_price(it['price'])}")
    for it in changed:
        lines.append(_change_line(it))
    for it in removed:
        lines.append(f"  Пропало из продажи: {it['title'] or it['key']}")
    return "\n".join(lines)


def _plural(n, one, few, many):
    n = abs(int(n)) % 100
    if 11 <= n <= 14:
        return many
    n = n % 10
    if n == 1:
        return one
    if 2 <= n <= 4:
        return few
    return many


def load_state(path):
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save_state(path, state):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", errors="replace")


def run_demo():
    base = os.path.join(os.path.dirname(os.path.abspath(__file__)), "demo")
    old = parse_catalog(open(os.path.join(base, "catalog_old.html"), encoding="utf-8").read())
    new = parse_catalog(open(os.path.join(base, "catalog_new.html"), encoding="utf-8").read())
    print("Демо: сравниваю вчерашний снимок каталога с сегодняшним.\n")
    print(format_report(diff(old, new), total=len(new)))


def main():
    parser = argparse.ArgumentParser(description="Мини-монитор цен без зависимостей")
    parser.add_argument("--demo", action="store_true", help="сравнить демо-каталоги")
    parser.add_argument("--url")
    parser.add_argument("--item-class", default="card")
    parser.add_argument("--title-class", default="name")
    parser.add_argument("--price-class", default="price")
    parser.add_argument("--state", default="data/state.json")
    args = parser.parse_args()
    if args.demo or not args.url:
        run_demo()
        return
    print(f"Проверяю {args.url} ...")
    html = fetch(args.url)
    current = parse_catalog(html, args.item_class, args.title_class, args.price_class)
    previous = load_state(args.state)
    print(format_report(diff(previous, current), total=len(current)))
    save_state(args.state, current)
    print("Снимок сохранён — в следующий раз сравню с ним.")


if __name__ == "__main__":
    main()
