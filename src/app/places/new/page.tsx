"use client";

import dynamic from "next/dynamic";
import { useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const Map = dynamic(() => import("@/components/map/Map"), {
  ssr: false,
  loading: () => (
    <div className="h-80 flex items-center justify-center text-zinc-500">
      Loading map...
    </div>
  ),
});

export default function NewPlacePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  const [position, setPosition] = useState<[number, number] | null>(() => {
    if (latParam && lngParam) {
      return [parseFloat(latParam), parseFloat(lngParam)];
    }
    return null;
  });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (position) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition([pos.coords.latitude, pos.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [position]);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setPosition([lat, lng]);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!position || !name) return;

    setSubmitting(true);
    setError("");

    const res = await fetch("/api/places", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description,
        lat: position[0],
        lng: position[1],
        category,
      }),
    });

    if (!res.ok) {
      setError("Failed to create place. Are you signed in?");
      setSubmitting(false);
      return;
    }

    const data = await res.json();
    router.push(`/places/${data.id}`);
  };

  return (
    <div className="max-w-2xl mx-auto w-full p-6 space-y-6">
      <h1 className="text-2xl font-bold">Add a Spot</h1>

      <div className="h-80 rounded-lg overflow-hidden border">
        <Map onMapClick={handleMapClick} selectedPosition={position} />
      </div>

      {position && (
        <p className="text-sm text-zinc-500">
          Selected: {position[0].toFixed(4)}, {position[1].toFixed(4)}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700">
            Name *
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Cool Coffee Shop"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700">
            Category
          </label>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="cafe, park, restaurant, ..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="What's special about this place?"
          />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={!position || !name || submitting}
          className="w-full rounded-lg bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? "Saving..." : "Add Spot"}
        </button>
      </form>
    </div>
  );
}
