"use client";

import dynamic from "next/dynamic";
import { useState, useCallback, useEffect } from "react";
import Link from "next/link";

const Map = dynamic(() => import("@/components/map/Map"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center text-zinc-500">
      Loading map...
    </div>
  ),
});

interface Place {
  id: string;
  name: string;
  lat: number;
  lng: number;
  avg_rating?: number;
  review_count?: number;
  category?: string;
}

export default function Home() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handlePlacesLoaded = useCallback((data: Place[]) => {
    setPlaces(data);
  }, []);

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex-1 relative">
        <Map onPlacesLoaded={handlePlacesLoaded} className="absolute inset-0" center={userLocation ?? undefined} />
      </div>

      <div className="absolute top-20 right-4 z-[1000] bg-white rounded-lg shadow-md p-3 max-w-xs w-72 max-h-96 overflow-y-auto">
        <h3 className="text-sm font-semibold text-zinc-700 mb-2">
          Places nearby
        </h3>
        {places.length === 0 && (
          <p className="text-xs text-zinc-400">Pan the map to discover places</p>
        )}
        {places.map((place) => (
          <Link
            key={place.id}
            href={`/places/${place.id}`}
            className="block p-2 rounded hover:bg-zinc-50 text-sm"
          >
            <div className="font-medium text-zinc-800">{place.name}</div>
            <div className="text-xs text-zinc-500">
              {place.avg_rating
                ? "★".repeat(Math.round(place.avg_rating)) +
                  ` (${place.review_count})`
                : "No reviews yet"}
              {place.category && ` · ${place.category}`}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
