import axiosClient from "@/api/axios-client";
import type { DataResponse } from "@/types/response/data-response.type";

import type { ChatbotReply, SendChatPayload } from "../types/chatbot.types";

/** Model calls can take a while; leave room for the backend's planner + synthesizer. */
const CHATBOT_REQUEST_TIMEOUT_MS = 60_000;

// POST /api/chatbot/chat
export async function sendChatMessage(
  payload: SendChatPayload,
  options?: { signal?: AbortSignal },
): Promise<ChatbotReply> {
  const { data } = await axiosClient.post<DataResponse<ChatbotReply>>(
    "/api/chatbot/chat",
    payload,
    {
      signal: options?.signal,
      skipAuth: true,
      skipErrorToast: true,
      timeout: CHATBOT_REQUEST_TIMEOUT_MS,
    },
  );

  return data.data;
}
