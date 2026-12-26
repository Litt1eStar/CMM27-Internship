import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './lib/auth';
import { ADVISOR_BASE, inAdvisorSection } from './lib/section';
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
  const { pathname } = useLocation();

  if (state === 'loading') return <Splash />;
  if (state === 'offline') return <OfflinePage />;
  if (state === 'signedOut') {
    if (!inAdvisorSection(pathname)) return <LoginPage />;
    // Signing in always opens the dashboard, whichever page the last session ended on.
    return pathname === ADVISOR_BASE ? <LoginPage advisor /> : <Navigate to={ADVISOR_BASE} replace />;
  }
  if (state === 'needsLink') return <LinkStudentPage />;

  const advisor = profile.role === 'ADVISOR';
  const home = advisor ? ADVISOR_BASE : '/';
  const routes = (
    <Routes>
      <Route path={home} element={<AppFrame advisor={advisor} />}>
        <Route index element={advisor ? <AdvisorHomePage /> : <StudentHomePage />} />
        <Route path="companies" element={<DirectoryPage />} />
        <Route path="companies/:id" element={<CompanyPage />} />
        {advisor && <Route path="students/:id" element={<StudentDetailPage />} />}
        {!advisor && <Route path="favorites" element={<FavoritesPage />} />}
        <Route path="me" element={<ProfilePage />} />
      </Route>
      {/* Unknown pages, and the other role's section. */}
      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  );
  return <LoadBoundary fallback={<LoadFailedPage />}><ToastProvider key={profile.id}>{advisor ? <Suspense fallback={<Splash />}>{routes}</Suspense> : <FavoritesProvider>{routes}</FavoritesProvider>}</ToastProvider></LoadBoundary>;
}
