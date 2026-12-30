"use client";

import { useEffect, useRef } from "react";
import { control, icon, map as createMap, marker, tileLayer } from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  CARTO_TILE_ATTRIBUTION,
  CARTO_TILE_URL,
  CLINIC_MARKER_ICON_OPTIONS,
} from "../../constants/clinic-map";

const ZOOM = 15;

interface ClinicLocationMapProps {
  latitude: number;
  longitude: number;
  label: string;
  zoomInLabel: string;
  zoomOutLabel: string;
}

/** Read-only map with one fixed marker. Load it in the browser only. */
export default function ClinicLocationMap({
  latitude,
  longitude,
  label,
  zoomInLabel,
  zoomOutLabel,
}: ClinicLocationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Next.js can hide and re-show this route without unmounting it, so every
  // effect run creates the map and every cleanup fully removes it.
  useEffect(() => {
    if (!containerRef.current || !CARTO_TILE_URL) return;

    const map = createMap(containerRef.current, {
      center: [latitude, longitude],
      zoom: ZOOM,
      zoomControl: false,
      // The page keeps scrolling when the pointer is over the map.
      scrollWheelZoom: false,
    });
    control
      .zoom({ zoomInTitle: zoomInLabel, zoomOutTitle: zoomOutLabel })
      .addTo(map);
    tileLayer(CARTO_TILE_URL, { attribution: CARTO_TILE_ATTRIBUTION }).addTo(
      map,
    );
    marker([latitude, longitude], {
      icon: icon(CLINIC_MARKER_ICON_OPTIONS),
      alt: "",
      interactive: false,
      keyboard: false,
    }).addTo(map);

    return () => {
      map.remove();
    };
  }, [latitude, longitude, zoomInLabel, zoomOutLabel]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={label}
      className="isolate h-60 w-full [&_.leaflet-control-zoom_a]:size-11! [&_.leaflet-control-zoom_a]:leading-11!"
    />
  );
}
