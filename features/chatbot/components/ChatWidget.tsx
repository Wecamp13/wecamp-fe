"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  MessageCircle,
  PawPrint,
  ReceiptText,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Syringe,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { useChatbot } from "../hooks/use-chatbot";
import type { ChatbotMessage } from "../types/chatbot.types";
import { ClinicCard } from "./ClinicCard";
import { MarkdownMessage } from "./MarkdownMessage";

const MAX_MESSAGE_LENGTH = 1000;
const MESSAGE_ANCHOR_OFFSET_PX = 8;
const SUGGESTION_ICONS = [Stethoscope, Syringe, ReceiptText];

function scheduleFrame(callback: () => void): () => void {
  if (typeof window.requestAnimationFrame === "function") {
    const id = window.requestAnimationFrame(callback);
    return () => window.cancelAnimationFrame(id);
  }

  const id = window.setTimeout(callback, 0);
  return () => window.clearTimeout(id);
}

function errorMessageKey(status: number | null): string {
  switch (status) {
    case 409:
      return "errors.busy";
    case 429:
      return "errors.rateLimited";
    case 400:
      return "errors.invalid";
    case 503:
      return "errors.unavailable";
    default:
      return "errors.generic";
  }
}

function AssistantRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span
        aria-hidden
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-secondary to-card text-primary shadow-sm ring-1 ring-border/80"
      >
        <Bot className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-2.5">{children}</div>
    </div>
  );
}

function UserMessage({ message }: { message: ChatbotMessage }) {
  return (
    <div className="flex justify-end pl-10">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground shadow-[0_10px_24px_-14px_rgba(133,54,83,0.85)]">
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {message.content}
        </p>
      </div>
    </div>
  );
}

function AssistantMessage({ message }: { message: ChatbotMessage }) {
  const t = useTranslations("chatbot");
  const recommendations = message.recommendations ?? [];

  return (
    <AssistantRow>
      <div className="w-fit max-w-full rounded-2xl rounded-tl-md border border-border/70 bg-card px-4 py-2.5 text-sm leading-relaxed text-card-foreground shadow-[0_4px_14px_-10px_rgba(20,10,25,0.4)]">
        <MarkdownMessage content={message.content} />
        {message.degraded && (
          <span
            title={t("degradedHint")}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-[10px] leading-snug font-semibold text-amber-800 dark:border-amber-400/25 dark:bg-amber-950/40 dark:text-amber-200"
          >
            <ShieldAlert aria-hidden className="size-3" />
            {t("degraded")}
          </span>
        )}
      </div>

      {recommendations.length > 0 && (
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 px-0.5 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            <Sparkles aria-hidden className="size-3 text-primary" />
            {t("recommendations")}
          </p>
          {recommendations.map((recommendation) => (
            <ClinicCard
              key={recommendation.clinic.id}
              recommendation={recommendation}
            />
          ))}
        </div>
      )}
    </AssistantRow>
  );
}

function WelcomePanel({
  suggestions,
  onSelect,
  disabled,
}: {
  suggestions: string[];
  onSelect: (suggestion: string) => void;
  disabled: boolean;
}) {
  const t = useTranslations("chatbot");

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_10px_28px_-22px_rgba(20,10,25,0.55)]">
        <div className="flex items-start gap-3 p-4">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/75 text-primary-foreground shadow-[0_10px_20px_-10px_rgba(133,54,83,0.9)]"
          >
            <PawPrint className="size-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="text-sm leading-snug font-semibold text-foreground">
              {t("welcomeTitle")}
            </p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {t("welcome")}
            </p>
          </div>
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="space-y-2">
          <p className="px-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            {t("suggestionsLabel")}
          </p>
          <div className="space-y-2">
            {suggestions.map((suggestion, index) => {
              const Icon =
                SUGGESTION_ICONS[index % SUGGESTION_ICONS.length] ??
                Sparkles;

              return (
                <button
                  key={suggestion}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(suggestion)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-2.5 text-left text-[13px] leading-snug font-medium text-foreground shadow-[0_1px_2px_rgba(20,10,25,0.03)] transition-all hover:-translate-y-px hover:border-primary/35 hover:bg-secondary/50 hover:shadow-[0_8px_18px_-14px_rgba(133,54,83,0.6)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="[overflow-wrap:anywhere]">
                      {suggestion}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  const t = useTranslations("chatbot");

  return (
    <AssistantRow>
      <div
        role="status"
        aria-label={t("thinking")}
        className="flex w-fit items-center gap-2.5 rounded-2xl rounded-tl-md border border-border/70 bg-card px-4 py-2.5 shadow-[0_4px_14px_-10px_rgba(20,10,25,0.4)]"
      >
        <span aria-hidden className="flex items-center gap-1">
          <span className="size-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.3s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-primary/70 [animation-delay:-0.15s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-primary/70" />
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          {t("thinking")}
        </span>
      </div>
    </AssistantRow>
  );
}

function ErrorNotice({ text }: { text: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/10 px-3.5 py-3 text-xs leading-relaxed text-destructive"
    >
      <span
        aria-hidden
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive/15"
      >
        <AlertTriangle className="size-3" />
      </span>
      <p>{text}</p>
    </div>
  );
}

export function ChatWidget() {
  const t = useTranslations("chatbot");
  const {
    messages,
    isSending,
    errorStatus,
    sendMessage,
    resetConversation,
  } = useChatbot();

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const previousErrorStatusRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);

  const rawSuggestions = t.raw("suggestions");
  const suggestions = Array.isArray(rawSuggestions)
    ? (rawSuggestions as string[])
    : [];

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    // Avoid popping the mobile keyboard automatically; desktop users can type right away.
    if (window.matchMedia?.("(min-width: 640px)").matches) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    const area = scrollAreaRef.current;
    if (!area) return;

    const justOpened = !wasOpenRef.current;
    wasOpenRef.current = true;

    const seenIds = seenMessageIdsRef.current;

    if (messages.length === 0) {
      seenIds.clear();
      previousErrorStatusRef.current = errorStatus;
      area.scrollTop = 0;
      return;
    }

    const newMessages = messages.filter((message) => !seenIds.has(message.id));
    for (const message of messages) seenIds.add(message.id);

    const latestNewMessage = newMessages[newMessages.length - 1];
    const errorChanged = previousErrorStatusRef.current !== errorStatus;
    previousErrorStatusRef.current = errorStatus;

    const scrollToBottom = () => {
      area.scrollTop = area.scrollHeight;
    };

    // Neo phần đầu câu trả lời mới lên đầu khung chat để người dùng đọc từ đầu
    // và chủ động cuộn xuống xem tiếp, thay vì bị kéo thẳng xuống cuối.
    const anchorMessageAtTop = (messageId: string) => {
      const anchor = Array.from(
        area.querySelectorAll<HTMLElement>("[data-chatbot-message-id]"),
      ).find((node) => node.dataset.chatbotMessageId === messageId);

      if (!anchor) return;

      const areaRect = area.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      const target =
        area.scrollTop +
        (anchorRect.top - areaRect.top) -
        MESSAGE_ANCHOR_OFFSET_PX;

      area.scrollTop = Math.max(0, target);
    };

    if (latestNewMessage?.role === "assistant") {
      return scheduleFrame(() => anchorMessageAtTop(latestNewMessage.id));
    }

    if (latestNewMessage?.role === "user") {
      return scheduleFrame(scrollToBottom);
    }

    if (errorStatus !== null && errorChanged) {
      return scheduleFrame(scrollToBottom);
    }

    if (justOpened) {
      const lastAssistantMessage = [...messages]
        .reverse()
        .find((message) => message.role === "assistant");

      return scheduleFrame(() =>
        lastAssistantMessage
          ? anchorMessageAtTop(lastAssistantMessage.id)
          : scrollToBottom(),
      );
    }
  }, [errorStatus, isOpen, messages]);

  const handleSubmit = useCallback(
    (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      const message = draft.trim();
      if (!message || isSending) return;
      setDraft("");
      void sendMessage(message);
    },
    [draft, isSending, sendMessage],
  );

  const handleComposerKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleSuggestion = (suggestion: string) => {
    if (isSending) return;
    void sendMessage(suggestion);
  };

  const handleReset = () => {
    resetConversation();
    setDraft("");
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t("open")}
        aria-haspopup="dialog"
        className="group fixed right-4 bottom-4 z-[1000] flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_18px_40px_-14px_rgba(133,54,83,0.8)] ring-1 ring-white/15 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_24px_46px_-16px_rgba(133,54,83,0.9)] focus-visible:ring-4 focus-visible:ring-ring focus-visible:outline-none active:translate-y-0 active:scale-95 motion-reduce:transition-none sm:right-6 sm:bottom-6 sm:h-14 sm:w-auto sm:justify-start sm:gap-2.5 sm:pr-5 sm:pl-2.5"
      >
        <span
          aria-hidden
          className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15"
        >
          <MessageCircle className="size-5" />
          <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-400 ring-2 ring-primary" />
        </span>
        <span className="hidden text-sm font-semibold tracking-tight sm:inline">
          {t("launcherLabel")}
        </span>
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-label={t("title")}
      className="fixed inset-x-3 top-14 bottom-3 z-[1000] flex flex-col overflow-hidden rounded-[26px] border border-border/80 bg-card text-card-foreground shadow-[0_32px_80px_-28px_rgba(20,10,25,0.55)] animate-in fade-in slide-in-from-bottom-4 duration-200 motion-reduce:animate-none sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6 sm:h-[640px] sm:max-h-[calc(100dvh-3rem)] sm:w-[400px]"
    >
      <header className="relative overflow-hidden bg-primary px-4 pt-3.5 pb-4 text-primary-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 -right-12 size-48 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-10 size-44 rounded-full bg-black/15 blur-2xl"
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden
              className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-foreground/15 ring-1 ring-primary-foreground/20 backdrop-blur-sm"
            >
              <PawPrint className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-[15px] leading-snug font-semibold tracking-tight">
                {t("title")}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-snug text-primary-foreground/85">
                <span className="inline-flex shrink-0 items-center gap-1">
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_3px_rgba(110,231,183,0.18)]"
                  />
                  {t("online")}
                </span>
                <span aria-hidden className="opacity-60">
                  •
                </span>
                <span className="truncate">{t("subtitle")}</span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={handleReset}
              aria-label={t("reset")}
              title={t("reset")}
              className="size-8 rounded-full bg-primary-foreground/10 text-primary-foreground backdrop-blur-sm hover:bg-primary-foreground/20 hover:text-primary-foreground"
            >
              <RotateCcw aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setIsOpen(false)}
              aria-label={t("close")}
              title={t("close")}
              className="size-8 rounded-full bg-primary-foreground/10 text-primary-foreground backdrop-blur-sm hover:bg-primary-foreground/20 hover:text-primary-foreground"
            >
              <X aria-hidden />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex items-start gap-2 border-b border-amber-200/70 bg-amber-50/90 px-4 py-2.5 text-[11px] leading-snug text-amber-900 dark:border-amber-400/15 dark:bg-amber-950/30 dark:text-amber-100">
        <span
          aria-hidden
          className="mt-px flex size-4 shrink-0 items-center justify-center rounded-full bg-amber-400/25 text-amber-700 dark:text-amber-300"
        >
          <AlertTriangle className="size-2.5" />
        </span>
        <p>{t("disclaimer")}</p>
      </div>

      <div
        ref={scrollAreaRef}
        className="flex-1 overflow-y-auto overscroll-contain bg-background px-4 py-4"
      >
        <div
          role="log"
          aria-live="polite"
          aria-label={t("messagesLabel")}
          className="space-y-4"
        >
          {messages.length === 0 ? (
            <WelcomePanel
              suggestions={suggestions}
              onSelect={handleSuggestion}
              disabled={isSending}
            />
          ) : (
            messages.map((message) => (
              <div key={message.id} data-chatbot-message-id={message.id}>
                {message.role === "user" ? (
                  <UserMessage message={message} />
                ) : (
                  <AssistantMessage message={message} />
                )}
              </div>
            ))
          )}

          {isSending && <TypingIndicator />}

          {errorStatus !== null && !isSending && (
            <ErrorNotice text={t(errorMessageKey(errorStatus))} />
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-border/80 bg-card/95 px-3.5 pt-3 pb-3"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-1.5 shadow-[inset_0_1px_2px_rgba(20,10,25,0.04)] transition-all focus-within:border-primary/45 focus-within:ring-4 focus-within:ring-primary/10">
          <Textarea
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder={t("placeholder")}
            aria-label={t("inputLabel")}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={1}
            disabled={isSending}
            className="max-h-28 min-h-10 resize-none border-0 bg-transparent px-2 py-1.5 text-sm shadow-none focus-visible:ring-0 disabled:bg-transparent dark:bg-transparent"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!draft.trim() || isSending}
            aria-label={t("send")}
            className="size-10 shrink-0 rounded-xl shadow-[0_10px_20px_-10px_rgba(133,54,83,0.85)]"
          >
            {isSending ? (
              <span
                aria-hidden
                className="size-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground"
              />
            ) : (
              <Send aria-hidden className="size-4" />
            )}
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] leading-none text-muted-foreground">
          <p className="hidden sm:block">{t("inputHint")}</p>
          {draft.length > 0 && (
            <span
              className={
                draft.length >= MAX_MESSAGE_LENGTH
                  ? "ml-auto font-medium text-destructive"
                  : "ml-auto"
              }
            >
              {draft.length}/{MAX_MESSAGE_LENGTH}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
