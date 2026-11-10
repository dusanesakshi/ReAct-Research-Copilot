import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Filter,
  Folder,
  Info,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  deleteDocument,
  getDocuments,
  type IndexedDocument,
} from "../../services/api";

interface DocumentLibraryProps {
  refreshKey?: number;
}

type SortOrder = "newest" | "oldest";

const FILE_TYPE_OPTIONS = ["PDF", "DOCX", "MD", "TXT"];

function FileTypeMark({ type }: { type: string }) {
  const normalized = type.toUpperCase();
  const label = normalized === "DOCX" ? "DOC" : normalized.slice(0, 3);

  return (
    <span
      className={`document-file-icon type-${normalized.toLowerCase()}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 38" width="28" height="33" focusable="false">
        <path
          d="M7.2 3.2h12.1c.3 0 .6.1.8.3l6.4 6.4c.2.2.3.5.3.8v21.8a2.6 2.6 0 0 1-2.6 2.6H7.2a2.6 2.6 0 0 1-2.6-2.6V5.8a2.6 2.6 0 0 1 2.6-2.6Z"
          fill="#fff"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M19.2 3.6v6.3c0 .5.4.9.9.9h6.3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="4.6" y="23.2" width="22.8" height="10.2" rx="2.2" fill="currentColor" />
        <text
          x="16"
          y="30.4"
          textAnchor="middle"
          fill="#fff"
          fontSize={label.length > 2 ? 6.6 : 8}
          fontWeight="800"
          fontFamily="Inter, Segoe UI, sans-serif"
          letterSpacing="0.2"
        >
          {label}
        </text>
      </svg>
    </span>
  );
}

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

function formatAddedOn(value: string | null) {
  if (!value) return "Unknown";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function timeValue(value: string | null) {
  if (!value) return null;

  const time = new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

function typeLabel(fileType: string) {
  switch (fileType.toUpperCase()) {
    case "MD":
      return "Markdown";
    case "TXT":
      return "Text";
    case "DOCX":
      return "Word";
    default:
      return fileType.toUpperCase();
  }
}

function DocumentsNoteArt() {
  return (
    <svg
      className="documents-note-art"
      viewBox="0 0 180 110"
      aria-hidden="true"
    >
      <ellipse cx="112" cy="62" rx="58" ry="36" fill="#e7f0ff" />
      <rect x="78" y="16" width="52" height="68" rx="6" fill="#ffffff" />
      <rect x="88" y="28" width="32" height="4" rx="2" fill="#d6e4ff" />
      <rect x="88" y="38" width="24" height="4" rx="2" fill="#e7eef8" />
      <rect x="88" y="48" width="28" height="4" rx="2" fill="#e7eef8" />
      <path
        d="M28 58c0-6 5-10 11-10h36l8 10h42c6 0 11 5 11 11v28c0 6-5 11-11 11H39c-6 0-11-5-11-11V58z"
        fill="#3b82f6"
      />
      <circle cx="118" cy="70" r="16" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="5" />
      <path
        d="M129 82l14 14"
        fill="none"
        stroke="#1d4ed8"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M146 22l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1 3-6z" fill="#93c5fd" />
    </svg>
  );
}

function DocumentLibrary({ refreshKey = 0 }: DocumentLibraryProps) {
  const searchId = useId();
  const [documents, setDocuments] = useState<IndexedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [fileType, setFileType] = useState("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const [details, setDetails] = useState<IndexedDocument | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IndexedDocument | null>(null);
  const [removing, setRemoving] = useState(false);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDocuments();
      setDocuments(response.documents ?? []);
    } catch (err) {
      console.error("Failed to fetch documents:", err);
      setError("Unable to load your document library. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchDocuments();
  }, [refreshKey]);

  useEffect(() => {
    if (!details && !pendingDelete) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !removing) {
        setDetails(null);
        setPendingDelete(null);
      }
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [details, pendingDelete, removing]);

  useEffect(() => {
    if (!menuPath) return;

    const closeMenu = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuPath(null);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuPath(null);
    };

    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuPath]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredDocuments = documents.filter((document) => {
    const matchesName = document.file_name.toLowerCase().includes(normalizedQuery);
    const matchesType =
      fileType === "all" || document.file_type.toUpperCase() === fileType;

    return matchesName && matchesType;
  });

  const visibleDocuments = [...filteredDocuments].sort((left, right) => {
    const leftTime = timeValue(left.indexed_at);
    const rightTime = timeValue(right.indexed_at);

    if (leftTime === null && rightTime === null) {
      return left.file_name.localeCompare(right.file_name);
    }

    if (leftTime === null) return 1;
    if (rightTime === null) return -1;

    return sortOrder === "newest" ? rightTime - leftTime : leftTime - rightTime;
  });

  const readyCount = documents.filter(
    (document) => (document.status || "ready").toLowerCase() === "ready"
  ).length;

  const confirmRemove = async () => {
    if (!pendingDelete) return;

    setRemoving(true);
    setActionError("");

    try {
      await deleteDocument(pendingDelete.file_path);
      setDocuments((current) =>
        current.filter((document) => document.file_path !== pendingDelete.file_path)
      );
      setPendingDelete(null);
      setMenuPath(null);
    } catch (err) {
      setActionError(readApiError(err, "The document could not be removed."));
    } finally {
      setRemoving(false);
    }
  };

  const renderTableBody = () => {
    if (loading) {
      return (
        <div className="documents-loading" aria-busy="true">
          <Loader2 className="spin-animation" size={18} />
          Loading your documents...
        </div>
      );
    }

    if (error) {
      return (
        <div className="documents-empty">
          <AlertCircle size={22} />
          <h3>Collection unavailable</h3>
          <p>{error}</p>
          <button type="button" className="btn btn-secondary" onClick={() => void fetchDocuments()}>
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      );
    }

    if (documents.length === 0) {
      return (
        <div className="documents-empty">
          <Folder size={22} />
          <h3>No documents yet</h3>
          <p>Add a folder or upload a file from Home. Indexed documents will appear here.</p>
        </div>
      );
    }

    if (visibleDocuments.length === 0) {
      return (
        <div className="documents-empty">
          <Search size={22} />
          <h3>No documents match this search</h3>
          <p>Try a different name or file type.</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setQuery("");
              setFileType("all");
            }}
          >
            <X size={16} />
            Clear filters
          </button>
        </div>
      );
    }

    return (
      <div className="documents-table-wrap">
        <table className="documents-table">
          <thead>
            <tr>
              <th>Document Name</th>
              <th>Type</th>
              <th>Status</th>
              <th>Added On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleDocuments.map((document) => {
              const type = document.file_type.toUpperCase();
              const menuOpen = menuPath === document.file_path;

              return (
                <tr key={document.file_path}>
                  <td>
                    <div className="document-name">
                      <FileTypeMark type={type} />
                      <div>
                        <strong>{document.file_name}</strong>
                        <span title={document.file_path}>{document.file_path}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`doc-type-label type-${type.toLowerCase()}`}>
                      {type}
                    </span>
                  </td>
                  <td>
                    <span className="doc-status">
                      <CheckCircle2 size={15} />
                      Ready
                    </span>
                  </td>
                  <td>{formatAddedOn(document.indexed_at)}</td>
                  <td>
                    <div
                      className="row-actions"
                      ref={menuOpen ? menuRef : undefined}
                    >
                      <button
                        type="button"
                        className="row-menu-button"
                        aria-label={`Actions for ${document.file_name}`}
                        aria-expanded={menuOpen}
                        onClick={() =>
                          setMenuPath(menuOpen ? null : document.file_path)
                        }
                      >
                        <MoreHorizontal size={16} />
                      </button>

                      {menuOpen && (
                        <div className="row-menu" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setDetails(document);
                              setMenuPath(null);
                            }}
                          >
                            <span className="row-menu-icon" aria-hidden="true">
                              <Eye size={16} />
                            </span>
                            <span>View Details</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="remove"
                            onClick={() => {
                              setActionError("");
                              setPendingDelete(document);
                              setMenuPath(null);
                            }}
                          >
                            <span className="row-menu-icon" aria-hidden="true">
                              <Trash2 size={16} />
                            </span>
                            <span>Remove Document</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="documents-page">
      <header className="documents-heading">
        <span className="home-icon" aria-hidden="true">
          <Folder size={18} />
        </span>
        <div>
          <h1>My Documents</h1>
          <p>
            Manage the documents you’ve added. These are used by the assistant
            to answer your questions.
          </p>
        </div>
      </header>

      <section className="documents-stats" aria-label="Document summary">
        <article className="documents-stat">
          <span className="home-icon" aria-hidden="true">
            <FileText size={18} />
          </span>
          <div>
            <strong>{loading ? "—" : documents.length}</strong>
            <span>Total Documents</span>
          </div>
        </article>

        <article className="documents-stat">
          <span className="documents-ready-icon" aria-hidden="true">
            <CheckCircle2 size={18} />
          </span>
          <div>
            <strong>{loading ? "—" : readyCount}</strong>
            <span className="ready-label">
              Ready to Search
            </span>
          </div>
        </article>
      </section>

      <section className="documents-panel">
        <div className="documents-toolbar">
          <div className="input-with-icon documents-search">
            <Search size={16} />
            <input
              id={searchId}
              type="search"
              placeholder="Search documents by name..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search documents by name"
            />
          </div>

          <label className="toolbar-select">
            <Filter size={15} />
            <select
              value={fileType}
              onChange={(event) => setFileType(event.target.value)}
              aria-label="Filter by file type"
            >
              <option value="all">All File Types</option>
              {FILE_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>

          <label className="toolbar-select">
            <Calendar size={15} />
            <select
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              aria-label="Sort documents"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </label>

          <button
            type="button"
            className="btn btn-secondary documents-refresh"
            onClick={() => void fetchDocuments()}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? "spin-animation" : undefined}
            />
            Refresh
          </button>
        </div>

        {renderTableBody()}
      </section>

      <section className="documents-note">
        <span className="documents-note-icon" aria-hidden="true">
          <Info size={18} />
        </span>
        <div>
          <h2>How your documents are used</h2>
          <p>
            We read your documents and prepare them so the assistant can quickly
            find the right information when you ask a question.
          </p>
        </div>
        <DocumentsNoteArt />
      </section>

      {details && (
        <div
          className="documents-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetails(null);
          }}
        >
          <div
            className="documents-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-details-title"
          >
            <div className="documents-modal-header">
              <h2 id="document-details-title">Document details</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close details"
                onClick={() => setDetails(null)}
              >
                <X size={18} />
              </button>
            </div>

            <dl className="details-list">
              <div>
                <dt>Name</dt>
                <dd>{details.file_name}</dd>
              </div>
              <div>
                <dt>Path</dt>
                <dd>{details.file_path}</dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd>{typeLabel(details.file_type)}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>Ready</dd>
              </div>
              <div>
                <dt>Added on</dt>
                <dd>{formatAddedOn(details.indexed_at)}</dd>
              </div>
              <div>
                <dt>Chunks</dt>
                <dd>{details.chunks_count}</dd>
              </div>
              <div>
                <dt>Pages</dt>
                <dd>{details.pages_count ?? "Not available"}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {pendingDelete && (
        <div className="documents-modal-backdrop" role="presentation">
          <div
            className="documents-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-document-title"
          >
            <div className="documents-modal-header">
              <h2 id="remove-document-title">Remove document</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Cancel removal"
                onClick={() => setPendingDelete(null)}
                disabled={removing}
              >
                <X size={18} />
              </button>
            </div>

            <p className="remove-copy">
              Remove <strong>{pendingDelete.file_name}</strong> from the
              collection? The assistant will no longer search this file.
            </p>

            {actionError && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{actionError}</span>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPendingDelete(null)}
                disabled={removing}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn documents-remove-btn"
                onClick={() => void confirmRemove()}
                disabled={removing}
              >
                {removing ? (
                  <>
                    <Loader2 className="spin-animation" size={16} />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Remove Document
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DocumentLibrary;
