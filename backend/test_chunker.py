
from app.ingestion.chunker import chunk_documents, split_text

# Sample document similar to the updated loader output.
sample_documents = [
    {
        "text": "Generative AI is transforming healthcare. " * 100,
        "file_name": "healthcare.pdf",
        "file_path": "Research/Healthcare/healthcare.pdf",
        "page": 1
    }
]

# Generate chunks.
chunks = chunk_documents(
    sample_documents,
    chunk_size=200,
    chunk_overlap=40
)

print("Total chunks generated:", len(chunks))

for chunk in chunks:
    print("\n-----------------------------")
    print("File:", chunk["file_name"])
    print("Path:", chunk["file_path"])
    print("Page:", chunk["page"])
    print("Chunk index:", chunk["chunk_index"])
    print("Text length:", len(chunk["text"]))
    print("Content:", chunk["text"])

# Verify metadata preservation.
assert len(chunks) > 0
assert all(
    chunk["file_path"] == "Research/Healthcare/healthcare.pdf"
    for chunk in chunks
)

assert all(chunk["file_name"] == "healthcare.pdf" for chunk in chunks)
assert all(chunk["page"] == 1 for chunk in chunks)

# Verify that chunking handles empty text.
assert split_text("") == []

# Verify invalid parameters are rejected.
try:
    split_text("Sample text", chunk_size=100, chunk_overlap=100)
except ValueError:
    print("\nInvalid overlap correctly rejected.")

print("\nAll chunker tests passed!")
