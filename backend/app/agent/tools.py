
"""
Retrieval tools for the ReAct Research Copilot.

These tools allow the agent to search indexed documents
and retrieve supporting evidence.
"""

from app.services.document_services import DocumentService


class ResearchTools:
    def __init__(self, document_service: DocumentService):
        # Reuse the existing embedding model and Qdrant connection.
        self.embedding_service = document_service.embedding_service
        self.qdrant_store = document_service.qdrant_store

        
    def search_documents(self, query: str, limit: int = 5) -> list[dict]:
        """Search indexed documents and return matching chunk metadata."""

        if not query or not query.strip():
            raise ValueError("Search query cannot be empty.")

        if not 1 <= limit <= 20:
            raise ValueError("Search limit must be between 1 and 20.")

        query_embedding = self.embedding_service.embed_text(query)

        results = self.qdrant_store.search(
            query_embedding=query_embedding,
            limit=limit
        )

        # Return metadata only. The agent must use read_chunk
        # to retrieve the actual document content.
        return [
            {
                "chunk_id": result["id"],
                "file_name": result.get("file_name"),
                "file_path": result.get("file_path"),
                "page": result.get("page"),
                "chunk_index": result.get("chunk_index"),
                "score": result.get("score")
            }
            for result in results
        ]


    
    def open_file(self, file_path: str) -> list[dict]:
        """Open an indexed document using its full path or filename."""

        if not file_path or not file_path.strip():
            raise ValueError("File path cannot be empty.")

        requested_path = file_path.strip()

        # First, try an exact full-path match.
        chunks = self.qdrant_store.get_document_chunks(requested_path)

        if chunks:
            return [
                {
                    "chunk_id": chunk["chunk_id"],
                    "file_name": chunk.get("file_name"),
                    "file_path": chunk.get("file_path"),
                    "page": chunk.get("page"),
                    "chunk_index": chunk.get("chunk_index")
                }
                for chunk in chunks
            ]

        # If a filename was supplied, resolve it against indexed documents.
        documents = self.qdrant_store.get_all_documents()

        matching_paths = {
            document["file_path"]
            for document in documents
            if document.get("file_name", "").lower() == requested_path.lower()
            or document.get("file_path", "").lower() == requested_path.lower()
        }

        if not matching_paths:
            raise ValueError(
                f"Document '{requested_path}' was not found in the indexed collection."
            )

        if len(matching_paths) > 1:
            raise ValueError(
                f"Multiple documents match '{requested_path}'. "
                "Please provide the full file path."
            )

        resolved_path = matching_paths.pop()

        chunks = self.qdrant_store.get_document_chunks(resolved_path)

        return [
            {
                "chunk_id": chunk["chunk_id"],
                "file_name": chunk.get("file_name"),
                "file_path": chunk.get("file_path"),
                "page": chunk.get("page"),
                "chunk_index": chunk.get("chunk_index")
            }
            for chunk in chunks
        ]



    def read_chunk(self, chunk_id: str) -> dict:
        """Retrieve the actual text and metadata of one document chunk."""

        if not chunk_id or not chunk_id.strip():
            raise ValueError("Chunk ID cannot be empty.")

        chunk = self.qdrant_store.get_chunk_by_id(chunk_id)

        if chunk is None:
            raise ValueError("Chunk not found.")

        return chunk
