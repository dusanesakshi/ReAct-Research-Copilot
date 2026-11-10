import { useEffect, useId, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  ExternalLink,
  FileText,
  Folder,
  LoaderCircle,
  MessageCircle,
  Quote,
  Search,
  Send,
  Sparkles,
  Waypoints,
  X,
} from "lucide-react";

import {
  askResearchQuestion,
  type AgentActivity,
  type ResearchResponse,
} from "../../services/api";

interface SourceExcerpt {
  key: string;
  fileName: string;
  page: number | string | null;
  quote: string;
  text: string;
  fileType: string;
}

const EMPTY_FEATURES = [
  { icon: Search, label: "Searches your documents" },
  { icon: FileText, label: "Finds the most relevant information" },
  { icon: Quote, label: "Gives a concise answer with citations" },
];

function readApiError(err: unknown, fallback: string) {
  if (typeof err === "object" && err !== null && "response" in err) {
    const detail = (
      err as { response?: { data?: { detail?: unknown } } }
    ).response?.data?.detail;

    if (typeof detail === "string" && detail.trim()) return detail;
    return fallback;
  }

  return "Could not connect to the backend. Check whether FastAPI is running.";
}

function fileTypeFromName(name: string) {
  const extension = name.split(".").pop()?.toUpperCase() ?? "";
  return ["PDF", "DOCX", "MD", "TXT"].includes(extension) ? extension : "FILE";
}

function shortenQuote(text: string, limit = 110) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return "";
  if (flat.length <= limit) return flat;
  return `${flat.slice(0, limit).trimEnd()}…`;
}

function sourcesFromLog(log: AgentActivity[]) {
  const sources: SourceExcerpt[] = [];
  const seen = new Set<string>();

  for (const activity of log) {
    if (
      activity.type !== "observation" ||
      activity.tool !== "read_chunk" ||
      !activity.result
    ) {
      continue;
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(activity.result) as Record<string, unknown>;
    } catch {
      continue;
    }

    if (parsed.error) continue;

    const fileName =
      typeof parsed.file_name === "string" && parsed.file_name.trim()
        ? parsed.file_name
        : "Document";
    const page =
      typeof parsed.page === "number" || typeof parsed.page === "string"
        ? parsed.page
        : null;
    const chunkId = typeof parsed.chunk_id === "string" ? parsed.chunk_id : "";
    const text = typeof parsed.text === "string" ? parsed.text.trim() : "";
    const key = `${fileName}:${page ?? ""}:${chunkId}`;

    if (seen.has(key)) continue;
    seen.add(key);

    sources.push({
      key,
      fileName,
      page,
      quote: shortenQuote(text),
      text,
      fileType: fileTypeFromName(fileName),
    });
  }

  return sources;
}

function pageLabel(page: number | string | null) {
  if (page === null || page === "") return "Page not available";
  return `Page ${page}`;
}

function FileTypeMark({ type }: { type: string }) {
  const label = type === "DOCX" ? "DOC" : type.slice(0, 3);

  return (
    <span
      className={`document-file-icon ask-source-icon type-${type.toLowerCase()}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 38" width="24" height="28" focusable="false">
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
        >
          {label}
        </text>
      </svg>
    </span>
  );
}

function AskIllustration() {
  return (
    <svg
      className="ask-art"
      viewBox="0 0 280 190"
      role="img"
      aria-label="A document being searched"
    >
      <ellipse cx="146" cy="104" rx="104" ry="68" fill="#e8f0ff" />
      <ellipse cx="154" cy="128" rx="72" ry="16" fill="#dbe7ff" />
      <g transform="translate(62 118)">
        <rect width="58" height="18" rx="3" fill="#3b82f6" />
        <rect x="8" y="-14" width="50" height="18" rx="3" fill="#f5b942" />
        <rect y="3" width="5" height="12" rx="1" fill="#1d4ed8" />
      </g>
      <g transform="translate(108 38)">
        <path
          d="M10 4h42l18 18v72a8 8 0 0 1-8 8H10a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z"
          fill="#fff"
          stroke="#d5def0"
          strokeWidth="1.5"
        />
        <path d="M52 4v18h18" fill="#f3f7ff" stroke="#d5def0" strokeWidth="1.5" />
        <rect x="16" y="38" width="42" height="6" rx="3" fill="#dbe4ff" />
        <rect x="16" y="52" width="32" height="6" rx="3" fill="#e7edf8" />
        <rect x="16" y="66" width="36" height="6" rx="3" fill="#e7edf8" />
      </g>
      <path d="M86 52l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#93c5fd" />
      <g transform="translate(168 92)">
        <circle cx="26" cy="26" r="20" fill="#fff" stroke="#2f6fed" strokeWidth="6" />
        <circle cx="26" cy="26" r="10" fill="#eff6ff" />
        <path
          d="M40 40l16 16"
          stroke="#2f6fed"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function answerSteps(result: ResearchResponse) {
  const activity = result.activity_log ?? [];
  const hasAnswer = Boolean(result.answer?.trim());

  return [
    { label: "Understood question", done: hasAnswer },
    {
      label: "Searched documents",
      done: activity.some(
        (item) => item.type === "action" && item.tool === "search_documents"
      ),
    },
    {
      label: "Read relevant section",
      done: activity.some(
        (item) => item.type === "action" && item.tool === "read_chunk"
      ),
    },
    { label: "Prepared final answer", done: hasAnswer },
  ];
}

export default function ResearchWorkspace() {
  const questionId = useId();
  const dialogTitleId = useId();
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<ResearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedSource, setSelectedSource] = useState<SourceExcerpt | null>(null);

  useEffect(() => {
    if (!selectedSource) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedSource(null);
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selectedSource]);

  const handleResearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    setSelectedSource(null);

    try {
      const response = await askResearchQuestion(trimmedQuestion);
      setResult(response);
    } catch (err: unknown) {
      setError(readApiError(err, "The research request failed."));
    } finally {
      setLoading(false);
    }
  };

  const sources = result ? sourcesFromLog(result.activity_log ?? []) : [];
  const steps = result?.answer ? answerSteps(result) : [];
  const basedOnDocuments = Boolean(result?.success && result.answer && sources.length);
  const notice = result && !result.answer ? result.message : "";

  return (
    <section className="ask-page">
      <header className="documents-heading">
        <span className="home-icon" aria-hidden="true">
          <MessageCircle size={18} />
        </span>
        <div>
          <h1>Ask a Question</h1>
          <p>Get answers from your documents with clear source citations.</p>
        </div>
      </header>

      <div className="ask-stage">
        {!loading && !result && !error && (
          <div className="ask-empty">
            <AskIllustration />
            <h2>Ask anything about your documents</h2>
            <p>
              The assistant will search your added documents, find relevant
              information, and give you a clear answer with sources.
            </p>
            <ul className="ask-features">
              {EMPTY_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <li key={feature.label}>
                    <Icon size={18} aria-hidden="true" />
                    <span>{feature.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {loading && (
          <div className="ask-empty ask-searching" role="status">
            <LoaderCircle size={28} className="spin-animation" />
            <h2>Searching your documents…</h2>
            <p>Looking through your collection for relevant information.</p>
          </div>
        )}

        {!loading && error && (
          <div className="ask-card ask-error" role="alert">
            <AlertCircle size={18} />
            <div>
              <h2>Could not answer</h2>
              <p>{error}</p>
            </div>
          </div>
        )}

        {!loading && result && (
          <div className="ask-results">
            <article className="ask-card">
              <div className="ask-card-header">
                <span className="ask-card-icon" aria-hidden="true">
                  <Sparkles size={16} />
                </span>
                <h2>Answer</h2>
                {basedOnDocuments && (
                  <span className="ask-badge">
                    <Check size={14} />
                    Based on your documents
                  </span>
                )}
              </div>
              <div className="ask-answer-text">
                {result.answer?.trim() || notice || "No answer was returned."}
              </div>
              {!result.answer && result.reason && (
                <p className="ask-reason">{result.reason}</p>
              )}
            </article>

            {result.answer && sources.length > 0 && (
              <article className="ask-card">
                <div className="ask-card-header">
                  <span className="ask-card-icon" aria-hidden="true">
                    <Folder size={16} />
                  </span>
                  <h2>Sources ({sources.length})</h2>
                </div>
                <ul className="ask-source-list">
                  {sources.map((source) => (
                    <li className="ask-source" key={source.key}>
                      <FileTypeMark type={source.fileType} />
                      <div className="ask-source-copy">
                        <strong>{source.fileName}</strong>
                        <span>
                          {pageLabel(source.page)}
                          {source.quote ? ` · “${source.quote}”` : ""}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="ask-view"
                        onClick={() => setSelectedSource(source)}
                      >
                        View
                        <ExternalLink size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            )}

            {steps.length > 0 && (
              <article className="ask-card">
                <div className="ask-card-header">
                  <span className="ask-card-icon" aria-hidden="true">
                    <Waypoints size={16} />
                  </span>
                  <h2>How the Answer Was Found</h2>
                </div>
                <ol
                  className={`ask-steps${
                    steps.every((step) => step.done) ? " is-complete" : ""
                  }`}
                >
                  {steps.map((step) => (
                    <li
                      className={step.done ? "is-done" : undefined}
                      key={step.label}
                    >
                      <span className="ask-step-mark" aria-hidden="true">
                        {step.done && <Check size={14} />}
                      </span>
                      <span>{step.label}</span>
                    </li>
                  ))}
                </ol>
              </article>
            )}
          </div>
        )}
      </div>

      <form className="ask-composer" onSubmit={handleResearch}>
        <MessageCircle size={18} aria-hidden="true" />
        <label className="sr-only" htmlFor={questionId}>
          Type your question
        </label>
        <input
          id={questionId}
          type="text"
          maxLength={2000}
          placeholder="Type your question here..."
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={loading}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || !question.trim()}
        >
          {loading ? (
            <LoaderCircle size={16} className="spin-animation" />
          ) : (
            <Send size={16} />
          )}
          Ask
        </button>
      </form>

      {selectedSource && (
        <div
          className="documents-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedSource(null);
          }}
        >
          <div
            className="documents-modal ask-source-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
          >
            <div className="documents-modal-header">
              <h2 id={dialogTitleId}>{selectedSource.fileName}</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close source"
                onClick={() => setSelectedSource(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p className="ask-source-page">{pageLabel(selectedSource.page)}</p>
            <p className="ask-excerpt">
              {selectedSource.text || "No excerpt was retrieved for this source."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
