"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/drizzle";
import { users, rewardClaims, shopItems } from "@/database/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export const claimShopItem = async (itemId: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated");

  const [user, item] = await Promise.all([
    db.query.users.findFirst({ where: eq(users.userId, userId) }),
    db.query.shopItems.findFirst({ where: eq(shopItems.id, itemId) }),
  ]);

  if (!user || !item) throw new Error("Invalid user or item");
  if (user.points < item.cost) throw new Error("Not enough points");

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ points: user.points - item.cost })
      .where(eq(users.userId, userId));

    await tx.insert(rewardClaims).values({
      id: nanoid(),
      userId,
      rewardName: item.name,
      pointUsed: item.cost,
    });
  });
};