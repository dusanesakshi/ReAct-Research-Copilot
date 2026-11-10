
/**
 * API service for communicating with the FastAPI backend.
 *
 * All backend HTTP requests will be managed from this module.
 */

import axios from "axios";

// Create a reusable Axios instance for our backend.
const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
  headers: {
    Accept: "application/json",
  },
});

// Upload a document to the backend.
export const uploadDocument = async (
  file: File,
  onProgress?: (progress: number) => void
) => {
  // FormData allows us to send files using multipart/form-data.
  const formData = new FormData();

  formData.append("file", file);

  const response = await api.post(
    "/api/v1/documents/upload",
    formData,
    {
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          const percentage = Math.round(
            (event.loaded * 100) / event.total
          );

          onProgress(percentage);
        }
      },
    }
  );

  return response.data;
};


export interface FolderScanResponse {
  success: boolean;
  data: {
    folder_path: string;
    files_discovered: number;
    files_processed: number;
    files_failed: number;
    successful_files: {
      file_name: string;
      pages_processed: number;
      chunks_created: number;
      chunks_stored: number;
      message: string;
    }[];
    failed_files: {
      file_path: string;
      error: string;
    }[];
  };
}

// Scan a local folder through FastAPI.
export const scanFolder = async (
  folderPath: string
): Promise<FolderScanResponse> => {
  const response = await api.post(
    "/api/v1/folders/scan",
    {
      folder_path: folderPath,
    }
  );

  return response.data;
};


export interface IndexedDocument {
  file_name: string;
  file_path: string;
  file_type: string;
  chunks_count: number;
  indexed_at: string | null;
  status: string;
  pages_count: number | null;
}

export interface DocumentListResponse {
  success: boolean;
  total_documents: number;
  documents: IndexedDocument[];
}

// Retrieve all indexed documents from the backend.
export const getDocuments = async (): Promise<DocumentListResponse> => {
  const response = await api.get("/api/v1/documents/");
  return response.data;
};

export const deleteDocument = async (filePath: string) => {
  const response = await api.delete("/api/v1/documents/", {
    data: { file_path: filePath },
  });
  return response.data;
};


export interface AgentActivity {
  step: number;
  type: "action" | "observation";
  tool: string;
  arguments?: Record<string, unknown>;
  result?: string;
}

export interface ResearchResponse {
  success: boolean;
  answer?: string;
  activity_log?: AgentActivity[];
  message?: string;
  status?: string;
  reason?: string;
}

// Send a research question to the ReAct agent.
export const askResearchQuestion = async (
  question: string
): Promise<ResearchResponse> => {
  const response = await api.post("/api/v1/research/ask", {
    question,
  });

  return response.data;
};


export default api;
