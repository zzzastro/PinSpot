"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  userId: string;
  initialFollowing: boolean;
}

export default function FollowButton({ userId, initialFollowing }: Props) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    const res = await fetch(`/api/users/${userId}/follow`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setFollowing(data.following);
    }
    setLoading(false);
    router.refresh();
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`rounded-lg border px-4 py-1.5 text-sm font-medium disabled:opacity-50 ${
        following
          ? "border-zinc-300 text-zinc-600 hover:bg-zinc-50"
          : "border-blue-600 text-blue-600 hover:bg-blue-50"
      }`}
    >
      {loading ? "..." : following ? "Unfollow" : "Follow"}
    </button>
  );
}
