
from app.ingestion.embeddings import EmbeddingService
from app.vectorstore.qdrant_store import QdrantStore


embedding_service = EmbeddingService()
qdrant_store = QdrantStore()

question = "What are the security risks of prompt injection?"

query_embedding = embedding_service.embed_text(question)

results = qdrant_store.search(
    query_embedding=query_embedding,
    limit=5
)

print("\nSearch Results:\n")

for result in results:
    print("-" * 50)
    print("File:", result.get("file_name"))
    print("Path:", result.get("file_path"))
    print("Page:", result.get("page"))
    print("Score:", result.get("score"))
    print("Content:", result.get("text"))

