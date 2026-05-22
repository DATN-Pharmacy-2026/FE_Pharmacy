import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle, Eye } from 'lucide-react';
import { notificationEventApi } from '@services/notification/notification.api';
import { ActionIconButton, AppFilterPanel, AppInput, AppPagination, AppSelect, AppTable, type AppTableColumn, ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';

const SENSITIVE_KEYS = ['password', 'token', 'secret', 'authorization', 'cookie'];
const safeJson = (value: unknown) => {
  try {
    const obj = typeof value === 'string' ? JSON.parse(value) : value;
    if (!obj || typeof obj !== 'object') return JSON.stringify(obj ?? null, null, 2);
    const masked = JSON.parse(JSON.stringify(obj), (k, v) => (SENSITIVE_KEYS.some((s) => k.toLowerCase().includes(s)) ? '***' : v));
    return JSON.stringify(masked, null, 2);
  } catch {
    return String(value ?? '');
  }
};

const NotificationsPage: React.FC = () => {
  const { selectedBranchId, selectedWarehouseId } = useBranchContext();
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [confirmMarkAll, setConfirmMarkAll] = useState(false);
  const [type, setType] = useState('__ALL__');
  const [severity, setSeverity] = useState('__ALL__');

  const load = async () => {
    try {
      setLoading(true);
      const [res, unread] = await Promise.all([
        notificationEventApi.list({ page, limit: 20, type: type === '__ALL__' ? undefined : type, severity: severity === '__ALL__' ? undefined : severity }),
        notificationEventApi.unreadCount({ branchId: selectedBranchId || undefined, warehouseId: selectedWarehouseId || undefined }),
      ]);
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setUnreadCount(Number(unread?.unread ?? unread?.count ?? 0));
      setError(null);
    } catch {
      setRows([]);
      setError('Không t?i du?c thông báo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page, type, severity, selectedBranchId, selectedWarehouseId]);

  const markRead = async (id: string) => { await notificationEventApi.markRead(id); await load(); };
  const markAll = async () => {
    await notificationEventApi.markAllRead({ branchId: selectedBranchId || undefined, warehouseId: selectedWarehouseId || undefined });
    await load();
  };

  const cols: AppTableColumn<any>[] = [
    { header: 'Tiêu d?', cell: (n) => <span data-testid='notification-item'>{n.title || '-'}</span> },
    { header: 'Kênh', cell: (n) => n.channel || '-' },
    { header: 'M?c d?', cell: (n) => n.severity || '-' },
    { header: 'Tr?ng thái', cell: (n) => n.readAt ? 'Ðã d?c' : 'Chua d?c' },
    {
      id: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      cell: (n) => (
        <div className='flex justify-end gap-2'>
          <ActionIconButton data-testid='notification-mark-read-button' label='Ðánh d?u dã d?c' icon={<CheckCircle size={16} />} onClick={() => void markRead(n.id)} />
          <ActionIconButton label='Xem' icon={<Eye size={16} />} onClick={() => setDetail(n)} />
        </div>
      ),
    },
  ];

  const typeOptions = useMemo(() => [{ label: 'T?t c? lo?i', value: '__ALL__' }, { label: 'SYSTEM', value: 'SYSTEM' }, { label: 'INVENTORY_LOW_STOCK', value: 'INVENTORY_LOW_STOCK' }], []);
  const severityOptions = useMemo(() => [{ label: 'T?t c? m?c d?', value: '__ALL__' }, { label: 'INFO', value: 'INFO' }, { label: 'WARNING', value: 'WARNING' }, { label: 'CRITICAL', value: 'CRITICAL' }], []);

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title='Thông báo' message={error} retry={load} />;

  return (
    <div data-testid='admin-notifications-page' className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h1 className='text-2xl font-bold'>Thông báo</h1>
        <div className='flex gap-2'>
          <span data-testid='notification-unread-count'>Chua d?c: {unreadCount}</span>
          <button data-testid='notification-mark-all-read-button' className='rounded border px-3 py-1' onClick={() => setConfirmMarkAll(true)}>Ðánh d?u t?t c? dã d?c</button>
        </div>
      </div>
      <div data-testid='notification-filter-panel'>
        <AppFilterPanel>
          <AppSelect options={typeOptions} value={type} onValueChange={setType} />
          <AppSelect options={severityOptions} value={severity} onValueChange={setSeverity} />
        </AppFilterPanel>
      </div>
      {rows.length === 0 ? <EmptyState title='Không có d? li?u' /> : (
        <>
          <AppTable<any> tableTestId='notification-list' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} totalPages={totalPages} totalItems={total} pageSize={20} onPageChange={setPage} />
        </>
      )}
      {detail && <div data-testid='notification-detail' className='rounded border p-3'><pre className='text-xs whitespace-pre-wrap'>{safeJson(detail.payload || detail)}</pre></div>}
      <div data-testid='notification-websocket-status' className='text-xs text-slate-500'>WebSocket: API polling</div>
      <ConfirmDialog isOpen={confirmMarkAll} onClose={() => setConfirmMarkAll(false)} onConfirm={async () => { await markAll(); setConfirmMarkAll(false); }} title='Ðánh d?u t?t c? dã d?c' description='Áp d?ng theo ph?m vi an toàn hi?n t?i.' cancelText='H?y' confirmText='Xác nh?n' />
    </div>
  );
};

export default NotificationsPage;

