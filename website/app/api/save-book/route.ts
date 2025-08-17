import { auth } from "@clerk/nextjs/server";
import { db } from "@/database/drizzle";
import { savedRecommendedBooks, userSavedBooks } from "@/database/schema";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const { userId } = await auth();
  const API_KEY = process.env.API_KEY;
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { book } = await req.json();

  if (!book?.book_title || !book?.authors) {
    return NextResponse.json({ error: "Missing book data" }, { status: 400 });
  }

  try {
    // Query Google Books API for page count
    const query = encodeURIComponent(`${book.book_title} ${book.authors}`);
    const url = `https://www.googleapis.com/books/v1/volumes?q=${query}&key=${API_KEY}&maxResults=1&printType=books&langRestrict=en`;
    const googleRes = await fetch(url);
    const googleData = await googleRes.json();

    let pages = null;
    if (googleData?.items?.length > 0) {
      const firstBook = googleData.items[0];
      pages = firstBook.volumeInfo?.pageCount ?? null;
    }

    // Save book to savedRecommendedBooks (if it doesn't already exist)
    await db
      .insert(savedRecommendedBooks)
      .values({
        bookId: book.book_id,
        bookTitle: book.book_title,
        authors: book.authors,
        genre: book.genre,
        description: book.description,
        image: book.image,
        previewLink: book.previewLink,
        pages: pages,
      })
      .onConflictDoNothing(); // assumes unique constraint on bookId

    // Link user and book in userSavedBooks
    await db.insert(userSavedBooks).values({
      userId: userId,
      bookId: book.book_id,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Save Book Error:", err);
    return NextResponse.json({ error: "Failed to save book" }, { status: 500 });
  }
}

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const savedBooks = await db
      .select()
      .from(userSavedBooks)
      .where(eq(userSavedBooks.userId, userId))
      .innerJoin(
        savedRecommendedBooks,
        eq(userSavedBooks.bookId, savedRecommendedBooks.bookId)
      );

    return NextResponse.json({ books: savedBooks });
  } catch (err) {
    console.error("Failed to get saved books:", err);
    return NextResponse.json(
      { error: "Failed to fetch books" },
      { status: 500 }
    );
  }
}
