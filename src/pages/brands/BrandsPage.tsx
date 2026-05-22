import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, Edit2, Globe, Plus, Search, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { catalogService } from '@services/catalog/catalog.service';
import type { Brand } from '@services/catalog/catalog.types';
import { ActionIconButton, ConfirmDialog, EmptyState, ErrorState, LoadingState, AppButton, AppInput } from '@components/common';
import { getStatusBadgeClassName, getStatusLabel } from '@utils/statusLabels';
import { useToast } from '@stores/toast.store';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const BrandsPage: React.FC = () => {
  const { t } = useTranslation(['catalog', 'common']);
  const toast = useToast();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Brand | null>(null);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchBrands = async () => {
    try {
      setIsLoading(true);
      const data = await catalogService.getBrands();
      setBrands(data);
      setError(null);
    } catch {
      setError(t('common:states.unavailable'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchBrands();
  }, []);

  const filtered = useMemo(() => brands.filter((b) => b.name.toLowerCase().includes(q.toLowerCase())), [brands, q]);

  const remove = async () => {
    if (!deleteTarget) return;
    await catalogService.deleteBrand(deleteTarget.id);
    setDeleteTarget(null);
    await fetchBrands();
  };

  const save = async () => {
    if (!editing || !name.trim()) return;
    try {
      setSubmitting(true);
      await catalogService.updateBrand(editing.id, { name: name.trim() });
      setDialogOpen(false);
      setEditing(null);
      await fetchBrands();
      toast.push('Cap nhat thuong hieu thanh cong.', 'success');
    } catch {
      toast.push('Cap nhat thuong hieu that bai.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="admin-brands-page" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center text-2xl font-bold text-slate-900"><Briefcase size={24} className="mr-2 text-blue-600" />{t('brands.title')}</h1>
          <p className="text-slate-600">{t('brands.description')}</p>
        </div>
        <button data-testid="brand-create-button" className="flex items-center rounded-md bg-blue-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-blue-700 cursor-pointer" onClick={() => toast.push('Chuc nang tao moi chua ho tro trong scope nay.', 'info')}><Plus size={18} className="mr-2" />{t('brands.create')}</button>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="text" placeholder={t('brands.search')} value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm" />
        </div>
      </div>

      {isLoading ? <LoadingState /> : error ? <ErrorState title={t('brands.title')} message={error} retry={fetchBrands} /> : filtered.length === 0 ? (
        <EmptyState title={brands.length ? t('brands.emptyFiltered') : t('brands.empty')} />
      ) : (
        <div className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <table data-testid="admin-brand-table" className="w-full border-collapse text-left">
            <thead><tr className="border-b border-slate-200 bg-slate-50"><th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">{t('common:labels.name')}</th><th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">{t('brands.country')}</th><th className="px-6 py-4 text-xs font-bold uppercase text-slate-500">{t('common:labels.status')}</th><th className="w-36 px-6 py-4 text-right text-xs font-bold uppercase text-slate-500">{t('common:labels.actions')}</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((brand) => {
                const status = brand.isActive ? 'ACTIVE' : 'INACTIVE';
                return (
                  <tr key={brand.id} className="hover:bg-blue-50/60">
                    <td className="px-6 py-4"><div className="font-semibold text-slate-900">{brand.name}</div><div className="font-mono text-[10px] uppercase text-slate-500">{brand.slug}</div></td>
                    <td className="px-6 py-4"><div className="flex items-center text-sm text-slate-600"><Globe size={14} className="mr-2 text-slate-400" />{brand.country || t('brands.notSpecified')}</div></td>
                    <td className="px-6 py-4"><span className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusBadgeClassName(status)}`}>{getStatusLabel(status)}</span></td>
                    <td className="px-6 py-4 text-right"><div className="flex justify-end gap-2"><ActionIconButton data-testid="row-action-edit" label={t('common:actions.edit')} icon={<Edit2 size={16} />} onClick={() => { setEditing(brand); setName(brand.name); setDialogOpen(true); }} /><ActionIconButton data-testid="row-action-delete" label={t('common:actions.delete')} icon={<Trash2 size={16} />} variant="danger" onClick={() => setDeleteTarget(brand)} /></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('common:confirm.deleteTitle')} description={t('common:confirm.deleteDescription')} confirmText={t('common:actions.delete')} cancelText={t('common:actions.cancel')} variant="danger" onConfirm={remove} onClose={() => setDeleteTarget(null)} />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="brand-edit-dialog">
          <DialogHeader><DialogTitle>Cap nhat thuong hieu</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <AppInput label="Ten thuong hieu" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <AppButton variant="ghost" onClick={() => setDialogOpen(false)}>Huy</AppButton>
            <AppButton loading={submitting} onClick={() => void save()}>Luu</AppButton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BrandsPage;
