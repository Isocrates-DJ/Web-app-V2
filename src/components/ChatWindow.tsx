"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { LogoMark } from "@/components/Logo";
import { useLocale } from "./LocaleProvider";
import {
  MODEL_OPTIONS,
  MODEL_LABELS,
  ALL_MODELS,
  type ModelName,
  type UserTier,
} from "@/lib/agents/model-router";

type Message = { role: "user" | "assistant"; content: string };

type AttachedImage = {
  data: string;
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp";
  preview: string;
};

type Playbook = {
  slug: string;
  code: string;
  title: string;
  steps: string[];
  initialStep: number;
} | null;

type Props = {
  agentSlug: string;
  agentName: string;
  agentTagline: string;
  starters: string[];
  initialConversationId: string | null;
  initialMessages: Message[];
  initialInput?: string;
  isPro: boolean;
  isBuilder?: boolean;
  usage: { used: number; limit: number };
  playbook?: Playbook;
};

export function ChatWindow({
  agentSlug,
  agentName,
  agentTagline,
  starters,
  initialConversationId,
  initialMessages,
  initialInput = "",
  isPro,
  isBuilder = false,
  playbook: _playbook,
  usage,
}: Props) {
  const router = useRouter();
  const { tr } = useLocale();

  const userTier: UserTier = isBuilder ? "builder" : isPro ? "pro" : "free";
  const allowedModels = MODEL_OPTIONS[userTier];

  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [input, setInput] = useState(initialInput);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // null = "Auto" (smart routing), a ModelName = explicit override
  const [modelOverride, setModelOverride] = useState<ModelName | null>(() => {
    if (typeof window === "undefined") return null;
    const stored = localStorage.getItem("eleviq_model_override") as ModelName | null;
    if (stored && allowedModels.includes(stored)) return stored;
    return null;
  });

  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
    setConversationId(initialConversationId);
    setError(null);
  }, [initialConversationId, initialMessages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      attachedImages.forEach((img) => URL.revokeObjectURL(img.preview));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pickModel(m: ModelName | null) {
    setModelOverride(m);
    if (m) {
      localStorage.setItem("eleviq_model_override", m);
    } else {
      localStorage.removeItem("eleviq_model_override");
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const remaining = 4 - attachedImages.length;
    const toProcess = files.slice(0, remaining);

    for (const file of toProcess) {
      const mediaType = file.type as AttachedImage["mediaType"];
      if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(mediaType)) continue;
      if (file.size > 5 * 1024 * 1024) continue;

      const data = await readFileAsBase64(file);
      const preview = URL.createObjectURL(file);
      setAttachedImages((prev) => [...prev, { data, mediaType, preview }]);
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeImage(index: number) {
    setAttachedImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function sendMessage(text: string) {
    if (!text.trim() || isStreaming) return;
    setError(null);
    setIsStreaming(true);

    const userMsg: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg, { role: "assistant", content: "" }]);
    setInput("");

    const imagesToSend = attachedImages.map(({ data, mediaType }) => ({ data, mediaType }));
    setAttachedImages([]);

    try {
      const res = await fetch(`/api/chat/${agentSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationId,
          ...(modelOverride ? { modelOverride } : {}),
          ...(imagesToSend.length > 0 ? { images: imagesToSend } : {}),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: tr.chat.genericError }));
        setError(data.error ?? tr.chat.genericError);
        setMessages((prev) => prev.slice(0, -1));
        setIsStreaming(false);
        return;
      }

      if (!res.body) {
        setError(tr.chat.streamingUnsupported);
        setIsStreaming(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let newConvId: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const raw of events) {
          const line = raw.trim();
          if (!line.startsWith("data:")) continue;
          const json = line.slice(5).trim();
          if (!json) continue;
          try {
            const evt = JSON.parse(json);
            if (evt.type === "start") {
              newConvId = evt.conversationId;
            } else if (evt.type === "delta") {
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (!last || last.role !== "assistant") return prev;
                return [...prev.slice(0, -1), { ...last, content: last.content + evt.text }];
              });
            } else if (evt.type === "error") {
              setError(evt.message ?? tr.chat.agentError);
            }
          } catch {
            // ignore parse errors
          }
        }
      }

      if (newConvId && newConvId !== conversationId) {
        setConversationId(newConvId);
        const url = new URL(window.location.href);
        url.searchParams.set("c", newConvId);
        window.history.replaceState(null, "", url.toString());
        router.refresh();
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : tr.chat.networkError);
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsStreaming(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  const quotaExhausted = usage.used >= usage.limit;
  const proLimit = process.env.NEXT_PUBLIC_PRO_LIMIT ?? 100;
  const showPreview = agentSlug === "marketing-content" && messages.some((m) => m.role === "assistant" && m.content.length > 0);
  const lastAssistantMessage = messages.findLast?.((m: Message) => m.role === "assistant") ?? [...messages].reverse().find((m: Message) => m.role === "assistant");

  return (
    <div className="flex h-full flex-col">
      {/* Mobile header */}
      <div className="flex items-center justify-between border-b border-white/5 px-6 py-3 md:hidden">
        <div>
          <div className="text-[0.65rem] font-medium uppercase tracking-[0.22em] text-ink-500">
            Agent
          </div>
          <div className="mt-0.5 text-sm font-semibold text-ink-50">{agentName}</div>
        </div>
        <div className="text-[0.65rem] font-medium uppercase tracking-[0.18em] text-accent">
          {agentTagline}
        </div>
      </div>

      {showPreview ? (
        <div className="flex-1 grid grid-cols-2 gap-px overflow-hidden bg-white/5">
          <div ref={scrollRef} className="flex flex-col overflow-y-auto bg-ink-950/90 px-4 py-6 md:px-10">
            <div className="mx-auto max-w-full w-full">
              <div className="space-y-6">
                {messages.map((m, i) => (
                  <MessageBubble
                    key={i}
                    role={m.role}
                    content={m.content}
                    streaming={isStreaming && i === messages.length - 1 && m.role === "assistant"}
                    canSave={
                      m.role === "assistant" &&
                      !!conversationId &&
                      !(isStreaming && i === messages.length - 1)
                    }
                    agentSlug={agentSlug}
                    conversationId={conversationId}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col bg-ink-900/90 px-6 py-6 overflow-y-auto">
            <div className="mb-4">
              <div className="text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink-400">
                Preview
              </div>
            </div>
            <div className="flex-1">
              {lastAssistantMessage?.content ? (
                <ContentPreview content={lastAssistantMessage.content} />
              ) : (
                <div className="text-sm text-ink-400">Preview appears here...</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 md:px-10">
          <div className="mx-auto max-w-3xl">
            {messages.length === 0 ? (
              <EmptyState
                agentName={agentName}
                agentTagline={agentTagline}
                starters={starters}
                onPick={(s) => {
                  setInput(s);
                  textareaRef.current?.focus();
                }}
              />
            ) : (
              <div className="space-y-6">
                {messages.map((m, i) => (
                  <MessageBubble
                    key={i}
                    role={m.role}
                    content={m.content}
                    streaming={isStreaming && i === messages.length - 1 && m.role === "assistant"}
                    canSave={
                      m.role === "assistant" &&
                      !!conversationId &&
                      !(isStreaming && i === messages.length - 1)
                    }
                    agentSlug={agentSlug}
                    conversationId={conversationId}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Composer */}
      <div className="border-t border-white/5 px-4 py-4 md:px-10 md:py-5">
        <div className="mx-auto max-w-3xl">
          {error && (
            <div className="mb-3 border border-state-error/30 bg-state-error/10 px-3 py-2 text-sm text-state-error-fg">
              {error}
              {!isPro && error.toLowerCase().includes("upgrade") && (
                <>
                  {" "}
                  <a href="/pricing" className="underline">
                    {tr.common.seeProPricing}
                  </a>
                </>
              )}
            </div>
          )}

          {quotaExhausted && !error && (
            <div className="mb-3 border border-accent/30 bg-accent/5 px-3 py-2 text-sm text-ink-200">
              {tr.chat.quotaExhausted(usage.limit)}{" "}
              {!isPro && (
                <a href="/pricing" className="font-medium text-accent underline">
                  {tr.chat.upgradeCta(proLimit)}
                </a>
              )}
            </div>
          )}

          {/* Model picker */}
          <div className="mb-2 flex items-center gap-1.5">
            <span className="text-[0.6rem] font-medium uppercase tracking-[0.18em] text-ink-600 mr-1">
              Model
            </span>
            {/* Auto option */}
            <button
              type="button"
              onClick={() => pickModel(null)}
              className={`px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] border transition ${
                modelOverride === null
                  ? "border-accent/60 bg-accent/10 text-accent"
                  : "border-white/10 text-ink-500 hover:border-white/20 hover:text-ink-300"
              }`}
            >
              Auto
            </button>
            {/* Per-model options */}
            {ALL_MODELS.map((m) => {
              const unlocked = allowedModels.includes(m);
              const active = modelOverride === m;
              const label = MODEL_LABELS[m];
              return (
                <button
                  key={m}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && pickModel(m)}
                  title={unlocked ? label.desc : `Requires ${m === "claude-opus-4-7" ? "Builder" : "Pro"} plan`}
                  className={`px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] border transition ${
                    active
                      ? "border-accent/60 bg-accent/10 text-accent"
                      : unlocked
                      ? "border-white/10 text-ink-500 hover:border-white/20 hover:text-ink-300"
                      : "border-white/5 text-ink-700 cursor-not-allowed"
                  }`}
                >
                  {label.short}
                  {!unlocked && (
                    <span className="ml-1 text-[0.55rem] text-ink-700">
                      {m === "claude-opus-4-7" ? "Builder" : "Pro"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Image previews */}
          {attachedImages.length > 0 && (
            <div className="mb-2 flex gap-2 flex-wrap">
              {attachedImages.map((img, i) => (
                <div key={i} className="relative group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.preview}
                    alt={`attachment ${i + 1}`}
                    className="h-16 w-16 object-cover border border-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center bg-ink-900 border border-white/20 text-[0.6rem] text-ink-300 hover:text-state-error-fg transition opacity-0 group-hover:opacity-100"
                    aria-label="Remove image"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={onSubmit} className="relative">
            <textarea
              ref={textareaRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={isStreaming || quotaExhausted}
              placeholder={
                quotaExhausted ? tr.chat.quotaPlaceholder : tr.chat.placeholder(agentName)
              }
              className="w-full resize-none border border-white/10 bg-ink-900 px-4 py-3 pr-24 text-ink-50 outline-none transition focus:border-accent/60 focus:ring-1 focus:ring-accent/30 disabled:opacity-60"
            />

            {/* Image attach button */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              disabled={isStreaming || quotaExhausted || attachedImages.length >= 4}
              onClick={() => fileInputRef.current?.click()}
              title="Attach images (max 4, 5 MB each)"
              className="absolute bottom-2.5 right-14 p-1.5 text-ink-500 transition hover:text-ink-300 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ImageIcon />
            </button>

            <button
              type="submit"
              disabled={!input.trim() || isStreaming || quotaExhausted}
              className="absolute bottom-2.5 right-2.5 bg-accent px-4 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isStreaming ? tr.chat.sending : `${tr.chat.send} →`}
            </button>
          </form>

          <div className="mt-3 flex items-center gap-3 text-[0.65rem] font-medium uppercase tracking-[0.18em] text-ink-500">
            <span className="tabular-nums">
              {usage.used} / {usage.limit} · {tr.chat.messagesThisMonth}
            </span>
            <span aria-hidden className="h-px flex-1 bg-white/10" />
            <span>{isBuilder ? "Builder" : isPro ? tr.chat.pro : tr.chat.free}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ImageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="1.5" y="2.5" width="13" height="11" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5.5" cy="6" r="1.2" fill="currentColor" />
      <path d="M1.5 11l3.5-3.5 2.5 2.5 2-2 4.5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function EmptyState({
  agentName,
  agentTagline,
  starters,
  onPick,
}: {
  agentName: string;
  agentTagline: string;
  starters: string[];
  onPick: (s: string) => void;
}) {
  const { tr } = useLocale();
  return (
    <div className="mx-auto max-w-2xl py-10 text-center animate-fade-in">
      <div className="mx-auto flex h-14 w-16 items-center justify-center border border-accent/30 bg-accent/5 text-accent">
        <LogoMark className="h-9 w-11" />
      </div>
      <div className="mt-6 text-[0.7rem] font-medium uppercase tracking-[0.22em] text-accent">
        {agentTagline}
      </div>
      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-50">{agentName}</h2>
      <p className="mx-auto mt-4 max-w-md text-sm text-ink-300">{tr.chat.emptyIntro}</p>

      <div className="mt-8 flex items-center gap-3 text-[0.65rem] font-medium uppercase tracking-[0.22em] text-ink-500">
        <span aria-hidden className="h-px flex-1 bg-white/10" />
        {tr.chat.tryOne}
        <span aria-hidden className="h-px flex-1 bg-white/10" />
      </div>

      <div className="mt-5 grid gap-px bg-white/5 text-left">
        {starters.map((s, i) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="group flex items-start gap-3 bg-ink-950/80 backdrop-blur-sm px-4 py-3 text-sm text-ink-200 transition hover:bg-ink-900/70 hover:text-ink-50"
          >
            <span className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-ink-500 tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex-1">{s}</span>
            <span
              aria-hidden
              className="text-ink-500 transition group-hover:translate-x-0.5 group-hover:text-accent"
            >
              →
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({
  role,
  content,
  streaming,
  canSave,
  agentSlug,
  conversationId,
}: {
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  canSave?: boolean;
  agentSlug?: string;
  conversationId?: string | null;
}) {
  if (role === "user") {
    return (
      <div className="flex justify-end animate-fade-in">
        <div className="max-w-[85%] border border-accent/25 bg-accent/10 px-4 py-2.5 text-[0.95rem] text-ink-50">
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 animate-fade-in">
      <div className="mt-1 flex h-7 w-8 flex-shrink-0 items-center justify-center border border-accent/30 bg-accent/5 text-accent">
        <LogoMark className="h-4 w-5" />
      </div>
      <div className="prose-chat min-w-0 flex-1 text-[0.95rem] text-ink-100">
        {content ? (
          <ReactMarkdown>{content}</ReactMarkdown>
        ) : streaming ? (
          <span className="inline-flex gap-1">
            <Dot />
            <Dot delay="0.15s" />
            <Dot delay="0.3s" />
          </span>
        ) : null}
        {streaming && content && (
          <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-accent align-middle" />
        )}
        {canSave && content && agentSlug && conversationId && (
          <SaveDecisionButton
            summary={content}
            agentSlug={agentSlug}
            conversationId={conversationId}
          />
        )}
      </div>
    </div>
  );
}

function SaveDecisionButton({
  summary,
  agentSlug,
  conversationId,
}: {
  summary: string;
  agentSlug: string;
  conversationId: string;
}) {
  const { tr } = useLocale();
  const [state, setState] = useState<"idle" | "editing" | "saving" | "saved">("idle");
  const [title, setTitle] = useState("");

  function open() {
    const firstLine =
      summary
        .replace(/[#*>`]/g, "")
        .split("\n")
        .find((l) => l.trim().length > 0)
        ?.trim()
        .slice(0, 80) ?? tr.chat.untitled;
    setTitle(firstLine);
    setState("editing");
  }

  async function save() {
    if (!title.trim()) return;
    setState("saving");
    const res = await fetch("/api/decisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agentSlug,
        conversationId,
        title: title.trim(),
        summary,
      }),
    });
    setState(res.ok ? "saved" : "idle");
    if (res.ok) setTimeout(() => setState("idle"), 2500);
  }

  if (state === "saved") {
    return (
      <div className="mt-3 inline-flex items-center gap-2 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-accent">
        <span className="h-1.5 w-1.5 bg-accent" />
        {tr.chat.savedToLog}
      </div>
    );
  }

  if (state === "editing" || state === "saving") {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 border border-white/10 bg-white/[0.02] p-2">
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={tr.chat.titlePlaceholder}
          className="min-w-0 flex-1 border border-white/10 bg-ink-900 px-3 py-1.5 text-xs text-ink-50 outline-none focus:border-accent/60"
        />
        <button
          onClick={save}
          disabled={state === "saving" || !title.trim()}
          className="bg-accent px-3 py-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink-950 transition hover:bg-accent-soft disabled:opacity-50"
        >
          {state === "saving" ? tr.chat.saving : tr.chat.save}
        </button>
        <button
          onClick={() => setState("idle")}
          className="border border-white/10 px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-ink-300 transition hover:border-white/30"
        >
          {tr.chat.cancel}
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={open}
      className="group mt-3 inline-flex items-center gap-2 border border-white/10 bg-white/[0.02] px-3 py-1.5 text-[0.7rem] font-medium uppercase tracking-[0.14em] text-ink-300 transition hover:border-accent/60 hover:text-accent"
    >
      <span aria-hidden className="h-1.5 w-1.5 bg-white/30 transition group-hover:bg-accent" />
      {tr.chat.saveAsDecision}
    </button>
  );
}

function Dot({ delay = "0s" }: { delay?: string }) {
  return (
    <span
      className="h-1.5 w-1.5 animate-pulse bg-accent"
      style={{ animationDelay: delay }}
    />
  );
}

function ContentPreview({ content }: { content: string }) {
  return (
    <div className="prose prose-invert prose-sm max-w-none">
      <div className="border border-white/10 bg-white/[0.02] p-4 rounded">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-10 w-10 rounded-full bg-accent/20 border border-accent/30" />
          <div className="flex-1">
            <div className="text-xs font-semibold text-ink-50">Professional Post</div>
            <div className="text-[0.65rem] text-ink-400">Just now</div>
          </div>
        </div>
        <div className="text-sm leading-relaxed text-ink-100 mb-3 whitespace-pre-wrap break-words">
          <ReactMarkdown>{content.split("\n").slice(0, 5).join("\n")}</ReactMarkdown>
        </div>
        <div className="flex gap-2 text-xs text-ink-400 border-t border-white/5 pt-2">
          <span className="hover:text-accent cursor-pointer">👍 Like</span>
          <span className="hover:text-accent cursor-pointer">💬 Comment</span>
          <span className="hover:text-accent cursor-pointer">↗️ Share</span>
        </div>
      </div>
    </div>
  );
}
