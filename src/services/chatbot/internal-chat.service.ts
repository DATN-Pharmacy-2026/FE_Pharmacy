import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';

export type InternalChatMode = 'RULE_BASED' | 'RAG' | 'HYBRID';

export interface InternalChatToolResult {
  success: boolean;
  type: string;
  data?: Record<string, unknown> | null;
  dataSources?: unknown[];
  warnings?: string[];
}

export interface InternalChatResponse {
  answer: string;
  intent: string;
  mode: InternalChatMode;
  toolResults: InternalChatToolResult[];
  dataSources: unknown[];
  warnings: string[];
  requiresHuman: boolean;
  conversationId?: string;
}

export interface InternalChatRequest {
  message: string;
  conversationId?: string;
  context?: {
    branchId?: string;
    warehouseId?: string;
  };
}

export const internalChatService = {
  async sendMessage(payload: InternalChatRequest): Promise<InternalChatResponse> {
    const { data } = await apiClient.post<InternalChatResponse>(
      API_ENDPOINTS.chatbot.internalChat,
      payload,
    );

    return unwrapResponse<InternalChatResponse>(data);
  },
};
