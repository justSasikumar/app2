import type { ProgressStatus } from '@/lib/types';

export function ProgressBar({
  value,
  status,
  className = '',
}: {
  value: number;
  status?: ProgressStatus;
  className?: string;
}) {
  const colorClass =
    status === 'green' ? 'bg-accent-500'
    : status === 'yellow' ? 'bg-warning-500'
    : status === 'red' ? 'bg-danger-500'
    : 'bg-primary-600';

  return (
    <div className={`h-2 bg-neutral-100 rounded-full overflow-hidden ${className}`}>
      <div
        className={`h-full ${colorClass} rounded-full transition-all duration-700 ease-out`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
