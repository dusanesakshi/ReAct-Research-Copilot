
from app.ingestion.embeddings import EmbeddingService


# Initialize the embedding service.
embedding_service = EmbeddingService()


# Test 1: Generate an embedding for a research question.
question = "What are the challenges of AI in healthcare?"

question_embedding = embedding_service.embed_text(question)

print("Question:", question)
print("Embedding dimensions:", len(question_embedding))
print("First 5 vector values:", question_embedding[:5])


# Test 2: Generate embeddings for document chunks.
sample_chunks = [
    {
        "text": "AI helps doctors analyze medical information.",
        "file_name": "healthcare.pdf",
        "page": 1,
        "chunk_index": 0
    },
    {
        "text": "Patient privacy is a challenge for healthcare AI.",
        "file_name": "healthcare.pdf",
        "page": 2,
        "chunk_index": 0
    }
]

embedded_chunks = embedding_service.embed_documents(sample_chunks)

print("\nTotal embedded chunks:", len(embedded_chunks))

for chunk in embedded_chunks:
    print("\nFile:", chunk["file_name"])
    print("Page:", chunk["page"])
    print("Vector dimensions:", len(chunk["embedding"]))
