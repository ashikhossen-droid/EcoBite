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
import MarketplacePage from './pages/Marketplace';
import FoodDetailsPage from './pages/FoodDetails';
import RestaurantProfilePage from './pages/RestaurantProfile';
import AboutPage from './pages/About';
import LoginPage from './pages/Login';
import RegisterPage from './pages/Register';
import NotFoundPage from './pages/NotFound';
import UnauthorizedPage from './pages/Unauthorized';
import CustomerDashboard from './features/customer/CustomerDashboard';
import RestaurantDashboard from './features/restaurant/RestaurantDashboard';
import NgoDashboard from './features/ngo/NgoDashboard';
import AdminDashboard from './features/admin/AdminDashboard';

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
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/foods/:id" element={<FoodDetailsPage />} />
          <Route path="/restaurants/:id" element={<RestaurantProfilePage />} />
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
      </main>
      <div className="pb-14 md:pb-0">
        <Footer />
      </div>
      <ScrollToTopButton />
      <MobileBottomNav />
    </div>
  );
}
