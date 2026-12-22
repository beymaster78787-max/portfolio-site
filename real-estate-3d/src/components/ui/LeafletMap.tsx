"use client";

import React, { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

interface LeafletMapProps {
  lat?: number;
  lng?: number;
  title: string;
  address: string;
}

export function LeafletMap({
  lat = 12.9279,
  lng = 77.681,
  title,
  address,
}: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    let mapInstance: import("leaflet").Map | null = null;

    (async () => {
      if (!mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (!mounted || !mapRef.current) return;

      mapInstance = L.map(mapRef.current, {
        center: [lat, lng],
        zoom: 14,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(mapInstance);

      const markerIcon = L.divIcon({
        className: "custom-leaflet-pin",
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#C8923A;border:3px solid #0F172A;box-shadow:0 4px 12px rgba(0,0,0,0.4);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });

      L.marker([lat, lng], { icon: markerIcon })
        .addTo(mapInstance)
        .bindPopup(`<strong>${title}</strong><br/><span style="font-size:11px;">${address}</span>`)
        .openPopup();
    })();

    return () => {
      mounted = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [lat, lng, title, address]);

  return (
    <div
      ref={mapRef}
      className="w-full h-72 rounded-2xl overflow-hidden border border-slate-200 z-0"
    />
  );
}
