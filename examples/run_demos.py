#!/usr/bin/env python3
"""Один запуск, чтобы посмотреть все три пробника.

    python3 run_demos.py
"""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def section(title):
    print()
    print("=" * 56)
    print(title)
    print("=" * 56, flush=True)


def main():
    py = sys.executable
    section("1. Мини-бот: диалог без токена")
    subprocess.run(
        [py, "bot.py", "--demo", "--db", os.path.join(ROOT, "bot-starter", "data", "demo.db")],
        cwd=os.path.join(ROOT, "bot-starter"),
        check=False,
    )
    section("2. Монитор цен: что изменилось в каталоге")
    subprocess.run([py, "watch.py", "--demo"], cwd=os.path.join(ROOT, "price-watch"), check=False)
    section("3. Mini App «Калькулятор заказа бота»")
    print("Откройте в браузере:", os.path.join(ROOT, "mini-app", "index.html"))
    print("Или онлайн: https://portelie.github.io/portfolio/examples/mini-app/")


if __name__ == "__main__":
    main()
