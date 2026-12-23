"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import { icon } from "leaflet";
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

const CARTO_API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY?.trim();
const CARTO_TILE_URL = CARTO_API_KEY
  ? `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_API_KEY)}`
  : null;

type LatLng = [number, number];

interface MapClickEvent {
  latlng: { lat: number; lng: number };
}

interface MarkerDragEndEvent {
  target: {
    getLatLng: () => { lat: number; lng: number };
  };
}

function MapEvents({
  onMapClick,
}: {
  onMapClick: (e: MapClickEvent) => void;
}) {
  useMapEvents({
    click: onMapClick,
  });
  return null;
}

function MapSizeInitializer() {
  const map = useMap();
  const mountedRef = useRef(true);
  useEffect(() => {
    if (mountedRef.current) {
      map.invalidateSize();
    }
    return () => {
      mountedRef.current = false;
    };
  }, [map]);
  return null;
}

interface ClientMapViewProps {
  latitude: number | undefined;
  longitude: number | undefined;
  onChange: (
    latitude: number | undefined,
    longitude: number | undefined
  ) => void;
}

export default function ClientMapView({
  latitude,
  longitude,
  onChange,
}: ClientMapViewProps) {
  const t = useTranslations("clinicRegister");
  const [mapCenter, setMapCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [userSelected, setUserSelected] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [mapKey, setMapKey] = useState(0);

  useEffect(() => {
    setMapKey((k) => k + 1);
  }, []);

  const center: LatLng =
    latitude !== undefined && longitude !== undefined
      ? [latitude, longitude]
      : mapCenter;

  const selectedPos =
    latitude !== undefined && longitude !== undefined
      ? { lat: latitude, lng: longitude }
      : userSelected;

  const handleMapClick = useCallback(
    (e: MapClickEvent) => {
      const pos = e.latlng;
      const next: LatLng = [pos.lat, pos.lng];
      setMapCenter(next);
      setUserSelected({ lat: pos.lat, lng: pos.lng });
      onChange(pos.lat, pos.lng);
    },
    [onChange]
  );

  const handleMarkerDragEnd = useCallback(
    (e: MarkerDragEndEvent) => {
      const pos = e.target.getLatLng();
      const next: LatLng = [pos.lat, pos.lng];
      setMapCenter(next);
      setUserSelected({ lat: pos.lat, lng: pos.lng });
      onChange(pos.lat, pos.lng);
    },
    [onChange]
  );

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
        {t("form.fields.location.map_unavailable")}
      </div>
    );
  }

  return (
    <MapContainer
      key={mapKey}
      center={center}
      zoom={DEFAULT_ZOOM}
      style={{
        height: MAP_HEIGHT,
        width: "100%",
        borderRadius: 8,
        border: "1px solid",
        borderColor: "inherit",
      }}
    >
      <TileLayer
        key={`tile-${mapKey}`}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attribution/">CARTO</a>'
        url={CARTO_TILE_URL}
      />
      {selectedPos && (
        <Marker
          position={[selectedPos.lat, selectedPos.lng] as LatLng}
          icon={clinicMarkerIcon}
          draggable
          eventHandlers={{
            dragend: handleMarkerDragEnd,
          }}
        />
      )}
      <MapEvents onMapClick={handleMapClick} />
      <MapSizeInitializer />
    </MapContainer>
  );
}
