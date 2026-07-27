import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import FollowButton from "@/components/FollowButton";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function UserPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();

  const users = await query(sql`SELECT * FROM users WHERE id = ${id}`);
  if (users.length === 0) notFound();
  const user = users[0];

  const places = await query(
    sql`
      SELECT p.*, ST_X(p.location::geometry) as lng, ST_Y(p.location::geometry) as lat,
        COALESCE(AVG(r.rating), 0)::float as avg_rating,
        COUNT(r.id)::int as review_count
      FROM places p
      LEFT JOIN reviews r ON r.place_id = p.id
      WHERE p.submitted_by = ${id}
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 20
    `
  );

  const reviews = await query(
    sql`
      SELECT r.*, p.name as place_name, p.id as place_id
      FROM reviews r
      JOIN places p ON p.id = r.place_id
      WHERE r.user_id = ${id}
      ORDER BY r.created_at DESC
      LIMIT 20
    `
  );

  const followerCount = await query(
    sql`SELECT COUNT(*)::int as count FROM follows WHERE following_id = ${id}`
  );
  const followingCount = await query(
    sql`SELECT COUNT(*)::int as count FROM follows WHERE follower_id = ${id}`
  );

  let isFollowing = false;
  if (session?.user?.id) {
    const follows = await query(
      sql`SELECT 1 FROM follows WHERE follower_id = ${session.user.id} AND following_id = ${id}`
    );
    isFollowing = follows.length > 0;
  }

  return (
    <div className="max-w-2xl mx-auto w-full p-6 space-y-6">
      <div className="flex items-center gap-4">
        {user.image && (
          <img
            src={user.image}
            alt=""
            className="w-16 h-16 rounded-full"
          />
        )}
        <div>
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <p className="text-sm text-zinc-500">
            {followerCount[0].count} followers · {followingCount[0].count}{" "}
            following
          </p>
          {user.bio && <p className="text-sm text-zinc-700">{user.bio}</p>}
        </div>

        {session?.user && session.user.id !== id && (
          <div className="ml-auto">
            <FollowButton userId={id} initialFollowing={isFollowing} />
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">
          Places ({places.length})
        </h2>
        {places.length === 0 && (
          <p className="text-sm text-zinc-400">No places added yet.</p>
        )}
        <div className="space-y-2">
          {places.map((place) => (
            <Link
              key={place.id}
              href={`/places/${place.id}`}
              className="block p-3 border rounded-lg hover:bg-zinc-50"
            >
              <div className="font-medium">{place.name}</div>
              <div className="text-xs text-zinc-500">
                {place.avg_rating
                  ? "★".repeat(Math.round(place.avg_rating))
                  : "No reviews"}
                {place.category && ` · ${place.category}`}
              </div>
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-3">
          Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 && (
          <p className="text-sm text-zinc-400">No reviews yet.</p>
        )}
        <div className="space-y-3">
          {reviews.map((review) => (
            <div key={review.id} className="border rounded-lg p-3">
              <div className="flex items-center justify-between">
                <Link
                  href={`/places/${review.place_id}`}
                  className="text-sm font-medium text-blue-600"
                >
                  {review.place_name}
                </Link>
                <span className="text-xs text-zinc-400">
                  {new Date(review.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="mt-1">
                {"★".repeat(review.rating)}
                {"☆".repeat(5 - review.rating)}
              </div>
              {review.body && (
                <p className="text-sm text-zinc-700 mt-1">{review.body}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
