import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/drizzle";
import { userSavedBooks, savedRecommendedBooks } from "@/database/schema";
import { eq, and } from "drizzle-orm";
import { v4 as uuidv4 } from "uuid"; // for generating chunk IDs

export async function generateQuestForUser(): Promise<
  | {
      bookId: string;
      questDescription: string;
      totalPages: number;
      pageChunks: {
        start: number;
        end: number;
        reward: number;
        id: string;
        bookId: string;
      }[];
    }
  | { needsNewBook: true }
> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  // Step 1: Find one active (not completed) book
  const userBooks = await db
    .select()
    .from(userSavedBooks)
    .where(and(eq(userSavedBooks.userId, userId), eq(userSavedBooks.isCompleted, false)))
    .leftJoin(savedRecommendedBooks, eq(userSavedBooks.bookId, savedRecommendedBooks.bookId))
    .limit(1);

  const bookEntry = userBooks[0];
  if (!bookEntry || !bookEntry.saved_recommended_books) {
    return { needsNewBook: true };
  }

  const book = bookEntry.saved_recommended_books;
  const totalPages = book.pages ?? 100; // fallback in case null

  // Step 2: Generate chunks (e.g., 10 pages per chunk)
  const pageChunks = [];
  let start = 10;

  while (start < totalPages) {
    const end = Math.min(start + 10, totalPages);
    const reward = end;
    const id = `${book.bookId}-${start}-${end}`; // or use uuidv4() if you prefer unique random IDs
    pageChunks.push({
      start,
      end,
      reward,
      id,
      bookId: book.bookId,
    });
    start += 10;
  }

  return {
    bookId: book.bookId,
    questDescription: `Read "${book.bookTitle}" by ${book.authors}`,
    totalPages,
    pageChunks,
  };
}
