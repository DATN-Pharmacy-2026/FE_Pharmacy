import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Tags, Edit2, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { catalogService } from '@services/catalog/catalog.service';
import type { Category } from '@services/catalog/catalog.types';
import { ActionIconButton, ConfirmDialog, EmptyState, ErrorState, LoadingState, AppButton, AppInput } from '@components/common';
import { getStatusBadgeClassName, getStatusLabel } from '@utils/statusLabels';
import { useToast } from '@stores/toast.store';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const CategoriesPage: React.FC = () => {
  const { t } = useTranslation(['catalog', 'common']);
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await catalogService.getCategories();
      setCategories(data);
      setError(null);
    } catch {
      setError(t('common:states.unavailable'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const filtered = useMemo(() => categories.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())), [categories, q]);

  const remove = async () => {
    if (!deleteTarget) return;
    await catalogService.deleteCategory(deleteTarget.id);
    setDeleteTarget(null);
    await fetchCategories();
  };

  const save = async () => {
    if (!name.trim()) return;
    try {
      setSubmitting(true);
      if (editing) {
        await catalogService.updateCategory(editing.id, { name: name.trim() });
        toast.push('Cap nhat danh muc thanh cong.', 'success');
      } else {
        await catalogService.createCategory({ name: name.trim() });
        toast.push('Tao danh muc thanh cong.', 'success');
      }
      setDialogOpen(false);
      setEditing(null);
      setName('');
      await fetchCategories();
    } catch {
      toast.push(editing ? 'Cap nhat danh muc that bai.' : 'Tao danh muc that bai.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="admin-categories-page" className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center text-2xl font-bold text-foreground"><Tags size={24} className="mr-2 text-primary" />{t('categories.title')}</h1>
          <p className="text-muted-foreground">{t('categories.description')}</p>
        </div>
        <AppButton data-testid="category-create-button" leftIcon={<Plus size={18} />} onClick={() => { setEditing(null); setName(''); setDialogOpen(true); }}>{t('categories.create')}</AppButton>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <input type="text" placeholder={t('categories.search')} value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-xl border border-border bg-card text-foreground py-2 pl-10 pr-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring" />
        </div>
      </div>

      {isLoading ? <LoadingState /> : error ? <ErrorState title={t('categories.title')} message={error} retry={fetchCategories} /> : filtered.length === 0 ? (
        <EmptyState title={categories.length ? t('categories.emptyFiltered') : t('categories.empty')} />
      ) : (
        <div className="app-table-scroll overflow-hidden rounded-xl border border-border bg-card shadow-xs overflow-x-auto">
          <table data-testid="admin-category-table" className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">{t('common:labels.name')}</th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">{t('categories.slug')}</th>
                <th className="px-6 py-4 text-xs font-bold uppercase text-muted-foreground">{t('common:labels.status')}</th>
                <th className="w-36 px-6 py-4 text-right text-xs font-bold uppercase text-muted-foreground">{t('common:labels.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filtered.map((cat) => {
                const status = cat.isActive ? 'ACTIVE' : 'INACTIVE';
                return (
                  <tr key={cat.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-6 py-4 font-semibold text-foreground">{cat.name}</td>
                    <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{cat.slug}</td>
                    <td className="px-6 py-4"><span className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusBadgeClassName(status)}`}>{getStatusLabel(status)}</span></td>
                    <td className="px-6 py-4 text-right"><div className="flex justify-end gap-2"><ActionIconButton data-testid="row-action-edit" label={t('common:actions.edit')} icon={<Edit2 size={16} />} onClick={() => { setEditing(cat); setName(cat.name); setDialogOpen(true); }} /><ActionIconButton data-testid="row-action-delete" label={t('common:actions.delete')} icon={<Trash2 size={16} />} variant="danger" onClick={() => setDeleteTarget(cat)} /></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={t('common:confirm.deleteTitle')} description={t('common:confirm.deleteDescription')} confirmText={t('common:actions.delete')} cancelText={t('common:actions.cancel')} variant="danger" onConfirm={remove} onClose={() => setDeleteTarget(null)} />
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="category-edit-dialog">
          <DialogHeader><DialogTitle>{editing ? 'Cap nhat danh muc' : 'Tao danh muc'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <AppInput label="Ten danh muc" value={name} onChange={(e) => setName(e.target.value)} />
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

export default CategoriesPage;

