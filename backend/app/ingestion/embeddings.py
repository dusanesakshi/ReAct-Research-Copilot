
from sentence_transformers import SentenceTransformer


# Name of the embedding model we will use.
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


class EmbeddingService:
    """
    Generate numerical embeddings for document chunks
    and user research questions.

    The same embedding model must be used for both
    documents and queries.
    """

    def __init__(self):
        # Load the pretrained embedding model.
        # The model downloads automatically on first use.
        self.model = SentenceTransformer(MODEL_NAME)

    def embed_text(self, text: str) -> list[float]:
        """
        Generate an embedding for a single text.

        Args:
            text: Input text or research question.

        Returns:
            A 384-dimensional embedding as a list of floats.
        """

        if not text.strip():
            raise ValueError("Cannot generate an embedding for empty text")

        # Convert the text into a numerical vector.
        # Normalization helps with similarity comparisons.
        embedding = self.model.encode(
            text,
            normalize_embeddings=True
        )

        # Convert the NumPy array into a regular Python list.
        return embedding.tolist()

    def embed_documents(self, chunks: list[dict]) -> list[dict]:
        """
        Generate embeddings for multiple document chunks.

        Preserve the original metadata so Qdrant can later
        store each vector with its source information.
        """

        if not chunks:
            return []

        # Extract text from each chunk.
        texts = [chunk["text"] for chunk in chunks]

        # Encode all chunks in batches rather than one at a time.
        embeddings = self.model.encode(
            texts,
            batch_size=32,
            normalize_embeddings=True,
            show_progress_bar=True
        )

        embedded_chunks = []

        # Combine every embedding with its original chunk metadata.
        for chunk, embedding in zip(chunks, embeddings):
            embedded_chunks.append({
                **chunk,
                "embedding": embedding.tolist()
            })

        return embedded_chunks
