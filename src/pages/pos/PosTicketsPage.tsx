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
import { useTranslation } from 'react-i18next';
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
  { labelKey: string; className: string }
> = {
  PENDING: {
    labelKey: 'tickets.myTickets.status.pending',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  IN_PROGRESS: {
    labelKey: 'tickets.myTickets.status.inProgress',
    className: 'border-sky-200 bg-sky-50 text-sky-700',
  },
  RESOLVED: {
    labelKey: 'tickets.myTickets.status.resolved',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  UNKNOWN: {
    labelKey: 'tickets.myTickets.status.unknown',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
};

const FILTER_OPTIONS: Array<{ labelKey: string; value: TicketFilter }> = [
  { labelKey: 'tickets.myTickets.filters.all', value: 'ALL' },
  { labelKey: 'tickets.myTickets.filters.pending', value: 'PENDING' },
  { labelKey: 'tickets.myTickets.filters.inProgress', value: 'IN_PROGRESS' },
  { labelKey: 'tickets.myTickets.filters.resolved', value: 'RESOLVED' },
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
  const { t } = useTranslation('pos');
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
          ? t('tickets.actionModals.successClose')
          : t('tickets.actionModals.successReceive'),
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
      push(t('tickets.actionModals.validationEmptyNote'), 'error');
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
        message={t('tickets.actionModals.loading')}
        variant="table"
      />
    );
  }

  if (errorMessage && tickets.length === 0 && notifications.length === 0) {
    return (
      <ErrorState
        title={t('tickets.actionModals.errorLoading')}
        message={errorMessage}
        retry={() => void loadData()}
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="pos-ticket-page">
      <AppPageHeader
        title={t('tickets.title')}
        description={t('tickets.description')}
        actions={
          <AppButton
            variant="outline"
            onClick={() => void loadData()}
            loading={loading}
            leftIcon={<RefreshCcw size={16} />}
          >
            {t('tickets.refresh')}
          </AppButton>
        }
      />

      <AppCard
        title={t('tickets.inAppNotifications.title')}
        description={t('tickets.inAppNotifications.description')}
      >
        {notifications.length === 0 ? (
          <EmptyState
            title={t('tickets.inAppNotifications.emptyTitle')}
            description={t('tickets.inAppNotifications.emptyDescription')}
          />
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <AppBadge
                label={t('tickets.inAppNotifications.unread', { count: unreadNotifications.length })}
                className="border-sky-200 bg-sky-50 text-sky-700"
                variant="outline"
              />
              <AppBadge
                label={t('tickets.inAppNotifications.total', { count: notifications.length })}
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
                          {item.title || t('tickets.inAppNotifications.newNotification')}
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
                      {t('tickets.inAppNotifications.markAsRead')}
                    </AppButton>
                  ) : (
                    <AppBadge
                      label={t('tickets.inAppNotifications.read')}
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
        title={t('tickets.myTickets.title')}
        description={t('tickets.myTickets.description')}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((option) => (
            <AppButton
              key={option.value}
              size="sm"
              variant={filter === option.value ? 'default' : 'outline'}
              onClick={() => setFilter(option.value)}
            >
              {t(option.labelKey)}
            </AppButton>
          ))}
        </div>

        {filteredTickets.length === 0 ? (
          <EmptyState
            title={t('tickets.myTickets.emptyTitle')}
            description={t('tickets.myTickets.emptyDescription')}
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
                          label={t(statusMeta.labelKey)}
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
                            {t('tickets.myTickets.fields.customer')}
                          </div>
                          <div className="mt-2 font-semibold text-foreground">
                            {ticket.customerName || t('tickets.myTickets.fields.guest')}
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
                            {t('tickets.myTickets.fields.question')}
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.question || t('tickets.myTickets.fields.noQuestion')}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            {t('tickets.myTickets.fields.chatbotReply')}
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.latestChatbotReply || t('tickets.myTickets.fields.noChatbotReply')}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            {t('tickets.myTickets.fields.handoffReason')}
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.handoffReason || t('tickets.myTickets.fields.noHandoffReason')}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            {t('tickets.myTickets.fields.createdAt')}
                          </div>
                          <div className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-foreground">
                            <Clock3 size={14} />
                            {formatDateTime(ticket.createdAt)}
                          </div>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                          <div className="text-xs uppercase tracking-wide text-muted-foreground">
                            {t('tickets.myTickets.fields.responseNote')}
                          </div>
                          <div className="mt-2 text-sm text-foreground">
                            {ticket.responseNote || t('tickets.myTickets.fields.noResponseNote')}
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
                              t('tickets.actionModals.receive.title'),
                              t('tickets.actionModals.receive.description'),
                              t('tickets.actionModals.receive.confirm'),
                            )
                          }
                          leftIcon={<Ticket size={16} />}
                        >
                          {t('tickets.myTickets.actions.receive')}
                        </AppButton>
                      ) : null}

                      {normalizeStatus(ticket.status) !== 'RESOLVED' ? (
                        <AppButton
                          variant="secondary"
                          onClick={() =>
                            openAction(
                              ticket,
                              'RESOLVED',
                              t('tickets.actionModals.close.title'),
                              t('tickets.actionModals.close.description'),
                              t('tickets.actionModals.close.confirm'),
                            )
                          }
                          leftIcon={<CheckCircle2 size={16} />}
                        >
                          {t('tickets.myTickets.actions.close')}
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
              {t('tickets.actionModals.noteLabel')}
            </label>
            <textarea
              id="pos-ticket-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('tickets.actionModals.notePlaceholder')}
              rows={6}
              className="min-h-32 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
            <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <MessageSquareText size={14} />
              {t('tickets.actionModals.noteHint')}
            </p>
          </div>

          <DialogFooter>
            <AppButton
              variant="outline"
              onClick={closeAction}
              disabled={submitting}
            >
              {t('tickets.actionModals.cancel')}
            </AppButton>
            <AppButton onClick={() => void submitAction()} loading={submitting}>
              {actionState?.confirmLabel || t('tickets.actionModals.save')}
            </AppButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PosTicketsPage;
