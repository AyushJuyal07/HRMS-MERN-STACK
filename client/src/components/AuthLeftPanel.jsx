import { FiBriefcase, FiCalendar, FiCheckCircle, FiUserPlus, FiUsers } from 'react-icons/fi';
import dashboardPreview from '../img/login-page.png';

export default function AuthLeftPanel() {
  return (
    <aside className="auth-showcase" aria-label="About HRMS">
      <div className="auth-showcase-pattern" aria-hidden="true" />
      <div className="auth-showcase-copy">
        <p className="auth-kicker">Your people workspace</p>
        <h2>Good work starts <span>with your people.</span></h2>
        <p>Manage hiring, employee records, attendance, and leave from one workspace.</p>
      </div>

      <div className="auth-stage" aria-hidden="true">
        <div className="auth-preview">
          <div className="auth-preview-bar"><span /><span /><span /><strong>People dashboard</strong></div>
          <img src={dashboardPreview} alt="" />
        </div>
        <div className="auth-float auth-float-top">
          <span className="auth-float-icon"><FiUserPlus /></span>
          <div><strong>New candidate added</strong><small>Ready for screening</small></div>
        </div>
        <div className="auth-float auth-float-bottom">
          <span className="auth-float-icon auth-float-icon-success"><FiCheckCircle /></span>
          <div><strong>Leave approved</strong><small>Team calendar updated</small></div>
        </div>
      </div>

      <ul className="auth-feature-list">
        <li><FiBriefcase aria-hidden="true" /> Hiring</li>
        <li><FiUsers aria-hidden="true" /> Employees</li>
        <li><FiCalendar aria-hidden="true" /> Attendance & leave</li>
      </ul>
    </aside>
  );
}
