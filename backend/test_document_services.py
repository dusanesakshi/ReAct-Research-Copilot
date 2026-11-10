
"""
Test the complete document ingestion service.

This test verifies that a document can be:
1. Loaded.
2. Split into chunks.
3. Converted into embeddings.
4. Stored in Qdrant Cloud.
"""

from app.services.document_services import DocumentService
from qdrant_client import models


# Initialize the document ingestion service.
document_service = DocumentService()

# Create sample text to simulate an uploaded document.
sample_text = """
Artificial intelligence is transforming healthcare.

Patient data privacy is an important concern in healthcare AI.
Healthcare organizations must protect sensitive patient information.

Machine learning can help doctors analyze medical reports
and identify patterns in patient data.
"""

# Simulate the contents of an uploaded TXT file.
file_name = "document_service_test.txt"
file_bytes = sample_text.encode("utf-8")

try:
    # Process the document through the complete pipeline.
    result = document_service.ingest_document(
        file_name=file_name,
        file_bytes=file_bytes
    )

    # Display the ingestion summary.
    print("\nDocument Ingestion Result:")
    print("--------------------------")

    for key, value in result.items():
        print(f"{key}: {value}")

finally:
    # Delete only this test document from Qdrant.
    document_service.qdrant_store.client.delete(
        collection_name="research_documents",
        points_selector=models.FilterSelector(
            filter=models.Filter(
                must=[
                    models.FieldCondition(
                        key="file_name",
                        match=models.MatchValue(
                            value=file_name
                        )
                    )
                ]
            )
        )
    )

    print("\nTemporary test document deleted.")
