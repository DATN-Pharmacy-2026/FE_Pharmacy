import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppButton, AppPageHeader, AppSelect, AppTable, type AppTableColumn } from '@components/common';
import { chatbotHandoffService, type HandoffTicket, type HandoffTicketStatus } from '@services/public/chatbot-handoff.service';
import { useToast } from '@stores/toast.store';
import { getErrorMessage } from '@utils/formatters';

const statusOptions = [
  { label: 'Tat ca', value: 'ALL' },
  { label: 'PENDING', value: 'PENDING' },
  { label: 'IN_PROGRESS', value: 'IN_PROGRESS' },
  { label: 'RESOLVED', value: 'RESOLVED' },
];

const ChatbotSupportTicketsPage: React.FC = () => {
  const { push } = useToast();
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tickets, setTickets] = useState<HandoffTicket[]>([]);
  const [selected, setSelected] = useState<HandoffTicket | null>(null);

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      const status =
        statusFilter === 'ALL' ? undefined : (statusFilter as HandoffTicketStatus);
      const data = await chatbotHandoffService.list(status);
      setTickets(data);
    } catch (error) {
      push(getErrorMessage(error), 'error');
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [push, statusFilter]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const updateStatus = useCallback(async (ticket: HandoffTicket, status: HandoffTicketStatus) => {
    try {
      const updated = await chatbotHandoffService.update(ticket.id, { status });
      setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selected?.id === updated.id) setSelected(updated);
      push('Cap nhat trang thai thanh cong', 'success');
    } catch (error) {
      push(getErrorMessage(error), 'error');
    }
  }, [push, selected]);

  const columns: AppTableColumn<HandoffTicket>[] = useMemo(
    () => [
      { header: 'Ma ticket', cell: (row) => row.ticket_code },
      { header: 'Nguoi dung', cell: (row) => row.user_id ?? '-' },
      { header: 'Noi dung cau hoi', cell: (row) => row.question },
      { header: 'Ly do handoff', cell: (row) => row.handoff_reason },
      { header: 'Trang thai', cell: (row) => row.status },
      {
        header: 'Thoi gian tao',
        cell: (row) => new Date(row.created_at).toLocaleString('vi-VN'),
      },
      {
        id: 'actions',
        header: 'Hanh dong',
        cell: (row) => (
          <div className="flex justify-end gap-2">
            <AppButton size="sm" variant="outline" onClick={() => setSelected(row)}>
              Xem
            </AppButton>
            {row.status === 'PENDING' ? (
              <AppButton size="sm" onClick={() => updateStatus(row, 'IN_PROGRESS')}>
                Nhan xu ly
              </AppButton>
            ) : null}
            {row.status !== 'RESOLVED' ? (
              <AppButton size="sm" variant="secondary" onClick={() => updateStatus(row, 'RESOLVED')}>
                Hoan tat
              </AppButton>
            ) : null}
          </div>
        ),
      },
    ],
    [updateStatus],
  );

  return (
    <div className="space-y-4" data-testid="chatbot-ticket-page">
      <AppPageHeader
        title="Chatbot Support Tickets"
        description="Danh sach ticket duoc tao khi chatbot can chuyen duoc si/nhan vien."
      />

      <div className="max-w-xs">
        <AppSelect
          label="Loc theo trang thai"
          value={statusFilter}
          options={statusOptions}
          onValueChange={setStatusFilter}
        />
      </div>

      <AppTable<HandoffTicket>
        tableTestId="chatbot-ticket-table"
        columns={columns}
        data={tickets}
        rowKey={(row) => row.id}
        loading={loading}
        emptyTitle="Chua co ticket"
      />

      {selected ? (
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-base font-semibold">Chi tiet ticket {selected.ticket_code}</h3>
            <AppButton size="sm" variant="ghost" onClick={() => setSelected(null)}>
              Dong
            </AppButton>
          </div>
          <div className="space-y-2 text-sm">
            <p><strong>User:</strong> {selected.user_id ?? '-'}</p>
            <p><strong>Conversation:</strong> {selected.conversation_id ?? '-'}</p>
            <p><strong>Ly do:</strong> {selected.handoff_reason}</p>
            <p><strong>Trang thai:</strong> {selected.status}</p>
            <p><strong>Noi dung:</strong> {selected.question}</p>
            <p><strong>Ghi chu:</strong> {selected.response_note ?? '-'}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ChatbotSupportTicketsPage;

