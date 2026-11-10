import logging

logger = logging.getLogger(__name__)
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel,constr,StringConstraints
from typing import Annotated

from app.services.document_services import DocumentService
from app.agent.react_agent import ReactAgent


router = APIRouter(
    prefix="/api/v1/research",
    tags=["Research"]
)

# Initialize the services once.
document_service = DocumentService()
research_agent = ReactAgent(document_service)


class ResearchRequest(BaseModel):
    question: Annotated[str, StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=2000
    )]

@router.post("/ask")
def ask_research_question(request: ResearchRequest):

    try:
        result = research_agent.run(request.question)

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        logger.error(f"Research request failed: {error}")
        raise HTTPException(
            status_code=500,
            detail="Research request failed."
        )
