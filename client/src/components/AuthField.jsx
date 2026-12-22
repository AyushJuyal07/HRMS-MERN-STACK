import { useId, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

export default function AuthField({ label, type = 'text', icon: Icon, hint, ...inputProps }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const wrapClasses = ['auth-input-wrap', isPassword && 'auth-input-password', Icon && 'auth-input-has-icon']
    .filter(Boolean)
    .join(' ');

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className={wrapClasses}>
        {Icon && <Icon className="auth-input-icon" aria-hidden="true" />}
        <input
          {...inputProps}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-describedby={hint ? hintId : undefined}
          required
        />
        {isPassword && (
          <button type="button" className="auth-password-toggle" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} onClick={() => setVisible(value => !value)}>
            {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
          </button>
        )}
      </div>
      {hint && <p id={hintId} className="auth-hint">{hint}</p>}
    </div>
  );
}
