export function number(value, digits = 1) {
  return typeof value === "number" && Number.isFinite(value)
    ? new Intl.NumberFormat("ru-RU", { maximumFractionDigits: digits }).format(
        value,
      )
    : "—";
}

export function temperature(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value > 0 ? "+" : ""}${Math.round(value)}°`
    : "—";
}

export function localTime(seconds, timezone = "UTC", options = {}) {
  if (!Number.isFinite(seconds)) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    ...options,
  }).format(new Date(seconds * 1000));
}

export function localDay(seconds, timezone = "UTC") {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: timezone,
    day: "numeric",
    month: "long",
  }).format(new Date(seconds * 1000));
}

export function weatherDescription(code) {
  if (code === 0) return "Ясно";
  if ([1, 2].includes(code)) return "Переменная облачность";
  if (code === 3) return "Пасмурно";
  if ([45, 48].includes(code)) return "Туман";
  if ([51, 53, 55, 56, 57].includes(code)) return "Морось";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "Дождь";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Снег";
  if ([95, 96, 99].includes(code)) return "Гроза";
  return "Нет описания";
}
