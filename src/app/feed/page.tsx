import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";
import Link from "next/link";

export default async function FeedPage() {
  const session = await auth();

  const feed = await query<{
    type: string; id: string; created_at: string; rating: number;
    place_name: string; place_id: string; user_name: string;
    user_id: string; user_image: string | null;
  }>(
    sql`
      SELECT 'review' as type, r.id, r.created_at, r.rating, p.name as place_name,
             p.id as place_id, u.name as user_name, u.id as user_id, u.image as user_image
      FROM reviews r
      JOIN places p ON p.id = r.place_id
      JOIN users u ON u.id = r.user_id
      ${session?.user ? sql`WHERE r.user_id IN (SELECT following_id FROM follows WHERE follower_id = ${session.user.id}) OR r.user_id = ${session.user.id}` : sql``}
      ORDER BY r.created_at DESC
      LIMIT 30
    `
  );

  return (
    <div className="max-w-2xl mx-auto w-full p-6 space-y-6">
      <h1 className="text-2xl font-bold">
        {session?.user ? "Your Feed" : "Recent Activity"}
      </h1>
      {!session?.user && (
        <p className="text-sm text-zinc-500">
          <Link href="/" className="text-blue-600">
            Sign in
          </Link>{" "}
          to see reviews from people you follow.
        </p>
      )}

      {feed.length === 0 && (
        <p className="text-sm text-zinc-400">
          {session?.user
            ? "Follow people to see their reviews here."
            : "No activity yet."}
        </p>
      )}

      <div className="space-y-3">
        {feed.map((item) => (
          <div key={`${item.type}-${item.id}`} className="border rounded-lg p-4">
            <div className="flex items-center gap-2">
              {item.user_image && (
                <img
                  src={item.user_image}
                  alt=""
                  className="w-6 h-6 rounded-full"
                />
              )}
              <Link
                href={`/users/${item.user_id}`}
                className="text-sm font-medium text-blue-600"
              >
                {item.user_name}
              </Link>
              <span className="text-xs text-zinc-400">
                {new Date(item.created_at).toLocaleDateString()}
              </span>
            </div>
            <div className="mt-1 text-sm">
              reviewed{" "}
              <Link
                href={`/places/${item.place_id}`}
                className="font-medium text-zinc-800"
              >
                {item.place_name}
              </Link>
            </div>
            <div className="mt-1">
              {"★".repeat(item.rating)}
              {"☆".repeat(5 - item.rating)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
