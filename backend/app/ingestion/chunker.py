
def split_text(
    text: str,
    chunk_size: int = 1000,
    chunk_overlap: int = 200
) -> list[str]:
    """
    Split text into smaller chunks with overlapping content.

    Chunk size and overlap are measured in characters, not tokens.
    """

    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than zero")

    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError(
            "chunk_overlap must be non-negative and smaller than chunk_size"
        )

    text = text.strip()

    if not text:
        return []

    chunks = []
    start = 0
    text_length = len(text)

    while start < text_length:
        end = min(start + chunk_size, text_length)

        # Prefer ending at a word boundary when possible.
        if end < text_length:
            boundary = text.rfind(" ", start, end)

            # Only use the boundary if it still allows forward progress
            # after applying the overlap.
            if boundary > start + chunk_overlap:
                end = boundary

        chunk = text[start:end].strip()

        if chunk:
            chunks.append(chunk)

        if end >= text_length:
            break

        # Move forward while retaining the requested overlap.
        start = end - chunk_overlap

    return chunks


def chunk_documents(
    documents: list[dict],
    chunk_size: int = 1000,
    chunk_overlap: int = 200
) -> list[dict]:
    """
    Split extracted documents into chunks.

    Preserve filename, source path and page metadata
    for later retrieval and citation generation.
    """

    all_chunks = []

    for document in documents:
        text = document["text"]
        file_name = document["file_name"]
        page = document.get("page")
        file_path = document.get("file_path")

        text_chunks = split_text(
            text,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap
        )

        for index, chunk_text in enumerate(text_chunks):
            chunk = {
                "text": chunk_text,
                "file_name": file_name,
                "page": page,
                "chunk_index": index
            }

            # Preserve the original location when available.
            if file_path:
                chunk["file_path"] = file_path

            all_chunks.append(chunk)

    return all_chunks
