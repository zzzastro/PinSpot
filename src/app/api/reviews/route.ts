import { NextRequest, NextResponse } from "next/server";
import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { place_id, rating, body } = await req.json();

  if (!place_id || !rating || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "place_id and rating (1-5) are required" },
      { status: 400 }
    );
  }

  const rows = await query(
    sql`
      INSERT INTO reviews (place_id, user_id, rating, body)
      VALUES (${place_id}::uuid, ${session.user.id}, ${rating}, ${body || ""})
      RETURNING id, created_at
    `
  );

  return NextResponse.json(rows[0], { status: 201 });
}
