import { cache } from "react";
import { eq, desc } from "drizzle-orm";
import { db } from "@/database/drizzle"; // adjust this path to your setup
import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";
import {
  users,
  savedRecommendedBooks,
  userSavedBooks,
  shopItems 
} from "@/database/schema";

// Get current authenticated user
export const getCurrentUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return null;

  // Check if the user exists
  let user = await db.query.users.findFirst({
    where: eq(users.userId, userId),
  });

 
  if (!user) {

    const clerkUser = await clerkClient.users.getUser(userId);

    if (!clerkUser) return null;

    const newUser = {
      userId: clerkUser.id,
      userName:
        clerkUser.username ||
        `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() ||
        "Anonymous",
      userImageSrc: clerkUser.imageUrl,
      points: 0,
    };

    await db.insert(users).values(newUser);
    user = newUser;
  }

  return user;
});

// ✅ Get all recommended books (without auth)
export const getAllRecommendedBooks = cache(async () => {
  return await db.query.savedRecommendedBooks.findMany();
});

// ✅ Get books saved by the current user
export const getSavedBooksByUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return [];

  const saved = await db.query.userSavedBooks.findMany({
    where: eq(userSavedBooks.userId, userId),
    with: {
      book: true,
    },
  });

  return saved.map((entry) => entry.book);
});

// ✅ Save a recommended book for the current user
export const saveBookForUser = async (bookId: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated");

  await db.insert(userSavedBooks).values({
    userId,
    bookId,
  });
};

// Get top users by points
export const getTopUsers = cache(async () => {
  return await db.query.users.findMany({
    orderBy: (users, { desc }) => [desc(users.points)],
    limit: 10,
    columns: {
      userId: true,
      userName: true,
      userImageSrc: true,
      points: true,
    },
  });
});

export const unsaveBookForUser = async (bookId: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Not authenticated");

  await db.delete(userSavedBooks).where(
    eq(userSavedBooks.userId, userId) &&
    eq(userSavedBooks.bookId, bookId)
  );
};

export const getShopItems = async () => {
  return await db.query.shopItems.findMany();
};