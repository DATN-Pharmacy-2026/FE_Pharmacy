import React from 'react';
import { AppBadge } from './AppBadge';

export interface StatusBadgeProps {
  status: string;
  mapping?: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'destructive' | 'info' | 'outline' | 'secondary' }>;
  className?: string;
}

const DEFAULT_MAPPING: Record<string, { label: string; variant: any }> = {
  active: { label: 'Hoạt động', variant: 'success' },
  inactive: { label: 'Ngừng hoạt động', variant: 'secondary' },
  pending: { label: 'Chờ xử lý', variant: 'warning' },
  error: { label: 'Lỗi', variant: 'destructive' },
  completed: { label: 'Hoàn tất', variant: 'success' },
  processing: { label: 'Đang xử lý', variant: 'info' },
  ready: { label: 'Sẵn sàng', variant: 'info' },
  paid: { label: 'Đã thanh toán', variant: 'success' },
  failed: { label: 'Thất bại', variant: 'destructive' },
  canceled: { label: 'Đã hủy', variant: 'secondary' },
  no_data: { label: 'Không có dữ liệu', variant: 'outline' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  mapping = DEFAULT_MAPPING,
  className,
}) => {
  const config = mapping[status.toLowerCase()] || { label: status, variant: 'outline' };
  
  return (
    <AppBadge variant={config.variant} className={['rounded-full px-2.5 py-1 text-xs font-semibold', className].filter(Boolean).join(' ')}>
      {config.label}
    </AppBadge>
  );
};
