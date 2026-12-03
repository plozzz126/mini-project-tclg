// Hourly EEA particulate bands (2024), documented by Open-Meteo.
// This is an assessment of two pollutants, not the overall European AQI.
export const LEVELS = [
  { label: "Хороший", tone: "good", color: "#399b79", short: "Хороший воздух" },
  {
    label: "Приемлемый",
    tone: "fair",
    color: "#85a74c",
    short: "Приемлемый воздух",
  },
  {
    label: "Умеренный",
    tone: "moderate",
    color: "#d3a037",
    short: "Есть загрязнение",
  },
  {
    label: "Плохой",
    tone: "poor",
    color: "#dc7c53",
    short: "Загрязнённый воздух",
  },
  {
    label: "Очень плохой",
    tone: "bad",
    color: "#ce5f70",
    short: "Высокое загрязнение",
  },
  {
    label: "Крайне плохой",
    tone: "severe",
    color: "#9165a1",
    short: "Очень высокое загрязнение",
  },
];
export const THRESHOLDS = {
  pm2_5: [5, 15, 50, 90, 140],
  pm10: [15, 45, 120, 195, 270],
};
export const validValue = (value) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

export function pollutantLevel(value, type = "pm2_5") {
  if (!validValue(value)) return null;
  const boundaries = THRESHOLDS[type];
  if (!boundaries) return null;
  const index = boundaries.findIndex((max) => value <= max);
  return index === -1 ? LEVELS.length - 1 : index;
}

export function airLevel(pm25, pm10) {
  const levels = [pollutantLevel(pm25), pollutantLevel(pm10, "pm10")];
  // Missing values must never be interpreted as clean air.
  if (levels.some((level) => level === null)) return null;
  return Math.max(...levels);
}

export function getAdvice(level) {
  if (level === null)
    return {
      title: "Недостаточно данных",
      walk: "Дождитесь данных по обоим показателям, чтобы оценить условия для прогулки.",
      window: "Без данных о частицах нельзя выбрать время для проветривания.",
    };
  if (level <= 1)
    return {
      title: "Хорошее время выйти на улицу",
      walk: "Уровень частиц невысокий. Можно запланировать обычную прогулку, учитывая погоду и самочувствие.",
      window:
        "Сейчас подходящие условия для короткого проветривания. В прогнозе можно выбрать часы с меньшим количеством частиц.",
    };
  if (level === 2)
    return {
      title: "Прогулка — с оглядкой на воздух",
      walk: "Выберите спокойную прогулку вдали от дорог. Детям и людям с чувствительным дыханием стоит сократить нагрузку на улице.",
      window:
        "Лучше выбрать часы с меньшим количеством частиц. Проверьте ближайший прогноз перед открытием окна.",
    };
  return {
    title: "Лучше снизить нагрузку на улице",
    walk: "По возможности перенесите пробежку и долгую прогулку. Детям и людям с чувствительным дыханием лучше сократить время на улице.",
    window:
      "По возможности отложите проветривание до снижения загрязнения. В прогнозе ниже показаны наиболее чистые часы.",
  };
}

export function nextHours(hourly, now = Date.now(), limit = 24) {
  if (!Array.isArray(hourly?.time)) return [];
  const start = Math.floor(now / 3_600_000) * 3600;
  return hourly.time
    .map((time, i) => ({
      time,
      pm25: hourly.pm2_5?.[i] ?? null,
      pm10: hourly.pm10?.[i] ?? null,
    }))
    .filter(
      (hour) =>
        Number.isFinite(hour.time) &&
        hour.time >= start &&
        hour.time < start + limit * 3600,
    )
    .slice(0, limit);
}

export function bestVentilationHours(hours, now = Date.now(), count = 3) {
  return hours
    .filter(
      (h) => h.time * 1000 >= now && validValue(h.pm25) && validValue(h.pm10),
    )
    .sort(
      (a, b) =>
        Math.max(a.pm25 / 15, a.pm10 / 45) -
          Math.max(b.pm25 / 15, b.pm10 / 45) || a.time - b.time,
    )
    .slice(0, count)
    .map((hour) => ({ ...hour, suitable: hour.pm25 <= 15 && hour.pm10 <= 45 }))
    .sort((a, b) => a.time - b.time);
}
