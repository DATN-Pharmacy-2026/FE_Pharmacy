import React from 'react';
import { AppButton } from './AppButton';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface AppPaginationProps {
  page: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  totalPages: number;
}

export const AppPagination: React.FC<AppPaginationProps> = ({
  page,
  total,
  limit,
  onPageChange,
  totalPages,
}) => {
  const { t } = useTranslation('common');
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div data-testid="table-pagination" className="flex items-center justify-between border-t border-slate-200 px-4 py-3 dark:border-slate-800">
      <div className="text-sm text-slate-500 dark:text-slate-400">
        {t('labels.showing', { from, to, total })}
      </div>
      <div className="flex items-center space-x-2">
        <AppButton
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          leftIcon={<ChevronLeft size={16} />}
        >
          {t('actions.previous')}
        </AppButton>
        <div className="flex items-center px-2 text-sm font-medium">
          {t('labels.page', { page, totalPages })}
        </div>
        <AppButton
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          rightIcon={<ChevronRight size={16} />}
        >
          {t('actions.next')}
        </AppButton>
      </div>
    </div>
  );
};
