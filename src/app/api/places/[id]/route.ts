import { NextRequest, NextResponse } from "next/server";
import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const rows = await query(
    sql`
      SELECT
        p.*,
        ST_X(p.location::geometry) as lng,
        ST_Y(p.location::geometry) as lat,
        COALESCE(AVG(r.rating), 0)::float as avg_rating,
        COUNT(r.id)::int as review_count
      FROM places p
      LEFT JOIN reviews r ON r.place_id = p.id
      WHERE p.id = ${id}::uuid
      GROUP BY p.id
    `
  );

  if (rows.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const reviews = await query(
    sql`
      SELECT r.*, u.name as user_name, u.image as user_image
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      WHERE r.place_id = ${id}::uuid
      ORDER BY r.created_at DESC
    `
  );

  return NextResponse.json({ ...(rows[0] as Record<string, unknown>), reviews });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const place = await query<{ submitted_by: string }>(
    sql`SELECT submitted_by FROM places WHERE id = ${id}::uuid`
  );

  if (place.length === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (place[0].submitted_by !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await query(sql`DELETE FROM places WHERE id = ${id}::uuid`);
  return NextResponse.json({ success: true });
}
