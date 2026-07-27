import { NextRequest, NextResponse } from "next/server";
import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const users = await query(sql`SELECT * FROM users WHERE id = ${id}`);
  if (users.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const places = await query(
    sql`
      SELECT
        p.*,
        ST_X(p.location::geometry) as lng,
        ST_Y(p.location::geometry) as lat,
        COALESCE(AVG(r.rating), 0)::float as avg_rating,
        COUNT(r.id)::int as review_count
      FROM places p
      LEFT JOIN reviews r ON r.place_id = p.id
      WHERE p.submitted_by = ${id}
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `
  );

  const reviews = await query(
    sql`
      SELECT r.*, p.name as place_name, p.id as place_id
      FROM reviews r
      JOIN places p ON p.id = r.place_id
      WHERE r.user_id = ${id}
      ORDER BY r.created_at DESC
    `
  );

  const followerCount = await query<{ count: number }>(
    sql`SELECT COUNT(*)::int as count FROM follows WHERE following_id = ${id}`
  );
  const followingCount = await query<{ count: number }>(
    sql`SELECT COUNT(*)::int as count FROM follows WHERE follower_id = ${id}`
  );

  let is_following = false;
  const session = await auth();
  if (session?.user?.id) {
    const follows = await query(
      sql`SELECT 1 FROM follows WHERE follower_id = ${session.user.id} AND following_id = ${id}`
    );
    is_following = follows.length > 0;
  }

  return NextResponse.json({
    user: users[0],
    places,
    reviews,
    follower_count: followerCount[0].count,
    following_count: followingCount[0].count,
    is_following,
  });
}
