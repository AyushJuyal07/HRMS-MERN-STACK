import { Link } from 'react-router-dom';
import { FiLayers } from 'react-icons/fi';
import AuthLeftPanel from './AuthLeftPanel';
import '../pages/login/Login.css';

export default function AuthLayout({ register = false, title, description, children }) {
  return (
    <main className="auth-layout">
      <section className="auth-access" aria-labelledby="auth-title">
        <div className="auth-access-glow" aria-hidden="true" />
        <Link className="auth-brand" to="/login">
          <span className="auth-brand-icon"><FiLayers aria-hidden="true" /></span>
          HRMS
        </Link>
        <div className="auth-content">
          <div className="auth-card">
            <h1 id="auth-title">{title}</h1>
            <p className="auth-description">{description}</p>
            {children}
          </div>
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to HRMS?'}{' '}
            <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </div>
        <p className="auth-footnote">HR workspace · Candidates, employees, attendance and leave</p>
      </section>
      <AuthLeftPanel />
    </main>
  );
}
