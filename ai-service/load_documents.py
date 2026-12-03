
from pathlib import Path
from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter

# PDF documents folder
DOCUMENTS_DIR = Path("knowledge-base/documents")

# Read all PDF files
documents = []

for pdf_file in DOCUMENTS_DIR.glob("*.pdf"):
    reader = PdfReader(str(pdf_file))

    for page_number, page in enumerate(reader.pages, start=1):
        text = page.extract_text()

        if text:
            documents.append({
                "text": text,
                "source": pdf_file.name,
                "page": page_number
            })

print("Total pages loaded:", len(documents))

# Split text into smaller chunks
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200
)

chunks = []

for document in documents:
    split_texts = text_splitter.split_text(document["text"])

    for chunk in split_texts:
        chunks.append({
            "text": chunk,
            "source": document["source"],
            "page": document["page"]
        })

print("Total chunks created:", len(chunks))

# Display first chunk
if chunks:
    print("\nFirst chunk:")
    print(chunks[0]["text"])
    print("\nSource:", chunks[0]["source"])
    print("Page:", chunks[0]["page"])
else:
    print("No text found in PDF files.")
