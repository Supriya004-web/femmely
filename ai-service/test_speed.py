import os
import time
from dotenv import load_dotenv
from google import genai
from langchain_google_genai import GoogleGenerativeAIEmbeddings

load_dotenv()
key = os.getenv("GEMINI_API_KEY")
print("Key loaded:", bool(key))

client = genai.Client(api_key=key)

print("\n1) Listing models...")
t = time.time()
names = []
for m in client.models.list():
    n = (m.name or "").replace("models/", "")
    if "flash" in n:
        names.append(n)
print(f"   {time.time() - t:.1f}s  ->", names[:8])

print("\n2) Embedding a question (used for the document search)...")
t = time.time()
emb = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001", google_api_key=key, task_type="RETRIEVAL_QUERY"
)
emb.embed_query("what is menstruation")
print(f"   {time.time() - t:.1f}s  OK")

print("\n3) Generating an answer with each Flash model...")
for name in names[:5]:
    t = time.time()
    try:
        r = client.models.generate_content(model=name, contents="Say hello in one word.")
        print(f"   {name}: {time.time() - t:.1f}s -> {r.text.strip()[:40]}")
    except Exception as e:
        print(f"   {name}: FAILED after {time.time() - t:.1f}s -> {str(e)[:150]}")