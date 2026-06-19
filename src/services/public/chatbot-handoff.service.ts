import apiClient from '@services/api/api-client';
import { API_ENDPOINTS } from '@services/api/api-endpoints';
import { unwrapResponse } from '@services/api/response-normalizer';

export type HandoffTicketStatus =
  | 'PENDING'
  | 'OPEN'
  | 'NEW'
  | 'IN_PROGRESS'
  | 'PROCESSING'
  | 'REPLIED'
  | 'RESPONDED'
  | 'CLOSED'
  | 'RESOLVED'
  | 'CANCELLED'
  | 'CANCELED';

export type SupportedHandoffTicketStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';
export type HandoffTicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | string;

interface RawHandoffTicket {
  [key: string]: unknown;
}

const normalizeEnum = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.toUpperCase() : null;
};

const readString = (source: RawHandoffTicket, keys: string[]): string | null => {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed) return trimmed;
    }
  }
  return null;
};

const readNullableString = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed || null;
};

const normalizeTicket = (ticket: RawHandoffTicket): HandoffTicket => {
  const id = readString(ticket, ['id']) ?? '';
  const ticketCode = readString(ticket, ['ticketCode', 'ticket_code']);
  const customerName = readString(ticket, [
    'customerName',
    'customer_name',
    'customerFullName',
    'customer_full_name',
    'userName',
    'user_name',
    'fullName',
    'full_name',
    'guestName',
    'guest_name',
  ]);
  const assigneeName = readString(ticket, [
    'assigneeName',
    'assignee_name',
    'staffName',
    'staff_name',
    'assignedUserName',
    'assigned_user_name',
  ]);
  const priority = normalizeEnum(
    readString(ticket, ['priority', 'priorityLevel', 'priority_level']),
  );
  const status = normalizeEnum(readString(ticket, ['status'])) ?? 'PENDING';

  return {
    id,
    ticketCode,
    conversationId: readNullableString(ticket.conversationId ?? ticket.conversation_id),
    userId: readNullableString(ticket.userId ?? ticket.user_id),
    customerName,
    customerPhone: readNullableString(ticket.customerPhone ?? ticket.customer_phone),
    customerEmail: readNullableString(ticket.customerEmail ?? ticket.customer_email),
    branchId: readNullableString(ticket.branchId ?? ticket.branch_id),
    question: readString(ticket, ['question', 'message', 'content']) ?? '',
    latestChatbotReply: readString(ticket, [
      'latestChatbotReply',
      'latest_chatbot_reply',
      'chatbotAnswer',
      'chatbot_answer',
      'lastAssistantAnswer',
      'last_assistant_answer',
    ]),
    handoffReason: readString(ticket, ['handoffReason', 'handoff_reason', 'transferReason', 'transfer_reason']),
    status: status as HandoffTicketStatus,
    priority,
    responseNote: readNullableString(ticket.responseNote ?? ticket.response_note),
    assigneeId: readNullableString(ticket.assigneeId ?? ticket.assignedUserId ?? ticket.assigned_user_id),
    assigneeName,
    assignedByUserId: readNullableString(ticket.assignedByUserId ?? ticket.assigned_by_user_id),
    assignmentSource: readNullableString(ticket.assignmentSource ?? ticket.assignment_source) as
      | 'MANUAL'
      | 'ACTIVE_POS_SESSION'
      | null,
    assignedAt: readNullableString(ticket.assignedAt ?? ticket.assigned_at),
    contactStatus: readNullableString(ticket.contactStatus ?? ticket.contact_status),
    createdAt: readString(ticket, ['createdAt', 'created_at']) ?? '',
    updatedAt: readString(ticket, ['updatedAt', 'updated_at']) ?? '',
  };
};

export interface HandoffTicket {
  id: string;
  ticketCode: string | null;
  conversationId: string | null;
  userId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  branchId: string | null;
  question: string;
  latestChatbotReply: string | null;
  handoffReason: string | null;
  status: HandoffTicketStatus;
  priority: HandoffTicketPriority | null;
  responseNote: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
  assignedByUserId: string | null;
  assignmentSource: 'MANUAL' | 'ACTIVE_POS_SESSION' | null;
  assignedAt: string | null;
  contactStatus: string | null;
  createdAt: string;
  updatedAt: string;
}

export const chatbotHandoffService = {
  async list(params?: {
    status?: SupportedHandoffTicketStatus;
    assignedUserId?: string;
  }): Promise<HandoffTicket[]> {
    const { data } = await apiClient.get<{ items: RawHandoffTicket[] }>(
      API_ENDPOINTS.chatbot.handoffTickets,
      {
        params: {
          ...(params?.status ? { status: params.status } : {}),
          ...(params?.assignedUserId
            ? { assignedUserId: params.assignedUserId }
            : {}),
        },
      },
    );
    const normalized = unwrapResponse<{ items: RawHandoffTicket[] }>(data);
    return (normalized.items ?? []).map(normalizeTicket);
  },

  async getById(id: string): Promise<HandoffTicket> {
    const { data } = await apiClient.get<RawHandoffTicket>(
      `${API_ENDPOINTS.chatbot.handoffTickets}/${id}`,
    );
    return normalizeTicket(unwrapResponse<RawHandoffTicket>(data));
  },

  async update(
    id: string,
    payload: { status: SupportedHandoffTicketStatus; responseNote?: string },
  ): Promise<HandoffTicket> {
    const { data } = await apiClient.patch<RawHandoffTicket>(
      `${API_ENDPOINTS.chatbot.handoffTickets}/${id}`,
      payload,
    );
    return normalizeTicket(unwrapResponse<RawHandoffTicket>(data));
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
    const { data } = await apiClient.patch<RawHandoffTicket>(
      `${API_ENDPOINTS.chatbot.handoffTickets}/${id}/assign`,
      payload,
    );
    return normalizeTicket(unwrapResponse<RawHandoffTicket>(data));
  },
};
