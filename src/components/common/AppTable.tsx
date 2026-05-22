import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import EmptyState from './EmptyState';

export interface AppTableColumn<T> {
  header: React.ReactNode;
  accessorKey?: keyof T;
  id?: string;
  cell?: (item: T) => React.ReactNode;
  className?: string;
}

export interface AppTableProps<T> {
  columns: AppTableColumn<T>[];
  data: T[];
  rowKey: (item: T) => string | number;
  rowTestId?: (item: T) => string;
  tableTestId?: string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function AppTable<T>({
  columns,
  data,
  rowKey,
  rowTestId,
  tableTestId,
  loading,
  emptyTitle,
  emptyDescription,
  className,
}: AppTableProps<T>) {
  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const isActionColumn = (column: AppTableColumn<T>) =>
    column.id === 'actions' ||
    String(column.header).toLowerCase().includes('action') ||
    String(column.header).toLowerCase().includes('tác vụ') ||
    String(column.header).toLowerCase().includes('tac vu');

  return (
    <div data-testid={tableTestId} className={cn("overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900", className)}>
      <Table>
        <TableHeader className="bg-slate-50/90 dark:bg-slate-800/70">
          <TableRow className="hover:bg-slate-50/90 dark:hover:bg-slate-800/70">
            {columns.map((column, idx) => (
              <TableHead
                key={column.id || idx.toString()}
                className={cn("h-11 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400", isActionColumn(column) && 'w-44 whitespace-nowrap text-right', column.className)}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={rowKey(item)} data-testid={rowTestId ? rowTestId(item) : undefined} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
              {columns.map((column, idx) => (
                <TableCell
                  key={column.id || idx.toString()}
                  className={cn("py-3.5 text-sm text-slate-800 dark:text-slate-100", isActionColumn(column) && 'w-44 whitespace-nowrap text-right', column.className)}
                >
                  {column.cell ? column.cell(item) : (column.accessorKey ? (item[column.accessorKey] as React.ReactNode) : null)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
