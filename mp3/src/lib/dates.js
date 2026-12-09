export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}
export function addDays(value, count) {
  const date = new Date(`${value}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
}
export function daysBetween(from, to) {
  return Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) /
      86400000,
  );
}
export const formatDate = (value) =>
  new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
export function spendingForecast(trip, today = localDate()) {
  const spent = trip.expenses.reduce((sum, e) => sum + e.amountKzt, 0);
  if (!spent || today < trip.startDate) return null;
  const elapsed = Math.max(
    1,
    daysBetween(trip.startDate, today > trip.endDate ? trip.endDate : today) +
      1,
  );
  const daily = spent / elapsed;
  return {
    daily,
    until: addDays(
      trip.startDate,
      Math.max(0, Math.ceil(trip.budget / daily) - 1),
    ),
  };
}
