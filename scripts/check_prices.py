#!/usr/bin/env python3
"""Съёмка цен Библио-Глобус по ключевым турам Таиланда.

Читает и дописывает data/thailand/price_history.json.
Новая точка в series[].points появляется только если цена за двоих
изменилась. Если цена та же — обновляется last_checked_at (без новой точки).

Запуск из корня репозитория:

    python3 scripts/check_prices.py
    python3 scripts/check_prices.py --dry-run
    python3 scripts/check_prices.py --force-point   # записать точку даже при той же цене

Ничего не бронирует и не отправляет заявки. Цифры только из API BG.
Отслеживаем только серии из price_history.json (сейчас 10 ключевых туров в окне дат), не все отели выдачи BG.

"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

MSK = timezone(timedelta(hours=3))
FLT = "100410000051"
FLT2 = "100510000863"
TID = "211"
UA = "Mozilla/5.0 (compatible; motomov-travel-price-check/1.0)"
REFERER = (
    "https://www.bgoperator.ru/price.shtml?action=price"
    f"&tid={TID}&flt={FLT}&flt2={FLT2}"
)

REPO = Path(__file__).resolve().parent.parent
HISTORY_PATH = REPO / "data" / "thailand" / "price_history.json"
HOTELS_MAP = REPO / "data" / "thailand" / "bg_hotels.json"


def now_msk() -> datetime:
    return datetime.now(MSK)


def price_url(id_price: str, departure: str, nights: int) -> str:
    return (
        f"https://www.bgoperator.ru/site?action=price&tid={TID}"
        f"&flt={FLT}&flt2={FLT2}&id_price={id_price}"
        f"&data={departure}&f7={nights}&xml=11"
    )


def load_hotel_names() -> dict[str, str]:
    names: dict[str, str] = {}
    if not HOTELS_MAP.exists():
        return names
    try:
        raw = json.loads(HOTELS_MAP.read_text(encoding="utf-8"))
    except Exception:
        return names
    if not isinstance(raw, dict):
        return names
    for arr in raw.values():
        if not isinstance(arr, list):
            continue
        for item in arr:
            if isinstance(item, list) and len(item) >= 2 and isinstance(item[1], dict):
                names[str(item[0])] = item[1].get("name") or ""
    return names


def hotel_split(entry: dict, names: dict[str, str]) -> str:
    parts: list[str] = []

    def add(duration_key: str, id_key: str, name_key: str) -> None:
        dur = entry.get(duration_key)
        hid = entry.get(id_key)
        name = entry.get(name_key) or names.get(str(hid or ""), None)
        if dur and name:
            parts.append(f"{name} {dur}н")
        elif dur and hid:
            parts.append(f"{hid} {dur}н")

    add("b_duration", "b_id_h", "b_hotel")
    add("ab_duration", "ab_id_h", "ab_hotel")
    add("ba_duration", "ba_id_h", "ba_hotel")
    add("a_duration", "a_id_h", "a_hotel")
    main = names.get(str(entry.get("id_hotel") or ""), entry.get("hotel_name") or entry.get("id_hotel"))
    o_dur = entry.get("o_duration") or entry.get("duration")
    if main and o_dur and (entry.get("b_duration") or entry.get("ba_duration") or entry.get("ab_duration")):
        parts.append(f"{main} {o_dur}н")
    elif main and not parts:
        parts.append(f"{main} {o_dur}н" if o_dur else str(main))
    return " + ".join(parts) if parts else (str(main) if main else "")


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": UA, "Referer": REFERER, "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        raw = resp.read()
    return json.loads(raw.decode("utf-8"))


def cheapest_offer(payload: dict, names: dict[str, str]) -> dict:
    entries = payload.get("entries") or []
    if not entries:
        raise RuntimeError("пустая выдача BG (нет entries)")

    def rur(e: dict) -> int:
        prices = e.get("prices") or []
        if not prices:
            return 10**12
        return int(prices[0]["RUR"])

    offer = min(entries, key=rur)
    price = rur(offer)
    if price >= 10**12:
        raise RuntimeError("у предложений нет поля RUR")
    return {
        "price_for_two_rub": price,
        "hotel": hotel_split(offer, names),
        "room": offer.get("room"),
        "quota": offer.get("quota"),
        "n_offers_first_page": len(entries),
        "next_page": bool(payload.get("next_page")),
    }


def fmt_money(n: int) -> str:
    return f"{n:,}".replace(",", " ") + " ₽"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Съёмка цен BG по ключевым турам Таиланда")
    parser.add_argument("--dry-run", action="store_true", help="не записывать файл, только отчёт")
    parser.add_argument("--force-point", action="store_true", help="добавить точку, даже если цена не изменилась")
    args = parser.parse_args(argv)

    if not HISTORY_PATH.exists():
        print(f"Нет файла {HISTORY_PATH}", file=sys.stderr)
        return 2

    hist = json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
    series = hist.get("series") or []
    if not series:
        print("В price_history.json нет series для проверки", file=sys.stderr)
        return 2

    names = load_hotel_names()
    now = now_msk()
    now_iso = now.isoformat(timespec="seconds")
    checked = now.strftime("%Y-%m-%d")
    changes: list[str] = []
    unchanged: list[str] = []
    errors: list[str] = []

    for s in series:
        if s.get("tracked") is False:
            continue
        sid = s.get("id") or s.get("label") or "?"
        try:
            id_price = str(s["id_price"])
            dep = s["departure_date"]
            nights = int(s["nights"])
            url = price_url(id_price, dep, nights)
            payload = fetch_json(url)
            offer = cheapest_offer(payload, names)
            new_price = offer["price_for_two_rub"]
            old_price = s.get("last_price_for_two_rub")
            s["last_checked_at"] = now_iso
            point = {
                "at": now_iso,
                "checked_at": checked,
                "price_for_two_rub": new_price,
                "hotel": offer["hotel"],
                "room": offer["room"],
                "quota": offer["quota"],
                "source": url,
            }
            if old_price is None or new_price != old_price or args.force_point:
                s.setdefault("points", []).append(point)
                s["last_price_for_two_rub"] = new_price
                if old_price is None:
                    changes.append(f"{sid}: первая цена {fmt_money(new_price)}")
                elif new_price != old_price:
                    delta = new_price - old_price
                    sign = "+" if delta > 0 else ""
                    changes.append(
                        f"{sid}: {fmt_money(old_price)} → {fmt_money(new_price)} ({sign}{fmt_money(delta)})"
                    )
                else:
                    unchanged.append(f"{sid}: {fmt_money(new_price)} (точка записана принудительно)")
            else:
                unchanged.append(f"{sid}: без изменений, {fmt_money(new_price)}")
        except Exception as exc:
            errors.append(f"{sid}: {exc}")

    hist["updated_at"] = now_iso
    hist["timezone"] = "Europe/Moscow"

    if not args.dry_run:
        HISTORY_PATH.write_text(
            json.dumps(hist, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    print(f"Проверка {now_iso} (Europe/Moscow)")
    print(f"Файл: {HISTORY_PATH}" + (" [dry-run, не записан]" if args.dry_run else ""))
    print(f"Изменения: {len(changes)}")
    for line in changes:
        print("  *", line)
    print(f"Без изменений: {len(unchanged)}")
    for line in unchanged:
        print("  *", line)
    if errors:
        print(f"Ошибки: {len(errors)}")
        for line in errors:
            print("  !", line)
        return 1
    if not changes and not unchanged:
        print("Нечего проверять.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
