# Import Library
import tensorflow as tf
import requests
import io
import pandas as pd
import pickle
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import random
import pytesseract
from PIL import Image
from fitur1_ML import predict as predict_books_1
from fitur2_ml import load_and_predict_genre, recommend_books, extract_text_from_image
from sklearn.feature_extraction.text import TfidfVectorizer
import cv2
import re
import easyocr
os.environ['TF_USE_LEGACY_KERAS'] = '1'

import tensorflow_recommenders as tfrs
import torch
print(torch.cuda.is_available())
# Import Data
content_df = pd.read_csv("./data/content_df.csv").reset_index(drop=True)
sampled_categories = pd.read_csv('./data/sampled_categories.csv')
sampled_categories = sampled_categories.rename(columns={'review/score': 'user_rating', 'User_id': 'user_id', 'Title': 'book_title'})
user_ids_df = pd.read_csv('./data/user_ids.csv')

unique_books_df = sampled_categories[['book_title']].drop_duplicates()
ratings = tf.data.Dataset.from_tensor_slices(dict(sampled_categories[['user_id', 'book_title', 'user_rating']]))
books = tf.data.Dataset.from_tensor_slices(dict(unique_books_df[['book_title']]))
ratings = ratings.map(lambda x: {
    "book_title": x["book_title"],
    "user_id": x["user_id"],
    "rating": float(x["user_rating"])
})
books = books.map(lambda x: x["book_title"])
book_titles = books.batch(1_000)
user_ids = ratings.batch(1_000).map(lambda x: x["user_id"])
unique_book_titles = np.unique(np.concatenate(list(book_titles)))
unique_user_ids = np.unique(np.concatenate(list(user_ids)))

# Import Model
cos_sim = pickle.load(open('./model/cosine_similarity.pkl', 'rb'))
cos_sim_dense = cos_sim
model_weights_path_genre = './model/model_genre_classification_weights.h5'
vectorizer_vocab_path = './model/vectorizer_vocab.pkl'
label_encoder_path = "./model/label_encoder.pkl"
model_weights_path = './model/model_recomendation_weights.h5'

app = Flask(__name__)
CORS(app)
reader = easyocr.Reader(['en', 'id'], gpu=False)

# --- Helper Function: Sort teks berdasarkan posisi layout (Y lalu X) ---
def sort_text_lines(results, y_threshold=15):
    lines = []
    current_line = []
    results = sorted(results, key=lambda r: r[0][1])  # Sort by top y

    for item in results:
        bbox, text, _ = item
        top_y = bbox[0][1]
        if not current_line:
            current_line.append(item)
            current_y = top_y
        elif abs(top_y - current_y) < y_threshold:
            current_line.append(item)
        else:
            lines.append(current_line)
            current_line = [item]
            current_y = top_y
    if current_line:
        lines.append(current_line)

    # Sort each line left to right
    sorted_lines = []
    for line in lines:
        line = sorted(line, key=lambda r: r[0][0])  # sort by left x
        line_text = " ".join([t[1] for t in line])
        sorted_lines.append(line_text)

    return sorted_lines



@app.route("/", methods=["GET"])
def home():
    return jsonify({"message": "Welcome to the Flask API!"})

@app.route("/ocr", methods=["POST"])
def ocrBook():
    try:
        image_url = request.json.get("image_url")
        if not image_url:
            return jsonify({"error": "No image URL provided"}), 400

        response = requests.get(image_url)
        if response.status_code != 200:
            return jsonify({"error": "Failed to retrieve the image from the URL"}), 400

        # Konversi ke format RGB
        image = Image.open(io.BytesIO(response.content)).convert("RGB")
        image_np = np.array(image)

        # OCR menggunakan EasyOCR
        results = reader.readtext(image_np)

        if not results:
            return jsonify({"error": "No text detected"}), 400

        # Urutkan & gabungkan baris teks
        sorted_lines = sort_text_lines(results)

        print("Extracted OCR Lines:")
        for line in sorted_lines:
            print("-", line)

        # Filter teks yang kemungkinan bukan judul
        blacklist_keywords = ["jason", "hamilton", "arthurian", "retelling"]
        filtered_lines = [
            line for line in sorted_lines
            if not any(kw in line.lower() for kw in blacklist_keywords)
        ]

        # Ambil 2-3 baris atas sebagai kandidat judul
        top_lines = filtered_lines[:3]
        book_title = " ".join(top_lines).strip()
        book_title_clean = re.sub(r'[^a-zA-Z0-9\s]', '', book_title)

        print("Book title (cleaned):", repr(book_title_clean))

        if not book_title_clean:
            return jsonify({"error": "Could not extract book title from image"}), 400
        return jsonify(book_title_clean)        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
@app.route("/recommend-book-fitur-1", methods=["POST"])
def recommend_book_fitur_1():
    try:
        book_title = request.json.get("book_title")
        genre_filter = request.json.get("genre")
        if not book_title:
            return jsonify({"error": "No book title provided"}), 400
        print("Book title :", book_title)
        print("Genre filter:", genre_filter)

        # --- Prediksi rekomendasi ---
        result = predict_books_1(
            book_title,
            cos_sim_dense,
            data=content_df,
            similarity_weight=0.7,
            top_n=3,
            genre_filter=genre_filter
        )
        return jsonify(result)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

# @app.route("/recommend-book-fitur-1", methods=["POST"])
# def recommend_book_fitur_1():
#     try:
#         image_url = request.json.get("image_url")
#         if not image_url:
#             return jsonify({"error": "No image URL provided"}), 400

#         response = requests.get(image_url)
#         if response.status_code != 200:
#             return jsonify({"error": "Failed to retrieve the image from the URL"}), 400

#         # Konversi ke format RGB
#         image = Image.open(io.BytesIO(response.content)).convert("RGB")
#         image_np = np.array(image)

#         # OCR menggunakan EasyOCR
#         results = reader.readtext(image_np)

#         if not results:
#             return jsonify({"error": "No text detected"}), 400

#         # Urutkan & gabungkan baris teks
#         sorted_lines = sort_text_lines(results)

#         print("Extracted OCR Lines:")
#         for line in sorted_lines:
#             print("-", line)

#         # Filter teks yang kemungkinan bukan judul
#         blacklist_keywords = ["jason", "hamilton", "arthurian", "retelling"]
#         filtered_lines = [
#             line for line in sorted_lines
#             if not any(kw in line.lower() for kw in blacklist_keywords)
#         ]

#         # Ambil 2-3 baris atas sebagai kandidat judul
#         top_lines = filtered_lines[:3]
#         book_title = " ".join(top_lines).strip()
#         book_title_clean = re.sub(r'[^a-zA-Z0-9\s]', '', book_title)

#         print("Book title (cleaned):", repr(book_title_clean))

#         if not book_title_clean:
#             return jsonify({"error": "Could not extract book title from image"}), 400

#         # --- Prediksi rekomendasi ---
#         result = predict_books_1(
#             book_title_clean,
#             cos_sim_dense,
#             data=content_df,
#             similarity_weight=0.7,
#             top_n=3
#         )
#         return jsonify(result)

#     except Exception as e:
#         return jsonify({"error": str(e)}), 500





@app.route("/predict-genre", methods=["POST"])
def predict_genre():
    try:
        # Ensure a file is uploaded
        image_path = request.json.get("image_url")
        if not image_path:
            return jsonify({"error": "No image URL provided"}), 400
        
        # Download the image from the URL
        response = requests.get(image_path)
        if response.status_code != 200:
            return jsonify({"error": "Failed to retrieve the image from the URL"}), 400
        
        # Extract text from the image using Tesseract
        extracted_text = pytesseract.image_to_string(Image.open(io.BytesIO(response.content)))
        preprocessed_text = ' '.join(extracted_text.split())
        
        # Predict genre using fitur2_ml
        predicted_genre = load_and_predict_genre(preprocessed_text,
                                                 model_weights_path=model_weights_path_genre,
                                                 vectorizer_vocab_path=vectorizer_vocab_path,
                                                 label_encoder_path=label_encoder_path) 
        
        return jsonify({"extracted_text": preprocessed_text, "predicted_genre": predicted_genre})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/recommend-books-fitur-2", methods=["POST"])
def recommend_books_fitur_2():
    try:
        predicted_genre_input = request.json.get("predicted_genre")
        choice_genre_input = request.json.get("choice_genre")
        if not predicted_genre_input or not choice_genre_input:
            return jsonify({"error": "Missing predicted_genre or choice_genre"}), 400

        # Recommendation function
        recommendations = recommend_books(user_ids_df, content_df, predicted_genre_input, unique_book_titles, unique_user_ids, 
                                          model_weights_path=model_weights_path, top_n=3, choice=choice_genre_input)
        
        return jsonify({"recommendations": recommendations})
    except Exception as e:
        return jsonify({"error": str(e)}), 500
        
if __name__ == "__main__":
    app.run(port=8080, debug=True)
