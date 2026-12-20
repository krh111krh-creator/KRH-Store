import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LanguageProvider } from './contexts/LanguageContext';
import { ToastProvider } from './contexts/ToastContext';
import { SiteSettingsProvider } from './contexts/SiteSettingsContext';
import { AuthProvider } from './contexts/AuthContext';
import { MaintenanceGate } from './components/common/MaintenanceGate';
import { AuthModal } from './components/auth/AuthModal';
import { StorefrontPage } from './pages/StorefrontPage';
import { AppDetailsPage } from './pages/AppDetailsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ToastProvider>
          <SiteSettingsProvider>
            <AuthProvider>
              <BrowserRouter>
                <MaintenanceGate>
                  <Routes>
                    <Route path="/" element={<StorefrontPage />} />
                    <Route path="/app/:id" element={<AppDetailsPage />} />
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </MaintenanceGate>
                <AuthModal />
              </BrowserRouter>
            </AuthProvider>
          </SiteSettingsProvider>
        </ToastProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};

export default App;
