import { useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { useLocation, useNavigate, Routes, Route } from 'react-router-dom';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AuthPage from './pages/AuthPage';
import ChatPage from './pages/ChatPage';
import LogoLoader from './components/LogoLoader';
import './App.css';
export default function App() {
  const auth = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const route = location.pathname + location.search;
  const page = route.split('?')[0];
  useEffect(() => {
    if (!auth.loading && (page === '/' || (page === '/chat' || page.startsWith('/chat/')) && !auth.user)) navigate(auth.user ? '/chat' : '/login', { replace: true });
    if (!auth.loading && auth.user && ['/login', '/register'].includes(page)) navigate('/chat', { replace: true });
  }, [auth.loading, auth.user, page, navigate]);
  if (auth.loading) return <main className="grid h-dvh place-items-center overflow-hidden bg-page"><LogoLoader label="Opening MainChatbot" /></main>;
  return <Routes>
    <Route path="/reset-password" element={<ResetPasswordPage key={route} auth={auth} />} />
    <Route path="/chat/:threadId?" element={auth.user ? <ChatPage key={auth.user.id} auth={auth} /> : null} />
    <Route path="*" element={<AuthPage key={route} page={page} auth={auth} />} />
  </Routes>;
}
