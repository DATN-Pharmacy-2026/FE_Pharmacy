import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';

export interface ChatbotSource {
  id: string;
  title: string;
  category: string;
  source: string;
  snippet: string;
  score: number;
}

export interface ChatbotAskResponse {
  answer: string;
  handoffSuggested: boolean;
  sources: ChatbotSource[];
}

export const chatbotService = {
  async ask(query: string, topK = 3): Promise<ChatbotAskResponse> {
    const { data } = await apiClient.post<ChatbotAskResponse>(API_ENDPOINTS.chatbot.ask, {
      query,
      topK,
    });
    return unwrapResponse<ChatbotAskResponse>(data);
  },

  async handoff(question: string, customerName?: string, phone?: string) {
    const { data } = await apiClient.post(API_ENDPOINTS.chatbot.handoff, {
      question,
      customerName,
      phone,
    });
    return unwrapResponse<{ ticketCode?: string; message?: string }>(data);
  },
};

