
from app.services.document_services import DocumentService
from app.agent.tools import ResearchTools


document_service = DocumentService()
tools = ResearchTools(document_service)


# TEST 1: Search documents
print("\n--- TEST 1: SEARCH DOCUMENTS ---")

results = tools.search_documents(
    query="What is prompt injection?",
    limit=3
)

print(f"Retrieved {len(results)} chunks")

for result in results:
    print("\nFile:", result["file_name"])
    print("Page:", result["page"])
    print("Score:", result["score"])
    print("Chunk ID:", result["chunk_id"])
    print("Text preview:", result["text"][:200])


# TEST 2: Open a document
print("\n--- TEST 2: OPEN FILE ---")

if results:
    file_path = results[0]["file_path"]

    chunks = tools.open_file(file_path)

    print("File:", chunks[0]["file_name"])
    print("Total chunks:", len(chunks))


# TEST 3: Read a specific chunk
print("\n--- TEST 3: READ CHUNK ---")

if results:
    chunk_id = results[0]["chunk_id"]

    chunk = tools.read_chunk(chunk_id)

    print("File:", chunk["file_name"])
    print("Page:", chunk["page"])
    print("Content:", chunk["text"][:300])
