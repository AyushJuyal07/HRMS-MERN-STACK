import { FiBriefcase, FiCalendar, FiUsers } from 'react-icons/fi';
import dashboardPreview from '../img/login-page.png';

export default function AuthLeftPanel() {
  return (
    <aside className="auth-showcase" aria-label="About HRMS">
      <div className="auth-showcase-copy">
        <p className="auth-kicker">YOUR PEOPLE WORKSPACE</p>
        <h2>Good work starts<br />with your people.</h2>
        <p>Manage hiring, employee records, attendance, and leave from one workspace.</p>
      </div>
      <div className="auth-preview" aria-hidden="true">
        <div className="auth-preview-bar"><span /><span /><span /><strong>People dashboard</strong></div>
        <img src={dashboardPreview} alt="" />
      </div>
      <ul className="auth-feature-list">
        <li><FiBriefcase aria-hidden="true" /> Hiring</li>
        <li><FiUsers aria-hidden="true" /> Employees</li>
        <li><FiCalendar aria-hidden="true" /> Attendance & leave</li>
      </ul>
    </aside>
  );
}
