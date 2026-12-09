export const MAX_MONEY = 1_000_000_000_000;
export function roundMoney(value) {
  if (!Number.isFinite(value)) return 0;
  return (
    (Math.sign(value) * Math.round((Math.abs(value) + Number.EPSILON) * 100)) /
    100
  );
}
export function convertToKzt(amount, currency, rates = {}) {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (currency?.toLowerCase() === "kzt") return roundMoney(amount);
  const rate = rates[currency?.toLowerCase()];
  if (!Number.isFinite(rate) || rate <= 0) return null;
  const converted = amount / rate;
  return Number.isFinite(converted) ? roundMoney(converted) : null;
}
export function convertFromKzt(amount, currency, rates = {}) {
  if (!Number.isFinite(amount) || amount < 0) return null;
  if (currency === "kzt") return roundMoney(amount);
  const rate = rates[currency];
  return Number.isFinite(rate) && rate > 0 && Number.isFinite(amount * rate)
    ? roundMoney(amount * rate)
    : null;
}
export const formatKzt = (value) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "KZT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .formatToParts(value)
    .map((part) => (part.type === "currency" ? "₸" : part.value))
    .join("");
export const formatAmount = (value, currency) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
export function tripSummary(trip) {
  const spent = roundMoney(
    trip.expenses.reduce(
      (sum, expense) => sum + roundMoney(expense.amountKzt),
      0,
    ),
  );
  return {
    spent,
    left: roundMoney(trip.budget - spent),
    percent: trip.budget > 0 ? roundMoney((spent / trip.budget) * 100) : 0,
  };
}
export function byCategory(expenses) {
  return expenses.reduce((result, expense) => {
    result[expense.category] = roundMoney(
      (result[expense.category] || 0) + roundMoney(expense.amountKzt),
    );
    return result;
  }, {});
}
export function todayComparison(expenses, rates) {
  const converted = expenses.map((e) =>
    convertToKzt(e.amount, e.currency, rates),
  );
  if (converted.some((x) => x === null)) return null;
  const today = roundMoney(converted.reduce((a, b) => a + b, 0));
  const original = roundMoney(expenses.reduce((s, e) => s + e.amountKzt, 0));
  return { today, difference: roundMoney(today - original) };
}
