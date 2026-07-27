"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

const Map = dynamic(() => import("@/components/map/Map"), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center text-zinc-500">
      Loading map...
    </div>
  ),
});

export default function Home() {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [clickedPos, setClickedPos] = useState<[number, number] | null>(null);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setClickedPos([lat, lng]);
  }, []);

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex-1 relative">
        <Map
          className="absolute inset-0"
          center={userLocation ?? undefined}
          onMapClick={handleMapClick}
          selectedPosition={clickedPos}
        />

        {clickedPos && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000]">
            <Link
              href={`/places/new?lat=${clickedPos[0]}&lng=${clickedPos[1]}`}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 font-medium"
            >
              Add a spot here
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
