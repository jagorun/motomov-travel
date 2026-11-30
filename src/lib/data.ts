// Данные читаются на этапе сборки из data/thailand/*.json.
// Рутина цен пушит только JSON в main — Vercel пересобирает сайт.
import tours from "../../data/thailand/tours.json";
import comparison from "../../data/thailand/comparison.json";
import scenarios from "../../data/thailand/scenarios.json";
import hotelsData from "../../data/thailand/hotels.json";
import priceHistory from "../../data/thailand/price_history.json";
import hotelPriceHistory from "../../data/thailand/hotel_price_history.json";
import places from "../../data/thailand/places.json";
import transport from "../../data/thailand/transport.json";
import weather from "../../data/thailand/weather.json";
import booking from "../../data/thailand/booking.json";
import conditions from "../../data/thailand/conditions.json";
import entry from "../../data/thailand/entry.json";
import practice from "../../data/thailand/practice.json";
import { hotelList } from "./format";

export const T: any = tours;
export const CMP: any = comparison;
export const SC: any = scenarios;
export const HOTELS_DATA: any = hotelsData;
export const HOTELS: any[] = hotelList(hotelsData);
export const PH: any = priceHistory;
export const HPH: any = hotelPriceHistory;
export const PLACES: any = places;
export const TR: any = transport;
export const WX: any = weather;
export const BOOK: any = booking;
export const COND: any = conditions;
export const ENTRY: any = entry;
export const PRACTICE: any = practice;
