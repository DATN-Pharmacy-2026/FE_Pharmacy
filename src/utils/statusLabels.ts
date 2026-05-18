import i18n from '@/i18n';

export const getStatusLabel = (value?: string | null): string => {
  if (!value) return i18n.t('common:status.UNKNOWN');
  const key = value.toUpperCase();
  const translated = i18n.t(`common:status.${key}`, { defaultValue: '' });
  return translated || i18n.t('common:status.UNKNOWN');
};

export const getStatusBadgeVariant = (value?: string | null): 'success' | 'warning' | 'danger' | 'secondary' => {
  const v = (value || '').toUpperCase();
  if (['COMPLETED', 'PAID', 'DELIVERED', 'ACTIVE', 'IN_STOCK', 'SUCCESS', 'READ'].includes(v)) return 'success';
  if (['PENDING', 'PROCESSING', 'LOW_STOCK', 'NEAR_EXPIRY', 'WARNING', 'UNREAD'].includes(v)) return 'warning';
  if (['FAILED', 'CANCELED', 'CANCELLED', 'EXPIRED', 'OUT_OF_STOCK', 'CRITICAL', 'ERROR'].includes(v)) return 'danger';
  return 'secondary';
};

export const getStatusBadgeClassName = (value?: string | null): string => {
  const variant = getStatusBadgeVariant(value);
  if (variant === 'success') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (variant === 'warning') return 'bg-amber-50 text-amber-700 border border-amber-200';
  if (variant === 'danger') return 'bg-red-50 text-red-700 border border-red-200';
  return 'bg-slate-100 text-slate-700 border border-slate-200';
};
