import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowRight, FiLock, FiMail, FiUser } from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import AuthLayout from '../../components/AuthLayout';
import AuthField from '../../components/AuthField';

export default function Register() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async event => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const name = data.get('name').trim();
    const email = data.get('email').trim();
    const password = data.get('password');

    if (!name || password !== data.get('confirmPassword')) {
      setError(name ? 'Passwords do not match.' : 'Enter your full name.');
      return;
    }

    setPending(true);
    setError('');
    try {
      await api.post('/auth/register', { name, email, password });
      try {
        const { data: session } = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', session.token);
        navigate('/dashboard', { replace: true });
      } catch {
        toast.info('Account created. Sign in to continue.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create your account. Please try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout register title="Create your account" description="Set up your access to the HR workspace.">
      <form className="auth-form" onSubmit={handleRegister} aria-busy={pending}>
        <AuthField label="Full name" icon={FiUser} name="name" autoComplete="name" placeholder="Your full name" />
        <AuthField label="Email address" icon={FiMail} name="email" type="email" autoComplete="email" placeholder="you@company.com" />
        <AuthField label="Password" icon={FiLock} name="password" type="password" autoComplete="new-password" placeholder="Create a password" hint="Use at least 12 characters." minLength={12} maxLength={128} />
        <AuthField label="Confirm password" icon={FiLock} name="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat your password" minLength={12} maxLength={128} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={pending}>
          {pending ? 'Creating account…' : 'Create account'} <FiArrowRight aria-hidden="true" />
        </button>
      </form>
    </AuthLayout>
  );
}
