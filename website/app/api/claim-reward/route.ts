// app/api/claim-reward/route.ts
import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/drizzle";
import { users, claimedQuests } from "@/database/schema";
import { eq, and, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { chunkId, reward, bookId } = await req.json();

  // Check if user already claimed this chunk
  const alreadyClaimed = await db.query.claimedQuests.findFirst({
    where: and(eq(claimedQuests.userId, userId), eq(claimedQuests.chunkId, chunkId)),
  });

  if (alreadyClaimed) {
    return NextResponse.json({ error: "Already claimed" }, { status: 409 });
  }

  // Insert into claimedQuests
  await db.insert(claimedQuests).values({
    userId,
    chunkId,
    bookId
  });

  // Fetch current user points
  const user = await db.query.users.findFirst({
    where: eq(users.userId, userId),
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  // Add reward to current points
  await db
    .update(users)
    .set({
      points: sql`${users.points} + ${reward}`,
    })
    .where(eq(users.userId, userId));

  return NextResponse.json({ success: true });
}
export async function GET() {
  const { userId } = await auth();
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const claims = await db
    .select({ chunkId: claimedQuests.chunkId })
    .from(claimedQuests)
    .where(eq(claimedQuests.userId, userId));

  return Response.json({ chunkIds: claims.map((c) => c.chunkId) });
}