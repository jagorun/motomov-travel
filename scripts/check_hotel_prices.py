#!/usr/bin/env python3
"""Съёмка цен отелей на даты поездки.

Читает и дописывает data/thailand/hotel_price_history.json.
Новая точка в series[].points появляется только если цена за ночь
изменилась. Если цена та же — обновляется last_checked_at (без новой точки).

Живые цены Google Hotel Search / Booking / Ostrovok из cron через обычный
curl, как правило, не получить (JS, антибот). Встроенный HotelSearch
в этой среде тоже может быть недоступен. Поэтому скрипт:

  1) не ходит сам на площадки по умолчанию;
  2) принимает снимок --from-snapshot snapshot.json и аккуратно вливает его.

Формат снимка — список объектов:

    {
      "id": "kokotel_pattaya_south_beach",   # или name
      "price_per_night_rub": 1806,
      "price_display": "20 €",
      "currency": "EUR",
      "per_night_eur": 20,
      "source": "Google Hotel Search",
      "url": "https://...",
      "note": "цены от, 2 взрослых, 07–22.02.2027",
      "checkin": "2027-02-07",
      "checkout": "2027-02-22",
      "nights": 15,
      "adults": 2
    }

Запуск из корня репозитория:

    python3 scripts/check_hotel_prices.py --dry-run
    python3 scripts/check_hotel_prices.py --from-snapshot path.json
    python3 scripts/check_hotel_prices.py --from-snapshot path.json --force-point

Ничего не бронирует. Цифры только из переданного снимка (или уже лежащих данных).
Цены туров BG по-прежнему снимает scripts/check_prices.py.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

MSK = timezone(timedelta(hours=3))
REPO = Path(__file__).resolve().parent.parent
HISTORY_PATH = REPO / "data" / "thailand" / "hotel_price_history.json"
HOTELS_PATH = REPO / "data" / "thailand" / "archive" / "hotels_nov2026.json"


def now_msk() -> datetime:
    return datetime.now(MSK)


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data: dict) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def series_by_id(hist: dict) -> dict:
    return {s["id"]: s for s in hist.get("series") or [] if s.get("id")}


def rub_price(item: dict):
    if item.get("price_per_night_rub") is not None:
        return int(round(float(item["price_per_night_rub"])))
    if item.get("per_night_rub") is not None:
        return int(round(float(item["per_night_rub"])))
    if item.get("per_night_rub_converted") is not None:
        return int(round(float(item["per_night_rub_converted"])))
    return None


def apply_snapshot(hist: dict, snapshot: list, *, force_point: bool, at: str) -> tuple[int, int, int]:
    index = series_by_id(hist)
    # also allow lookup by name
    by_name = { (s.get("name") or "").lower(): s for s in hist.get("series") or [] }
    changed = unchanged = created = 0
    for raw in snapshot:
        sid = raw.get("id") or raw.get("hotel_id")
        name = (raw.get("name") or "").strip()
        series = index.get(sid) if sid else None
        if series is None and name:
            series = by_name.get(name.lower())
        price = rub_price(raw)
        if price is None:
            print(f"  ! пропуск {sid or name}: нет цены в рублях")
            continue
        checkin = raw.get("checkin") or (hist.get("dates") or {}).get("checkin")
        checkout = raw.get("checkout") or (hist.get("dates") or {}).get("checkout")
        point = {
            "at": at,
            "checked_at": at[:10],
            "price_per_night_rub": price,
            "price_display": raw.get("price_display"),
            "currency": raw.get("currency"),
            "per_night_eur": raw.get("per_night_eur"),
            "source": raw.get("source"),
            "url": raw.get("url") or raw.get("link"),
            "note": raw.get("note"),
            "checkin": checkin,
            "checkout": checkout,
            "nights": raw.get("nights") or (hist.get("dates") or {}).get("nights"),
            "adults": raw.get("adults") or (hist.get("dates") or {}).get("adults"),
        }
        if series is None:
            series = {
                "id": sid or name.lower().replace(" ", "_"),
                "hotel_id": sid,
                "name": name or sid,
                "destination": raw.get("destination"),
                "checkin": checkin,
                "checkout": checkout,
                "nights": point["nights"],
                "adults": point["adults"],
                "tracked": True,
                "last_price_per_night_rub": price,
                "last_checked_at": at,
                "points": [point],
            }
            hist.setdefault("series", []).append(series)
            index[series["id"]] = series
            created += 1
            print(f"  + новая серия {series['id']}: {price} ₽")
            continue
        last = series.get("last_price_per_night_rub")
        series["last_checked_at"] = at
        if force_point or last != price:
            series.setdefault("points", []).append(point)
            series["last_price_per_night_rub"] = price
            changed += 1
            delta = "" if last is None else f" (было {last} ₽)"
            print(f"  * {series['id']}: {price} ₽{delta}")
        else:
            unchanged += 1
            print(f"  * {series['id']}: без изменений, {price} ₽")
    return changed, unchanged, created


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--dry-run", action="store_true", help="отчёт без записи файла")
    p.add_argument("--force-point", action="store_true", help="записать точку, даже если цена та же")
    p.add_argument("--from-snapshot", metavar="PATH", help="JSON-снимок цен (список или {items: [...]})")
    args = p.parse_args()

    if not HISTORY_PATH.exists():
        print(f"Нет файла {HISTORY_PATH}", file=sys.stderr)
        return 1
    hist = load_json(HISTORY_PATH)
    at = now_msk().isoformat(timespec="seconds")
    print(f"Проверка {at} (Europe/Moscow)")
    print(f"Файл: {HISTORY_PATH}" + (" [dry-run, не записан]" if args.dry_run else ""))

    if not args.from_snapshot:
        n = len(hist.get("series") or [])
        awaiting = hist.get("awaiting_price") or []
        print(
            "Снимок не передан: живые площадки сами по себе не опрашиваются.\n"
            f"Сейчас в истории {n} серий, ожидают первую цену: {len(awaiting)}.\n"
            "Передайте --from-snapshot, если есть новый съём (HotelSearch / ручная проверка)."
        )
        for s in hist.get("series") or []:
            print(f"  * {s.get('id')}: {s.get('last_price_per_night_rub')} ₽, проверено {s.get('last_checked_at')}")
        return 0

    snap_path = Path(args.from_snapshot)
    raw = json.loads(snap_path.read_text(encoding="utf-8"))
    if isinstance(raw, dict):
        snapshot = raw.get("items") or raw.get("hotels") or raw.get("snapshot") or []
    else:
        snapshot = raw
    if not isinstance(snapshot, list):
        print("Снимок должен быть списком или объектом с items/hotels/snapshot", file=sys.stderr)
        return 1

    changed, unchanged, created = apply_snapshot(hist, snapshot, force_point=args.force_point, at=at)
    print(f"Изменения: {changed}\nБез изменений: {unchanged}\nНовых серий: {created}")
    if not args.dry_run:
        hist["checked_at"] = at[:10]
        save_json(HISTORY_PATH, hist)
        print("Записано.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
