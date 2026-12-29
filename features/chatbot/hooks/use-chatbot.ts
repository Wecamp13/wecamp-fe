"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";

import { ApiError } from "@/lib/errors";

import { sendChatMessage } from "../api/chatbot-api";
import type {
  ChatbotLocale,
  ChatbotMessage,
} from "../types/chatbot.types";

export const CHATBOT_SESSION_STORAGE_KEY = "wecamp:chatbot:session-id";

function readStoredSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(CHATBOT_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredSessionId(sessionId: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (sessionId) {
      window.localStorage.setItem(CHATBOT_SESSION_STORAGE_KEY, sessionId);
    } else {
      window.localStorage.removeItem(CHATBOT_SESSION_STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode/quota); the chat still works in memory.
  }
}

export interface UseChatbotResult {
  messages: ChatbotMessage[];
  isSending: boolean;
  /** HTTP status of the last failed send, or null when there is no error. */
  errorStatus: number | null;
  sendMessage: (message: string) => Promise<void>;
  resetConversation: () => void;
}

export function useChatbot(): UseChatbotResult {
  const activeLocale = useLocale();
  const chatLocale: ChatbotLocale = activeLocale === "en" ? "en" : "vi";
  const [messages, setMessages] = useState<ChatbotMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const sessionIdRef = useRef<string | null>(null);
  const isSendingRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const generationRef = useRef(0);
  const messageSequenceRef = useRef(0);

  const nextMessageId = useCallback((role: ChatbotMessage["role"]) => {
    messageSequenceRef.current += 1;
    return `${role}-${messageSequenceRef.current}`;
  }, []);

  useEffect(() => {
    sessionIdRef.current = readStoredSessionId();
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async (rawMessage: string) => {
      const message = rawMessage.trim();
      if (!message || isSendingRef.current) return;

      isSendingRef.current = true;
      setIsSending(true);
      setErrorStatus(null);

      const generation = generationRef.current;
      const userMessage: ChatbotMessage = {
        id: nextMessageId("user"),
        role: "user",
        content: message,
      };
      setMessages((previous) => [...previous, userMessage]);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const storedSessionId = sessionIdRef.current;
        const payload = storedSessionId
          ? { message, session_id: storedSessionId, locale: chatLocale }
          : { message, locale: chatLocale };
        const reply = await sendChatMessage(payload, {
          signal: controller.signal,
        });

        if (generation !== generationRef.current) return;

        if (reply.session_id) {
          sessionIdRef.current = reply.session_id;
          writeStoredSessionId(reply.session_id);
        }

        const assistantMessage: ChatbotMessage = {
          id: nextMessageId("assistant"),
          role: "assistant",
          content: reply.reply,
          recommendations: reply.recommendations ?? [],
          degraded: Boolean(reply.meta?.degraded),
        };
        setMessages((previous) => [...previous, assistantMessage]);
      } catch (error) {
        if (controller.signal.aborted || generation !== generationRef.current) {
          return;
        }
        setErrorStatus(error instanceof ApiError ? error.statusCode : 0);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        if (generation === generationRef.current) {
          isSendingRef.current = false;
          setIsSending(false);
        }
      }
    },
    [chatLocale, nextMessageId],
  );

  const resetConversation = useCallback(() => {
    generationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    isSendingRef.current = false;
    setIsSending(false);
    setErrorStatus(null);
    setMessages([]);
    sessionIdRef.current = null;
    writeStoredSessionId(null);
  }, []);

  return { messages, isSending, errorStatus, sendMessage, resetConversation };
}
