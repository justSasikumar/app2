import { useState } from 'react';
import type { Page } from '@/lib/types';
import { HabitsProvider } from '@/lib/habits-context';
import { DashboardHeader } from '@/components/ui/PageHeader';
import { Dashboard } from '@/components/Dashboard';
import { TrackPage } from '@/pages/TrackPage';
import { HabitsPage } from '@/pages/HabitsPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { MoviesPage } from '@/pages/MoviesPage';
import { WorksPage } from '@/pages/WorksPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { OthersPage } from '@/pages/OthersPage';

function App() {
  const [page, setPage] = useState<Page>('home');

  const goHome = () => setPage('home');

  return (
    <HabitsProvider>
      <div className="min-h-screen bg-neutral-50">
        {page === 'home' ? (
          <div className="page-enter">
            <DashboardHeader />
            <Dashboard onNavigate={setPage} />
          </div>
        ) : (
          <div key={page} className="page-enter">
            {page === 'track' && <TrackPage onBack={goHome} />}
            {page === 'habits' && <HabitsPage onBack={goHome} />}
            {page === 'progress' && <ProgressPage onBack={goHome} />}
            {page === 'movies' && <MoviesPage onBack={goHome} />}
            {page === 'works' && <WorksPage onBack={goHome} />}
            {page === 'calendar' && <CalendarPage onBack={goHome} />}
            {page === 'others' && <OthersPage onBack={goHome} />}
          </div>
        )}
      </div>
    </HabitsProvider>
  );
}

export default App;
