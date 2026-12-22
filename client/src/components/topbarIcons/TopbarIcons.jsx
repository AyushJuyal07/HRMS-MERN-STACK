import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBell, FiChevronDown, FiMail, FiUser } from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import AccountDialog from './AccountDialog';
import './TopbarIcons.css';

const emptyActivity = { inbox: [], notifications: [] };

const accountRequest = (method, endpoint, data) => api({
  method, url: `auth/me${endpoint}`, data,
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
});

export default function TopbarIcons() {
  const [panel, setPanel] = useState(null);
  const [settings, setSettings] = useState(null);
  const [account, setAccount] = useState(null);
  const [activity, setActivity] = useState(emptyActivity);
  const [activityError, setActivityError] = useState('');
  const [loading, setLoading] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);
  const toolbar = useRef(null);
  const profileButton = useRef(null);

  const refreshActivity = useCallback(async signal => {
    setLoading(true);
    setActivityError('');
    try {
      const { data } = await accountRequest('get', '/activity');
      if (!signal?.aborted) setActivity(data);
    } catch (error) {
      if (!signal?.aborted) setActivityError(error.response?.data?.message || 'Could not load activity.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    refreshActivity(controller.signal);
    return () => controller.abort();
  }, [refreshActivity]);

  useEffect(() => {
    const onPointerDown = event => {
      if (!toolbar.current?.contains(event.target)) setPanel(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const toggle = type => {
    setPanel(current => current === type ? null : type);
    if (type !== 'profile' && panel !== type && !loading) refreshActivity();
  };

  const openSettings = type => {
    setPanel(null);
    setSettings(type);
  };

  const closeSettings = () => {
    setSettings(null);
    profileButton.current?.focus();
  };

  const onAccountSaved = updated => {
    if (updated) setAccount(updated);
    if (settings === 'notifications') refreshActivity();
    closeSettings();
  };

  const markRead = async () => {
    setMarkingRead(true);
    try {
      const { data } = await accountRequest('post', '/notifications/read', { asOf: activity.asOf });
      setActivity(previous => ({ ...previous, readAt: data.readAt }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not mark notifications as read.');
    } finally {
      setMarkingRead(false);
    }
  };

  const isUnread = item => !activity.readAt || Date.parse(item.date) > Date.parse(activity.readAt);
  const unread = activity.notifications.some(isUnread);
  const initials = account?.name?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('');
  const items = panel === 'inbox' ? activity.inbox : activity.notifications;

  return (
    <div className="topbar-icons" ref={toolbar} onKeyDown={event => {
      if (event.key === 'Escape' && panel) {
        toolbar.current?.querySelector('[aria-expanded="true"]')?.focus();
        setPanel(null);
      }
    }}>
      <button type="button" className="topbar-trigger" aria-label="Work inbox" aria-expanded={panel === 'inbox'} onClick={() => toggle('inbox')}>
        <FiMail aria-hidden="true" />
      </button>
      <button type="button" className="topbar-trigger" aria-label={unread ? 'Notifications, unread activity' : 'Notifications'} aria-expanded={panel === 'bell'} onClick={() => toggle('bell')}>
        <FiBell aria-hidden="true" />
        {unread && <span className="topbar-dot" aria-hidden="true" />}
      </button>
      <button type="button" className="topbar-trigger" ref={profileButton} aria-label="Account options" aria-expanded={panel === 'profile'} onClick={() => toggle('profile')}>
        <span className="topbar-avatar" aria-hidden="true">{initials || <FiUser />}</span>
        <FiChevronDown aria-hidden="true" className={panel === 'profile' ? 'topbar-chevron-open' : undefined} />
      </button>

      {panel === 'profile' && (
        <div className="topbar-popover topbar-profile">
          <button type="button" onClick={() => openSettings('profile')}>Edit profile</button>
          <button type="button" onClick={() => openSettings('password')}>Change password</button>
          <button type="button" onClick={() => openSettings('notifications')}>Manage notifications</button>
        </div>
      )}
      {(panel === 'inbox' || panel === 'bell') && (
        <section className="topbar-popover" aria-label={panel === 'inbox' ? 'Work inbox' : 'Notifications'}>
          <div className="topbar-popover-heading">
            <h3>{panel === 'inbox' ? 'Work inbox' : 'Notifications'}</h3>
            {panel === 'bell' && unread && !activityError && (
              <button type="button" onClick={markRead} disabled={markingRead || loading}>Mark all as read</button>
            )}
          </div>
          {activityError ? <p role="alert">{activityError}</p> : loading ? <p role="status">Loading…</p> : (
            items.length ? <ul className="topbar-activity">{items.map(item => (
              <li key={item.id}>
                <Link to={item.destination} onClick={() => setPanel(null)}>
                  <span className={panel === 'bell' && isUnread(item) ? 'topbar-unread' : undefined}>{item.title}</span>
                  <time dateTime={item.date}>{new Date(item.date).toLocaleDateString()}</time>
                </Link>
              </li>
            ))}</ul> : <p>{panel === 'inbox' ? 'No pending leave requests.' : 'No recent activity for your preferences.'}</p>
          )}
        </section>
      )}
      {settings && (
        <AccountDialog type={settings} request={accountRequest} onClose={closeSettings} onSaved={onAccountSaved} />
      )}
    </div>
  );
}
