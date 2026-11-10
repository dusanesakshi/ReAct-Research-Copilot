
"""
Document upload API routes.

This module exposes an endpoint that accepts documents
and sends them to the document ingestion service.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel

from app.services.document_services import DocumentService


# Create a router for document-related API endpoints.
router = APIRouter(
    prefix="/api/v1/documents",
    tags=["Documents"]
)

# Initialize the service once instead of loading the
# embedding model again for every upload request.
document_service = DocumentService()


class DeleteDocumentRequest(BaseModel):
    file_path: str


@router.post("/upload")
async def upload_document(file: UploadFile = File(...)):
    """
    Receive an uploaded document and process it.

    Supported formats: PDF, TXT, Markdown and DOCX.
    """

    # Check that a filename was provided.
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="No filename provided."
        )

    # Extract the filename safely, without directory paths.
    file_name = file.filename.replace("\\", "/").split("/")[-1]

    # Allow only the document formats supported by our loader.
    allowed_extensions = {".pdf", ".txt", ".md",".docx"}
    extension = "." + file_name.rsplit(".", 1)[-1].lower() if "." in file_name else ""

    if extension not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Upload PDF, DOCX, TXT or MD."
        )

    # Read the uploaded file into memory.
    file_bytes = await file.read(20 * 1024 * 1024 + 1)

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty."
        )

    # Apply a basic 20 MB upload limit.
    if len(file_bytes) > 20 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds the 20 MB limit."
        )

    try:
        # Send the document through our ingestion pipeline.
        result = document_service.ingest_document(
            file_name=file_name,
            file_bytes=file_bytes
        )

        return {
            "success": True,
            "data": result
        }

    except ValueError as error:
        # Return validation errors from document processing.
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        # Avoid exposing internal errors or credentials.
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing the document."
        )

    finally:
        # Close the uploaded file after processing.
        await file.close()


@router.get("/")
async def get_documents():
    """
    Retrieve all indexed documents from the document library.
    """

    try:
        documents = document_service.get_documents()

        return {
            "success": True,
            "total_documents": len(documents),
            "documents": documents
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while retrieving documents."
        )


@router.delete("/")
async def delete_document(request: DeleteDocumentRequest):
    """
    Remove one indexed document and all of its stored chunks.
    """

    try:
        removed = document_service.delete_document(request.file_path)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while removing the document."
        )

    if removed == 0:
        raise HTTPException(
            status_code=404,
            detail="Document was not found."
        )

    return {
        "success": True,
        "file_path": request.file_path,
        "chunks_removed": removed
    }
