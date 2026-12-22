import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { expireSession, getSessionExpiry } from '../services/session';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  useEffect(() => {
    if (!token) return;
    let timeoutId;

    const checkSession = () => {
      clearTimeout(timeoutId);
      const currentToken = localStorage.getItem('token');
      if (!currentToken) {
        window.location.replace('/login');
        return;
      }
      const remaining = getSessionExpiry(currentToken) - Date.now();
      if (remaining <= 0) {
        expireSession(currentToken);
        return;
      }
      timeoutId = setTimeout(checkSession, Math.min(remaining, 2_147_483_647));
    };
    const onStorage = event => {
      if (event.key === 'token' || event.key === null) checkSession();
    };

    checkSession();
    document.addEventListener('visibilitychange', checkSession);
    window.addEventListener('storage', onStorage);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', checkSession);
      window.removeEventListener('storage', onStorage);
    };
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;
  return getSessionExpiry(token) > Date.now() ? children : null;
};

export default PrivateRoute;


