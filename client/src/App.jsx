import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './lib/auth';
import { FavoritesProvider } from './lib/useFavorites';
import AppFrame from './components/AppFrame';
import LoadBoundary from './components/LoadBoundary';
import { ToastProvider } from './components/Toast';
import { LoadFailedPage, OfflinePage, Splash } from './pages/GatePages';
import LoginPage from './pages/login/LoginPage';
import LinkStudentPage from './pages/LinkStudentPage';
import ProfilePage from './pages/ProfilePage';
import StudentHomePage from './pages/student/StudentHomePage';
import DirectoryPage from './pages/companies/DirectoryPage';
import CompanyPage from './pages/companies/CompanyPage';
import FavoritesPage from './pages/companies/FavoritesPage';

// Students never download the advisor pages.
const advisorPages = () => import('./pages/advisor');
const AdvisorHomePage = lazy(async () => ({ default: (await advisorPages()).AdvisorHomePage }));
const StudentDetailPage = lazy(async () => ({ default: (await advisorPages()).StudentDetailPage }));

export default function App() {
  const { state, profile } = useAuth();

  if (state === 'loading') return <Splash />;
  if (state === 'offline') return <OfflinePage />;
  if (state === 'signedOut') return <LoginPage />;
  if (state === 'needsLink') return <LinkStudentPage />;

  const advisor = profile.role === 'ADVISOR';
  const routes = (
    <Routes>
      <Route element={<AppFrame advisor={advisor} />}>
        <Route path="/" element={advisor ? <AdvisorHomePage /> : <StudentHomePage />} />
        <Route path="/companies" element={<DirectoryPage />} />
        <Route path="/companies/:id" element={<CompanyPage />} />
        {advisor && <Route path="/students/:id" element={<StudentDetailPage />} />}
        {!advisor && <Route path="/favorites" element={<FavoritesPage />} />}
        <Route path="/me" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
  return <LoadBoundary fallback={<LoadFailedPage />}><ToastProvider>{advisor ? <Suspense fallback={<Splash />}>{routes}</Suspense> : <FavoritesProvider>{routes}</FavoritesProvider>}</ToastProvider></LoadBoundary>;
}
