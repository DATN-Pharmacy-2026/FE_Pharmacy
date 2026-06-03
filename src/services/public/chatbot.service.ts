import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';

export interface ChatbotSource {
  id?: string;
  title: string;
  source: string;
  category?: string;
  score?: number;
}

export interface ChatbotAskResponse {
  answer: string;
  sources: ChatbotSource[];
  handoffRequired: boolean;
  handoffReason?: 'MEDICAL_SAFETY' | 'INSUFFICIENT_CONTEXT';
  handoffTicketId?: string;
  handoffTicketCode?: string;
  conversationId?: string;
}

export interface ChatbotAskRequest {
  userId: string;
  message: string;
  conversationId?: string;
}

export interface ChatbotHandoffResponse {
  ticketCode?: string;
}

const createGuestUserId = (): string => {
  const key = 'chatbot_guest_user_id';
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `guest-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  localStorage.setItem(key, generated);
  return generated;
};

export const chatbotService = {
  async ask(payload: ChatbotAskRequest | string, _topK?: number): Promise<ChatbotAskResponse> {
    const normalizedPayload =
      typeof payload === 'string'
        ? { userId: createGuestUserId(), message: payload }
        : payload;
    const { data } = await apiClient.post<ChatbotAskResponse>(API_ENDPOINTS.chatbot.ask, normalizedPayload);
    return unwrapResponse<ChatbotAskResponse>(data);
  },

  async handoff(question: string): Promise<ChatbotHandoffResponse> {
    const response = await this.ask({
      userId: createGuestUserId(),
      message: question,
    });
    return { ticketCode: response.handoffTicketCode };
  },
};
