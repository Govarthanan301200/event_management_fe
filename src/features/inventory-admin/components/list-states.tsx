import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type ListSkeletonProps = {
  label: string;
  rows?: number;
  rowClassName?: string;
  /** The container's layout, e.g. the items grid; a stacked list by default. */
  className?: string;
};

/** Skeleton rows, never a spinner (design system). */
export function ListSkeleton({
  label,
  rows = 5,
  rowClassName = 'h-11',
  className,
}: ListSkeletonProps) {
  return (
    <div aria-busy="true" aria-label={label} className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={cn('w-full', rowClassName)} />
      ))}
    </div>
  );
}

type LoadErrorProps = { message: string; onRetry: () => void };

export function LoadError({ message, onRetry }: LoadErrorProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 py-8">
      <p className="text-body text-danger">⚠ {message}</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

type EmptyStateProps = { title: string; children: ReactNode; action?: ReactNode };

/** A `title-serif` line, one sentence of help, one action (design system). */
export function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-md border border-border bg-card px-4 py-8">
      <h3 className="text-title-serif">{title}</h3>
      <p className="text-body text-muted-foreground">{children}</p>
      {action}
    </div>
  );
}
