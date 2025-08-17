import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/drizzle";
import { userSavedBooks } from "@/database/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const { bookId } = await req.json();

  // Get user from session or auth
    const { userId } = await auth();

  await db
    .update(userSavedBooks)
    .set({ isCompleted: true })
    .where(
      eq(userSavedBooks.bookId, bookId) &&
      eq(userSavedBooks.userId, userId)
    );

  return new Response("Marked as completed", { status: 200 });
}
