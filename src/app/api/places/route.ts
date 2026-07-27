import { NextRequest, NextResponse } from "next/server";
import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const swLat = searchParams.get("swLat");
  const swLng = searchParams.get("swLng");
  const neLat = searchParams.get("neLat");
  const neLng = searchParams.get("neLng");
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  if (swLat && swLng && neLat && neLng) {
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
        WHERE ST_Intersects(
          p.location,
          ST_MakeEnvelope(${parseFloat(swLng)}, ${parseFloat(swLat)}, ${parseFloat(neLng)}, ${parseFloat(neLat)}, 4326)
        )
        GROUP BY p.id
      `
    );
    return NextResponse.json(rows);
  }

  if (lat && lng) {
    const radius = parseFloat(searchParams.get("radius") || "5000");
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
        WHERE ST_DWithin(
          p.location,
          ST_SetSRID(ST_MakePoint(${parseFloat(lng)}, ${parseFloat(lat)}), 4326)::geography,
          ${radius}
        )
        GROUP BY p.id
      `
    );
    return NextResponse.json(rows);
  }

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
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT 50
    `
  );
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, description, lat, lng, address, category, image_url } =
    await req.json();

  if (!name || lat == null || lng == null) {
    return NextResponse.json(
      { error: "Name, lat, and lng are required" },
      { status: 400 }
    );
  }

  const rows = await query<{ id: string }>(
    sql`
      INSERT INTO places (name, description, location, address, category, image_url, submitted_by)
      VALUES (
        ${name},
        ${description || ""},
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${address || ""},
        ${category || ""},
        ${image_url || ""},
        ${session.user.id}
      )
      RETURNING id
    `
  );

  return NextResponse.json({ id: rows[0].id }, { status: 201 });
}
