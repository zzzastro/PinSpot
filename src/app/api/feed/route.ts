import { NextResponse } from "next/server";
import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    const recent = await query(
      sql`
        SELECT 'review' as type, r.id, r.created_at, r.rating, p.name as place_name,
               u.name as user_name, u.image as user_image
        FROM reviews r
        JOIN places p ON p.id = r.place_id
        JOIN users u ON u.id = r.user_id
        ORDER BY r.created_at DESC
        LIMIT 20
      `
    );
    return NextResponse.json(recent);
  }

  const feed = await query(
    sql`
      SELECT 'review' as type, r.id, r.created_at, r.rating, p.name as place_name,
             u.name as user_name, u.image as user_image
      FROM reviews r
      JOIN places p ON p.id = r.place_id
      JOIN users u ON u.id = r.user_id
      WHERE r.user_id IN (
        SELECT following_id FROM follows WHERE follower_id = ${session.user.id}
      ) OR r.user_id = ${session.user.id}
      ORDER BY r.created_at DESC
      LIMIT 20
    `
  );

  return NextResponse.json(feed);
}
