"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Doc = {
  id: string;
  filename: string;
  fileType: string;
  sizeBytes: number;
  createdAt: string;
};

const ACCEPTED = ".pdf,.docx,.txt,.md,.tsx,.skill";
const MAX_FREE = 3;
const MAX_PRO = 10;

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function FileTypeIcon({ type }: { type: string }) {
  const labels: Record<string, string> = {
    pdf: "PDF",
    docx: "DOC",
    txt: "TXT",
    md: "MD",
    tsx: "TSX",
    skill: "SKL",
  };
  return (
    <span className="inline-flex h-7 w-10 items-center justify-center border border-white/10 bg-ink-800 text-[0.6rem] font-semibold uppercase tracking-wider text-ink-300">
      {labels[type] ?? type.toUpperCase()}
    </span>
  );
}

export function DocumentUpload({ isPro }: { isPro: boolean }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const limit = isPro ? MAX_PRO : MAX_FREE;

  useEffect(() => {
    fetch("/api/documents")
      .then((r) => (r.ok ? r.json() : Promise.resolve({ documents: [] })))
      .then((d) => setDocs(d.documents ?? []))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false));
  }, []);

  const upload = useCallback(
    async (file: File) => {
      setError(null);
      if (docs.length >= limit) {
        setError(`Limit reached (${limit} documents). ${!isPro ? "Upgrade to Pro for up to 10." : "Delete one first."}`);
        return;
      }
      setUploading(true);
      const form = new FormData();
      form.append("file", file);
      try {
        const res = await fetch("/api/documents", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Upload failed");
        } else {
          setDocs((prev) => [data.document, ...prev]);
        }
      } catch {
        setError("Upload failed. Please try again.");
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [docs.length, limit, isPro],
  );

  const deleteDoc = useCallback(async (id: string) => {
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (res.ok) setDocs((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) upload(file);
  };

  return (
    <div className="mt-10 space-y-6">
      {/* Section header */}
      <div className="border-t border-white/5 pt-8">
        <div className="flex items-center justify-between">
          <div>
            <span className="block text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
              Business Documents
            </span>
            <p className="mt-1 text-sm text-ink-400">
              Upload business plans, strategies, briefs, skill files, or component code. Agents will read and reference them automatically.
            </p>
          </div>
          <span className="text-[0.7rem] font-medium tabular-nums text-ink-500">
            {docs.length} / {limit}
          </span>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={[
          "flex cursor-pointer flex-col items-center justify-center gap-3 border border-dashed px-6 py-10 transition",
          dragging
            ? "border-accent/60 bg-accent/5"
            : "border-white/10 bg-ink-900 hover:border-white/20 hover:bg-ink-800/60",
        ].join(" ")}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={onFileChange}
          disabled={uploading || docs.length >= limit}
        />
        {uploading ? (
          <span className="text-xs text-ink-300">Uploading and extracting text…</span>
        ) : (
          <>
            <svg className="h-6 w-6 text-ink-500" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
            </svg>
            <div className="text-center">
              <span className="text-sm text-ink-300">
                Drop a file here, or <span className="text-accent">browse</span>
              </span>
              <span className="mt-1 block text-xs text-ink-500">PDF, DOCX, TXT, MD, TSX, SKILL — max 5 MB</span>
            </div>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-state-error-fg">{error}</p>
      )}

      {/* Document list */}
      {loading ? (
        <p className="text-xs text-ink-500">Loading documents…</p>
      ) : docs.length > 0 ? (
        <ul className="divide-y divide-white/5">
          {docs.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <FileTypeIcon type={doc.fileType} />
                <div className="min-w-0">
                  <span className="block truncate text-sm text-ink-100">{doc.filename}</span>
                  <span className="text-xs text-ink-500">
                    {formatBytes(doc.sizeBytes)} · {new Date(doc.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <button
                onClick={() => deleteDoc(doc.id)}
                className="flex-shrink-0 text-xs text-ink-500 transition hover:text-state-error-fg"
                aria-label={`Delete ${doc.filename}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-ink-500">No documents uploaded yet.</p>
      )}

      {/* Pro nudge */}
      {!isPro && docs.length >= MAX_FREE && (
        <div className="border border-white/10 bg-ink-900 px-4 py-3">
          <p className="text-xs text-ink-300">
            You&apos;ve reached the free limit of {MAX_FREE} documents.{" "}
            <a href="/pricing" className="text-accent underline-offset-2 hover:underline">
              Upgrade to Pro
            </a>{" "}
            for up to 10 documents.
          </p>
        </div>
      )}
    </div>
  );
}
