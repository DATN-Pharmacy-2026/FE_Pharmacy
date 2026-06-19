import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppPageHeader,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@components/common';
import { useAuth } from '@hooks/useAuth';
import {
  chatbotHandoffService,
  type HandoffTicket,
  type SupportedHandoffTicketStatus,
} from '@services/public/chatbot-handoff.service';
import {
  notificationEventApi,
  type NotificationEvent,
} from '@services/notification/notification.api';
import { useToast } from '@stores/toast.store';
import { formatDateTime, getErrorMessage } from '@utils/formatters';
import {
  Bell,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  Phone,
  RefreshCcw,
  Ticket,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type TicketFilter = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'RESOLVED';

type TicketActionState = {
  ticket: HandoffTicket;
  status: SupportedHandoffTicketStatus;
  title: string;
  description: string;
  confirmLabel: string;
} | null;

const STATUS_META: Record<
  'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'UNKNOWN',
  { label: string; className: string }
> = {
  PENDING: {
    label: 'Cho nhan xu ly',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  IN_PROGRESS: {
    label: 'Dang xu ly',
    className: 'border-sky-200 bg-sky-50 text-sky-700',
  },
  RESOLVED: {
    label: 'Da dong',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  UNKNOWN: {
    label: 'Khong xac dinh',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
};

const FILTER_OPTIONS: Array<{ label: string; value: TicketFilter }> = [
  { label: 'Tat ca', value: 'ALL' },
  { label: 'Cho nhan', value: 'PENDING' },
  { label: 'Dang xu ly', value: 'IN_PROGRESS' },
  { label: 'Da dong', value: 'RESOLVED' },
];

const normalizeStatus = (status?: string | null): keyof typeof STATUS_META => {
  const value = typeof status === 'string' ? status.trim().toUpperCase() : '';
  if (value === 'PENDING' || value === 'OPEN' || value === 'NEW') return 'PENDING';
  if (value === 'IN_PROGRESS' || value === 'PROCESSING') return 'IN_PROGRESS';
  if (value === 'RESOLVED' || value === 'REPLIED' || value === 'CLOSED') {
    return 'RESOLVED';
  }
  return 'UNKNOWN';
};

const PosTicketsPage: React.FC = () => {
  const { user } = useAuth();
  const { push } = useToast();
  const [tickets, setTickets] = useState<HandoffTicket[]>([]);
  const [notifications, setNotifications] = useState<NotificationEvent[]>([]);
  const [filter, setFilter] = useState<TicketFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionState, setActionState] = useState<TicketActionState>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) {
      setTickets([]);
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);
      const [ticketItems, notificationResponse] = await Promise.all([
        chatbotHandoffService.list({ assignedUserId: user.id }),
        notificationEventApi.list({
          recipientUserId: user.id,
          page: 1,
          limit: 6,
          sourceService: 'chatbot-service',
          sourceModule: 'handoff',
        }),
      ]);

      setTickets(ticketItems);
      setNotifications(notificationResponse.items ?? []);
    } catch (error) {
      setTickets([]);
      setNotifications([]);
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadData();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadData]);

  const filteredTickets = useMemo(() => {
    if (filter === 'ALL') return tickets;
    return tickets.filter((ticket) => normalizeStatus(ticket.status) === filter);
  }, [filter, tickets]);

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.readAt),
    [notifications],
  );

  const updateTicketStatus = useCallback(
    async (
      ticket: HandoffTicket,
      status: SupportedHandoffTicketStatus,
      responseNote: string,
    ) => {
      const updated = await chatbotHandoffService.update(ticket.id, {
        status,
        responseNote,
      });
      setTickets((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      push(
        status === 'RESOLVED'
          ? 'Da dong ticket va luu noi dung xu ly.'
          : 'Da cap nhat ticket thanh cong.',
        'success',
      );
    },
    [push],
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      try {
        await notificationEventApi.markRead(notificationId);
        setNotifications((prev) =>
          prev.map((item) =>
            item.id === notificationId
              ? { ...item, readAt: new Date().toISOString(), status: 'READ' }
              : item,
          ),
        );
      } catch (error) {
        push(getErrorMessage(error), 'error');
      }
    },
    [push],
  );

  const openAction = useCallback(
    (
      ticket: HandoffTicket,
      status: SupportedHandoffTicketStatus,
      title: string,
      description: string,
      confirmLabel: string,
    ) => {
      setActionState({ ticket, status, title, description, confirmLabel });
      setNote(ticket.responseNote ?? '');
    },
    [],
  );

  const closeAction = useCallback(() => {
    if (submitting) return;
    setActionState(null);
    setNote('');
  }, [submitting]);

  const submitAction = useCallback(async () => {
    if (!actionState) return;
    const trimmed = note.trim();
    if (!trimmed) {
      push('Vui long nhap noi dung xu ly truoc khi luu.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await updateTicketStatus(actionState.ticket, actionState.status, trimmed);
      setActionState(null);
      setNote('');
    } catch (error) {
      push(getErrorMessage(error), 'error');
    } finally {
      setSubmitting(false);
    }
  }, [actionState, note, push, updateTicketStatus]);

  if (loading && tickets.length === 0 && notifications.length === 0) {
    return (
      <LoadingState
        message="Dang tai ticket duoc giao..."
        variant="table"
      />
    );
  }

  if (errorMessage && tickets.length === 0 && notifications.length === 0) {
    return (
      <ErrorState
        title="Khong tai duoc ticket ho tro"
        message={errorMessage}
        retry={() => void loadData()}
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="pos-ticket-page">
      <AppPageHeader
        title="Ticket ho tro duoc giao"
        description="Nhan vien POS nhan ticket tu admin, lien he lai khach hang va dong ticket sau khi xu ly xong."
        actions={
          <AppButton
            variant="outline"
            onClick={() => void loadData()}
            loading={loading}
            leftIcon={<RefreshCcw size={16} />}
          >
            Lam moi
          </AppButton>
        }
      />

      <AppCard
        title="Thong bao in-app"
        description="Thong bao giao ticket moi se hien thi tai day khi admin chon kenh In App."
      >
        {notifications.length === 0 ? (
          <EmptyState
            title="Chua co thong bao"
            description="Khi admin giao ticket cho ban, thong bao in-app se hien thi tai day."
          />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <AppBadge
                label={`Chua doc: ${unreadNotifications.length}`}
                className="border-sky-200 bg-sky-50 text-sky-700"
                variant="outline"
              />
              <AppBadge
                label={`Tong thong bao: ${notifications.length}`}
                className="border-slate-200 bg-slate-50 text-slate-700"
                variant="outline"
              />
            </div>

            {notifications.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-border/70 bg-muted/20 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-primary/10 p-2 text-primary">
                        <Bell size={16} />
                      </span>
                      <div>
                        <p className="font-semibold text-foreground">
                          {item.title || 'Thong bao moi'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(item.createdAt)}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {item.message || '-'}
                    </p>
                  </div>

                  {!item.readAt ? (
                    <AppButton
                      size="sm"
                      variant="outline"
                      onClick={() => void markNotificationRead(item.id)}
                    >
                      Danh dau da doc
                    </AppButton>
                  ) : (
                    <AppBadge
                      label="Da doc"
                      className="border-emerald-200 bg-emerald-50 text-emerald-700"
                      variant="outline"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </AppCard>

      <AppCard
        title="Danh sach ticket cua toi"
        description="Chi hien thi ticket admin da giao cho tai khoan POS hien tai."
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((option) => (
            <AppButton
              key={option.value}
              size="sm"
              variant={filter === option.value ? 'default' : 'outline'}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </AppButton>
          ))}
        </div>

        {filteredTickets.length === 0 ? (
          <EmptyState
            title="Chua co ticket duoc giao"
            description="Khi admin giao ticket ho tro cho ban, danh sach se hien thi tai day."
          />
        ) : (
          <div className="space-y-4">
            {filteredTickets.map((ticket) => {
              const statusMeta = STATUS_META[normalizeStatus(ticket.status)];

              return (
                <div
                  key={ticket.id}
                  className="rounded-2xl border border-border/70 bg-card p-4 shadow-sm"
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <AppBadge
                          label={statusMeta.label}
                          className={statusMeta.className}
                          variant="outline"
                        />
                        <AppBadge
                          label={
                            ticket.ticketCode ||
                            `TCK-${ticket.id.slice(-6).toUpperCase()}`
                          }
                          className="border-slate-200 bg-slate-50 text-slate-700"
                          variant="outline"
                        />
                      </div>

                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            Khach hang
                          </div>
                          <div className="mt-2 font-semibold text-foreground">
                            {ticket.customerName || 'Khach vang lai'}
                          </div>
                          <div className="mt-1 flex flex-col gap-1 text-sm text-muted-foreground">
                            {ticket.customerPhone ? (
                              <span className="inline-flex items-center gap-2">
                                <Phone size={14} />
                                {ticket.customerPhone}
                              </span>
                            ) : null}
                            {ticket.customerEmail ? (
                              <span>{ticket.customerEmail}</span>
                            ) : null}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            Noi dung yeu cau
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.question || '-'}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            Tra loi chatbot gan nhat
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.latestChatbotReply || '-'}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            Ly do chuyen nhan vien
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.handoffReason || '-'}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            Thoi gian tao
                          </div>
                          <div className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-foreground">
                            <Clock3 size={14} />
                            {formatDateTime(ticket.createdAt)}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            Ghi chu xu ly
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.responseNote || 'Chua co ghi chu xu ly.'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex min-w-[240px] flex-wrap gap-2 xl:justify-end">
                      {normalizeStatus(ticket.status) === 'PENDING' ? (
                        <AppButton
                          onClick={() =>
                            openAction(
                              ticket,
                              'IN_PROGRESS',
                              'Nhan xu ly ticket',
                              'Nhap ghi chu de xac nhan ban da tiep nhan ticket va se lien he lai khach hang.',
                              'Luu va nhan xu ly',
                            )
                          }
                          leftIcon={<Ticket size={16} />}
                        >
                          Nhan xu ly
                        </AppButton>
                      ) : null}

                      {normalizeStatus(ticket.status) !== 'RESOLVED' ? (
                        <AppButton
                          variant="secondary"
                          onClick={() =>
                            openAction(
                              ticket,
                              'RESOLVED',
                              'Dong ticket',
                              'Sau khi lien he va xu ly xong, vui long ghi ro noi dung da tu van hoac ket qua lam viec voi khach hang.',
                              'Luu va dong ticket',
                            )
                          }
                          leftIcon={<CheckCircle2 size={16} />}
                        >
                          Dong ticket
                        </AppButton>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AppCard>

      <Dialog
        open={Boolean(actionState)}
        onOpenChange={(open) => !open && closeAction()}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{actionState?.title}</DialogTitle>
            <DialogDescription>{actionState?.description}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label
              htmlFor="pos-ticket-note"
              className="text-sm font-medium text-foreground"
            >
              Noi dung xu ly
            </label>
            <textarea
              id="pos-ticket-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Vi du: Da goi lai khach, huong dan cach dung, nhac theo doi trieu chung va quay lai nha thuoc neu can..."
              rows={6}
              className="min-h-32 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
            <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <MessageSquareText size={14} />
              Ghi chu nay se duoc luu vao ticket de admin theo doi.
            </p>
          </div>

          <DialogFooter>
            <AppButton
              variant="outline"
              onClick={closeAction}
              disabled={submitting}
            >
              Huy
            </AppButton>
            <AppButton onClick={() => void submitAction()} loading={submitting}>
              {actionState?.confirmLabel || 'Luu'}
            </AppButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PosTicketsPage;
