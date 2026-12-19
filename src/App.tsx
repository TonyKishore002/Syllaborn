import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { SyllabornProvider } from './hooks/SyllabornProvider';
import { LandingPage } from './pages/LandingPage';

const AppLayout = lazy(() =>
  import('./components/layout/AppLayout').then((m) => ({ default: m.AppLayout }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const CoursesPage = lazy(() =>
  import('./pages/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const CourseDetailPage = lazy(() =>
  import('./pages/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage }))
);
const QuestMapPage = lazy(() =>
  import('./pages/QuestMapPage').then((m) => ({ default: m.QuestMapPage }))
);
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const QuestsPage = lazy(() =>
  import('./pages/QuestsPage').then((m) => ({ default: m.QuestsPage }))
);
const BossFightsPage = lazy(() =>
  import('./pages/BossFightsPage').then((m) => ({ default: m.BossFightsPage }))
);
const RewardsPage = lazy(() =>
  import('./pages/RewardsPage').then((m) => ({ default: m.RewardsPage }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="min-h-screen bg-[#080506] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-[#ff5623]/30 border-t-[#ff5623] animate-spin" />
  </div>
);

export const App: React.FC = () => {
  return (
    <SyllabornProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Landing Page (eager for instant hero & video mount) */}
          <Route path="/" element={<LandingPage />} />

          {/* Authenticated/Local Application Shell */}
          <Route
            element={
              <Suspense fallback={<RouteLoadingFallback />}>
                <AppLayout />
              </Suspense>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/quests" element={<QuestsPage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:courseId" element={<CourseDetailPage />} />
            <Route path="/bosses" element={<BossFightsPage />} />
            <Route path="/rewards" element={<RewardsPage />} />
            <Route path="/quest-map" element={<QuestMapPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </SyllabornProvider>
  );
};

export default App;
