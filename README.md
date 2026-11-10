# ReAct Research Copilot

## 1. Project Overview

ReAct Research Copilot is an AI-powered research assistant that allows users to ask questions about their local documents, including PDF and text files.

The application uses a ReAct (Reasoning and Acting) agent that can retrieve relevant information through tools, observe the results, perform multiple retrieval steps when necessary, and generate answers supported by document citations.

## 2. Project Objectives

- Allow users to upload individual documents or select a local folder.
- Extract and process document content.
- Split documents into smaller chunks.
- Generate embeddings and store them in a vector database.
- Build a ReAct-based research agent.
- Implement tools for searching documents, opening files, and reading specific chunks.
- Generate answers with source citations, including filenames and page numbers.
- Display agent activity and final answers through a React frontend.
- Evaluate the performance of the ReAct agent against an LLM-only baseline.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Frontend programming language |
| Python | Backend development |
| FastAPI | Backend API framework |
| OpenAI API | Language model |
| Sentence Transformers | Text embeddings |
| Qdrant | Vector database |
| PyMuPDF | PDF text extraction |

## 4. Project Structure

```text
React-Research-Copilot/
│
├── backend/
│   ├── app/
│   │   ├── ingestion/
│   │   ├── vectorstore/
│   │   ├── agent/
│   │   ├── routes/
│   │   ├── services/
│   │   └── core/
│   │
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│
├── data/
│   └── qdrant_storage/
│
├── evaluation/
│
├── .gitignore
└── README.md
```

## 5. Development Setup

### Backend Setup

**Prerequisites:**
- Python 3.11
- Node.js and npm (for frontend development)

**Create a virtual environment:**

```powershell
cd backend
py -3.11 -m venv venv
```

**Activate the environment:**

```powershell
.\venv\Scripts\Activate.ps1
```

**Install backend dependencies:**

```powershell
pip install -r requirements.txt
```

## 6. Current Development Status

- [x] Project root directory created.
- [x] Backend and frontend directories created.
- [x] Python 3.11 virtual environment configured.
- [x] Backend modular directory structure created.
- [x] Backend dependencies installed and verified.
- [x] FastAPI application initialized.
- [x] Document ingestion pipeline implemented.
- [x] Text chunking implemented.
- [ ] Qdrant integration completed.
- [ ] Retrieval tools implemented.
- [ ] ReAct agent implemented.
- [ ] React frontend implemented.
- [ ] Frontend and backend integrated.
- [ ] Citation generation implemented.
- [ ] Evaluation completed.

## 7. Project Architecture

The application consists of three main layers:

1. **Frontend:** React-based interface for document selection, research questions, agent activity, and cited answers.
2. **Backend:** FastAPI application responsible for document processing, retrieval, and agent orchestration.
3. **AI and Retrieval Layer:** ReAct agent, retrieval tools, embeddings, and Qdrant vector storage.

### Document Processing Pipeline

The ingestion pipeline currently supports:

- PDF text extraction using PyMuPDF.
- TXT and Markdown file reading.
- Page-level source metadata preservation.
- Text chunking with configurable chunk size and overlap.
- Filename and page number preservation for citation generation.

*Note: Detailed architecture and API documentation will be added as the implementation progresses.*


uvicorn app.main:app --reload