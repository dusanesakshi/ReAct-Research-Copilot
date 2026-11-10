
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.document_services import DocumentService


router = APIRouter(
    prefix="/api/v1/folders",
    tags=["Folders"]
)

document_service = DocumentService()


class FolderScanRequest(BaseModel):
    folder_path: str


@router.post("/scan")
async def scan_and_ingest_folder(request: FolderScanRequest):

    try:
        folder_path = Path(request.folder_path).expanduser().resolve()

        # Validate the folder path.
        if not folder_path.exists():
            raise HTTPException(
                status_code=404,
                detail="The specified folder does not exist."
            )

        if not folder_path.is_dir():
            raise HTTPException(
                status_code=400,
                detail="The specified path is not a directory."
            )

        # Process all supported documents.
        result = document_service.ingest_folder(str(folder_path))

        return {
            "success": True,
            "data": result
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while scanning the folder."
        )
