import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicOnlyRoute from './components/auth/PublicOnlyRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import EditProfilePage from './pages/EditProfilePage';
import FarmsPage from './pages/FarmsPage';
import AddFarmPage from './pages/AddFarmPage';
import EditFarmPage from './pages/EditFarmPage';
import FarmDetailsPage from './pages/FarmDetailsPage';
import SoilAnalysisPage from './pages/SoilAnalysisPage';
import CropRecommendationPage from './pages/CropRecommendationPage';
import CropHistoryPage from './pages/CropHistoryPage';
import WeatherPage from './pages/WeatherPage';
import FertilizerAdvisoryPage from './pages/FertilizerAdvisoryPage';
import IrrigationAdvisoryPage from './pages/IrrigationAdvisoryPage';
import DiseaseDetectionPage from './pages/DiseaseDetectionPage';
import YieldPredictionPage from './pages/YieldPredictionPage';
import ModulePlaceholderPage from './pages/ModulePlaceholderPage';

const UPCOMING_MODULE_PATHS = [
  '/assistant',
];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile/edit"
        element={
          <ProtectedRoute>
            <EditProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/farms"
        element={
          <ProtectedRoute>
            <FarmsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farms/new"
        element={
          <ProtectedRoute>
            <AddFarmPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farms/:id"
        element={
          <ProtectedRoute>
            <FarmDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farms/:id/edit"
        element={
          <ProtectedRoute>
            <EditFarmPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/soil"
        element={
          <ProtectedRoute>
            <SoilAnalysisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/crop-recommendation"
        element={
          <ProtectedRoute>
            <CropRecommendationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/crop-history"
        element={
          <ProtectedRoute>
            <CropHistoryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/weather"
        element={
          <ProtectedRoute>
            <WeatherPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/fertilizer-advisory"
        element={
          <ProtectedRoute>
            <FertilizerAdvisoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/irrigation-advisory"
        element={
          <ProtectedRoute>
            <IrrigationAdvisoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/disease-detection"
        element={
          <ProtectedRoute>
            <DiseaseDetectionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/yield-prediction"
        element={
          <ProtectedRoute>
            <YieldPredictionPage />
          </ProtectedRoute>
        }
      />
      <Route path="/fertilizer" element={<Navigate to="/fertilizer-advisory" replace />} />
      <Route path="/irrigation" element={<Navigate to="/irrigation-advisory" replace />} />

      {UPCOMING_MODULE_PATHS.map((path) => (
        <Route
          key={path}
          path={path}
          element={
            <ProtectedRoute>
              <ModulePlaceholderPage path={path} />
            </ProtectedRoute>
          }
        />
      ))}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
