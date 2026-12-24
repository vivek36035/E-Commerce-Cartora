import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cartora_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const saveSession = useCallback((token, userData) => {
    localStorage.setItem('cartora_token', token);
    localStorage.setItem('cartora_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('cartora_token');
    localStorage.removeItem('cartora_user');
    setUser(null);
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem('cartora_token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user);
        localStorage.setItem('cartora_user', JSON.stringify(data.user));
      } catch {
        clearSession();
      } finally {
        setLoading(false);
      }
    };
    verifySession();
  }, [clearSession]);

  const register = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/register', payload);
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession]
  );

  const login = useCallback(
    async (email, password) => {
      const { data } = await api.post('/auth/login', { email, password });
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession]
  );

  const adminLogin = useCallback(
    async (email, password) => {
      const { data } = await api.post('/auth/admin-login', { email, password });
      saveSession(data.token, data.user);
      return data.user;
    },
    [saveSession]
  );

  const updateProfile = useCallback(async (payload) => {
    const { data } = await api.put('/auth/profile', payload);
    setUser(data.user);
    localStorage.setItem('cartora_user', JSON.stringify(data.user));
    return data.user;
  }, []);

  const logout = useCallback(() => {
    if (!window.confirm('Are you sure you want to logout?')) {
      return false;
    }
    clearSession();
    return true;
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        register,
        login,
        adminLogin,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
