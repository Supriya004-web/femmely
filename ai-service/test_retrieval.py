import os
import sys

from dotenv import load_dotenv
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    sys.exit("GEMINI_API_KEY is missing. Add it to the .env file next to this script.")

# Embedding model used for the QUESTION (must be the same model as the stored documents)
embeddings = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001",
    google_api_key=api_key,
    task_type="RETRIEVAL_QUERY",
)

# Connect to the existing ChromaDB
vectorstore = Chroma(
    collection_name="femmely_health",
    embedding_function=embeddings,
    persist_directory="knowledge-base/vectorstore",
)

count = vectorstore._collection.count()
print("Chunks in the database:", count)

if count == 0:
    sys.exit("The database is empty. Run create_vectorstore.py first.")

# Ask a sample health question
query = "What is menstruation and why does it happen?"

# Retrieve the 3 most relevant chunks
results = vectorstore.similarity_search(query, k=3)

print("\nUser Question:", query)
print("\nRetrieved Information:\n")

for i, document in enumerate(results, start=1):
    print(f"\n--- Result {i} ---")
    print(document.page_content)
    print("Source:", document.metadata.get("source", "Unknown"))
    print("Page:", document.metadata.get("page", "Unknown"))