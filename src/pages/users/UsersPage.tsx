import React, { useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle, Eye, KeyRound, Pencil, Shield, Trash2 } from 'lucide-react';
import { userApi, type AdminUser, type UserMutationPayload } from '../../api/user.api';
import { roleApi } from '../../api/role.api';
import { branchApi, warehouseApi } from '@services/operation/operation.api';
import { AppButton, AppCard, AppInput, AppPageHeader, AppPagination, AppSelect, AppTable, ConfirmDialog, RowActionButton, StatusBadge, type AppTableColumn } from '@components/common';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@stores/toast.store';
import { formatDateTime } from '@utils/formatters';
import { formatBranchLabel, formatRoleLabel, formatWarehouseLabel } from '@utils/display-labels';

const unsupported = 'Chức năng chưa hỗ trợ trong demo.';
const failed = 'Thao tác thất bại. Vui lòng thử lại.';

const UsersPage: React.FC = () => {
  const toast = useToast();
  const [items, setItems] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUser | null>(null);
  const [confirmDisable, setConfirmDisable] = useState<AdminUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<UserMutationPayload>({ fullName: '', email: '', password: '', status: 'ACTIVE' });
  const [roleOptions, setRoleOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [branchOptions, setBranchOptions] = useState<Array<{ label: string; value: string }>>([]);
  const [warehouseOptions, setWarehouseOptions] = useState<Array<{ label: string; value: string }>>([]);

  const load = async () => {
    try {
      setLoading(true);
      const res = await userApi.list({ page, limit: 20, search: query || undefined });
      setItems(res.items);
      setTotalPages(res.meta.totalPages);
      setTotal(res.meta.total);
    } catch {
      toast.push('Không thể kết nối máy chủ.', 'error');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, [page]);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [roles, branches, warehouses] = await Promise.all([
          roleApi.list({ page: 1, limit: 100 }),
          branchApi.list({ page: 1, limit: 100 }),
          warehouseApi.list({ page: 1, limit: 100 }),
        ]);
        const branchMap = Object.fromEntries(branches.items.map((b) => [b.id, b]));
        setRoleOptions(roles.items.map((r) => ({ value: r.code || r.id, label: formatRoleLabel(r) })));
        setBranchOptions(branches.items.map((b) => ({ value: b.id, label: formatBranchLabel(b) })));
        setWarehouseOptions(warehouses.items.map((w) => ({ value: w.id, label: formatWarehouseLabel(w, branchMap) })));
      } catch {
        setRoleOptions([]);
        setBranchOptions([]);
        setWarehouseOptions([]);
      }
    };
    void loadOptions();
  }, []);

  const submit = async () => {
    if (!form.email || !String(form.email).includes('@') || !(form.fullName || form.name)) {
      toast.push('Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.', 'error');
      return;
    }
    try {
      setSubmitting(true);
      if (editing) {
        await userApi.update(editing.id, form);
        toast.push('Cập nhật người dùng thành công.', 'success');
      } else {
        await userApi.create(form);
        toast.push('Tạo người dùng thành công.', 'success');
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (e: any) {
      toast.push(e?.response?.status === 404 || e?.response?.status === 405 ? unsupported : failed, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const performUnsupportedAware = async (id: string, action: () => Promise<unknown>, success: string) => {
    try {
      setActionLoadingId(id);
      await action();
      toast.push(success, 'success');
      await load();
    } catch (e: any) {
      toast.push(e?.response?.status === 404 || e?.response?.status === 405 ? unsupported : failed, 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const cols = useMemo<AppTableColumn<AdminUser>[]>(() => [
    { header: 'Tên', cell: (u) => u.fullName || u.name || u.username || '-' },
    { header: 'Email', cell: (u) => u.email || '-' },
    { header: 'Điện thoại', cell: (u) => u.phone || '-' },
    { header: 'Vai trò', cell: (u) => u.role || u.roleCode || '-' },
    { header: 'Chi nhánh', cell: (u) => u.branchId || '-' },
    { header: 'Trạng thái', cell: (u) => <StatusBadge status={u.isActive === false || u.status === 'INACTIVE' ? 'inactive' : 'active'} /> },
    { header: 'Ngày tạo', cell: (u) => formatDateTime(u.createdAt) },
    {
      id: 'actions',
      header: 'Thao tác',
      className: 'text-right',
      cell: (u) => (
        <div className="flex justify-end gap-2">
          <RowActionButton data-testid="user-row-action-view" label="Xem" icon={<Eye size={16} />} onClick={() => toast.push('Xem chi tiết chưa hỗ trợ trong demo.', 'info')} />
          <RowActionButton data-testid="user-row-action-edit" label="Sửa" icon={<Pencil size={16} />} onClick={() => { setEditing(u); setForm({ ...u, fullName: u.fullName || u.name, status: u.status || (u.isActive === false ? 'INACTIVE' : 'ACTIVE') }); setFormOpen(true); }} />
          {(u.isActive === false || u.status === 'INACTIVE') ? (
            <RowActionButton data-testid="user-row-action-enable" label="Kích hoạt" icon={<CheckCircle size={16} />} variant="success" loading={actionLoadingId === u.id} onClick={() => performUnsupportedAware(u.id, () => userApi.setActive(u.id, true), 'Cập nhật người dùng thành công.')} />
          ) : (
            <RowActionButton data-testid="user-row-action-disable" label="Vô hiệu hóa" icon={<Ban size={16} />} variant="danger" loading={actionLoadingId === u.id} onClick={() => setConfirmDisable(u)} />
          )}
          <RowActionButton data-testid="user-row-action-delete" label="Xóa" icon={<Trash2 size={16} />} variant="danger" loading={actionLoadingId === u.id} onClick={() => setConfirmDelete(u)} />
          <RowActionButton data-testid="user-row-action-reset-password" label="Đặt lại mật khẩu" icon={<KeyRound size={16} />} loading={actionLoadingId === u.id} onClick={() => performUnsupportedAware(u.id, () => userApi.resetPassword(u.id), 'Đặt lại mật khẩu thành công.')} />
          <RowActionButton data-testid="user-row-action-assign-role" label="Gán vai trò" icon={<Shield size={16} />} loading={actionLoadingId === u.id} onClick={() => performUnsupportedAware(u.id, () => userApi.assignRole(u.id, undefined, u.roleCode || 'ADMIN'), 'Gán vai trò thành công.')} />
        </div>
      ),
    },
  ], [actionLoadingId, toast]);

  return (
    <div data-testid="admin-users-page" className="space-y-4">
      <AppPageHeader
        title="Người dùng"
        description="Quản lý tài khoản, trạng thái, vai trò và quyền truy cập."
        actions={
          <div className="flex items-center gap-2">
            <AppInput placeholder="Tìm theo email/tên/username" value={query} onChange={(e) => setQuery(e.target.value)} />
            <AppButton onClick={() => void load()}>Tìm</AppButton>
            <AppButton data-testid="user-create-button" onClick={() => { setEditing(null); setForm({ fullName: '', email: '', password: '', status: 'ACTIVE' }); setFormOpen(true); }}>Tạo người dùng</AppButton>
          </div>
        }
      />
      <AppCard noPadding>
        <AppTable tableTestId="admin-user-table" columns={cols} data={items} rowKey={(u) => u.id} loading={loading} />
        <AppPagination page={page} limit={20} total={total} totalPages={totalPages} onPageChange={setPage} />
      </AppCard>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Cập nhật người dùng' : 'Tạo người dùng'}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-3">
            <AppInput label="Họ tên" value={form.fullName || form.name || ''} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} required />
            <AppInput label="Email" value={form.email || ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} disabled={Boolean(editing)} required />
            <AppInput label="Điện thoại" value={form.phone || ''} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
            {!editing && <AppInput label="Password" type="password" value={form.password || ''} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />}
            <AppSelect
              label="Vai tro"
              value={form.roleCode || ''}
              onValueChange={(value) => setForm((p) => ({ ...p, roleCode: value }))}
              options={roleOptions}
              placeholder="Chon vai tro"
            />
            <AppSelect
              label="Chi nhanh"
              value={form.branchId || ''}
              onValueChange={(value) => setForm((p) => ({ ...p, branchId: value }))}
              options={branchOptions}
              placeholder="Chon chi nhanh"
            />
            <AppSelect
              label="Kho"
              value={form.warehouseId || ''}
              onValueChange={(value) => setForm((p) => ({ ...p, warehouseId: value }))}
              options={warehouseOptions}
              placeholder="Chon kho"
            />
            <AppSelect label="Trạng thái" value={form.status || 'ACTIVE'} onValueChange={(value) => setForm((p) => ({ ...p, status: value, isActive: value === 'ACTIVE' }))} options={[{ label: 'ACTIVE', value: 'ACTIVE' }, { label: 'INACTIVE', value: 'INACTIVE' }]} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton variant="ghost" onClick={() => setFormOpen(false)}>Hủy</AppButton>
            <AppButton loading={submitting} onClick={() => void submit()}>{editing ? 'Cập nhật' : 'Tạo mới'}</AppButton>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog isOpen={Boolean(confirmDelete)} onClose={() => setConfirmDelete(null)} onConfirm={() => { if (confirmDelete) void performUnsupportedAware(confirmDelete.id, () => userApi.remove(confirmDelete.id), 'Xóa thành công.'); }} title="Xóa người dùng" description="Bạn có chắc muốn xóa người dùng này?" confirmText="Xóa" cancelText="Hủy" variant="danger" loading={Boolean(confirmDelete && actionLoadingId === confirmDelete.id)} />
      <ConfirmDialog isOpen={Boolean(confirmDisable)} onClose={() => setConfirmDisable(null)} onConfirm={() => { if (confirmDisable) void performUnsupportedAware(confirmDisable.id, () => userApi.setActive(confirmDisable.id, false), 'Cập nhật người dùng thành công.'); }} title="Vô hiệu hóa người dùng" description="Bạn có chắc muốn vô hiệu hóa người dùng này?" confirmText="Xác nhận" cancelText="Hủy" variant="danger" loading={Boolean(confirmDisable && actionLoadingId === confirmDisable.id)} />
    </div>
  );
};

export default UsersPage;
