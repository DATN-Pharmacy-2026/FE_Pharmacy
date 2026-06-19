import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppBadge,
  AppButton,
  AppPageHeader,
  AppSelect,
  AppTable,
  EmptyState,
  ErrorState,
  LoadingState,
  type AppTableColumn,
} from '@components/common';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { userApi, type AdminUser } from '@/api/user.api';
import { useAuth } from '@hooks/useAuth';
import { posSessionApi } from '@services/operation/operation.api';
import {
  chatbotHandoffService,
  type HandoffTicket,
  type HandoffTicketPriority,
  type HandoffTicketStatus,
  type SupportedHandoffTicketStatus,
} from '@services/public/chatbot-handoff.service';
import { useToast } from '@stores/toast.store';
import { formatDateTime, getErrorMessage } from '@utils/formatters';

type TicketStatusFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'REPLIED' | 'CLOSED' | 'CANCELLED';
type TicketDisplayStatus = Exclude<TicketStatusFilter, 'ALL'> | 'UNKNOWN';

const STATUS_OPTIONS = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Chờ xử lý', value: 'PENDING' },
  { label: 'Đang xử lý', value: 'IN_PROGRESS' },
  { label: 'Đã phản hồi', value: 'REPLIED' },
  { label: 'Đã đóng', value: 'CLOSED' },
  { label: 'Đã hủy', value: 'CANCELLED' },
] as const;

const STATUS_META: Record<
  TicketDisplayStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Chờ xử lý',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  IN_PROGRESS: {
    label: 'Đang xử lý',
    className: 'border-sky-200 bg-sky-50 text-sky-700',
  },
  REPLIED: {
    label: 'Đã phản hồi',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  CLOSED: {
    label: 'Đã đóng',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
  CANCELLED: {
    label: 'Đã hủy',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
  },
  UNKNOWN: {
    label: 'Chưa xác định',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
};

const PRIORITY_META: Record<
  string,
  { label: string; className: string }
> = {
  LOW: {
    label: 'Thấp',
    className: 'border-slate-200 bg-slate-50 text-slate-700',
  },
  MEDIUM: {
    label: 'Trung bình',
    className: 'border-sky-200 bg-sky-50 text-sky-700',
  },
  HIGH: {
    label: 'Cao',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  URGENT: {
    label: 'Khẩn cấp',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
  },
};

const normalizeStatus = (status: HandoffTicketStatus | string | null | undefined): TicketDisplayStatus => {
  const value = typeof status === 'string' ? status.trim().toUpperCase() : '';
  if (value === 'PENDING' || value === 'OPEN' || value === 'NEW') return 'PENDING';
  if (value === 'IN_PROGRESS' || value === 'PROCESSING') return 'IN_PROGRESS';
  if (value === 'REPLIED' || value === 'RESPONDED') return 'REPLIED';
  if (value === 'CLOSED' || value === 'RESOLVED') return 'CLOSED';
  if (value === 'CANCELLED' || value === 'CANCELED') return 'CANCELLED';
  return 'UNKNOWN';
};

const formatTicketCode = (ticket: HandoffTicket): string => {
  if (ticket.ticketCode) return ticket.ticketCode;
  const compactId = ticket.id.replace(/-/g, '').slice(-6).toUpperCase();
  return compactId ? `TCK-${compactId}` : 'TCK-UNKNOWN';
};

const getCustomerLabel = (ticket: HandoffTicket): string => {
  if (ticket.customerName) return ticket.customerName;
  return 'Khách vãng lai';
};

const getPriorityMeta = (priority: HandoffTicketPriority | null) => {
  if (!priority) {
    return {
      label: 'Chưa có',
      className: 'border-slate-200 bg-slate-50 text-slate-500',
    };
  }

  return PRIORITY_META[String(priority).toUpperCase()] ?? {
    label: 'Chưa có',
    className: 'border-slate-200 bg-slate-50 text-slate-500',
  };
};

const TicketSummary: React.FC<{ text: string }> = ({ text }) => (
  <p
    className="max-w-md text-sm text-foreground"
    style={{
      display: '-webkit-box',
      WebkitBoxOrient: 'vertical',
      WebkitLineClamp: 2,
      overflow: 'hidden',
    }}
    title={text}
  >
    {text || '-'}
  </p>
);

const TicketDetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="grid gap-1 rounded-lg border border-border/60 bg-muted/20 px-3 py-2 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-start">
    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</span>
    <div className="text-sm text-foreground">{value}</div>
  </div>
);

type TicketStatusActionState = {
  ticket: HandoffTicket;
  status: SupportedHandoffTicketStatus;
  title: string;
  description: string;
  confirmLabel: string;
} | null;

const ChatbotSupportTicketsPage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('ALL');
  const [tickets, setTickets] = useState<HandoffTicket[]>([]);
  const [selected, setSelected] = useState<HandoffTicket | null>(null);
  const [staff, setStaff] = useState<AdminUser[]>([]);
  const [openSessions, setOpenSessions] = useState<any[]>([]);
  const [assignmentByTicket, setAssignmentByTicket] = useState<Record<string, string>>({});
  const [statusAction, setStatusAction] = useState<TicketStatusActionState>(null);
  const [statusNote, setStatusNote] = useState('');
  const [submittingStatus, setSubmittingStatus] = useState(false);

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
      if (!id) return 'Chưa phân công';
      const item = staffById.get(id);
      return item?.fullName || item?.name || item?.username || item?.email || id;
    },
    [staffById],
  );

  const getAssigneeLabel = useCallback(
    (ticket: HandoffTicket) => ticket.assigneeName || getStaffName(ticket.assigneeId),
    [getStaffName],
  );

  const loadTickets = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const data = await chatbotHandoffService.list();
      setTickets(data);
    } catch (error) {
      const message = getErrorMessage(error);
      setErrorMessage(message);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, []);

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

  const updateStatus = useCallback(async (
    ticket: HandoffTicket,
    status: SupportedHandoffTicketStatus,
    responseNote: string,
  ) => {
    try {
      const updated = await chatbotHandoffService.update(ticket.id, { status, responseNote });
      setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selected?.id === updated.id) setSelected(updated);
      push('Cập nhật trạng thái ticket thành công.', 'success');
    } catch (error) {
      push(getErrorMessage(error), 'error');
    }
  }, [push, selected]);

  const openStatusAction = useCallback((
    ticket: HandoffTicket,
    status: SupportedHandoffTicketStatus,
    title: string,
    description: string,
    confirmLabel: string,
  ) => {
    setStatusAction({ ticket, status, title, description, confirmLabel });
    setStatusNote(ticket.responseNote ?? '');
  }, []);

  const closeStatusAction = useCallback(() => {
    if (submittingStatus) return;
    setStatusAction(null);
    setStatusNote('');
  }, [submittingStatus]);

  const submitStatusAction = useCallback(async () => {
    if (!statusAction) return;

    const note = statusNote.trim();
    if (!note) {
      push('Vui lòng nhập ghi chú tóm tắt cách xử lý ticket.', 'error');
      return;
    }

    try {
      setSubmittingStatus(true);
      await updateStatus(statusAction.ticket, statusAction.status, note);
      setStatusAction(null);
      setStatusNote('');
    } finally {
      setSubmittingStatus(false);
    }
  }, [push, statusAction, statusNote, updateStatus]);

  const assignTicket = useCallback(async (
    ticket: HandoffTicket,
    assignedUserId: string,
    assignmentSource: 'MANUAL' | 'ACTIVE_POS_SESSION',
  ) => {
    if (!assignedUserId) {
      push('Vui lòng chọn nhân viên xử lý.', 'error');
      return;
    }

    try {
      const updated = await chatbotHandoffService.assign(ticket.id, {
        assignedUserId,
        assignedByUserId: user?.id,
        assignmentSource,
        responseNote:
          assignmentSource === 'ACTIVE_POS_SESSION'
            ? 'Đã giao cho nhân viên đang có ca POS mở để liên hệ lại khách.'
            : 'Đã giao ticket cho nhân viên xử lý.',
      });
      setTickets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (selected?.id === updated.id) setSelected(updated);
      setAssignmentByTicket((prev) => ({ ...prev, [ticket.id]: assignedUserId }));
      push('Đã giao ticket cho nhân viên.', 'success');
    } catch (error) {
      push(getErrorMessage(error), 'error');
    }
  }, [push, selected, user?.id]);

  const filteredTickets = useMemo(() => {
    if (statusFilter === 'ALL') return tickets;
    return tickets.filter((ticket) => normalizeStatus(ticket.status) === statusFilter);
  }, [statusFilter, tickets]);

  const columns: AppTableColumn<HandoffTicket>[] = useMemo(
    () => [
      {
        header: 'Mã ticket',
        cell: (row) => <span className="font-medium text-foreground">{formatTicketCode(row)}</span>,
      },
      {
        header: 'Khách hàng',
        cell: (row) => getCustomerLabel(row),
      },
      {
        header: 'Nội dung yêu cầu',
        cell: (row) => <TicketSummary text={row.question} />,
      },
      {
        header: 'Trạng thái',
        cell: (row) => {
          const meta = STATUS_META[normalizeStatus(row.status)];
          return <AppBadge label={meta.label} className={meta.className} variant="outline" />;
        },
      },
      {
        header: 'Mức độ ưu tiên',
        cell: (row) => {
          const meta = getPriorityMeta(row.priority);
          return <AppBadge label={meta.label} className={meta.className} variant="outline" />;
        },
      },
      {
        header: 'Người xử lý',
        cell: (row) => (
          <div className="space-y-1">
            <p>{getAssigneeLabel(row)}</p>
            {row.assignmentSource === 'ACTIVE_POS_SESSION' ? (
              <span className="text-xs text-emerald-700">Đang có ca POS</span>
            ) : null}
          </div>
        ),
      },
      {
        header: 'Ngày tạo',
        cell: (row) => formatDateTime(row.createdAt),
      },
      {
        id: 'actions',
        header: 'Tác vụ',
        cellClassName: 'align-top',
        cell: (row) => (
          <div className="flex min-w-[360px] flex-wrap justify-end gap-2">
            <AppButton size="sm" variant="outline" onClick={() => setSelected(row)}>
              Xem
            </AppButton>
            <div className="w-44">
              <AppSelect
                value={assignmentByTicket[row.id] || row.assigneeId || undefined}
                options={staffOptions}
                placeholder="Chọn nhân viên"
                onValueChange={(value) =>
                  setAssignmentByTicket((prev) => ({ ...prev, [row.id]: value }))
                }
              />
            </div>
            <AppButton
              size="sm"
              variant="outline"
              onClick={() =>
                assignTicket(row, assignmentByTicket[row.id] || row.assigneeId || '', 'MANUAL')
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
            {normalizeStatus(row.status) === 'PENDING' ? (
              <AppButton
                size="sm"
                onClick={() => openStatusAction(
                  row,
                  'IN_PROGRESS',
                  'Nhận xử lý ticket',
                  'Ghi lại ngắn gọn cách bạn đã tiếp nhận hoặc sẽ xử lý yêu cầu này.',
                  'Lưu và nhận xử lý',
                )}
              >
                Nhận xử lý
              </AppButton>
            ) : null}
            {normalizeStatus(row.status) !== 'CLOSED' ? (
              <AppButton
                size="sm"
                variant="secondary"
                onClick={() => openStatusAction(
                  row,
                  'RESOLVED',
                  'Đóng ticket',
                  'Trước khi đóng, hãy tóm tắt bạn đã trả lời hoặc hướng dẫn khách hàng như thế nào.',
                  'Lưu và đóng ticket',
                )}
              >
                Đóng ticket
              </AppButton>
            ) : null}
          </div>
        ),
      },
    ],
    [assignTicket, assignmentByTicket, getAssigneeLabel, getStaffName, openSessionByCashierId, openStatusAction, staffOptions],
  );

  return (
    <div className="space-y-4" data-testid="chatbot-ticket-page">
      <AppPageHeader
        title="Ticket hỗ trợ từ Chatbot"
        description="Danh sách yêu cầu hỗ trợ được tạo khi chatbot cần chuyển cho dược sĩ hoặc nhân viên xử lý."
      />

      <div className="max-w-xs">
        <AppSelect
          label="Trạng thái"
          value={statusFilter}
          options={[...STATUS_OPTIONS]}
          onValueChange={(value) => setStatusFilter(value as TicketStatusFilter)}
        />
      </div>

      {loading ? (
        <LoadingState message="Đang tải danh sách ticket..." variant="table" />
      ) : errorMessage ? (
        <ErrorState
          title="Không tải được danh sách ticket. Vui lòng thử lại."
          message={errorMessage}
          retry={() => void loadTickets()}
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="Chưa có ticket hỗ trợ"
          description="Hiện chưa có yêu cầu nào được chuyển từ chatbot. Khi chatbot không đủ dữ liệu để trả lời hoặc người dùng cần gặp nhân viên, ticket sẽ xuất hiện tại đây."
        />
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          title="Không tìm thấy ticket phù hợp"
          description="Không có ticket nào phù hợp với bộ lọc hiện tại."
        />
      ) : (
        <AppTable<HandoffTicket>
          tableTestId="chatbot-ticket-table"
          columns={columns}
          data={filteredTickets}
          rowKey={(row) => row.id}
        />
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Chi tiết ticket {selected ? formatTicketCode(selected) : ''}</DialogTitle>
            <DialogDescription>
              Thông tin chi tiết của yêu cầu hỗ trợ được chuyển từ chatbot.
            </DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="space-y-3">
              <TicketDetailRow label="Mã ticket" value={formatTicketCode(selected)} />
              <TicketDetailRow label="Khách hàng" value={getCustomerLabel(selected)} />
              <TicketDetailRow label="Nội dung người dùng hỏi" value={selected.question || '-'} />
              <TicketDetailRow label="Câu trả lời chatbot gần nhất" value={selected.latestChatbotReply || '-'} />
              <TicketDetailRow label="Lý do chuyển nhân viên" value={selected.handoffReason || '-'} />
              <TicketDetailRow
                label="Trạng thái"
                value={(
                  <AppBadge
                    label={STATUS_META[normalizeStatus(selected.status)].label}
                    className={STATUS_META[normalizeStatus(selected.status)].className}
                    variant="outline"
                  />
                )}
              />
              <TicketDetailRow
                label="Mức độ ưu tiên"
                value={(
                  <AppBadge
                    label={getPriorityMeta(selected.priority).label}
                    className={getPriorityMeta(selected.priority).className}
                    variant="outline"
                  />
                )}
              />
              <TicketDetailRow label="Người xử lý" value={getAssigneeLabel(selected)} />
              <TicketDetailRow label="Ngày tạo" value={formatDateTime(selected.createdAt)} />
              <TicketDetailRow label="Ghi chú xử lý" value={selected.responseNote || '-'} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(statusAction)} onOpenChange={(open) => !open && closeStatusAction()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{statusAction?.title}</DialogTitle>
            <DialogDescription>{statusAction?.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label htmlFor="ticket-status-note" className="text-sm font-medium text-foreground">
              Ghi chú xử lý
            </label>
            <textarea
              id="ticket-status-note"
              value={statusNote}
              onChange={(event) => setStatusNote(event.target.value)}
              placeholder="Ví dụ: Đã gọi lại khách, hướng dẫn ngừng thuốc nghi ngờ, khuyến nghị đi cơ sở y tế ngay vì có dấu hiệu nguy hiểm..."
              rows={6}
              className="min-h-32 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
            <p className="text-xs text-muted-foreground">
              Ghi ngắn gọn bạn đã liên hệ, tư vấn hoặc hướng dẫn khách như thế nào. Trường này là bắt buộc.
            </p>
          </div>

          <DialogFooter>
            <AppButton variant="outline" onClick={closeStatusAction} disabled={submittingStatus}>
              Hủy
            </AppButton>
            <AppButton onClick={() => void submitStatusAction()} loading={submittingStatus}>
              {statusAction?.confirmLabel ?? 'Lưu'}
            </AppButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ChatbotSupportTicketsPage;
