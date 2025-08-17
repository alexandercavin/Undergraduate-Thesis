import pandas as pd
import pickle
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# ====== 1. Load Dataset ======
# Pastikan file content_df.csv sudah terbaru
print("🔄 Loading content_df.csv...")
df = pd.read_csv("./data/content_df.csv").reset_index(drop=True)

# ====== 2. Periksa Kolom Bag of Words ======
if "bag_of_words" not in df.columns:
    raise ValueError("❌ Kolom 'bag_of_words' tidak ditemukan dalam content_df.csv")

# ====== 3. TF-IDF Vectorization ======
print("🧠 Menghitung TF-IDF...")
vectorizer = TfidfVectorizer()
tfidf_matrix = vectorizer.fit_transform(df["bag_of_words"].fillna(""))

# ====== 4. Hitung Cosine Similarity ======
print("📐 Menghitung cosine similarity...")
cos_sim = cosine_similarity(tfidf_matrix)

# ====== 5. Simpan ke .pkl ======
output_path = "./model/cosine_similarity.pkl"
with open(output_path, "wb") as f:
    pickle.dump(cos_sim, f)

print(f"✅ Selesai! cosine_similarity.pkl disimpan di: {output_path}")
print(f"Ukuran matrix: {cos_sim.shape}")
