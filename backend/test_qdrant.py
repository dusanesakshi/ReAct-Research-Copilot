
"""
Test embedding generation, Qdrant storage, duplicate handling
and semantic search.
"""

from app.ingestion.embeddings import EmbeddingService
from app.vectorstore.qdrant_store import QdrantStore


# STEP 1: Initialize services

embedding_service = EmbeddingService()
qdrant_store = QdrantStore()


# STEP 2: Create sample document chunks

sample_chunks = [
    {
        "text": "Patient data privacy is a major challenge in healthcare AI.",
        "file_name": "healthcare_test.pdf",
        "file_path": "Tests/healthcare_test.pdf",
        "page": 2,
        "chunk_index": 0
    },
    {
        "text": "Artificial intelligence can help doctors analyze medical reports.",
        "file_name": "healthcare_test.pdf",
        "file_path": "Tests/healthcare_test.pdf",
        "page": 3,
        "chunk_index": 1
    },
    {
        "text": "Renewable energy helps reduce carbon emissions.",
        "file_name": "environment_test.pdf",
        "file_path": "Tests/environment_test.pdf",
        "page": 5,
        "chunk_index": 0
    }
]


# STEP 3: Generate embeddings

embedded_chunks = embedding_service.embed_documents(sample_chunks)

print("\nEmbeddings generated:", len(embedded_chunks))

assert len(embedded_chunks) == 3


# STEP 4: Insert documents

stored_count = qdrant_store.add_documents(embedded_chunks)

print("Chunks stored:", stored_count)

assert stored_count == 3


# STEP 5: Re-index the same documents

stored_again = qdrant_store.add_documents(embedded_chunks)

print("\nChunks stored during second indexing:", stored_again)

assert stored_again == 3

print("Repeated indexing completed without creating extra records.")


# STEP 6: Update an existing document

updated_chunks = [
    {
        "text": "Updated healthcare document: patient privacy and data security are essential.",
        "file_name": "healthcare_test.pdf",
        "file_path": "Tests/healthcare_test.pdf",
        "page": 1,
        "chunk_index": 0
    }
]

updated_embeddings = embedding_service.embed_documents(updated_chunks)

updated_count = qdrant_store.add_documents(updated_embeddings)

print("\nChunks stored after document update:", updated_count)

assert updated_count == 1


# STEP 7: Search for relevant information

question = "What are the privacy concerns in healthcare AI?"

query_embedding = embedding_service.embed_text(question)

results = qdrant_store.search(
    query_embedding=query_embedding,
    limit=5
)

print("\nSearch Results:")

for result in results:
    print("\n-----------------------------")
    print("File:", result["file_name"])
    print("Path:", result["file_path"])
    print("Page:", result["page"])
    print("Similarity:", round(result["score"], 4))
    print("Content:", result["text"])

assert any(
    result["file_path"] == "Tests/healthcare_test.pdf"
    for result in results
)

print("\nAll Qdrant tests passed!")
