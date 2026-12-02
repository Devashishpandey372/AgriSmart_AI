import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ModulePlaceholderPage from './pages/ModulePlaceholderPage';

const MODULE_PATHS = [
  '/farms',
  '/soil',
  '/crop-recommendation',
  '/fertilizer',
  '/weather',
  '/irrigation',
  '/disease-detection',
  '/yield-prediction',
  '/assistant',
  '/profile',
];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />

      {MODULE_PATHS.map((path) => (
        <Route key={path} path={path} element={<ModulePlaceholderPage path={path} />} />
      ))}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
