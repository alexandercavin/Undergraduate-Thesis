"use client";

import slugify from "slugify";
import Image from "next/image";
import { useState, useEffect } from "react";
import { CldUploadWidget } from "next-cloudinary";
import axios from "axios";
import { Button } from "@/components/ui/button";

const ScanPage = () => {
  useEffect(() => {
    const syncUser = async () => {
      try {
        await fetch("/api/sync-user", { method: "POST" });
      } catch (err) {
        console.error("Failed to sync user:", err);
      }
    };

    syncUser();
  }, []);

  type book = {
    book_title: string;
    authors: string;
    genre: string;
    description: string;
    image: string;
    previewLink: string;
  };

  const topGenres = [
    "Mystery",
    "Fiction",
    "Thriller",
    "Crime",
    "Mystery Thriller",
    "History",
    "Religion",
    "Historical",
    "Romance",
    "Suspense",
    "Fantasy",
    "Audiobook",
    "Business & Economics",
    "Computers",
    "European Literature",
  ];

  const [selectedBook, setSelectedBook] = useState<book | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [genre, setGenre] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [editedTitle, setEditedTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [recommendations, setRecommendations] = useState<any[]>([]);

  const handleUpload = async (result: any) => {
    const uploadedUrl = result?.info?.secure_url;
    if (!uploadedUrl) return;

    setLoading(true);
    setErrorMsg("");
    setGenre("");
    setImageUrl(uploadedUrl);
    setExtractedText("");
    setEditedTitle("");
    setRecommendations([]);

    try {
      // Step 1: Hit OCR endpoint
      const ocrResponse = await axios.post("http://127.0.0.1:8080/ocr", {
        image_url: uploadedUrl,
      });

      const titleResult = ocrResponse.data;
      setExtractedText(titleResult);
      setEditedTitle(titleResult); // Allow user to edit this later
    } catch (error: any) {
      console.error(error);
      setErrorMsg(
        error.response?.data?.error ||
          error.message ||
          "Failed to extract title."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRecommendation = async () => {
    if (!editedTitle) {
      setErrorMsg("Please enter or confirm the book title.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setGenre("");
    setRecommendations([]);

    try {
      const response = await axios.post(
        "http://127.0.0.1:8080/recommend-book-fitur-1",
        {
          book_title: editedTitle,
          genre: genre || undefined
        }
      );

      let data = response.data;

      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch (e) {
          console.error("❌ Failed to parse JSON string from backend:", e);
        }
      }

      const selected = data.selected_title;
      const genreResult = selected?.genre || "Unknown";

      setGenre(genreResult);
      setRecommendations(data.recommendations || []);
    } catch (error: any) {
      console.error(error);
      setErrorMsg(
        error.response?.data?.error ||
          error.message ||
          "Failed to get recommendations."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectedBook = async (book: any) => {
    const bookWithId = {
      ...book,
      book_id: slugify(`${book.book_title}-${book.authors}`, { lower: true }),
    };

    try {
      const res = await fetch("/api/save-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ book: bookWithId }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      alert("Book saved successfully!");
      setSelectedBook(book);
    } catch (err: any) {
      console.error(err);
      alert(`Error saving book: ${err.message}`);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 py-10 px-4">
      <h2 className="text-3xl font-bold text-purple-700 flex flex-col items-center gap-2">
        <Image src="/scan.svg" alt="Scan Icon" width={90} height={90} />
        Upload Book Cover
      </h2>

      <CldUploadWidget
        uploadPreset="literify_unsigned_preset"
        onSuccess={handleUpload}
      >
        {({ open }) => (
          <Button
            variant="secondary"
            size="lg"
            className="bg-purple-600 hover:bg-purple-700 text-white"
            onClick={(e) => {
              e.preventDefault();
              open();
            }}
          >
            Upload Image
          </Button>
        )}
      </CldUploadWidget>

      {!imageUrl && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 max-w-xl mt-6 text-left text-sm text-gray-700 shadow-sm">
          <h3 className="font-semibold text-purple-700 mb-2">📌 Petunjuk:</h3>
          <ol className="list-decimal list-inside space-y-2">
            <li>
              Upload gambar cover buku.{" "}
              <span className="font-semibold text-purple-600">
                Pastikan judul buku terlihat dengan jelas
              </span>
              .
              <br />
              <span className="text-xs text-gray-500">
                (Karena desain cover buku bervariasi, hasil OCR bisa tidak
                akurat.)
              </span>
            </li>
            <li>
              Jika judul yang terdeteksi tidak akurat, silakan ketik ulang judul
              buku secara manual.
            </li>
            <li>
              Setelah menekan tombol untuk mendapatkan rekomendasi, sistem akan
              menampilkan <strong>3 buku rekomendasi</strong>. Silakan pilih
              salah satu untuk dibaca.
            </li>
            <li>
              Buka halaman <strong>Quest</strong> agar kamu tertantang dan
              termotivasi untuk menyelesaikan bacaanmu!
            </li>
            <br />
            <span className="text-xs text-gray-500">
              (Halaman Quest tidak bisa diakses jika anda belum memilih buku!)
            </span>
          </ol>
        </div>
      )}

      {imageUrl && (
        <>
          <p className="font-medium text-gray-500 mt-4">📸 Uploaded Image:</p>
          <img
            src={imageUrl}
            alt="Uploaded Book"
            className="w-[250px] rounded-xl border-4 border-purple-300 shadow-lg"
          />
        </>
      )}

      {extractedText && (
        <div className="flex flex-col items-center gap-3 mt-6 w-full max-w-sm">
          <label className="text-gray-600 font-medium">
            📄 Predicted Title (you can edit):
          </label>
          <input
            type="text"
            value={editedTitle}
            onChange={(e) => setEditedTitle(e.target.value)}
            className="px-4 py-2 border rounded-md w-full shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
          <div className="mt-4 w-full">
            <p className="text-sm text-gray-600 mb-2">
              🎯 Pilih Genre (Opsional):
            </p>
            <div className="flex flex-wrap gap-2">
              {topGenres.map((g) => (
                <button
                  key={g}
                  onClick={(e) => {
                    e.preventDefault();
                    setGenre(g);
                  }}
                  className={`px-3 py-1 rounded-full border text-sm ${
                    genre === g
                      ? "bg-purple-600 text-white border-purple-600"
                      : "bg-white text-purple-600 border-purple-400 hover:bg-purple-100"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
          <Button
            className="bg-purple-600 text-white hover:bg-purple-700 w-full"
            onClick={handleSubmitRecommendation}
            disabled={loading}
          >
            {loading ? "Loading..." : "Get Recommendations"}
          </Button>
        </div>
      )}

      {genre && (
        <p className="text-md font-semibold text-purple-600 mt-4">
          🎵 Predicted Genre: <span className="text-black">{genre}</span>
        </p>
      )}

      {Array.isArray(recommendations) && recommendations.length > 0 && (
        <div className="mt-10 w-full max-w-5xl">
          <h3 className="text-2xl font-semibold text-purple-700 text-center mb-6">
            📚 Recommended Books:
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendations.map((book, index) => (
              <div
                key={index}
                className="border rounded-xl shadow-md p-4 flex gap-4 bg-white"
              >
                <img
                  src={book.image}
                  alt={book.book_title}
                  className="w-24 h-36 object-cover rounded-lg"
                />
                <div className="flex flex-col justify-between flex-grow">
                  <div>
                    <h4 className="font-bold text-lg text-purple-700">
                      {book.book_title}
                    </h4>
                    <p className="text-sm text-gray-700 mt-1">
                      👤 {book.authors}
                    </p>
                    <p className="text-sm text-gray-600 italic">
                      📘 {book.genre}
                    </p>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-3">
                      📝 {book.description}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 mt-3">
                    <a
                      href={book.previewLink}
                      target="_blank"
                      className="text-blue-500 text-sm underline"
                    >
                      🔗 Preview Book
                    </a>
                    <Button
                      size="sm"
                      className="bg-purple-500 text-white hover:bg-purple-600 w-fit"
                      onClick={() => handleSelectedBook(book)}
                    >
                      Select
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {selectedBook && (
            <div className="mt-10 p-6 rounded-xl border bg-purple-50 shadow max-w-3xl mx-auto">
              <h3 className="text-xl font-semibold text-purple-800 mb-3">
                📌 Selected Book:
              </h3>
              <p className="text-sm mb-1">
                <strong>Title:</strong> {selectedBook.book_title}
              </p>
              <p className="text-sm mb-1">
                <strong>Author:</strong> {selectedBook.authors}
              </p>
              <p className="text-sm mb-1">
                <strong>Genre:</strong> {selectedBook.genre}
              </p>
              <p className="text-sm">
                <strong>Description:</strong> {selectedBook.description}
              </p>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <p className="text-sm text-red-500 text-center max-w-md">{errorMsg}</p>
      )}
    </div>
  );
};

export default ScanPage;
