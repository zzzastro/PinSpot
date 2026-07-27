import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReviewForm from "@/components/review/ReviewForm";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PlacePage({ params }: Props) {
  const { id } = await params;
  const session = await auth();

  const rows = await query(
    sql`
      SELECT
        p.*,
        ST_X(p.location::geometry) as lng,
        ST_Y(p.location::geometry) as lat,
        COALESCE(AVG(r.rating), 0)::float as avg_rating,
        COUNT(r.id)::int as review_count,
        u.name as submitter_name,
        u.image as submitter_image
      FROM places p
      JOIN users u ON u.id = p.submitted_by
      LEFT JOIN reviews r ON r.place_id = p.id
      WHERE p.id = ${id}::uuid
      GROUP BY p.id, u.name, u.image
    `
  );

  if (rows.length === 0) notFound();

  const place = rows[0];

  const reviews = await query(
    sql`
      SELECT r.*, u.name as user_name, u.image as user_image
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      WHERE r.place_id = ${id}::uuid
      ORDER BY r.created_at DESC
    `
  );

  return (
    <div className="max-w-2xl mx-auto w-full p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{place.name}</h1>
        {place.category && (
          <span className="inline-block mt-1 text-xs bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded-full">
            {place.category}
          </span>
        )}
        <div className="flex items-center gap-2 mt-2">
          {place.avg_rating > 0 && (
            <span className="text-lg">
              {"★".repeat(Math.round(place.avg_rating))}
              <span className="text-zinc-400 text-sm ml-1">
                ({place.review_count})
              </span>
            </span>
          )}
        </div>
        {place.address && (
          <p className="text-sm text-zinc-500 mt-1">{place.address}</p>
        )}
      </div>

      {place.description && (
        <p className="text-zinc-700">{place.description}</p>
      )}

      {place.image_url && (
        <img
          src={place.image_url}
          alt={place.name}
          className="w-full h-64 object-cover rounded-lg"
        />
      )}

      <div className="text-xs text-zinc-400">
        Added by{" "}
        <Link href={`/users/${place.submitted_by}`} className="text-blue-600">
          {place.submitter_name}
        </Link>
      </div>

      {session?.user && (
        <div className="border-t pt-4">
          <ReviewForm placeId={id} />
        </div>
      )}

      <div className="border-t pt-4">
        <h2 className="text-lg font-semibold mb-3">
          Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 && (
          <p className="text-sm text-zinc-400">No reviews yet.</p>
        )}
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="border rounded-lg p-4">
              <div className="flex items-center gap-2">
                {review.user_image && (
                  <img
                    src={review.user_image}
                    alt=""
                    className="w-6 h-6 rounded-full"
                  />
                )}
                <span className="text-sm font-medium">
                  <Link
                    href={`/users/${review.user_id}`}
                    className="text-blue-600"
                  >
                    {review.user_name}
                  </Link>
                </span>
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
