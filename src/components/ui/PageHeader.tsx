import { ChevronLeft } from 'lucide-react';
import type { Page } from '@/lib/types';

export function PageHeader({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  action?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-20 bg-neutral-50/90 backdrop-blur-md safe-top border-b border-neutral-200/60">
      <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="flex items-center justify-center w-10 h-10 -ml-1.5 rounded-xl text-primary-700 hover:bg-primary-50 active:bg-primary-100 transition-colors active:scale-90 shrink-0"
          aria-label="Back to dashboard"
        >
          <ChevronLeft size={22} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-neutral-900 truncate leading-tight">{title}</h1>
          {subtitle && <p className="text-sm text-neutral-500 truncate">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}

export function DashboardHeader() {
  return (
    <div className="safe-top px-4 pt-6 pb-4">
      <h1 className="text-2xl sm:text-3xl font-bold text-neutral-900">Track Your Progress</h1>
      <p className="text-sm text-neutral-500 mt-1">Your personal life dashboard</p>
    </div>
  );
}

// Re-export for convenience
export type { Page };
