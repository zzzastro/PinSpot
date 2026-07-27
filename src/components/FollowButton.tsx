"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  userId: string;
}

export default function FollowButton({ userId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    await fetch(`/api/users/${userId}/follow`, { method: "POST" });
    setLoading(false);
    router.refresh();
  };

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className="rounded-lg border border-blue-600 text-blue-600 px-4 py-1.5 text-sm font-medium hover:bg-blue-50 disabled:opacity-50"
    >
      {loading ? "..." : "Follow"}
    </button>
  );
}
