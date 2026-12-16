import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const Session = createContext(null);
export const useSession = () => useContext(Session);
export const homeFor = (role) => ({ Doctor: '/appointments', Billing: '/billing' })[role] || '/';
export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {})
      .finally(() => setLoading(false));
    const expire = () => setUser(null);
    window.addEventListener('wardwell:expired', expire);
    return () => window.removeEventListener('wardwell:expired', expire);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4200);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <Session.Provider value={{ user, setUser, loading, notice, notify: setNotice }}>
      {children}
    </Session.Provider>
  );
}
