"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  icon,
  map as createLeafletMap,
  marker as createLeafletMarker,
  tileLayer,
  type LeafletMouseEvent,
  type Map as LeafletMap,
  type Marker as LeafletMarker,
} from "leaflet";
import { useTranslations } from "next-intl";
import "leaflet/dist/leaflet.css";

const clinicMarkerIcon = icon({
  iconUrl: "/images/marker-icon.png",
  iconRetinaUrl: "/images/marker-icon-2x.png",
  shadowUrl: "/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const DEFAULT_CENTER: [number, number] = [10.7769, 106.7009];
const DEFAULT_ZOOM = 13;
const MAP_HEIGHT = 340;
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attribution/">CARTO</a>';

const CARTO_API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();
const CARTO_TILE_URL = CARTO_API_KEY
  ? `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_API_KEY)}`
  : null;

type LatLng = [number, number];

interface MarkerDragEndEvent {
  target: {
    getLatLng: () => { lat: number; lng: number };
  };
}

interface ClientMapViewProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onChange: (
    latitude: number | undefined,
    longitude: number | undefined
  ) => void;
  mapUnavailableMessage?: string;
}

export default function ClientMapView({
  latitude,
  longitude,
  onChange,
  mapUnavailableMessage,
}: ClientMapViewProps) {
  const t = useTranslations("clinicRegister");
  const [mapCenter, setMapCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [userSelected, setUserSelected] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const centerRef = useRef<LatLng>(
    latitude !== undefined && longitude !== undefined
      ? [latitude, longitude]
      : DEFAULT_CENTER
  );

  useEffect(() => {
    centerRef.current =
      latitude !== undefined && longitude !== undefined
        ? [latitude, longitude]
        : mapCenter;
  }, [latitude, longitude, mapCenter]);

  const selectedPos =
    latitude !== undefined && longitude !== undefined
      ? { lat: latitude, lng: longitude }
      : userSelected;

  const handleMapClick = useCallback((e: LeafletMouseEvent) => {
    const pos = e.latlng;
    setMapCenter([pos.lat, pos.lng]);
    setUserSelected({ lat: pos.lat, lng: pos.lng });
    onChangeRef.current(pos.lat, pos.lng);
  }, []);

  const handleMarkerDragEnd = useCallback((e: MarkerDragEndEvent) => {
    const pos = e.target.getLatLng();
    setMapCenter([pos.lat, pos.lng]);
    setUserSelected({ lat: pos.lat, lng: pos.lng });
    onChangeRef.current(pos.lat, pos.lng);
  }, []);

  // Own the Leaflet map lifecycle through a symmetric effect. React can hide
  // and re-show preserved route segments (for example Next.js <Activity>)
  // without unmounting this component, so setup must recreate the map every
  // time the effect connects and cleanup must fully dispose of it every time
  // the effect disconnects.
  useEffect(() => {
    if (!CARTO_TILE_URL) return;

    const container = containerRef.current;
    if (!container) return;

    const map = createLeafletMap(container, {
      center: centerRef.current,
      zoom: DEFAULT_ZOOM,
    });
    mapRef.current = map;

    const tile = tileLayer(CARTO_TILE_URL, {
      attribution: TILE_ATTRIBUTION,
    });
    tile.addTo(map);

    map.on("click", handleMapClick);
    map.invalidateSize();

    let cleanedUp = false;
    return () => {
      if (cleanedUp) return;
      cleanedUp = true;

      map.off("click", handleMapClick);
      markerRef.current = null;

      if (mapRef.current === map) {
        mapRef.current = null;
      }

      map.remove();
    };
  }, [handleMapClick]);

  const selectedLat = selectedPos?.lat;
  const selectedLng = selectedPos?.lng;

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedLat === undefined || selectedLng === undefined) {
      if (markerRef.current) {
        markerRef.current.off("dragend", handleMarkerDragEnd);
        map.removeLayer(markerRef.current);
        markerRef.current = null;
      }
      return;
    }

    let marker = markerRef.current;

    if (!marker) {
      marker = createLeafletMarker([selectedLat, selectedLng], {
        icon: clinicMarkerIcon,
        draggable: true,
      });
      marker.on("dragend", handleMarkerDragEnd);
      marker.addTo(map);
      markerRef.current = marker;
      return;
    }

    marker.setLatLng([selectedLat, selectedLng]);
  }, [selectedLat, selectedLng, handleMarkerDragEnd]);

  if (!CARTO_TILE_URL) {
    return (
      <div
        role="alert"
        style={{
          height: MAP_HEIGHT,
          width: "100%",
          borderRadius: 8,
          border: "1px solid",
          borderColor: "inherit",
        }}
        className="flex items-center justify-center p-4 text-center text-sm text-muted-foreground"
      >
        {mapUnavailableMessage ?? t("form.fields.location.map_unavailable")}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        height: MAP_HEIGHT,
        width: "100%",
        borderRadius: 8,
        border: "1px solid",
        borderColor: "inherit",
        isolation: "isolate",
      }}
    />
  );
}
