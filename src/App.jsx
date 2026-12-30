import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import WorkspacePage from './pages/WorkspacePage';

let initialNavigationChecked = false;

function redirectReloadedWorkspace() {
  if (initialNavigationChecked || typeof window === 'undefined') return;
  initialNavigationChecked = true;

  const navigation = window.performance?.getEntriesByType?.('navigation')?.[0];
  if (window.location.pathname === '/workspace' && navigation?.type === 'reload') {
    window.history.replaceState(null, '', '/');
  }
}

export default function App() {
  redirectReloadedWorkspace();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
