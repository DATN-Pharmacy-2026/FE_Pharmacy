import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppButton, AppPageHeader, AppSelect, AppTable, type AppTableColumn } from '@components/common';
import { userApi, type AdminUser } from '@/api/user.api';
import { useAuth } from '@hooks/useAuth';
import { posSessionApi } from '@services/operation/operation.api';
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
  const { user } = useAuth();
  const { push } = useToast();
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tickets, setTickets] = useState<HandoffTicket[]>([]);
  const [selected, setSelected] = useState<HandoffTicket | null>(null);
  const [staff, setStaff] = useState<AdminUser[]>([]);
  const [openSessions, setOpenSessions] = useState<any[]>([]);
  const [assignmentByTicket, setAssignmentByTicket] = useState<Record<string, string>>({});

  const staffById = useMemo(
    () => new Map(staff.map((item) => [item.id, item])),
    [staff],
  );

  const staffOptions = useMemo(
    () =>
      staff.map((item) => ({
        value: item.id,
        label: item.fullName || item.name || item.username || item.email || item.id,
      })),
    [staff],
  );

  const openSessionByCashierId = useMemo(() => {
    const result = new Map<string, any>();
    openSessions.forEach((session) => {
      if (session.cashierUserId && !result.has(session.cashierUserId)) {
        result.set(session.cashierUserId, session);
      }
    });
    return result;
  }, [openSessions]);

  const getStaffName = useCallback(
    (id?: string | null) => {
      if (!id) return '-';
      const item = staffById.get(id);
      return item?.fullName || item?.name || item?.username || item?.email || id;
    },
    [staffById],
  );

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

  useEffect(() => {
    const loadAssignees = async () => {
      try {
        const [userList, sessions] = await Promise.all([
          userApi.list({ page: 1, limit: 100, status: 'ACTIVE' }),
          posSessionApi.list({ page: 1, limit: 100, status: 'OPEN' }),
        ]);
        setStaff(userList.items ?? []);
        setOpenSessions(sessions.items ?? []);
      } catch (error) {
        push(getErrorMessage(error), 'error');
      }
    };

    void loadAssignees();
  }, [push]);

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

  const assignTicket = useCallback(async (
    ticket: HandoffTicket,
    assignedUserId: string,
    assignmentSource: 'MANUAL' | 'ACTIVE_POS_SESSION',
  ) => {
    if (!assignedUserId) {
      push('Vui long chon nhan vien xu ly.', 'error');
      return;
    }

    try {
      const updated = await chatbotHandoffService.assign(ticket.id, {
        assignedUserId,
        assignedByUserId: user?.id,
        assignmentSource,
        responseNote:
          assignmentSource === 'ACTIVE_POS_SESSION'
            ? 'Da giao cho nhan vien dang co ca POS mo de lien he lai khach.'
            : 'Da giao ticket cho nhan vien xu ly.',
      });
      setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selected?.id === updated.id) setSelected(updated);
      setAssignmentByTicket((prev) => ({ ...prev, [ticket.id]: assignedUserId }));
      push('Da giao ticket cho nhan vien.', 'success');
    } catch (error) {
      push(getErrorMessage(error), 'error');
    }
  }, [push, selected, user?.id]);

  const columns: AppTableColumn<HandoffTicket>[] = useMemo(
    () => [
      { header: 'Ma ticket', cell: (row) => row.ticket_code },
      { header: 'Nguoi dung', cell: (row) => row.user_id ?? '-' },
      { header: 'Noi dung cau hoi', cell: (row) => row.question },
      { header: 'Ly do handoff', cell: (row) => row.handoff_reason },
      { header: 'Trang thai', cell: (row) => row.status },
      {
        header: 'Nguoi xu ly',
        cell: (row) => (
          <div className="space-y-1">
            <p>{getStaffName(row.assigned_user_id)}</p>
            {row.assignment_source === 'ACTIVE_POS_SESSION' ? (
              <span className="text-xs text-emerald-700">Dang co ca POS</span>
            ) : null}
          </div>
        ),
      },
      {
        header: 'Thoi gian tao',
        cell: (row) => new Date(row.created_at).toLocaleString('vi-VN'),
      },
      {
        id: 'actions',
        header: 'Hanh dong',
        cell: (row) => (
          <div className="flex min-w-[360px] flex-wrap justify-end gap-2">
            <div className="w-44">
              <AppSelect
                value={assignmentByTicket[row.id] || row.assigned_user_id || undefined}
                options={staffOptions}
                placeholder="Chon nhan vien"
                onValueChange={(value) =>
                  setAssignmentByTicket((prev) => ({ ...prev, [row.id]: value }))
                }
              />
            </div>
            <AppButton
              size="sm"
              variant="outline"
              onClick={() =>
                assignTicket(row, assignmentByTicket[row.id] || row.assigned_user_id || '', 'MANUAL')
              }
            >
              Giao
            </AppButton>
            {[...openSessionByCashierId.keys()].slice(0, 1).map((cashierUserId) => (
              <AppButton
                key={cashierUserId}
                size="sm"
                variant="secondary"
                onClick={() => assignTicket(row, cashierUserId, 'ACTIVE_POS_SESSION')}
              >
                Giao ca POS: {getStaffName(cashierUserId)}
              </AppButton>
            ))}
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
    [assignTicket, assignmentByTicket, getStaffName, openSessionByCashierId, staffOptions, updateStatus],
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
            <p><strong>Nhan vien xu ly:</strong> {getStaffName(selected.assigned_user_id)}</p>
            <p><strong>Nguon giao:</strong> {selected.assignment_source ?? '-'}</p>
            <p><strong>Trang thai lien he:</strong> {selected.contact_status ?? '-'}</p>
            <p><strong>Noi dung:</strong> {selected.question}</p>
            <p><strong>Ghi chu:</strong> {selected.response_note ?? '-'}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ChatbotSupportTicketsPage;

