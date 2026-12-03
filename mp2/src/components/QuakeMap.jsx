import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatAlmaty, magClass, MAG_CLASSES } from "../lib/quakes.js";

export default function QuakeMap({
  city,
  radius,
  quakes,
  selectedId,
  onSelect,
}) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef(null);
  const markers = useRef(new Map());
  const onSelectRef = useRef(onSelect);
  const [tileError, setTileError] = useState(false);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const map = L.map(container.current, {
      zoomControl: false,
      scrollWheelZoom: false,
    });
    mapRef.current = map;
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    })
      .on("tileerror", () => setTileError(true))
      .addTo(map);
    layersRef.current = L.layerGroup().addTo(map);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const center = [city.lat, city.lon];
    // A LatLng bounds calculation does not require an initialized map.
    const bounds = L.latLng(center).toBounds(radius * 2000);
    map.fitBounds(bounds, { padding: [24, 24], animate: false });
  }, [city.lat, city.lon, radius]);

  useEffect(() => {
    const layer = layersRef.current;
    layer.clearLayers();
    markers.current.clear();
    const center = [city.lat, city.lon];
    L.circle(center, {
      radius: radius * 1000,
      color: "#507568",
      weight: 1.5,
      dashArray: "6 7",
      fillColor: "#9cbca4",
      fillOpacity: 0.05,
      interactive: false,
    }).addTo(layer);
    const cityLabel = document.createElement("strong");
    cityLabel.textContent = city.name;
    L.circleMarker(center, {
      radius: 6,
      color: "#fff",
      weight: 3,
      fillColor: "#253e37",
      fillOpacity: 1,
    })
      .bindTooltip(cityLabel, {
        permanent: true,
        direction: "right",
        className: "city-label",
        offset: [9, 0],
      })
      .addTo(layer);
    quakes.forEach((quake) => {
      const color = MAG_CLASSES.find(
        (c) => c.key === magClass(quake.mag),
      ).color;
      const marker = L.circleMarker([quake.lat, quake.lon], {
        radius: Math.max(5, (quake.mag ?? 0) * 2.2),
        color,
        weight: 1.7,
        fillColor: color,
        fillOpacity: 0.55,
      });
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = `M ${quake.mag?.toFixed(1) ?? "—"} · ${quake.place}`;
      const details = document.createElement("p");
      details.textContent = `${formatAlmaty(quake.time)} · ${Math.round(quake.distanceKm)} км от города`;
      popup.append(title, details);
      marker
        .bindPopup(popup)
        .on("click", () => onSelectRef.current(quake.id))
        .addTo(layer);
      markers.current.set(quake.id, marker);
    });
  }, [city, radius, quakes]);

  useEffect(() => {
    if (!selectedId) return;
    const marker = markers.current.get(selectedId);
    if (marker) {
      mapRef.current.panTo(marker.getLatLng());
      marker.openPopup();
    }
  }, [selectedId, quakes]);

  return (
    <div className="map-wrap">
      <div
        ref={container}
        className="quake-map"
        role="region"
        aria-label={`Карта землетрясений рядом с городом ${city.name}`}
      />
      <div className="map-chip">
        <span className="dot" /> Радиус {radius} км
      </div>
      {tileError && (
        <div className="map-warning" role="status">
          Подложка карты недоступна. Эпицентры и список продолжают работать.
        </div>
      )}
    </div>
  );
}
