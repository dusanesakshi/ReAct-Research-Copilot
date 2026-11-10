
import { useState } from "react";
import {
  Folder,
  FolderSearch,
  Loader2,
  CheckCircle,
  AlertCircle,
  FileText,
  FileWarning,
} from "lucide-react";

import { scanFolder } from "../../services/api";
import type { FolderScanResponse } from "../../services/api";

interface FolderScannerProps {
  onScanned?: () => void;
}

function FolderScanner({ onScanned }: FolderScannerProps) {
  const [folderPath, setFolderPath] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] =
    useState<FolderScanResponse | null>(null);
  const [error, setError] = useState("");

  const handleScan = async () => {
    if (!folderPath.trim()) {
      setError("Please enter a folder path.");
      return;
    }

    setIsScanning(true);
    setError("");
    setScanResult(null);

    try {
      const result = await scanFolder(folderPath.trim());
      setScanResult(result);

      if (result.success) {
        onScanned?.();
      }
    } catch (err: unknown) {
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
          "Folder scanning failed. Please try again."
        );
      } else {
        setError(
          "Could not connect to the backend. Check whether FastAPI is running."
        );
      }
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <section className="card panel">
      <div className="panel-header">
        <div className="icon-tile blue">
          <FolderSearch size={20} />
        </div>

        <div>
          <h3>Connect a local folder</h3>
          <p>
            Scan a folder and automatically index its supported documents.
          </p>
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="folder-path">Folder path</label>

        <div className="input-with-icon">
          <Folder size={16} />
          <input
            id="folder-path"
            type="text"
            placeholder="C:/Users/YourName/Documents/Research"
            value={folderPath}
            onChange={(event) => setFolderPath(event.target.value)}
            disabled={isScanning}
          />
        </div>

        <p className="field-hint">
          Supported formats: PDF, DOCX, TXT and MD.
        </p>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        onClick={handleScan}
        disabled={isScanning || !folderPath.trim()}
      >
        {isScanning ? (
          <>
            <Loader2 className="spin-animation" size={18} />
            Scanning folder...
          </>
        ) : (
          <>
            <FolderSearch size={18} />
            Scan and index folder
          </>
        )}
      </button>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {scanResult?.success && (
        <div>
          <div className="alert alert-success">
            <CheckCircle size={18} />
            <strong>Folder scanning completed</strong>
          </div>

          <div className="stat-grid">
            <div className="stat-tile">
              <span className="stat-value">
                {scanResult.data.files_discovered}
              </span>
              <span className="stat-label">Discovered</span>
            </div>

            <div className="stat-tile">
              <span className="stat-value">
                {scanResult.data.files_processed}
              </span>
              <span className="stat-label">Processed</span>
            </div>

            <div
              className={`stat-tile${
                scanResult.data.files_failed > 0 ? " danger" : ""
              }`}
            >
              <span className="stat-value">
                {scanResult.data.files_failed}
              </span>
              <span className="stat-label">Failed</span>
            </div>
          </div>

          <h4 className="list-heading">Successfully indexed documents</h4>

          <div className="file-list">
            {scanResult.data.successful_files.map((file, index) => (
              <div className="file-row" key={`${file.file_name}-${index}`}>
                <FileText size={18} />

                <div>
                  <strong>{file.file_name}</strong>
                  <span>
                    {file.chunks_created} chunks · {file.chunks_stored} stored
                  </span>
                </div>

                <CheckCircle size={17} className="file-row-check" />
              </div>
            ))}
          </div>

          {scanResult.data.failed_files.length > 0 && (
            <>
              <h4 className="list-heading">Files that could not be processed</h4>

              <div className="file-list">
                {scanResult.data.failed_files.map((file, index) => (
                  <div className="file-row error" key={`${file.file_path}-${index}`}>
                    <FileWarning size={18} />
                    <div>
                      <strong>{file.file_path}</strong>
                      <span>{file.error}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default FolderScanner;
