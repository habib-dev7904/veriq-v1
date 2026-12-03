import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import { EmptyState, LinkButton } from './components/ui';
import AuthPage from './pages/AuthPage';
import Agents from './pages/Agents';
import Dashboard from './pages/Dashboard';
import NewAgent from './pages/NewAgent';
import NewTest from './pages/NewTest';
import RunDetail from './pages/RunDetail';
import Runs from './pages/Runs';
import TestDetail from './pages/TestDetail';
import Tests from './pages/Tests';
import { useAuth } from './lib/AuthContext';

function ProtectedLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="grid min-h-screen place-items-center text-sm text-muted">Loading your workspace…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<ProtectedLayout />}>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/new" element={<NewTest />} />
          <Route path="tests/:id" element={<TestDetail />} />
          <Route path="agents" element={<Agents />} />
          <Route path="agents/new" element={<NewAgent />} />
          <Route path="runs" element={<Runs />} />
          <Route path="runs/:id" element={<RunDetail />} />
          <Route path="*" element={<EmptyState title="Page not found" action={<LinkButton to="/">Back to dashboard</LinkButton>} />} />
        </Route>
      </Route>
    </Routes>
  );
}
