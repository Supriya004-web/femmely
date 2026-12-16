import os
import sys
import time

from dotenv import load_dotenv
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

from load_documents import chunks

# Load GEMINI_API_KEY from .env
load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    sys.exit("GEMINI_API_KEY is missing. Add it to the .env file next to this script.")

if not chunks:
    sys.exit("No text chunks found. Put PDF files in knowledge-base/documents/ and try again.")

# Embedding model used for the DOCUMENTS (the stored text)
embeddings = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001",
    google_api_key=api_key,
    task_type="RETRIEVAL_DOCUMENT",
)

# ChromaDB storage location
VECTORSTORE_DIR = "knowledge-base/vectorstore"
COLLECTION_NAME = "femmely_health"

# Start from a clean collection so re-running does not create duplicates
try:
    existing = Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=VECTORSTORE_DIR,
    )
    existing.delete_collection()
    print("Old vector collection removed.")
except Exception:
    pass

vectorstore = Chroma(
    collection_name=COLLECTION_NAME,
    embedding_function=embeddings,
    persist_directory=VECTORSTORE_DIR,
)

# Prepare text and metadata
texts = [chunk["text"] for chunk in chunks]
metadatas = [
    {"source": chunk["source"], "page": chunk["page"]}
    for chunk in chunks
]

# Add in small batches to stay within API limits
BATCH_SIZE = 50
total = len(texts)

for start in range(0, total, BATCH_SIZE):
    end = min(start + BATCH_SIZE, total)
    vectorstore.add_texts(
        texts=texts[start:end],
        metadatas=metadatas[start:end],
    )
    print(f"Stored {end}/{total} chunks")
    time.sleep(1)  # small pause to avoid rate limits

print("\nVector database created successfully!")
print("Total documents stored:", vectorstore._collection.count())