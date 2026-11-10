import os
from datetime import datetime, timezone
from uuid import uuid5, NAMESPACE_URL

from dotenv import load_dotenv
from qdrant_client import QdrantClient, models


load_dotenv()

# Collection that stores our document chunks.
COLLECTION_NAME = "research_documents"

# all-MiniLM-L6-v2 produces 384-dimensional embeddings.
VECTOR_SIZE = 384


class QdrantStore:
    """Manage document embeddings and metadata in Qdrant Cloud."""

    def __init__(self):
        # Read Qdrant Cloud credentials from the environment.
        qdrant_url = os.getenv("QDRANT_URL")
        qdrant_api_key = os.getenv("QDRANT_API_KEY")

        if not qdrant_url or not qdrant_api_key:
            raise ValueError(
                "QDRANT_URL and QDRANT_API_KEY must be configured."
            )

        # Connect to Qdrant Cloud.
        self.client = QdrantClient(
            url=qdrant_url,
            api_key=qdrant_api_key
        )

        self.create_collection()

    def create_collection(self):
        """Create the collection if it does not exist and index metadata fields."""

        if not self.client.collection_exists(COLLECTION_NAME):
            self.client.create_collection(
                collection_name=COLLECTION_NAME,
                vectors_config=models.VectorParams(
                    size=VECTOR_SIZE,
                    distance=models.Distance.COSINE
                )
            )
            print(f"Collection '{COLLECTION_NAME}' created.")
        else:
            print(f"Collection '{COLLECTION_NAME}' already exists.")

        # Index filename for filtering and document lookup.
        self.client.create_payload_index(
            collection_name=COLLECTION_NAME,
            field_name="file_name",
            field_schema=models.PayloadSchemaType.KEYWORD,
            wait=True
        )

        # Index source path for document-level replacement and lookup.
        self.client.create_payload_index(
            collection_name=COLLECTION_NAME,
            field_name="file_path",
            field_schema=models.PayloadSchemaType.KEYWORD,
            wait=True
        )

    @staticmethod
    def _generate_point_id(chunk: dict) -> str:
        """Generate a stable UUID from the source path, page, and chunk index."""

        file_path = chunk.get("file_path") or chunk["file_name"]
        page = chunk.get("page")
        chunk_index = chunk["chunk_index"]
        unique_key = f"{file_path}|{page}|{chunk_index}"

        return str(uuid5(NAMESPACE_URL, unique_key))

    @staticmethod
    def _file_path_filter(file_path: str) -> models.Filter:
        """Match every chunk that belongs to one source path."""

        return models.Filter(
            must=[
                models.FieldCondition(
                    key="file_path",
                    match=models.MatchValue(value=file_path)
                )
            ]
        )

    def delete_by_file_path(self, file_path: str) -> int:
        """Delete every chunk stored for one source path."""

        if not file_path or not str(file_path).strip():
            raise ValueError("File path cannot be empty.")

        path_filter = self._file_path_filter(file_path)
        matched = self.client.count(
            collection_name=COLLECTION_NAME,
            count_filter=path_filter,
            exact=True
        ).count

        if matched:
            self.client.delete(
                collection_name=COLLECTION_NAME,
                points_selector=models.FilterSelector(filter=path_filter),
                wait=True
            )

        return matched

    def add_documents(self, embedded_chunks: list[dict]) -> int:
        """Replace existing chunks for the supplied files and store new chunks."""

        if not embedded_chunks:
            return 0

        points = []
        file_paths = set()
        indexed_at = datetime.now(timezone.utc).isoformat()

        for chunk in embedded_chunks:
            embedding = chunk["embedding"]

            # Validate embedding dimensions.
            if len(embedding) != VECTOR_SIZE:
                raise ValueError(
                    f"Expected {VECTOR_SIZE} dimensions, "
                    f"received {len(embedding)}"
                )

            file_path = chunk.get("file_path") or chunk["file_name"]
            file_paths.add(file_path)

            # Prepare document metadata.
            payload = {
                "text": chunk["text"],
                "file_name": chunk["file_name"],
                "file_path": file_path,
                "page": chunk.get("page"),
                "chunk_index": chunk["chunk_index"],
                "indexed_at": indexed_at
            }

            # Use a deterministic ID instead of a random UUID.
            point_id = self._generate_point_id(chunk)

            points.append(
                models.PointStruct(
                    id=point_id,
                    vector=embedding,
                    payload=payload
                )
            )

        # Remove previous chunks for these exact source paths.
        # This prevents stale chunks when a document changes.
        for file_path in file_paths:
            self.delete_by_file_path(file_path)

        # Insert the newly processed chunks.
        self.client.upsert(
            collection_name=COLLECTION_NAME,
            points=points,
            wait=True
        )

        return len(points)

    def search(
        self,
        query_embedding: list[float],
        limit: int = 5
    ) -> list[dict]:
        """Find the most semantically similar document chunks."""

        if len(query_embedding) != VECTOR_SIZE:
            raise ValueError(
                f"Expected {VECTOR_SIZE} dimensions, "
                f"received {len(query_embedding)}"
            )

        if limit <= 0:
            raise ValueError("Search limit must be greater than zero")

        results = self.client.query_points(
            collection_name=COLLECTION_NAME,
            query=query_embedding,
            limit=limit,
            with_payload=True
        ).points

        return [
            {
                "id": str(result.id),
                **(result.payload or {}),
                "score": result.score
            }
            for result in results
        ]

    def get_all_documents(self) -> list[dict]:
        """Retrieve metadata for all indexed document chunks from Qdrant."""

        all_chunks = []
        next_offset = None

        while True:
            records, next_offset = self.client.scroll(
                collection_name=COLLECTION_NAME,
                limit=100,
                offset=next_offset,
                with_payload=True,
                with_vectors=False
            )

            for record in records:
                payload = record.payload or {}
                all_chunks.append({
                    "file_name": payload.get("file_name"),
                    "file_path": payload.get("file_path"),
                    "page": payload.get("page"),
                    "chunk_index": payload.get("chunk_index"),
                    "indexed_at": payload.get("indexed_at")
                })

            if next_offset is None:
                break

        return all_chunks

    def get_document_chunks(self, file_path: str) -> list[dict]:
        """Retrieve every indexed chunk belonging to a specific document."""

        if not file_path or not file_path.strip():
            raise ValueError("File path cannot be empty.")

        all_chunks = []
        next_offset = None

        while True:
            records, next_offset = self.client.scroll(
                collection_name=COLLECTION_NAME,
                scroll_filter=models.Filter(
                    must=[
                        models.FieldCondition(
                            key="file_path",
                            match=models.MatchValue(value=file_path)
                        )
                    ]
                ),
                limit=100,
                offset=next_offset,
                with_payload=True,
                with_vectors=False
            )

            for record in records:
                all_chunks.append({
                    "chunk_id": str(record.id),
                    **(record.payload or {})
                })

            if next_offset is None:
                break

        return all_chunks

    def get_chunk_by_id(self, chunk_id: str) -> dict | None:
        """Retrieve one document chunk using its Qdrant point ID."""

        if not chunk_id or not chunk_id.strip():
            raise ValueError("Chunk ID cannot be empty.")

        records = self.client.retrieve(
            collection_name=COLLECTION_NAME,
            ids=[chunk_id],
            with_payload=True,
            with_vectors=False
        )

        if not records:
            return None

        record = records[0]
        return {
            "chunk_id": str(record.id),
            **(record.payload or {})
        }
