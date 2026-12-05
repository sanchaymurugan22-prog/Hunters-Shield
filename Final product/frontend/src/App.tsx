import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { AppLayout } from './layouts/AppLayout';
import { AnalystDashboardPage } from './pages/AnalystDashboard/AnalystDashboardPage';
import { AuthPage } from './pages/Authentication/AuthPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { FraudDetectionPage } from './pages/FraudDetection/FraudDetectionPage';
import { LanguagePage } from './pages/Language/LanguagePage';
import { SafetyAssistantPage } from './pages/SafetyAssistant/SafetyAssistantPage';
import { ScamDetectionPage } from './pages/ScamDetection/ScamDetectionPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { SplashPage } from './pages/Splash/SplashPage';
import { TransactionsPage } from './pages/Transactions/TransactionsPage';
import { ProtectedRoute } from './routes/ProtectedRoute';

const PublicAuthRoute: React.FC = () => {
  const { user, loading } = useAuth();
  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }
  return <AuthPage />;
};

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<SplashPage />} />
      <Route path="/language" element={<LanguagePage />} />
      <Route path="/auth" element={<PublicAuthRoute />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/scam-detection" element={<ScamDetectionPage />} />
          <Route path="/fraud-detection" element={<FraudDetectionPage />} />
          <Route path="/assistant" element={<SafetyAssistantPage />} />
          <Route path="/analyst" element={<AnalystDashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
};

export default App;
