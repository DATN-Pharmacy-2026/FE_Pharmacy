import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';

export interface ChatbotSource {
  title: string;
  source: string;
}

export interface ChatbotAskResponse {
  answer: string;
  sources: ChatbotSource[];
  handoffRequired: boolean;
  handoffReason?: 'MEDICAL_SAFETY' | 'INSUFFICIENT_CONTEXT';
  conversationId?: string;
}

export interface ChatbotAskRequest {
  userId: string;
  message: string;
  conversationId?: string;
}

export const chatbotService = {
  async ask(payload: ChatbotAskRequest): Promise<ChatbotAskResponse> {
    const { data } = await apiClient.post<ChatbotAskResponse>(API_ENDPOINTS.chatbot.ask, payload);
    return unwrapResponse<ChatbotAskResponse>(data);
  },
};
