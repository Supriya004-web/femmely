
from pathlib import Path
from dotenv import load_dotenv

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

from load_documents import chunks

# Load API key from .env
load_dotenv()

# Prepare embedding model
embeddings = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001",
    task_type="RETRIEVAL_DOCUMENT"
)

# Prepare text and metadata
texts = [chunk["text"] for chunk in chunks]

metadatas = [
    {
        "source": chunk["source"],
        "page": chunk["page"]
    }
    for chunk in chunks
]

# ChromaDB storage location
VECTORSTORE_DIR = "knowledge-base/vectorstore"

# Create and save vector database
vectorstore = Chroma.from_texts(
    texts=texts,
    embedding=embeddings,
    metadatas=metadatas,
    collection_name="femmely_health",
    persist_directory=VECTORSTORE_DIR
)

print("Vector database created successfully!")
print("Total documents stored:", vectorstore._collection.count())
