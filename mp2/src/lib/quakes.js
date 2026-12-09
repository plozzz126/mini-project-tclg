export const MAG_CLASSES = [
  { key: "micro", label: "Микро", range: "< 3,0", color: "#84909e" },
  { key: "minor", label: "Небольшие", range: "3,0–3,9", color: "#46a47b" },
  { key: "light", label: "Лёгкие", range: "4,0–4,9", color: "#d5b537" },
  { key: "moderate", label: "Умеренные", range: "5,0–5,9", color: "#e59045" },
  { key: "strong", label: "Сильные", range: "6,0–6,9", color: "#e56564" },
  { key: "major", label: "Крупные", range: "≥ 7,0", color: "#a94761" },
];

// GeoJSON stores longitude first. The rest of the application uses named fields.
export function normalizeQuake(feature) {
  const [lon, lat, depthKm] = feature.geometry?.coordinates ?? [];
  const { mag, place, time, url } = feature.properties ?? {};
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(time))
    return null;
  return {
    id: String(feature.id),
    mag: Number.isFinite(mag) ? mag : null,
    place: place || "Место не указано",
    time,
    lat,
    lon,
    depthKm: Number.isFinite(depthKm) ? depthKm : null,
    url:
      typeof url === "string" && url.startsWith("https://earthquake.usgs.gov/")
        ? url
        : null,
  };
}

export function haversineKm(a, b) {
  const rad = (value) => (value * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return (
    6371 *
    2 *
    Math.atan2(Math.sqrt(Math.min(1, h)), Math.sqrt(Math.max(0, 1 - h)))
  );
}

export function magClass(mag) {
  if (!Number.isFinite(mag)) return "micro";
  if (mag < 3) return "micro";
  if (mag < 4) return "minor";
  if (mag < 5) return "light";
  if (mag < 6) return "moderate";
  if (mag < 7) return "strong";
  return "major";
}

const almatyFormatter = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
export function formatAlmaty(time) {
  return almatyFormatter.format(time);
}

export function sortQuakes(quakes, by = "time") {
  return [...quakes].sort((a, b) => {
    if (by === "distance")
      return a.distanceKm - b.distanceKm || b.time - a.time;
    if (by === "mag")
      return (b.mag ?? -Infinity) - (a.mag ?? -Infinity) || b.time - a.time;
    return b.time - a.time;
  });
}

export function yearlyCounts(quakes, startYear, endYear) {
  const counts = new Map();
  for (let year = startYear; year <= endYear; year++) counts.set(year, 0);
  const formatter = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Almaty",
    year: "numeric",
  });
  for (const quake of quakes) {
    const year = Number(formatter.format(quake.time));
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([year, count]) => ({ year, count }));
}

export function quakesCsv(quakes) {
  const escape = (value) => {
    let text = String(value ?? "");
    if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [
    [
      "ID",
      "Магнитуда",
      "Место",
      "Время (Asia/Almaty)",
      "Глубина (км)",
      "Расстояние (км)",
      "Широта",
      "Долгота",
    ],
  ];
  quakes.forEach((q) =>
    rows.push([
      q.id,
      q.mag,
      q.place,
      formatAlmaty(q.time),
      q.depthKm,
      q.distanceKm.toFixed(1),
      q.lat,
      q.lon,
    ]),
  );
  return "\uFEFF" + rows.map((row) => row.map(escape).join(";")).join("\r\n");
}
