"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const STORAGE_KEY = "pinspot_map_view";

interface Place {
  id: string;
  name: string;
  lat: number;
  lng: number;
  avg_rating?: number;
  review_count?: number;
  category?: string;
}

interface MapProps {
  onPlacesLoaded?: (places: Place[]) => void;
  onMapClick?: (lat: number, lng: number) => void;
  selectedPosition?: [number, number] | null;
  places?: Place[];
  className?: string;
  center?: [number, number];
}

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function loadSavedView(): { center: [number, number]; zoom: number } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveView(center: L.LatLng, zoom: number) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ center: [center.lat, center.lng], zoom })
    );
  } catch {}
}

export default function Map({
  onPlacesLoaded,
  onMapClick,
  selectedPosition,
  places: externalPlaces,
  className = "",
  center,
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const selectedMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasSavedView = useRef<boolean>(false);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  const fetchPlaces = useCallback(
    async (bounds: L.LatLngBounds) => {
      const sw = bounds.getSouthWest();
      const ne = bounds.getNorthEast();
      const res = await fetch(
        `/api/places?swLat=${sw.lat}&swLng=${sw.lng}&neLat=${ne.lat}&neLng=${ne.lng}`
      );
      const data: Place[] = await res.json();

      clearMarkers();

      data.forEach((place) => {
        const marker = L.marker([place.lat, place.lng], { icon: defaultIcon })
          .addTo(mapRef.current!)
          .bindPopup(
            `<b>${place.name}</b><br/>${place.avg_rating ? "★".repeat(Math.round(place.avg_rating)) + " (" + place.review_count + ")" : "No reviews"}<br/><a href="/places/${place.id}">View details</a>`
          );
        markersRef.current.push(marker);
      });

      onPlacesLoaded?.(data);
    },
    [clearMarkers, onPlacesLoaded]
  );

  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;

    const saved = loadSavedView();
    hasSavedView.current = !!saved;

    const instance = L.map(containerRef.current, {
      center: saved?.center ?? center ?? [40.7128, -74.006],
      zoom: saved?.zoom ?? 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(instance);

    instance.on("moveend", () => {
      const c = instance.getCenter();
      saveView(c, instance.getZoom());

      const bounds = instance.getBounds();
      if (bounds.isValid()) {
        fetchPlaces(bounds);
      }
    });

    mapRef.current = instance;
    setMap(instance);

    const initialBounds = instance.getBounds();
    if (initialBounds.isValid()) {
      fetchPlaces(initialBounds);
    }

    return () => {
      instance.remove();
      mapRef.current = null;
    };
  }, [fetchPlaces]);

  useEffect(() => {
    if (!map || !onMapClick) return;

    const handler = (e: L.LeafletMouseEvent) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    };

    map.on("click", handler);
    return () => {
      map.off("click", handler);
    };
  }, [map, onMapClick]);

  useEffect(() => {
    if (!map) return;

    if (selectedMarkerRef.current) {
      selectedMarkerRef.current.remove();
      selectedMarkerRef.current = null;
    }

    if (selectedPosition) {
      selectedMarkerRef.current = L.marker(selectedPosition, {
        icon: defaultIcon,
      })
        .addTo(map)
        .bindPopup("Selected location");
      map.setView(selectedPosition, map.getZoom());
    }
  }, [map, selectedPosition]);

  useEffect(() => {
    if (map && center && !hasSavedView.current) {
      map.setView(center, 12);
    }
  }, [map, center]);

  useEffect(() => {
    if (!map || !externalPlaces) return;
    clearMarkers();
    externalPlaces.forEach((place) => {
      const marker = L.marker([place.lat, place.lng], { icon: defaultIcon })
        .addTo(map)
        .bindPopup(
          `<b>${place.name}</b><br/>${place.avg_rating ? "★".repeat(Math.round(place.avg_rating)) + " (" + place.review_count + ")" : "No reviews"}<br/><a href="/places/${place.id}">View details</a>`
        );
      markersRef.current.push(marker);
    });
  }, [map, externalPlaces, clearMarkers]);

  const goToMyLocation = useCallback(() => {
    if (!map) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        map.flyTo([latitude, longitude], 15);

        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
        }
        userMarkerRef.current = L.circleMarker([latitude, longitude], {
          radius: 8,
          color: "#3b82f6",
          fillColor: "#3b82f6",
          fillOpacity: 0.4,
          weight: 3,
        }).addTo(map);
      },
      () => {
        alert("Could not get your location. Make sure location access is enabled.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [map]);

  return (
    <div ref={containerRef} className={`h-full w-full relative ${className}`}>
      <button
        onClick={goToMyLocation}
        title="My Location"
        className="absolute bottom-4 right-4 z-[1000] bg-white rounded-lg shadow-md p-2.5 hover:bg-zinc-50 border border-zinc-200"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#3b82f6" className="w-5 h-5">
          <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>
        </svg>
      </button>
    </div>
  );
}
