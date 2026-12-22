import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiArrowRight, FiLock, FiMail } from 'react-icons/fi';
import api from '../../services/api';
import AuthLayout from '../../components/AuthLayout';
import AuthField from '../../components/AuthField';

export default function Login() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const handleLogin = async event => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError('');

    try {
      const { data: session } = await api.post('/auth/login', {
        email: data.get('email').trim(),
        password: data.get('password')
      });
      localStorage.setItem('token', session.token);
      navigate('/dashboard/candidates', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not sign in. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" description={searchParams.get('session') === 'expired'
      ? 'Your session has expired. Sign in again to continue.'
      : 'Sign in to your HR workspace.'}>
      <form className="auth-form" onSubmit={handleLogin} aria-busy={pending}>
        <AuthField label="Email address" icon={FiMail} name="email" type="email" autoComplete="username" placeholder="you@company.com" />
        <AuthField label="Password" icon={FiLock} name="password" type="password" autoComplete="current-password" placeholder="Enter your password" />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'} <FiArrowRight aria-hidden="true" />
        </button>
      </form>
    </AuthLayout>
  );
}
