
/**
 * Document Upload component.
 *
 * Allows users to select PDF, TXT and Markdown files
 * and upload them to the FastAPI document ingestion API.
 */

import { useState } from "react";
import {
  Upload,
  FileText,
  File,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react";

import { uploadDocument } from "../../services/api";

// Describes the response returned by our backend.
interface UploadResponse {
  success: boolean;
  data: {
    file_name: string;
    pages_processed: number;
    chunks_created: number;
    chunks_stored: number;
    message: string;
  };
}

interface DocumentUploadProps {
  onUploaded?: () => void;
}

function DocumentUpload({ onUploaded }: DocumentUploadProps) {
  // Store the currently selected file.
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Track whether an upload is in progress.
  const [isUploading, setIsUploading] = useState(false);

  // Track upload progress.
  const [progress, setProgress] = useState(0);

  // Store the successful API response.
  const [uploadResult, setUploadResult] =
    useState<UploadResponse | null>(null);

  // Store any upload error.
  const [error, setError] = useState("");

  // Handle file selection.
  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedExtensions = [".pdf", ".txt", ".md",".docx"];

    const fileExtension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    // Validate the selected file format.
    if (!allowedExtensions.includes(fileExtension)) {
      setError("Please select a PDF, DOCX, TXT or Markdown file.");
      setSelectedFile(null);
      return;
    }

    // Apply the same 20 MB limit as the backend.
    if (file.size > 20 * 1024 * 1024) {
      setError("File size must not exceed 20 MB.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setError("");
    setUploadResult(null);
    setProgress(0);
  };

  // Upload the selected document.
  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a document first.");
      return;
    }

    setIsUploading(true);
    setError("");
    setUploadResult(null);
    setProgress(0);

    try {
      const result = await uploadDocument(
        selectedFile,
        setProgress
      );

      setUploadResult(result as UploadResponse);
      onUploaded?.();
      setSelectedFile(null);
      setProgress(100);
    } catch (err: unknown) {
      // Extract the error returned by FastAPI when available.
      if (
        typeof err === "object" &&
        err !== null &&
        "response" in err
      ) {
        const apiError = err as {
          response?: {
            data?: {
              detail?: string;
            };
          };
        };

        setError(
          apiError.response?.data?.detail ??
          "Document upload failed. Please try again."
        );
      } else {
        setError(
          "Could not connect to the backend. Check whether FastAPI is running."
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  // Remove the selected file before uploading.
  const handleRemoveFile = () => {
    setSelectedFile(null);
    setProgress(0);
    setError("");
    setUploadResult(null);
  };

  return (
    <section className="card panel">
      <div className="panel-header">
        <div className="icon-tile purple">
          <FileText size={20} />
        </div>

        <div>
          <h3>Upload a document</h3>
          <p>
            Add a single research document to your searchable collection.
          </p>
        </div>
      </div>

      {/* File selection area */}
      <label className="upload-dropzone">
        <input
          type="file"
          accept=".pdf,.txt,.md,.docx"
          onChange={handleFileChange}
          disabled={isUploading}
          hidden
        />

        <div className="upload-icon">
          <Upload size={22} />
        </div>

        <h4>Click to select a document</h4>

        <p>
          Choose a PDF, DOCX, TXT or Markdown file from your computer.
        </p>

        <span className="upload-limit">
          Maximum file size: 20 MB
        </span>
      </label>

      {/* Selected file information */}
      {selectedFile && (
        <div className="selected-file">
          <div className="selected-file-info">
            <File size={20} />

            <div>
              <strong>{selectedFile.name}</strong>
              <span>
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemoveFile}
            disabled={isUploading}
            aria-label="Remove selected file"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Upload progress */}
      {isUploading && (
        <div className="upload-progress">
          <div className="progress-label">
            <span>Uploading document...</span>
            <span>{progress}%</span>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Upload button */}
      <button
        type="button"
        className="btn btn-primary"
        onClick={handleUpload}
        disabled={!selectedFile || isUploading}
      >
        {isUploading ? (
          <>
            <Loader2 className="spin-animation" size={18} />
            Processing...
          </>
        ) : (
          <>
            <Upload size={18} />
            Upload document
          </>
        )}
      </button>

      {/* Successful upload response */}
      {uploadResult?.success && (
        <div>
          <div className="alert alert-success">
            <CheckCircle size={18} />

            <div>
              <strong>Document processed successfully</strong>
              <p>{uploadResult.data.file_name}</p>
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-tile">
              <span className="stat-value">
                {uploadResult.data.pages_processed}
              </span>
              <span className="stat-label">Pages processed</span>
            </div>

            <div className="stat-tile">
              <span className="stat-value">
                {uploadResult.data.chunks_created}
              </span>
              <span className="stat-label">Chunks created</span>
            </div>

            <div className="stat-tile">
              <span className="stat-value">
                {uploadResult.data.chunks_stored}
              </span>
              <span className="stat-label">Chunks stored</span>
            </div>
          </div>
        </div>
      )}

      {/* Upload error */}
      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={19} />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}

export default DocumentUpload;
