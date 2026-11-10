/**
 * Home page.
 *
 * Dashboard for adding documents and seeing what is ready to search.
 */

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  Loader2,
  MessageCircle,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import {
  getDocuments,
  scanFolder,
  uploadDocument,
  type IndexedDocument,
} from "../services/api";

interface HomeProps {
  onViewDocuments: () => void;
}

interface Notice {
  type: "success" | "error";
  message: string;
}

interface UploadResponse {
  success: boolean;
  data: {
    file_name: string;
  };
}

const FILE_TYPES: {
  key: string;
  badge: string;
  singular: string;
  plural: string;
}[] = [
  { key: "PDF", badge: "PDF", singular: "PDF file", plural: "PDF files" },
  { key: "DOCX", badge: "DOCX", singular: "DOCX file", plural: "DOCX files" },
  { key: "MD", badge: "MD", singular: "Markdown file", plural: "Markdown files" },
  { key: "TXT", badge: "TXT", singular: "Text file", plural: "Text files" },
];

const howItWorks = [
  {
    icon: FolderOpen,
    title: "Add Documents",
    description:
      "Provide a folder path (or optionally upload a file) to add your documents.",
  },
  {
    icon: MessageCircle,
    title: "Ask a Question",
    description: "Type your question in plain English.",
  },
  {
    icon: FileText,
    title: "Get an Answer",
    description:
      "Receive a clear answer with source citations (e.g., [file:page]).",
  },
];

function readApiError(err: unknown, fallback: string) {
  if (typeof err === "object" && err !== null && "response" in err) {
    const apiError = err as {
      response?: {
        data?: {
          detail?: string;
        };
      };
    };

    return apiError.response?.data?.detail ?? fallback;
  }

  return "Could not connect to the backend. Check whether FastAPI is running.";
}

function countLabel(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function WelcomeIllustration() {
  return (
    <svg
      className="welcome-art"
      viewBox="0 0 280 190"
      role="img"
      aria-label="Folder, document, and magnifying glass"
    >
      <ellipse cx="168" cy="108" rx="104" ry="64" fill="#e7f0ff" />
      <ellipse cx="196" cy="72" rx="58" ry="40" fill="#f7faff" />

      <g filter="url(#welcome-shadow)">
        <rect x="148" y="18" width="84" height="108" rx="8" fill="#ffffff" />
      </g>
      <rect x="162" y="36" width="56" height="6" rx="3" fill="#d6e4ff" />
      <rect x="162" y="50" width="44" height="6" rx="3" fill="#e7eef8" />
      <rect x="162" y="64" width="52" height="6" rx="3" fill="#e7eef8" />
      <rect x="162" y="78" width="34" height="6" rx="3" fill="#e7eef8" />

      <path
        d="M36 102c0-8 6-14 14-14h54l12 14h72c8 0 14 6 14 14v48c0 8-6 14-14 14H50c-8 0-14-6-14-14v-48z"
        fill="#2f6fed"
      />
      <path
        d="M36 114h166v36c0 8-6 14-14 14H50c-8 0-14-6-14-14v-36z"
        fill="#3b82f6"
      />

      <circle cx="196" cy="112" r="24" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="7" />
      <path
        d="M212 130l22 22"
        fill="none"
        stroke="#1d4ed8"
        strokeWidth="8"
        strokeLinecap="round"
      />

      <path d="M138 34l5 10 10 2-8 6 2 10-9-6-9 6 2-10-8-6 10-2 5-10z" fill="#60a5fa" />
      <path d="M244 28l3 6 6 1-5 4 2 6-6-3-6 3 2-6-5-4 6-1 3-6z" fill="#93c5fd" />

      <defs>
        <filter id="welcome-shadow" x="110" y="12" width="140" height="160">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#1e3a8a" floodOpacity="0.12" />
        </filter>
      </defs>
    </svg>
  );
}

function AddDocumentsCard({ onIndexed }: { onIndexed: () => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"folder" | "upload">("folder");
  const [folderPath, setFolderPath] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);

  const switchMode = (nextMode: "folder" | "upload") => {
    setMode(nextMode);
    setNotice(null);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedExtensions = [".pdf", ".txt", ".md", ".docx"];
    const fileExtension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(fileExtension)) {
      setNotice({
        type: "error",
        message: "Please select a PDF, DOCX, TXT, or Markdown file.",
      });
      setSelectedFile(null);
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setNotice({
        type: "error",
        message: "File size must not exceed 20 MB.",
      });
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setNotice(null);
    setProgress(0);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isBusy) return;

    if (mode === "folder") {
      if (!folderPath.trim()) {
        setNotice({ type: "error", message: "Please enter a folder path." });
        return;
      }

      setIsBusy(true);
      setNotice(null);

      try {
        const result = await scanFolder(folderPath.trim());
        const processed = result.data.files_processed;
        const discovered = result.data.files_discovered;
        const failed = result.data.files_failed;
        const failedNote =
          failed > 0 ? ` ${failed} could not be processed.` : "";

        setNotice({
          type: result.success ? "success" : "error",
          message: result.success
            ? `Prepared ${processed} of ${discovered} documents.${failedNote}`
            : "Folder scanning did not complete.",
        });

        if (result.success) {
          onIndexed();
        }
      } catch (err: unknown) {
        setNotice({
          type: "error",
          message: readApiError(
            err,
            "Folder scanning failed. Please try again."
          ),
        });
      } finally {
        setIsBusy(false);
      }

      return;
    }

    if (!selectedFile) {
      setNotice({ type: "error", message: "Please select a document first." });
      return;
    }

    setIsBusy(true);
    setNotice(null);
    setProgress(0);

    try {
      const result = (await uploadDocument(
        selectedFile,
        setProgress
      )) as UploadResponse;

      setNotice({
        type: "success",
        message: `Prepared ${result.data.file_name}.`,
      });
      clearSelectedFile();
      setProgress(100);
      onIndexed();
    } catch (err: unknown) {
      setNotice({
        type: "error",
        message: readApiError(err, "Document upload failed. Please try again."),
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <form className="home-card add-card" onSubmit={handleSubmit}>
      <div className="home-card-heading">
        <div className="home-icon" aria-hidden="true">
          <Folder size={18} />
        </div>
        <div>
          <h2>Add Your Documents</h2>
          <p>
            Choose a folder from your computer or add a single document
            (optional) to build your research collection.
          </p>
        </div>
      </div>

      <div className="mode-row" role="group" aria-label="How to add documents">
        <button
          type="button"
          className={`mode-btn${mode === "folder" ? " active" : ""}`}
          aria-pressed={mode === "folder"}
          onClick={() => switchMode("folder")}
          disabled={isBusy}
        >
          <Folder size={16} />
          Enter Folder Path
        </button>

        <button
          type="button"
          className={`mode-btn${mode === "upload" ? " active" : ""}`}
          aria-pressed={mode === "upload"}
          onClick={() => switchMode("upload")}
          disabled={isBusy}
        >
          <Upload size={16} />
          Upload a Document
          <span className="optional-badge">Optional</span>
        </button>
      </div>

      {mode === "folder" ? (
        <div className="form-field">
          <label htmlFor="folder-path">Folder Location</label>
          <div className="input-with-icon">
            <Folder size={16} />
            <input
              id="folder-path"
              type="text"
              placeholder="e.g., C:\Users\YourName\Research_Docs"
              value={folderPath}
              onChange={(event) => setFolderPath(event.target.value)}
              disabled={isBusy}
            />
          </div>
        </div>
      ) : (
        <div className="form-field">
          <span className="field-label" id="document-upload-label">
            Document
          </span>
          <label className="upload-dropzone compact">
            <input
              ref={fileInputRef}
              id="document-upload"
              type="file"
              accept=".pdf,.txt,.md,.docx"
              onChange={handleFileChange}
              disabled={isBusy}
              hidden
              aria-labelledby="document-upload-label"
            />
            <div className="upload-icon">
              <Upload size={18} />
            </div>
            <h4>Click to select a document</h4>
            <p>PDF, DOCX, TXT, or Markdown. Maximum size 20 MB.</p>
          </label>

          {selectedFile && (
            <div className="selected-file">
              <div className="selected-file-info">
                <FileText size={18} />
                <div>
                  <strong>{selectedFile.name}</strong>
                  <span>
                    {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={clearSelectedFile}
                disabled={isBusy}
                aria-label="Remove selected file"
              >
                <X size={18} />
              </button>
            </div>
          )}

          {isBusy && (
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
        </div>
      )}

      <div className="add-actions">
        <button type="submit" className="btn btn-primary" disabled={isBusy}>
          {isBusy ? (
            <>
              <Loader2 className="spin-animation" size={18} />
              Preparing documents...
            </>
          ) : (
            <>
              <ArrowRight size={18} />
              Add and Prepare Documents
            </>
          )}
        </button>

        <span className="supported-chip">
          <CheckCircle2 size={16} />
          Supported files: PDF, DOCX, TXT, MD
        </span>
      </div>

      {notice && (
        <div
          className={`alert ${
            notice.type === "error" ? "alert-error" : "alert-success"
          }`}
          role={notice.type === "error" ? "alert" : "status"}
        >
          {notice.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span>{notice.message}</span>
        </div>
      )}
    </form>
  );
}

function DocumentSummary({
  refreshKey,
  onViewDocuments,
}: {
  refreshKey: number;
  onViewDocuments: () => void;
}) {
  const [documents, setDocuments] = useState<IndexedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDocuments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getDocuments();

        if (!active) return;
        setDocuments(response.documents ?? []);
      } catch {
        if (!active) return;
        setError("Unable to load your document library.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadDocuments();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const counts = documents.reduce<Record<string, number>>((totals, document) => {
    const type = document.file_type.toUpperCase();
    totals[type] = (totals[type] ?? 0) + 1;
    return totals;
  }, {});

  const knownKeys = new Set(FILE_TYPES.map((type) => type.key));
  const typeRows = [
    ...FILE_TYPES.filter((type) => (counts[type.key] ?? 0) > 0).map((type) => ({
      key: type.key,
      badge: type.badge,
      label: countLabel(counts[type.key], type.singular, type.plural),
    })),
    ...Object.entries(counts)
      .filter(([type, count]) => !knownKeys.has(type) && count > 0)
      .map(([type, count]) => ({
        key: type,
        badge: type,
        label: countLabel(count, `${type} file`, `${type} files`),
      })),
  ];

  return (
    <section className="home-card docs-card">
      <div className="home-card-heading">
        <div className="home-icon" aria-hidden="true">
          <FileText size={18} />
        </div>
        <div>
          <h2>Your Documents</h2>
          <p>Documents in your current collection.</p>
        </div>
      </div>

      {loading && (
        <div className="docs-status docs-status-muted" aria-busy="true">
          <Loader2 className="spin-animation" size={18} />
          <div>
            <strong>Checking your collection</strong>
            <span>Looking up indexed documents.</span>
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="docs-status docs-status-error" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>Collection unavailable</strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {!loading && !error && documents.length === 0 && (
        <div className="docs-status docs-status-muted">
          <FolderOpen size={18} />
          <div>
            <strong>No documents yet</strong>
            <span>Add a folder or upload a file to build your collection.</span>
          </div>
        </div>
      )}

      {!loading && !error && documents.length > 0 && (
        <div className="docs-status docs-status-ready">
          <CheckCircle2 size={18} />
          <div>
            <strong>
              {countLabel(documents.length, "document ready", "documents ready")}
            </strong>
            <span>Indexed and ready for questions.</span>
          </div>
        </div>
      )}

      {typeRows.length > 0 && (
        <ul className="type-rows">
          {typeRows.map((row) => (
            <li key={row.key}>
              <span className={`type-pill type-${row.key.toLowerCase()}`}>
                {row.badge}
              </span>
              <span>{row.label}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="docs-card-spacer" />

      <button
        type="button"
        className="btn btn-secondary view-docs-btn"
        onClick={onViewDocuments}
      >
        <Folder size={16} />
        View Documents
        <ChevronRight size={16} />
      </button>
    </section>
  );
}

function Home({ onViewDocuments }: HomeProps) {
  const [libraryVersion, setLibraryVersion] = useState(0);

  return (
    <main className="home-page">
      <section className="welcome">
        <div className="welcome-copy">
          <h1>
            Welcome to <span className="welcome-mark">Research Copilot</span>
          </h1>
          <p>
            Ask questions about your own documents and get clear,
            evidence-based answers with source citations.
          </p>
        </div>
        <WelcomeIllustration />
      </section>

      <section className="home-grid">
        <AddDocumentsCard
          onIndexed={() => setLibraryVersion((version) => version + 1)}
        />
        <DocumentSummary
          refreshKey={libraryVersion}
          onViewDocuments={onViewDocuments}
        />
      </section>

      <section className="home-card how-card">
        <div className="how-heading">
          <Sparkles size={18} />
          <div>
            <h2>How It Works</h2>
            <p>
              A simple 3-step process to get trustworthy answers from your
              documents.
            </p>
          </div>
        </div>

        <ol className="how-steps">
          {howItWorks.map((step, index) => {
            const Icon = step.icon;

            return (
              <li className="how-step" key={step.title}>
                <div className="how-step-body">
                  <span className="how-number">{index + 1}</span>
                  <span className="home-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                </div>
                {index < howItWorks.length - 1 && (
                  <ArrowRight className="how-arrow" size={18} aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}

export default Home;
