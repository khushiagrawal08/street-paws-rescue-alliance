import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  status?: string;
  image_url?: string | null;
};

const statusColors: Record<string, string> = {
  open: "#ea580c",
  assigned: "#2563eb",
  in_progress: "#f59e0b",
  rescued: "#16a34a",
  closed: "#6b7280",
};

function createIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: "pawsos-marker",
    html: `<span style="display:block;width:14px;height:14px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

export function RescueMap({
  markers,
  center,
  zoom = 13,
  className,
  onMarkerClick,
}: {
  markers: MapMarker[];
  center?: [number, number];
  zoom?: number;
  className?: string;
  onMarkerClick?: (marker: MapMarker) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const mapCenter: [number, number] = center ?? markers[0]
      ? center ?? [markers[0].lat, markers[0].lng]
      : [12.9716, 77.5946];

    const map = L.map(containerRef.current, {
      center: mapCenter,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (markers.length === 0) return;

    const bounds = L.latLngBounds([]);
    const validMarkers: MapMarker[] = [];

    for (const m of markers) {
      if (typeof m.lat !== "number" || typeof m.lng !== "number") continue;
      if (Math.abs(m.lat) > 90 || Math.abs(m.lng) > 180) continue;
      validMarkers.push(m);
      bounds.extend([m.lat, m.lng]);

      const color = statusColors[m.status ?? "open"] ?? "#ea580c";
      const marker = L.marker([m.lat, m.lng], { icon: createIcon(color) }).addTo(map);

      const popupHtml = `<div style="min-width:180px;max-width:240px;">
        ${m.image_url ? `<img src="${m.image_url}" alt="" style="width:100%;height:80px;object-fit:cover;border-radius:4px;margin-bottom:6px;"/>` : ""}
        <strong style="font-size:14px;">${m.title}</strong>
        ${m.subtitle ? `<p style="margin:2px 0 0;font-size:12px;color:#666;">${m.subtitle}</p>` : ""}
        ${m.status ? `<p style="margin:4px 0 0;font-size:12px;font-weight:600;color:${color};">${m.status}</p>` : ""}
      </div>`;

      marker.bindPopup(popupHtml);
      if (onMarkerClick) {
        marker.on("click", () => onMarkerClick(m));
      }
      markersRef.current.push(marker);
    }

    if (validMarkers.length > 0) {
      if (validMarkers.length === 1) {
        map.setView([validMarkers[0].lat, validMarkers[0].lng], zoom);
      } else {
        map.fitBounds(bounds.pad(0.15));
      }
    }
  }, [markers, zoom, onMarkerClick]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className={className} style={{ width: "100%", height: "100%", minHeight: "300px", borderRadius: "0.5rem", zIndex: 0 }} />;
}
