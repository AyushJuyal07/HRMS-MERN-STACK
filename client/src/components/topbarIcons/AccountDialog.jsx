import { useEffect, useRef, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { toast } from 'react-toastify';

const titles = {
  profile: 'Edit profile',
  password: 'Change password',
  notifications: 'Manage notifications',
};

export default function AccountDialog({ type, request, onClose, onSaved }) {
  const dialog = useRef(null);
  const [account, setAccount] = useState(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const close = () => {
    dialog.current.close();
    onClose();
  };

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (type === 'password') return;
    let active = true;
    request('get', '').then(({ data }) => {
      if (!active) return;
      setAccount(data.account);
      setEmail(data.account.email);
    }).catch(err => {
      if (active) setError(err.response?.data?.message || 'Could not load account details.');
    });
    return () => { active = false; };
  }, [type, request]);

  const handleSave = async event => {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    let endpoint = '';
    let payload;

    if (type === 'profile') {
      payload = Object.fromEntries(fields);
    } else if (type === 'password') {
      endpoint = '/password';
      const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(fields);
      if (newPassword !== confirmPassword) return setError('The new passwords do not match.');
      payload = { currentPassword, newPassword };
    } else {
      endpoint = '/notifications';
      payload = Object.fromEntries(['candidates', 'employees', 'leaves'].map(category => [category, fields.has(category)]));
    }

    setSaving(true);
    setError('');
    try {
      const { data } = await request('patch', endpoint, payload);
      toast.success(type === 'password' ? 'Password changed.' : 'Changes saved.');
      dialog.current.close();
      onSaved(data.account);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const canEdit = type === 'password' || Boolean(account);

  return (
    <dialog ref={dialog} className="topbar-dialog" aria-labelledby="account-dialog-title" onCancel={event => {
      event.preventDefault();
      if (!saving) close();
    }}>
      <div className="topbar-popover-heading">
        <h2 id="account-dialog-title">{titles[type]}</h2>
        <button type="button" className="topbar-trigger" aria-label="Close" onClick={close} disabled={saving}><FiX aria-hidden="true" /></button>
      </div>
      {!canEdit && !error && <p role="status">Loading account details…</p>}
      {canEdit && (
        <form onSubmit={handleSave}>
          <fieldset disabled={saving}>
            {type === 'profile' && <>
              <label>Full name<input name="name" defaultValue={account.name} autoComplete="name" maxLength={120} required /></label>
              <label>Email address<input name="email" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={254} required /></label>
              {email.trim().toLowerCase() !== account.email && (
                <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
              )}
            </>}
            {type === 'password' && <>
              <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
              <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} required /></label>
              <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required /></label>
              <p className="topbar-dialog-hint">Use at least 12 characters.</p>
            </>}
            {type === 'notifications' && <>
              <legend>Show in the notification bell</legend>
              <label className="topbar-checkbox"><input name="candidates" type="checkbox" defaultChecked={account.notifications.candidates} /> New candidates</label>
              <label className="topbar-checkbox"><input name="employees" type="checkbox" defaultChecked={account.notifications.employees} /> New employees</label>
              <label className="topbar-checkbox"><input name="leaves" type="checkbox" defaultChecked={account.notifications.leaves} /> Leave activity</label>
            </>}
          </fieldset>
          <button type="submit" className="topbar-save" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
        </form>
      )}
      {error && <p className="topbar-error" role="alert">{error}</p>}
    </dialog>
  );
}
