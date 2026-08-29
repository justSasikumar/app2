import {
  CheckSquare,
  Repeat,
  TrendingUp,
  Film,
  Briefcase,
  Calendar,
  MoreHorizontal,
} from 'lucide-react';
import type { Page } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { DashboardSummary } from '@/components/DashboardSummary';

type CardDef = {
  page: Page;
  title: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
};

const cards: CardDef[] = [
  {
    page: 'track',
    title: 'Track',
    description: 'Daily habit tracking',
    icon: <CheckSquare size={26} />,
    iconBg: 'bg-primary-50',
    iconColor: 'text-primary-600',
  },
  {
    page: 'habits',
    title: 'Habits',
    description: 'Manage your habits',
    icon: <Repeat size={26} />,
    iconBg: 'bg-accent-50',
    iconColor: 'text-accent-600',
  },
  {
    page: 'progress',
    title: 'Progress',
    description: 'Your consistency',
    icon: <TrendingUp size={26} />,
    iconBg: 'bg-primary-50',
    iconColor: 'text-primary-600',
  },
  {
    page: 'movies',
    title: 'Movies',
    description: 'Your watchlist',
    icon: <Film size={26} />,
    iconBg: 'bg-neutral-100',
    iconColor: 'text-neutral-700',
  },
  {
    page: 'works',
    title: 'Works',
    description: 'Schedule your work',
    icon: <Briefcase size={26} />,
    iconBg: 'bg-primary-50',
    iconColor: 'text-primary-600',
  },
  {
    page: 'calendar',
    title: 'Calendar',
    description: 'Events & holidays',
    icon: <Calendar size={26} />,
    iconBg: 'bg-accent-50',
    iconColor: 'text-accent-600',
  },
  {
    page: 'others',
    title: 'Others',
    description: 'Anything else',
    icon: <MoreHorizontal size={26} />,
    iconBg: 'bg-neutral-100',
    iconColor: 'text-neutral-600',
  },
];

export function Dashboard({ onNavigate }: { onNavigate: (page: Page) => void }) {
  return (
    <div className="px-4 pb-8 max-w-2xl mx-auto">
      <div className="grid grid-cols-2 gap-3">
        {cards.map((card) => (
          <Card
            key={card.page}
            onClick={() => onNavigate(card.page)}
            className={`p-4 sm:p-5 ${card.page === 'others' ? 'col-span-2' : ''}`}
          >
            <div className="flex flex-col h-full">
              <div className={`w-12 h-12 rounded-xl ${card.iconBg} flex items-center justify-center ${card.iconColor} mb-3`}>
                {card.icon}
              </div>
              <h3 className="text-base font-semibold text-neutral-900">{card.title}</h3>
              <p className="text-xs text-neutral-500 mt-0.5">{card.description}</p>
            </div>
          </Card>
        ))}
      </div>
      <DashboardSummary />
    </div>
  );
}
