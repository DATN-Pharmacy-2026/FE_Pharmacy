import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';

export type HandoffTicketStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';

export interface HandoffTicket {
  id: string;
  ticket_code: string;
  conversation_id: string | null;
  user_id: string | null;
  question: string;
  handoff_reason: string;
  status: HandoffTicketStatus;
  response_note: string | null;
  assigned_user_id?: string | null;
  assigned_by_user_id?: string | null;
  assignment_source?: 'MANUAL' | 'ACTIVE_POS_SESSION' | null;
  assigned_at?: string | null;
  contact_status?: string | null;
  created_at: string;
  updated_at: string;
}

export const chatbotHandoffService = {
  async list(status?: HandoffTicketStatus): Promise<HandoffTicket[]> {
    const { data } = await apiClient.get<{ items: HandoffTicket[] }>(
      API_ENDPOINTS.chatbot.handoffTickets,
      { params: status ? { status } : undefined },
    );
    const normalized = unwrapResponse<{ items: HandoffTicket[] }>(data);
    return normalized.items ?? [];
  },

  async update(
    id: string,
    payload: { status: HandoffTicketStatus; responseNote?: string },
  ): Promise<HandoffTicket> {
    const { data } = await apiClient.patch<HandoffTicket>(
      `${API_ENDPOINTS.chatbot.handoffTickets}/${id}`,
      payload,
    );
    return unwrapResponse<HandoffTicket>(data);
  },

  async assign(
    id: string,
    payload: {
      assignedUserId: string;
      assignedByUserId?: string;
      assignmentSource?: 'MANUAL' | 'ACTIVE_POS_SESSION';
      responseNote?: string;
    },
  ): Promise<HandoffTicket> {
    const { data } = await apiClient.patch<HandoffTicket>(
      `${API_ENDPOINTS.chatbot.handoffTickets}/${id}/assign`,
      payload,
    );
    return unwrapResponse<HandoffTicket>(data);
  },
};
