
"""
Document ingestion service.

This module coordinates the complete document processing
pipeline: loading, chunking, embedding, and vector storage.
"""
from datetime import datetime, timezone
from pathlib import Path
from app.ingestion.loader import load_document
from app.ingestion.chunker import chunk_documents
from app.ingestion.embeddings import EmbeddingService
from app.vectorstore.qdrant_store import QdrantStore

from app.ingestion.folder_scanner import scan_folder

class DocumentService:
    """
    Coordinates document processing and storage.

    The embedding model and Qdrant connection are initialized
    once when the service is created.
    """

    def __init__(self):
        # Initialize the embedding model.
        self.embedding_service = EmbeddingService()

        # Connect to the Qdrant Cloud collection.
        self.qdrant_store = QdrantStore()

    def ingest_document(self, file_name: str, file_bytes: bytes, file_path: str | None = None):
        """
        Process one uploaded document and store its embeddings.

        Args:
            file_name: Original name of the uploaded document.
            file_bytes: Raw binary content of the document.

        Returns:
            A summary containing the document name,
            extracted page count, chunk count and stored count.
        """

        # Step 1: Extract text from the uploaded document.
        documents = load_document(file_name, file_bytes, file_path=file_path)

        if not documents:
            raise ValueError("No readable content found in the document.")

        # Step 2: Split extracted text into smaller chunks.
        chunks = chunk_documents(documents)

        if not chunks:
            raise ValueError("No text chunks could be generated.")

        # Step 3: Generate embeddings for all chunks.
        embedded_chunks = self.embedding_service.embed_documents(chunks)

        # Step 4: Store embeddings and metadata in Qdrant.
        stored_count = self.qdrant_store.add_documents(embedded_chunks)

        # Return a summary of the ingestion operation.
        return {
            "file_name": file_name,
            "pages_processed": len(documents),
            "chunks_created": len(chunks),
            "chunks_stored": stored_count,
            "message": "Document processed successfully."
        }

    
    def ingest_folder(self, folder_path: str):
        """
        Scan a folder and ingest all supported documents.
        """

        # Step 1: Discover supported files.
        discovered_files = scan_folder(folder_path)

        if not discovered_files:
            raise ValueError("No supported documents found in the folder.")

        successful_files = []
        failed_files = []

        # Step 2: Process each discovered document.
        for file_path in discovered_files:
            try:
                file_bytes = file_path.read_bytes()

                result = self.ingest_document(
                    file_name=file_path.name,
                    file_bytes=file_bytes,
                    file_path=str(file_path)
                )

                successful_files.append(result)

            except Exception as error:
                failed_files.append({
                    "file_path": str(file_path),
                    "error": str(error)
                })

        # Step 3: Return the processing summary.
        return {
            "folder_path": str(Path(folder_path).resolve()),
            "files_discovered": len(discovered_files),
            "files_processed": len(successful_files),
            "files_failed": len(failed_files),
            "successful_files": successful_files,
            "failed_files": failed_files
        }

    @staticmethod
    def _file_modified_at(file_path: str) -> str | None:
        """Use the source file time when a document has no stored index date."""

        try:
            path = Path(file_path)
            if path.is_file():
                modified = datetime.fromtimestamp(
                    path.stat().st_mtime,
                    tz=timezone.utc
                )
                return modified.isoformat()
        except OSError:
            return None

        return None

    def delete_document(self, file_path: str) -> int:
        """Remove one indexed document and return how many chunks were deleted."""

        return self.qdrant_store.delete_by_file_path(file_path)

    def get_documents(self) -> list[dict]:
        """
        Retrieve and group indexed chunks by their source document.
        """

        # Step 1: Retrieve all chunks from Qdrant.
        chunks = self.qdrant_store.get_all_documents()

        # Step 2: Group chunks by their source file.
        documents = {}

        for chunk in chunks:
            file_path = chunk.get("file_path") or chunk.get("file_name")

            if not file_path:
                continue

            if file_path not in documents:
                documents[file_path] = {
                    "file_name": chunk.get("file_name"),
                    "file_path": file_path,
                    "file_type": Path(file_path).suffix.lstrip(".").upper(),
                    "chunks_count": 0,
                    "indexed_at": None,
                    "status": "ready",
                    "pages": set()
                }

            document = documents[file_path]
            document["chunks_count"] += 1

            indexed_at = chunk.get("indexed_at")
            if indexed_at and (
                not document["indexed_at"] or indexed_at > document["indexed_at"]
            ):
                document["indexed_at"] = indexed_at

            page = chunk.get("page")
            if page is not None:
                document["pages"].add(page)

        # Step 3: Return one entry per document.
        library = []

        for document in documents.values():
            pages = document.pop("pages")
            document["pages_count"] = len(pages) if pages else None

            if not document["indexed_at"]:
                document["indexed_at"] = self._file_modified_at(
                    document["file_path"]
                )

            library.append(document)

        return library
