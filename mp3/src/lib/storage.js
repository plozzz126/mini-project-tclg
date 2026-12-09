import { countries, currencies, categories } from "../data/countries";
import { validDate } from "./dates";
import { MAX_MONEY } from "./money";
export const STORAGE_KEY = "travel-wallet:trips:v1";
const money = (n) => Number.isFinite(n) && n >= 0 && n <= MAX_MONEY;
export function isValidTrip(t) {
  if (
    !t ||
    typeof t.id !== "string" ||
    !t.id ||
    typeof t.name !== "string" ||
    !t.name.trim() ||
    !countries.some((c) => c.code === t.country) ||
    !money(t.budget) ||
    t.budget <= 0 ||
    !validDate(t.startDate) ||
    !validDate(t.endDate) ||
    t.endDate < t.startDate ||
    !Array.isArray(t.participants) ||
    !t.participants.length ||
    !t.participants.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        p.name.trim(),
    ) ||
    new Set(t.participants.map((p) => p.id)).size !== t.participants.length ||
    !Array.isArray(t.expenses)
  )
    return false;
  const ids = new Set(t.participants.map((p) => p.id));
  return (
    new Set(t.expenses.map((e) => e?.id)).size === t.expenses.length &&
    t.expenses.every(
      (e) =>
        e &&
        typeof e.id === "string" &&
        money(e.amount) &&
        e.amount > 0 &&
        money(e.amountKzt) &&
        currencies.includes(e.currency) &&
        Object.hasOwn(categories, e.category) &&
        validDate(e.date) &&
        e.date >= t.startDate &&
        e.date <= t.endDate &&
        typeof e.comment === "string" &&
        ids.has(e.paidBy) &&
        validDate(e.rateDate),
    )
  );
}
export function loadTrips(storage) {
  try {
    const data = JSON.parse(
      (storage || globalThis.localStorage).getItem(STORAGE_KEY) || "[]",
    );
    return Array.isArray(data)
      ? data
          .filter(isValidTrip)
          .filter((t, i, arr) => arr.findIndex((x) => x.id === t.id) === i)
      : [];
  } catch {
    return [];
  }
}
export function saveTrips(trips, storage) {
  try {
    (storage || globalThis.localStorage).setItem(
      STORAGE_KEY,
      JSON.stringify(trips),
    );
    return true;
  } catch {
    return false;
  }
}
