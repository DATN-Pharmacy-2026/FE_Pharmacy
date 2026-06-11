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
  headerClassName?: string;
  cellClassName?: string;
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
  tableClassName?: string;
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
  tableClassName,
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
    <div
      data-testid={tableTestId}
      className={cn(
        "app-table-scroll overflow-hidden rounded-2xl border border-border bg-card shadow-sm [&_[data-slot=table-container]]:overflow-x-scroll [&_[data-slot=table-container]]:overflow-y-hidden [&_[data-slot=table]]:min-w-[960px]",
        className
      )}
    >
      <Table className={tableClassName}>
        <TableHeader className="bg-muted/60">
          <TableRow className="hover:bg-muted/60">
            {columns.map((column, idx) => (
              <TableHead
                key={column.id || idx.toString()}
                className={cn(
                  "h-11 text-xs font-semibold uppercase tracking-wide text-foreground/80",
                  isActionColumn(column) && 'w-44 whitespace-nowrap text-right',
                  column.className,
                  column.headerClassName,
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item) => (
            <TableRow key={rowKey(item)} data-testid={rowTestId ? rowTestId(item) : undefined} className="border-border hover:bg-muted/35">
              {columns.map((column, idx) => (
                <TableCell
                  key={column.id || idx.toString()}
                  className={cn(
                    "py-3.5 text-sm text-foreground",
                    isActionColumn(column) && 'w-44 whitespace-nowrap text-right',
                    column.className,
                    column.cellClassName,
                  )}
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
