import { categories } from "../data/countries";
export function csvCell(value) {
  let text = String(value ?? "");
  if (/^\s*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
export function expensesCsv(trip) {
  const rows = [
    [
      "Дата",
      "Категория",
      "Сумма",
      "Валюта",
      "В тенге",
      "Дата курса",
      "Плательщик",
      "Комментарий",
    ],
    ...trip.expenses.map((e) => [
      e.date,
      categories[e.category].name,
      e.amount,
      e.currency.toUpperCase(),
      e.amountKzt,
      e.rateDate,
      trip.participants.find((p) => p.id === e.paidBy)?.name || "",
      e.comment,
    ]),
  ];
  return "\ufeff" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n");
}
export function downloadCsv(trip) {
  const url = URL.createObjectURL(
    new Blob([expensesCsv(trip)], { type: "text/csv;charset=utf-8;" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `travel-wallet-${trip.id}.csv`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
