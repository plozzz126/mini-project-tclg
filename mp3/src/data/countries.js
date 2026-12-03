export const countries = [
  {
    code: "TR",
    name: "Турция",
    currency: "try",
    city: "Стамбул",
    color: "#e7b88c",
  },
  { code: "AE", name: "ОАЭ", currency: "aed", city: "Дубай", color: "#d9c79f" },
  {
    code: "GE",
    name: "Грузия",
    currency: "gel",
    city: "Тбилиси",
    color: "#b6c3ab",
  },
  {
    code: "TH",
    name: "Таиланд",
    currency: "thb",
    city: "Бангкок",
    color: "#9bbeb3",
  },
  {
    code: "CN",
    name: "Китай",
    currency: "cny",
    city: "Пекин",
    color: "#cea8a0",
  },
  {
    code: "UZ",
    name: "Узбекистан",
    currency: "uzs",
    city: "Самарканд",
    color: "#a2bec9",
  },
  {
    code: "KG",
    name: "Кыргызстан",
    currency: "kgs",
    city: "Бишкек",
    color: "#acc7b3",
  },
  {
    code: "JP",
    name: "Япония",
    currency: "jpy",
    city: "Токио",
    color: "#d6b1b9",
  },
  {
    code: "KR",
    name: "Южная Корея",
    currency: "krw",
    city: "Сеул",
    color: "#b6b4d1",
  },
  {
    code: "VN",
    name: "Вьетнам",
    currency: "vnd",
    city: "Ханой",
    color: "#bdcc9e",
  },
  {
    code: "ID",
    name: "Индонезия",
    currency: "idr",
    city: "Бали",
    color: "#a5bba1",
  },
  {
    code: "DE",
    name: "Германия",
    currency: "eur",
    city: "Берлин",
    color: "#b8bec5",
  },
  {
    code: "FR",
    name: "Франция",
    currency: "eur",
    city: "Париж",
    color: "#b8b7c9",
  },
  {
    code: "US",
    name: "США",
    currency: "usd",
    city: "Нью-Йорк",
    color: "#9ab6ca",
  },
  {
    code: "KZ",
    name: "Казахстан",
    currency: "kzt",
    city: "Алматы",
    color: "#b9c8a1",
  },
];
export const getCountry = (code) =>
  countries.find((c) => c.code === code) || countries[0];
export const currencies = [
  ...new Set(["kzt", "usd", "eur", ...countries.map((c) => c.currency)]),
];
export const categories = {
  food: { name: "Еда и напитки", color: "#a4bd79", icon: "food" },
  transport: { name: "Транспорт", color: "#80a9bb", icon: "transport" },
  stay: { name: "Проживание", color: "#c8a581", icon: "stay" },
  fun: { name: "Впечатления", color: "#b8a2cb", icon: "fun" },
  shopping: { name: "Покупки", color: "#d09d9e", icon: "shopping" },
  other: { name: "Другое", color: "#b5b9b0", icon: "other" },
};
