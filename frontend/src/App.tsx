import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { getDashboardPathForRole } from './utils/roles';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import HomePage from './pages/Home';

const MarketplacePage = lazy(() => import('./pages/Marketplace'));
const FoodDetailsPage = lazy(() => import('./pages/FoodDetails'));
const RestaurantProfilePage = lazy(() => import('./pages/RestaurantProfile'));
const SupportPage = lazy(() => import('./pages/Support'));
const RequestStorePage = lazy(() => import('./pages/RequestStore'));
const AboutPage = lazy(() => import('./pages/About'));
const LoginPage = lazy(() => import('./pages/Login'));
const RegisterPage = lazy(() => import('./pages/Register'));
const NotFoundPage = lazy(() => import('./pages/NotFound'));
const UnauthorizedPage = lazy(() => import('./pages/Unauthorized'));
const CustomerDashboard = lazy(() => import('./features/customer/CustomerDashboard'));
const RestaurantDashboard = lazy(() => import('./features/restaurant/RestaurantDashboard'));
const NgoDashboard = lazy(() => import('./features/ngo/NgoDashboard'));
const AdminDashboard = lazy(() => import('./features/admin/AdminDashboard'));

function DashboardRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <LoadingSkeleton variant="list" count={3} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDashboardPathForRole(user.role)} replace />;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col bg-soft-bg text-dark-text">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-10">
              <LoadingSkeleton variant="list" count={4} />
            </div>
          }
        >
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/foods/:id" element={<FoodDetailsPage />} />
          <Route path="/restaurants/:id" element={<RestaurantProfilePage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/request-store" element={<RequestStorePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          <Route path="/dashboard" element={<DashboardRedirect />} />

          <Route
            path="/customer/*"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/restaurant/*"
            element={
              <ProtectedRoute allowedRoles={['RESTAURANT']}>
                <RestaurantDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ngo/*"
            element={
              <ProtectedRoute allowedRoles={['NGO']}>
                <NgoDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <div className="pb-14 md:pb-0">
        <Footer />
      </div>
      <ScrollToTopButton />
      <MobileBottomNav />
    </div>
  );
}
