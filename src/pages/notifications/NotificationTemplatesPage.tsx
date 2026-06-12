import React, { useEffect, useState } from 'react';
import { Pencil, Trash2, FileText, Plus, Save, Eye, Bell, Search, Filter, Info, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { notificationTemplateApi } from '@services/notification/notification.api';
import { ActionIconButton, AppPagination, AppTable, type AppTableColumn, ErrorState, LoadingState } from '@components/common';

const INITIAL_FORM = {
  code: '',
  eventType: 'SYSTEM',
  channel: 'IN_APP',
  locale: 'vi',
  titleTemplate: '',
  messageTemplate: '',
  enabled: true,
  isDefault: false,
  variables: '{}',
};

const NotificationTemplatesPage: React.FC = () => {
  const { t } = useTranslation(['common', 'admin']);
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<any>(INITIAL_FORM);
  const [editing, setEditing] = useState<any | null>(null);
  const [preview, setPreview] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await notificationTemplateApi.list({ page, limit: 20 });
      setRows(res.items || []);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
      setError(null);
    } catch {
      setRows([]);
      setError(t('admin:notifications.templates.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page]);

  const save = async () => {
    const payload = { ...form, variables: form.variables ? JSON.parse(form.variables) : undefined };
    if (editing?.id) await notificationTemplateApi.update(editing.id, payload);
    else await notificationTemplateApi.create(payload);
    setEditing(null);
    setForm(INITIAL_FORM);
    await load();
  };

  const renderPreview = async () => {
    try {
      const payload = {
        code: form.code || undefined,
        eventType: form.eventType,
        channel: form.channel,
        locale: form.locale,
        titleTemplate: form.titleTemplate,
        messageTemplate: form.messageTemplate,
        htmlTemplate: form.htmlTemplate,
        context: form.variables ? JSON.parse(form.variables) : {},
      };
      const res = await notificationTemplateApi.render(payload);
      setPreview(JSON.stringify(res, null, 2));
    } catch {
      setPreview(t('admin:notifications.templates.previewError'));
    }
  };

  const cols: AppTableColumn<any>[] = [
    { header: 'MÃ', cell: (r) => r.code || '-' },
    { header: 'SỰ KIỆN', cell: (r) => r.eventType || '-' },
    { header: 'KÊNH', cell: (r) => r.channel || '-' },
    { header: 'NGÔN NGỮ', cell: (r) => r.locale || '-' },
    {
      id: 'actions',
      header: 'TÁC VỤ',
      className: 'text-right',
      cell: (r) => (
        <div className='flex justify-end gap-2'>
          <button
            className='flex h-8 w-8 items-center justify-center rounded-md border border-blue-200 bg-white text-blue-600 transition-colors hover:bg-blue-50'
            onClick={() => {
              setEditing(r);
              setForm({ ...r, variables: JSON.stringify(r.variables || {}, null, 2) });
            }}
          >
            <Pencil size={14} />
          </button>
          <button
            className='flex h-8 w-8 items-center justify-center rounded-md border border-red-200 bg-white text-red-500 transition-colors hover:bg-red-50'
            onClick={() => void notificationTemplateApi.remove(r.id).then(load)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <LoadingState />;
  if (error && rows.length === 0) return <ErrorState title={t('admin:notifications.templates.title')} message={error} retry={load} />;

  return (
    <div data-testid='admin-notification-templates-page' className='space-y-6 bg-slate-50 min-h-screen'>
      {/* Header Card */}
      <div className='flex items-center justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm'>
        <div>
          <h1 className='text-xl font-bold text-slate-900'>Mẫu thông báo</h1>
          <p className='text-sm text-slate-500 mt-1'>Quản lý mẫu nội dung dùng cho sự kiện thông báo.</p>
        </div>
        <div className='flex items-center gap-3'>
          <button
            className='flex items-center gap-2 rounded-lg border border-blue-600 px-4 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50'
            onClick={() => void notificationTemplateApi.seedDefaults().then(load)}
          >
            <FileText size={16} />
            Tạo mẫu mặc định
          </button>
          <button
            className='flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700'
            onClick={() => {
              setEditing({});
              setForm(INITIAL_FORM);
            }}
          >
            <Plus size={16} />
            Tạo mới
          </button>
        </div>
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
        {/* Form Section */}
        <div className='lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col'>
          <div className='p-6 border-b border-slate-100'>
            <h2 className='text-lg font-bold text-slate-900'>Thông tin mẫu</h2>
            <p className='text-sm text-slate-500 mt-1'>Nhập thông tin chi tiết để tạo hoặc chỉnh sửa mẫu thông báo.</p>
          </div>
          
          <div className='p-6 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4'>
            <div className='space-y-1.5'>
              <label className='text-sm font-semibold text-slate-700'>Mã mẫu <span className='text-red-500'>*</span></label>
              <input 
                className='flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500'
                placeholder='Nhập mã mẫu' 
                value={form.code || ''} 
                onChange={(e) => setForm((p: any) => ({ ...p, code: e.target.value }))} 
              />
            </div>

            <div className='space-y-1.5'>
              <label className='text-sm font-semibold text-slate-700'>Sự kiện <span className='text-red-500'>*</span></label>
              <div className='relative'>
                <select 
                  className='flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 appearance-none'
                  value={form.eventType || ''} 
                  onChange={(e) => setForm((p: any) => ({ ...p, eventType: e.target.value }))}
                >
                  <option value=''>Chọn sự kiện</option>
                  <option value='SYSTEM'>SYSTEM</option>
                  <option value='USER'>USER</option>
                  <option value='CUSTOM'>CUSTOM</option>
                  <option value='AUDIT'>AUDIT</option>
                  <option value='SETTINGS_CHANGED'>SETTINGS_CHANGED</option>
                  <option value='EXPIRING_BATCH'>EXPIRING_BATCH</option>
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div className='space-y-1.5'>
              <label className='text-sm font-semibold text-slate-700'>Kênh <span className='text-red-500'>*</span></label>
              <div className='relative'>
                <select 
                  className='flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 appearance-none'
                  value={form.channel || ''} 
                  onChange={(e) => setForm((p: any) => ({ ...p, channel: e.target.value }))}
                >
                  <option value=''>Chọn kênh</option>
                  <option value='IN_APP'>IN_APP</option>
                  <option value='EMAIL'>EMAIL</option>
                  <option value='SMS'>SMS</option>
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div className='space-y-1.5'>
              <label className='text-sm font-semibold text-slate-700'>Ngôn ngữ <span className='text-red-500'>*</span></label>
              <div className='relative'>
                <select 
                  className='flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 appearance-none'
                  value={form.locale || ''} 
                  onChange={(e) => setForm((p: any) => ({ ...p, locale: e.target.value }))}
                >
                  <option value=''>Chọn ngôn ngữ</option>
                  <option value='vi'>Tiếng Việt (vi)</option>
                  <option value='en'>English (en)</option>
                </select>
                <div className='pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400'>
                  <ChevronDown size={16} />
                </div>
              </div>
            </div>

            <div className='space-y-1.5'>
              <label className='text-sm font-semibold text-slate-700'>Tiêu đề thông báo <span className='text-red-500'>*</span></label>
              <input 
                className='flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500'
                placeholder='Nhập tiêu đề thông báo' 
                value={form.titleTemplate || ''} 
                onChange={(e) => setForm((p: any) => ({ ...p, titleTemplate: e.target.value }))} 
              />
            </div>

            <div className='space-y-1.5'>
              <label className='text-sm font-semibold text-slate-700'>Tiêu đề hiển thị</label>
              <input 
                className='flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500'
                placeholder='Nhập tiêu đề hiển thị' 
                value={form.subject || ''} 
                onChange={(e) => setForm((p: any) => ({ ...p, subject: e.target.value }))} 
              />
            </div>

            <div className='space-y-1.5 md:col-span-1'>
              <label className='text-sm font-semibold text-slate-700'>Nội dung thông báo <span className='text-red-500'>*</span></label>
              <textarea 
                className='flex min-h-[100px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 resize-none'
                placeholder='Nhập nội dung thông báo' 
                value={form.messageTemplate || ''} 
                onChange={(e) => setForm((p: any) => ({ ...p, messageTemplate: e.target.value }))} 
              />
            </div>

            <div className='space-y-1.5 md:col-span-1'>
              <label className='text-sm font-semibold text-slate-700 flex items-center gap-1.5'>
                Mẫu HTML <Info size={14} className='text-slate-400' />
              </label>
              <textarea 
                className='flex min-h-[100px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 resize-none'
                placeholder='Nhập nội dung HTML (tùy chọn)' 
                value={form.htmlTemplate || ''} 
                onChange={(e) => setForm((p: any) => ({ ...p, htmlTemplate: e.target.value }))} 
              />
            </div>

            <div className='space-y-1.5 md:col-span-1'>
              <label className='text-sm font-semibold text-slate-700 flex items-center gap-1.5'>
                Dữ liệu mẫu / Biến mẫu <Info size={14} className='text-slate-400' />
              </label>
              <textarea 
                className='flex min-h-[60px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 resize-none'
                placeholder='Nhập biến mẫu, ví dụ: { "customer_name": "Nguyen Van A" }...' 
                value={form.variables || ''} 
                onChange={(e) => setForm((p: any) => ({ ...p, variables: e.target.value }))} 
              />
            </div>
          </div>

          <div className='mt-auto p-6 flex items-center gap-3 border-t border-slate-100 bg-white rounded-b-xl'>
            <button 
              className='flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700'
              onClick={() => void save()}
            >
              <Save size={16} />
              Lưu mẫu
            </button>
            <button 
              className='flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-6 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-100'
              onClick={() => void renderPreview()}
            >
              <Eye size={16} />
              Xem trước
            </button>
          </div>
        </div>

        {/* Preview Section */}
        <div className='lg:col-span-1 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col'>
          <div className='p-6 border-b border-slate-100'>
            <h2 className='text-lg font-bold text-slate-900'>Xem trước</h2>
            <p className='text-sm text-slate-500 mt-1'>Đây là bản xem trước thông báo hiển thị trong ứng dụng.</p>
          </div>
          
          <div className='p-6 flex-1 bg-slate-50 flex flex-col rounded-b-xl'>
            {/* Notification Card */}
            <div className='rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex gap-4'>
              <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600'>
                <Bell size={24} />
              </div>
              <div className='flex-1 overflow-hidden'>
                <p className='text-sm text-slate-900 line-clamp-3 leading-relaxed whitespace-pre-wrap font-medium'>
                  {preview ? (() => {
                    try {
                      const p = JSON.parse(preview);
                      return p.title || form.titleTemplate || 'Chưa có tiêu đề';
                    } catch {
                      return preview;
                    }
                  })() : form.titleTemplate || 'Đơn hàng #DH123456 đã được xác nhận'}
                </p>
                <p className='text-sm text-slate-600 mt-1 line-clamp-3'>
                  {preview ? (() => {
                    try {
                      const p = JSON.parse(preview);
                      return p.message || form.messageTemplate;
                    } catch {
                      return '';
                    }
                  })() : form.messageTemplate || 'Cảm ơn bạn đã đặt hàng tại PharmPlus. Đơn hàng của bạn đang được xử lý.'}
                </p>
              </div>
              <div className='text-xs text-slate-400 whitespace-nowrap shrink-0'>2 phút trước</div>
            </div>

            <div className='flex justify-center gap-2 mt-6 mb-8'>
              <div className='h-2 w-2 rounded-full bg-blue-600'></div>
              <div className='h-2 w-2 rounded-full bg-slate-300'></div>
              <div className='h-2 w-2 rounded-full bg-slate-300'></div>
            </div>

            <div className='mt-auto flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50 p-4 text-blue-700 text-sm'>
              <Info size={18} className='shrink-0 mt-0.5' />
              <p>Lưu mẫu để xem trước với dữ liệu thực tế hơn.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className='rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden'>
        <div className='p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white'>
          <div>
            <h2 className='text-lg font-bold text-slate-900'>Danh sách mẫu hiện có</h2>
            <p className='text-sm text-slate-500 mt-1'>Quản lý các mẫu thông báo đã tạo trong hệ thống.</p>
          </div>
          
          <div className='flex items-center gap-3'>
            <div className='relative w-full sm:w-64'>
              <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400'>
                <Search size={16} />
              </div>
              <input 
                className='flex h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1 text-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500'
                placeholder='Tìm kiếm theo mã, sự kiện, kênh...' 
              />
            </div>
            <button className='flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50'>
              <Filter size={16} />
              Bộ lọc
            </button>
          </div>
        </div>

        <AppTable<any> 
          tableTestId='notification-template-table' 
          columns={cols} 
          data={rows} 
          rowKey={(r) => r.id}
        />
        <div className='p-4 border-t border-slate-200 bg-white'>
          <AppPagination page={page} total={total} limit={20} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
};

export default NotificationTemplatesPage;
