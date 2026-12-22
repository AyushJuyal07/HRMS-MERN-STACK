export function getSessionExpiry(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(window.atob(payload));
    return Number.isFinite(exp) ? exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('loginTime');
}

export function expireSession(token) {
  if (!token || localStorage.getItem('token') !== token) return;
  clearSession();
  window.location.replace('/login?session=expired');
}
