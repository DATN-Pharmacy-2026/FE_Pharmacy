import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationEventApi } from '@services/notification/notification.api';
import {
  ActionIconButton,
  AppButton,
  AppPagination,
  AppTable,
  type AppTableColumn,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  AppPageHeader,
} from '@components/common';
import { useToast } from '@stores/toast.store';
import { getErrorMessage } from '@utils/formatters';
import { getStatusBadgeClassName, getStatusLabel } from '@utils/statusLabels';

const NotificationsPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const { push } = useToast();
  const [confirmMarkAll, setConfirmMarkAll] = useState(false);
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationEventApi.list({ page, limit: 20 });
      setRows(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setError(t('states.unavailable'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const unread = useMemo(() => rows.filter((n) => !n.readAt).length, [rows]);

  const markRead = async (id: string) => {
    try {
      await notificationEventApi.markRead(id);
      await load();
      push(t('states.success'), 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const markAll = async () => {
    try {
      await notificationEventApi.markAllRead({});
      await load();
      push(t('states.success'), 'success');
    } catch (e) {
      push(getErrorMessage(e), 'error');
    }
  };

  const cols: AppTableColumn<any>[] = [
    { header: t('admin:notifications.table.title'), cell: (n) => n.title || '-' },
    { header: t('admin:notifications.table.severity'), cell: (n) => n.severity || '-' },
    {
      header: t('labels.status'),
      cell: (n) => {
        const status = n.status || (n.readAt ? 'READ' : 'UNREAD');
        return <span className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusBadgeClassName(status)}`}>{getStatusLabel(status)}</span>;
      },
    },
    { header: t('labels.created'), cell: (n) => (n.createdAt ? new Date(n.createdAt).toLocaleString('vi-VN') : '-') },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (n) => (
        <div className="flex justify-end gap-2">
          <ActionIconButton data-testid="row-action-mark-read" label={t('actions.markRead')} icon={<CheckCircle size={16} />} variant="success" onClick={() => markRead(n.id)} />
          <ActionIconButton data-testid="row-action-view" label={t('actions.view')} icon={<Eye size={16} />} onClick={() => setDetail(n)} />
        </div>
      ),
    },
  ];

  if (loading && rows.length === 0) return <LoadingState variant="table" />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:notifications.title')} message={error} retry={load} />;

  return (
    <div data-testid="notification-page" className="space-y-4">
      <AppPageHeader
        title={t('admin:notifications.title')}
        description={t('admin:notifications.description')}
        actions={
          <div className="flex items-center gap-4">
            <span data-testid="notification-unread-count" className="text-sm font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-full border border-border">
              {getStatusLabel('UNREAD')}: {unread}
            </span>
            <AppButton data-testid="notification-mark-all-read-button" variant="outline" onClick={() => setConfirmMarkAll(true)}>
              {t('actions.markAllRead')}
            </AppButton>
          </div>
        }
      />
      {rows.length === 0 ? (
        <EmptyState title={t('states.empty')} />
      ) : (
        <div className="space-y-4">
          <div className="glass-card overflow-x-auto rounded-2xl">
            <AppTable<any> tableTestId="notification-list" columns={cols} data={rows} rowKey={(r) => r.id} rowTestId={() => 'notification-row'} />
          </div>
          {total > 0 && <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />}
        </div>
      )}
      {detail && (
        <div data-testid="notification-detail-drawer" className="rounded-xl border border-border bg-card p-4 shadow-lg text-foreground mt-4">
          <div className="flex justify-between items-center">
            <strong className="text-base font-semibold">{detail.title || '-'}</strong>
            <AppButton variant="ghost" size="sm" onClick={() => setDetail(null)}>
              {t('actions.close')}
            </AppButton>
          </div>
          <div className="mt-4 whitespace-pre-wrap text-sm text-muted-foreground border-t border-border pt-3">{detail.message || '-'}</div>
        </div>
      )}
      <ConfirmDialog
        isOpen={confirmMarkAll}
        onClose={() => setConfirmMarkAll(false)}
        onConfirm={async () => {
          await markAll();
          setConfirmMarkAll(false);
        }}
        title={t('confirm.markAllReadTitle')}
        description={t('confirm.markAllReadDescription')}
        cancelText={t('actions.cancel')}
        confirmText={t('actions.confirm')}
      />
    </div>
  );
};

export default NotificationsPage;
