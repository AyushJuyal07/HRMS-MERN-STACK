import { useMemo, useState } from 'react';
import Calendar from 'react-calendar';
import './LeaveCalender.css';

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const dayFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

function calendarDayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function LeaveCalendar({ leaves }) {
  const [visibleMonth, setVisibleMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const approvedByDay = useMemo(() => {
    const days = new Map();
    for (const leave of leaves) {
      if (leave.status !== 'Approved' || typeof leave.date !== 'string') continue;
      // Leave dates are calendar days. Use the same date as the leave table.
      const day = leave.date.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) continue;
      if (!days.has(day)) days.set(day, []);
      days.get(day).push(leave);
    }
    return days;
  }, [leaves]);

  const monthKey = calendarDayKey(visibleMonth).slice(0, 7);
  const selectedDay = selectedDate ? calendarDayKey(selectedDate) : null;
  const visibleDays = selectedDay
    ? [selectedDay]
    : [...approvedByDay.keys()].filter(day => day.startsWith(monthKey)).sort();
  const visibleLeaves = visibleDays.flatMap(day => (
    (approvedByDay.get(day) || []).map(leave => ({ leave, day }))
  ));
  const scope = selectedDay ? dayFormatter.format(new Date(selectedDay)) : monthFormatter.format(visibleMonth);

  return (
    <div className="leave-calendar-container">
      <h3 className="calendar-title">Leave Calendar</h3>
      <Calendar
        minDetail="month"
        onChange={setSelectedDate}
        onActiveStartDateChange={({ activeStartDate, action }) => {
          if (activeStartDate) setVisibleMonth(activeStartDate);
          if (action !== 'onChange') setSelectedDate(null);
        }}
        value={selectedDate}
        tileContent={({ date }) => {
          const count = approvedByDay.get(calendarDayKey(date))?.length || 0;
          return count > 0 && <span className="calendar-count" aria-label={`${count} approved leave requests`}>{count}</span>;
        }}
      />

      <section className="approved-list" aria-labelledby="approved-leaves-title">
        <div className="approved-list-heading">
          <h4 id="approved-leaves-title">Approved Leaves</h4>
          {selectedDay && <button type="button" onClick={() => setSelectedDate(null)}>Show month</button>}
        </div>
        <p className="approved-list-scope">{scope}</p>
        {visibleLeaves.length === 0 ? (
          <p className="no-approvals">No approved leaves for this {selectedDay ? 'date' : 'month'}.</p>
        ) : (
          <div key={selectedDay || monthKey} className="approved-list-scroll" role="region" aria-label="Approved leave entries" tabIndex={0}>
            {visibleLeaves.map(({ leave, day }) => (
              <div key={leave._id} className="approved-item">
                {leave.employee?.profileUrl && <img src={leave.employee.profileUrl} alt="" />}
                <p className="name">{leave.employee?.name || 'Employee unavailable'}</p>
                <time className="leave-date" dateTime={day}>{dayFormatter.format(new Date(day))}</time>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
