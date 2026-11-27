import { useEffect, useState } from 'react';
import { authApi } from '../lib/api';
export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  useEffect(() => {
    let active = true;
    authApi.me().then(data => {
      if (active) setUser(data);
    }).catch(error => {
      if (active && error.status !== 401) setSessionError(error.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);
  async function login(email, password) {
    await authApi.login(email, password);
    setUser(await authApi.me());
    setSessionError('');
  }
  async function logout() {
    try {
      await authApi.logout();
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    setUser(null);
  }
  return {
    user,
    loading,
    login,
    logout,
    sessionError,
    clearSession: () => setUser(null)
  };
}
