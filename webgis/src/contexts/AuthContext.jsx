import { createContext, useContext, useState, useEffect } from 'react';
import { login as loginApi } from '../api/endpoints';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('ecostream_token');
    const u = localStorage.getItem('ecostream_user');
    if (token && u) setUser(JSON.parse(u));
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const { data } = await loginApi(email, password);
    localStorage.setItem('ecostream_token', data.access_token);
    localStorage.setItem('ecostream_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('ecostream_token');
    localStorage.removeItem('ecostream_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
