import * as Sentry from '@sentry/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/common/Layout';
import { Toaster } from '@/components/ui/toaster';
import { HomePage } from '@/pages/HomePage';
import { ErrorDemoPage } from '@/pages/ErrorDemoPage';
import { PerformancePage } from '@/pages/PerformancePage';
import { UserPage } from '@/pages/UserPage';
import { ReplayJourneyPage } from '@/pages/ReplayJourneyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ErrorFallback } from '@/components/common/ErrorFallback';

function App() {
  return (
    <BrowserRouter>
      <Sentry.ErrorBoundary
        fallback={ErrorFallback}
        beforeCapture={(scope) => {
          scope.setTag('boundary', 'root');
          scope.setTag('app.version', import.meta.env['PUBLIC_APP_VERSION'] ?? 'unknown');
        }}
      >
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/errors" element={<ErrorDemoPage />} />
            <Route path="/performance" element={<PerformancePage />} />
            <Route path="/user" element={<UserPage />} />
            <Route path="/replay" element={<ReplayJourneyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
        <Toaster />
      </Sentry.ErrorBoundary>
    </BrowserRouter>
  );
}

const AppWithProfiler = Sentry.withProfiler(App, { name: 'App' });
AppWithProfiler.displayName = 'AppWithProfiler';
export default AppWithProfiler;
