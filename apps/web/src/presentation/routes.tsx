import { Spin } from 'antd';
import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../application/auth/auth-context';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Páginas protegidas con carga diferida (code-splitting): las que usan @ant-design/charts
// quedan en chunks aparte y no inflan el bundle inicial (Principio VI, mobile-first).
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const IncomesPage = lazy(() => import('./pages/incomes/IncomesPage').then((m) => ({ default: m.IncomesPage })));
const RecurringIncomesPage = lazy(() => import('./pages/recurring-incomes/RecurringIncomesPage').then((m) => ({ default: m.RecurringIncomesPage })));
const ExpensesPage = lazy(() => import('./pages/expenses/ExpensesPage').then((m) => ({ default: m.ExpensesPage })));
const DaughterExpensesPage = lazy(() => import('./pages/expenses/DaughterExpensesPage').then((m) => ({ default: m.DaughterExpensesPage })));
const LoansPage = lazy(() => import('./pages/loans/LoansPage').then((m) => ({ default: m.LoansPage })));
const DebtsPage = lazy(() => import('./pages/debts/DebtsPage').then((m) => ({ default: m.DebtsPage })));
const BusinessesPage = lazy(() => import('./pages/businesses/BusinessesPage').then((m) => ({ default: m.BusinessesPage })));
const StoresPage = lazy(() => import('./pages/stores/StoresPage').then((m) => ({ default: m.StoresPage })));
const SubscriptionsPage = lazy(() => import('./pages/subscriptions/SubscriptionsPage').then((m) => ({ default: m.SubscriptionsPage })));
const ServicesPage = lazy(() => import('./pages/services/ServicesPage').then((m) => ({ default: m.ServicesPage })));
const ReportPage = lazy(() => import('./pages/reports/ReportPage').then((m) => ({ default: m.ReportPage })));
const ComparisonPage = lazy(() => import('./pages/reports/ComparisonPage').then((m) => ({ default: m.ComparisonPage })));
const CategoriesPage = lazy(() => import('./pages/categories/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const AccountsPage = lazy(() => import('./pages/accounts/AccountsPage').then((m) => ({ default: m.AccountsPage })));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function Centered(): JSX.Element {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <Spin size="large" />
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }): JSX.Element {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return <Centered />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function AppRoutes(): JSX.Element {
  return (
    <Suspense fallback={<Centered />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/incomes" element={<IncomesPage />} />
          <Route path="/recurring-incomes" element={<RecurringIncomesPage />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/expenses/daughter" element={<DaughterExpensesPage />} />
          <Route path="/loans" element={<LoansPage />} />
          <Route path="/debts" element={<DebtsPage />} />
          <Route path="/businesses" element={<BusinessesPage />} />
          <Route path="/stores" element={<StoresPage />} />
          <Route path="/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/reports" element={<ReportPage />} />
          <Route path="/reports/comparison" element={<ComparisonPage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
