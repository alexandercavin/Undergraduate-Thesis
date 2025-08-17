import pandas as pd
import numpy as np
import math
from sklearn.metrics.pairwise import cosine_similarity

# ==== KONFIGURASI ====
BANNED_KEYWORDS = ["gay", "lgbt", "glbt", "queer"]

# ==== HELPER FUNCTIONS ====
def contains_banned_keywords(text):
    if pd.isna(text):
        return False
    text_lower = str(text).lower()
    return any(bad in text_lower for bad in BANNED_KEYWORDS)

def sanitize_nan(obj):
    """Ganti NaN atau NaT jadi 'Unknown' agar JSON aman"""
    if isinstance(obj, dict):
        return {k: sanitize_nan(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize_nan(i) for i in obj]
    elif pd.isna(obj):
        return "Unknown"
    return obj

# ==== MAIN FUNCTION ====
def predict(title, cos_sim, data, similarity_weight=0.7, top_n=3, genre_filter=None):
    # 1. Bersihkan dataset dari buku yang mengandung banned keywords
    data = data[
        ~(
            data['genre'].apply(contains_banned_keywords) |
            data['description'].apply(contains_banned_keywords)
        )
    ].copy()

    if data.empty:
        return {"error": "No available books after applying content filter."}

    # 2. Normalisasi judul untuk pencarian
    title_lower = title.lower().strip()
    data['book_title_lower'] = data['book_title'].str.lower().str.strip()

    # 3. Cari judul yang cocok
    matched_rows = data[data['book_title_lower'].str.contains(title_lower, na=False)]
    if matched_rows.empty:
        # Cari berdasarkan kata-kata dalam judul
        title_words = title_lower.split()
        for word in title_words:
            matched_rows = data[data['book_title_lower'].str.contains(word, na=False)]
            if not matched_rows.empty:
                break

    if matched_rows.empty:
        return {"error": f"Title '{title}' not found in the dataset."}

    # 4. Ambil index dari judul yang ditemukan
    true_index = matched_rows.index[0]

    # 5. Jika ada filter genre, sesuaikan
    if genre_filter:
        genre_filter_lower = genre_filter.lower()
        book_genre = str(data.loc[true_index, 'genre']).lower()
        if genre_filter_lower not in book_genre:
            position = data.index.get_loc(true_index)
            similarity = cos_sim[position].T
            sim_df_temp = pd.DataFrame(similarity, columns=['similarity'])
            temp_df = pd.concat([data, sim_df_temp], axis=1)
            temp_df = temp_df[temp_df['genre'].fillna('').str.lower().str.contains(genre_filter_lower, na=False)]
            if not temp_df.empty:
                true_index = temp_df.sort_values(by='similarity', ascending=False).index[0]

    # 6. Hitung similarity & ranking
    position = data.index.get_loc(true_index)
    similarity = cos_sim[position].T
    sim_df = pd.DataFrame(similarity, columns=['similarity'])
    final_df = pd.concat([data, sim_df], axis=1)

    final_df['final_score'] = (
        final_df['weighted_average'] * (1 - similarity_weight)
        + final_df['similarity'] * similarity_weight
    )

    # 7. Filter genre kalau ada
    if genre_filter:
        genre_filter_lower = genre_filter.lower()
        final_df = final_df[
            final_df['genre'].fillna('').str.lower().str.contains(genre_filter_lower, na=False)
        ]
        if final_df.empty:
            return {"error": f"No recommendations found for genre '{genre_filter}'."}

    # 8. Ambil top_n rekomendasi
    final_df_sorted = final_df.sort_values(by='final_score', ascending=False).head(top_n)

    # 9. Ambil data buku yang dipilih user
    selected_title = data.loc[true_index][[
        'book_title', 'description', 'authors', 'genre', 'publisher',
        'Price', 'image', 'previewLink', 'infoLink'
    ]].to_dict()

    # 10. Ambil list rekomendasi
    recommendations = final_df_sorted[[
        'book_title', 'description', 'authors', 'genre', 'publisher',
        'Price', 'image', 'previewLink', 'infoLink'
    ]].to_dict(orient='records')

    # 11. Return hasil dalam format aman
    return sanitize_nan({
        "selected_title": selected_title,
        "recommendations": recommendations
    })
