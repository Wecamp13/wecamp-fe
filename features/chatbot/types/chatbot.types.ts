export interface ChatbotClinic {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
}

export interface ChatbotService {
  id: string;
  name: string;
  description: string | null;
  symptoms: string | null;
  /** Decimal string as returned by the API (e.g. "200000.00"). */
  price: string;
  duration_minutes: number;
}

export type ChatbotRecommendationMatch = "symptom" | "general_checkup";

export interface ChatbotRecommendation {
  clinic: ChatbotClinic;
  services: ChatbotService[];
  reasons: string[];
  score: number;
  matched_on: ChatbotRecommendationMatch;
}

export interface ChatbotMeta {
  tools_used: string[];
  degraded: boolean;
}

export interface ChatbotReply {
  session_id: string;
  reply: string;
  recommendations: ChatbotRecommendation[];
  meta: ChatbotMeta;
}

export type ChatbotLocale = "vi" | "en";

export interface SendChatPayload {
  message: string;
  session_id?: string;
  locale?: ChatbotLocale;
}

export interface ChatbotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: ChatbotRecommendation[];
  degraded?: boolean;
}
