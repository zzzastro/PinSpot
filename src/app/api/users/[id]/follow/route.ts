import { NextRequest, NextResponse } from "next/server";
import { query, sql } from "@/lib/db";
import { auth } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  if (id === session.user.id) {
    return NextResponse.json(
      { error: "Cannot follow yourself" },
      { status: 400 }
    );
  }

  const existing = await query(
    sql`SELECT 1 FROM follows WHERE follower_id = ${session.user.id} AND following_id = ${id}`
  );

  if (existing.length > 0) {
    await query(
      sql`DELETE FROM follows WHERE follower_id = ${session.user.id} AND following_id = ${id}`
    );
    return NextResponse.json({ following: false });
  }

  await query(
    sql`INSERT INTO follows (follower_id, following_id) VALUES (${session.user.id}, ${id})`
  );
  return NextResponse.json({ following: true });
}
