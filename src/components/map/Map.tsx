"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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

export default function Map({
  onPlacesLoaded,
  onMapClick,
  selectedPosition,
  places: externalPlaces,
  className = "",
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const selectedMarkerRef = useRef<L.Marker | null>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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

    const instance = L.map(containerRef.current, {
      center: [40.7128, -74.006],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(instance);

    instance.on("moveend", () => {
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

  return (
    <div ref={containerRef} className={`h-full w-full ${className}`} />
  );
}
