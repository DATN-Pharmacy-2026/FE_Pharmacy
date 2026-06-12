import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Trash2, Bell, Settings, Plus, Filter, Save, User, Layers, MessageSquare, Flag, Shield, Gauge, Clock, Globe, ChevronDown, Inbox } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationPreferenceApi } from '@services/notification/notification.api';
import {
  ActionIconButton,
  AppPagination,
  AppTable,
  type AppTableColumn,
  ErrorState,
  LoadingState,
} from '@components/common';
import { useBranchContext } from '@hooks/useBranchContext';

const isHHmm = (v: string) => !v || /^([01]\d|2[0-3]):([0-5]\d)$/.test(v);

const INITIAL_FORM = {
  eventType: 'SYSTEM',
  channel: 'IN_APP',
  enabled: true,
  quietHoursStart: '',
  quietHoursEnd: '',
  timezone: 'Asia/Ho_Chi_Minh',
};

const NotificationPreferencesPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const { branches, warehouses } = useBranchContext();
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<any>(INITIAL_FORM);

  const branchOptions = useMemo(
    () => [{ label: t('admin:notifications.preferences.form.noneOption'), value: '__NONE__' }, ...branches.map((b) => ({ label: b.name || b.code || b.id, value: b.id }))],
    [branches, t],
  );
  const warehouseOptions = useMemo(
    () => [{ label: t('admin:notifications.preferences.form.noneOption'), value: '__NONE__' }, ...warehouses.map((w) => ({ label: w.name || w.code || w.id, value: w.id }))],
    [warehouses, t],
  );

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationPreferenceApi.list({ page, limit: 20 });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError(t('admin:notifications.preferences.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const save = async () => {
    if (!isHHmm(form.quietHoursStart) || !isHHmm(form.quietHoursEnd)) {
      setError(t('admin:notifications.preferences.invalidQuietHours'));
      return;
    }

    const payload = {
      ...form,
      branchId: form.branchId === '__NONE__' ? undefined : form.branchId,
      warehouseId: form.warehouseId === '__NONE__' ? undefined : form.warehouseId,
    };

    if (editing?.id) await notificationPreferenceApi.update(editing.id, payload);
    else await notificationPreferenceApi.create(payload);

    setEditing(null);
    setForm(INITIAL_FORM);
    await load();
  };

  const cols: AppTableColumn<any>[] = [
    { header: t('admin:notifications.preferences.table.event'), cell: (r) => r.eventType || '-' },
    { header: t('admin:notifications.preferences.table.channel'), cell: (r) => r.channel || '-' },
    { header: t('admin:notifications.preferences.table.enabled'), cell: (r) => String(!!r.enabled) },
    {
      id: 'actions',
      header: t('labels.actions'),
      className: 'text-right',
      cell: (r) => (
        <div className='flex justify-end gap-2'>
          <ActionIconButton
            label={t('actions.edit')}
            icon={<Pencil size={16} />}
            onClick={() => {
              setEditing(r);
              setForm(r);
            }}
          />
          <ActionIconButton
            label={t('actions.delete')}
            icon={<Trash2 size={16} />}
            variant='danger'
            onClick={() => void notificationPreferenceApi.remove(r.id).then(load)}
          />
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:notifications.preferences.title')} message={error} retry={load} />;

  return (
    <div data-testid='admin-notification-preferences-page' className='space-y-4'>
      {/* Header Card */}


      {/* Form Card */}
      <div className='rounded-xl border border-blue-100 bg-white'>
        <div className='border-b border-blue-50 p-4'>
          <div className='flex items-center gap-3'>
            <div className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-500'>
              <Settings size={16} />
            </div>
            <div>
              <h2 className='text-base font-semibold text-slate-900'>Thông tin cấu hình</h2>
              <p className='text-sm text-slate-500'>Thiết lập người nhận, kênh thông báo và thời gian yên lặng.</p>
            </div>
          </div>
        </div>

        <div className='p-6'>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
            {/* Row 1 */}
            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Người nhận</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <User size={16} />
                </div>
                <input
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10'
                  placeholder='Nhập userId hoặc để trống'
                  value={form.userId || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, userId: e.target.value }))}
                />
              </div>
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Nhóm thông báo</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Layers size={16} />
                </div>
                <select
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10 appearance-none'
                  value={form.branchId || '__NONE__'}
                  onChange={(e) => setForm((p: any) => ({ ...p, branchId: e.target.value }))}
                >
                  {branchOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Kênh nhận</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <MessageSquare size={16} />
                </div>
                <select
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10 appearance-none'
                  value={form.channel || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, channel: e.target.value }))}
                >
                  <option value=''>Chọn kênh nhận</option>
                  <option value='IN_APP'>In App</option>
                  <option value='EMAIL'>Email</option>
                  <option value='SMS'>SMS</option>
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            {/* Row 2 */}
            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Loại sự kiện</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Flag size={16} />
                </div>
                <select
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10 appearance-none'
                  value={form.eventType || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, eventType: e.target.value }))}
                >
                  <option value=''>Không chọn</option>
                  <option value='SYSTEM'>System</option>
                  <option value='USER'>User</option>
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Mức độ ưu tiên</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Shield size={16} />
                </div>
                <select
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10 appearance-none'
                  value={form.warehouseId || '__NONE__'}
                  onChange={(e) => setForm((p: any) => ({ ...p, warehouseId: e.target.value }))}
                >
                  {warehouseOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Ngưỡng mức độ</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Gauge size={16} />
                </div>
                <input
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10'
                  placeholder='VD: LOW, MEDIUM, HIGH'
                  value={form.severityThreshold || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, severityThreshold: e.target.value }))}
                />
              </div>
            </div>

            {/* Row 3 */}
            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Bắt đầu giờ yên lặng</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Clock size={16} />
                </div>
                <input
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10'
                  placeholder='HH:mm, ví dụ 22:00'
                  value={form.quietHoursStart || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, quietHoursStart: e.target.value }))}
                />
              </div>
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Kết thúc giờ yên lặng</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Clock size={16} />
                </div>
                <input
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10'
                  placeholder='HH:mm, ví dụ 07:00'
                  value={form.quietHoursEnd || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, quietHoursEnd: e.target.value }))}
                />
              </div>
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-semibold text-slate-700'>Múi giờ</label>
              <div className='relative'>
                <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                  <Globe size={16} />
                </div>
                <select
                  className='flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 pl-10 appearance-none'
                  value={form.timezone || ''}
                  onChange={(e) => setForm((p: any) => ({ ...p, timezone: e.target.value }))}
                >
                  <option value='Asia/Ho_Chi_Minh'>Asia/Ho_Chi_Minh</option>
                  <option value='UTC'>UTC</option>
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>
          </div>

          <div className='mt-8 flex items-center justify-between border-t border-slate-100 pt-6'>
            <button
              className='flex items-center gap-2 rounded-md border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-slate-50'
              onClick={() => void notificationPreferenceApi.resolve(form)}
            >
              <Filter size={16} />
              Phân giải
            </button>
            <button
              className='flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700'
              onClick={() => void save()}
            >
              <Save size={16} />
              Lưu cấu hình
            </button>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className='flex flex-col items-center justify-center rounded-xl border border-dashed border-blue-200 bg-blue-50/30 py-16'>
          <div className='mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-500'>
            <Inbox size={28} />
          </div>
          <h3 className='text-base font-bold text-slate-900'>Không có cấu hình thông báo</h3>
          <p className='mt-1 text-sm text-slate-500'>Không tìm thấy dữ liệu phù hợp với bộ lọc.</p>
          <button
            className='mt-6 flex items-center gap-2 rounded-md border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50'
            onClick={() => {
              setEditing({});
              setForm(INITIAL_FORM);
            }}
          >
            <Plus size={16} />
            Tạo cấu hình mới
          </button>
        </div>
      ) : (
        <>
          <AppTable<any> tableTestId='notification-preference-table' columns={cols} data={rows} rowKey={(r) => r.id} />
          <AppPagination page={page} total={total} limit={20} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

export default NotificationPreferencesPage;
