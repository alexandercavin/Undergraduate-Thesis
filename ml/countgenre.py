import pandas as pd

# Load dataset
df = pd.read_csv("./data/content_df.csv")

# Set untuk menampung genre unik
all_genres = set()

# Loop setiap baris kolom 'genre'
for genres in df['genre'].dropna():
    # Pisah berdasarkan koma, hapus spasi depan/belakang
    split_genres = [g.strip() for g in genres.split(",") if g.strip()]
    all_genres.update(split_genres)

# Konversi jadi list terurut
unique_genres = sorted(all_genres)

# Cetak jumlah dan contoh
print(f"Jumlah genre unik: {len(unique_genres)}")
print("Contoh genre:", unique_genres)