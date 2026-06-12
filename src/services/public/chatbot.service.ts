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

export interface ChatbotProductAvailabilityBranch {
  id: string;
  name: string;
  code?: string;
  availableQty: number;
}

export interface ChatbotProduct {
  id: string;
  name: string;
  slug?: string;
  price: number;
  category?: string;
  activeIngredient?: string;
  description?: string;
  usage?: string;
  imageUrl?: string;
  requiresPrescription: boolean;
  isAvailable: boolean;
  availableBranches: ChatbotProductAvailabilityBranch[];
}

export interface ChatbotAskResponse {
  answer: string;
  sources: ChatbotSource[];
  products?: ChatbotProduct[];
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
  branchId?: string;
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
        ? { userId: createGuestUserId(), message: payload, branchId: getPublicBranchId() }
        : { ...payload, branchId: payload.branchId ?? getPublicBranchId() };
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
