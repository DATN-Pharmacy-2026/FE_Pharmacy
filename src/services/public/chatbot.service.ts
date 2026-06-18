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

export type ChatbotMode = 'RAG' | 'HYBRID';

export interface ChatbotAskResponse {
  answer: string;
  mode: ChatbotMode;
  intent: string;
  warnings: string[];
  suggestedActions: string[];
  handoffRequired: boolean;
  conversationId?: string;
  metadata?: {
    answerContext?: {
      intent: string;
      facts: Record<string, unknown>;
      rules: string[];
    };
    facts?: Record<string, unknown>;
    resolvedEntities?: Record<string, unknown>;
  };
}

export interface ChatbotAskRequest {
  message: string;
  conversationId?: string;
  context?: {
    productId?: string;
    branchId?: string;
  };
}

export interface ChatbotHandoffResponse {
  handoffRequired?: boolean;
}

export interface ChatbotConversationMessage {
  role: string;
  content: string;
}

export interface CreatePublicHandoffRequest {
  source?: 'PUBLIC_CHATBOT';
  reason: 'MEDICAL_SAFETY' | 'CHATBOT_UNSURE' | 'PRODUCT_ADVICE';
  message: string;
  conversationId?: string;
  conversation?: ChatbotConversationMessage[];
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  userId?: string;
  branchId?: string;
  latestChatbotReply?: string;
}

export interface CreatePublicHandoffResponse {
  ticketId: string;
  ticketCode?: string;
  status: string;
  message: string;
}

const getPublicBranchId = (): string | undefined => {
  const branchId =
    localStorage.getItem('pharmacy_public_pickup_branch_id') ||
    localStorage.getItem('pharmacy_public_branch_id') ||
    undefined;
  return branchId || undefined;
};

export const chatbotService = {
  async ask(payload: ChatbotAskRequest | string, _topK?: number): Promise<ChatbotAskResponse> {
    const normalizedPayload =
      typeof payload === 'string'
        ? {
            message: payload,
            context: { branchId: getPublicBranchId() },
          }
        : {
            ...payload,
            context: {
              branchId: payload.context?.branchId ?? getPublicBranchId(),
              productId: payload.context?.productId,
            },
          };
    const { data } = await apiClient.post<ChatbotAskResponse>(API_ENDPOINTS.chatbot.ask, normalizedPayload);
    return unwrapResponse<ChatbotAskResponse>(data);
  },

  async handoff(question: string): Promise<ChatbotHandoffResponse> {
    const response = await this.ask({
      message: question,
    });
    return { handoffRequired: response.handoffRequired };
  },

  async createHandoffTicket(
    payload: CreatePublicHandoffRequest,
  ): Promise<CreatePublicHandoffResponse> {
    const normalizedPayload = {
      source: payload.source ?? 'PUBLIC_CHATBOT',
      ...payload,
      context: undefined,
    };
    const { data } = await apiClient.post<CreatePublicHandoffResponse>(
      API_ENDPOINTS.chatbot.handoff,
      normalizedPayload,
    );
    return unwrapResponse<CreatePublicHandoffResponse>(data);
  },
};
