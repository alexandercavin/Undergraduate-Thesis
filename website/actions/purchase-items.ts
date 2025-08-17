"use server";

import { db } from "@/database/drizzle";
import { getCurrentUser } from "@/database/queries";
import { rewardClaims, users } from "@/database/schema";
import { eq, and, gte, sql } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid";

export const purchaseItem = async (itemId: string, cost: number, name: string) => {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

  // Step 1: Atomically attempt to deduct points only if user has enough
  const result = await db
    .update(users)
    .set({ points: sql`${users.points} - ${cost}` })
    .where(
      and(
        eq(users.userId, user.userId),
        gte(users.points, cost) // ensures enough points
      )
    )
    .returning();

  if (result.length === 0) {
    throw new Error("Not enough points");
  }

  // Step 2: Record the purchase in rewardClaims
  await db.insert(rewardClaims).values({
    id: uuidv4(),
    userId: user.userId,
    rewardName: name,
    pointUsed: cost,
  });

  return { success: true };
};
