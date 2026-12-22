import { useId, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

export default function AuthField({ label, type = 'text', ...inputProps }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className={isPassword ? 'auth-input-wrap auth-input-password' : 'auth-input-wrap'}>
        <input {...inputProps} id={id} type={isPassword && visible ? 'text' : type} required />
        {isPassword && (
          <button type="button" className="auth-password-toggle" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} onClick={() => setVisible(value => !value)}>
            {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}
