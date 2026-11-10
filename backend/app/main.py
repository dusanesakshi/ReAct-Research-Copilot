
"""
Main entry point for the ReAct Research Copilot API.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.documents import router as documents_router
from app.routes.folder import router as folder_router
from app.routes import research

# Initialize the FastAPI application.
app = FastAPI(
    title="ReAct Research Copilot",
    description="An AI-powered research assistant using a ReAct agent.",
    version="1.0.0"
)

# Allow the React development server to communicate with FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register the document upload routes.
app.include_router(documents_router)
app.include_router(folder_router)
app.include_router(research.router)
@app.get("/")
def home():
    """Check whether the backend is running."""

    return {
        "message": "Welcome to ReAct Research Copilot!",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    """Check the health of the backend."""

    return {"status": "healthy"}
