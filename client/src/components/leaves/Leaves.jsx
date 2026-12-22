import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../../services/api';
import LeaveTable from './LeaveTable';
import LeaveCalendar from './LeaveCalender';
import LeaveModal from './LeaveModal';
import './Leaves.css';

export default function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem('token');
    const options = { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal };

    Promise.allSettled([api.get('leaves/get', options), api.get('employees/get', options)])
      .then(([leaveResult, employeeResult]) => {
        if (controller.signal.aborted) return;
        if (leaveResult.status === 'fulfilled') setLeaves(leaveResult.value.data);
        if (employeeResult.status === 'fulfilled') {
          setEmployees(employeeResult.value.data.filter(employee => employee.attendanceStatus?.at(-1)?.status === 'Present'));
        }
        if (leaveResult.status === 'rejected' || employeeResult.status === 'rejected') {
          toast.error('Could not load all leave details.');
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const handleStatusChange = updated => {
    setLeaves(previous => previous.map(leave => (
      leave._id === updated._id ? { ...leave, status: updated.status } : leave
    )));
  };

  const handleAddLeave = async formData => {
    const employee = employees.find(item => item._id === formData.employeeId);
    if (!employee) throw new Error('Select an employee before saving.');

    const token = localStorage.getItem('token');
    const { data } = await api.post('leaves/create', formData, {
      headers: { Authorization: `Bearer ${token}` },
    });

    // The create response contains an employee ID, but the table needs employee details.
    const leave = { ...data.leave, employee };
    setLeaves(previous => [leave, ...previous.filter(item => item._id !== leave._id)]);
    if (statusFilter && statusFilter !== leave.status) setStatusFilter('');
    if (!employee.name.toLowerCase().includes(searchTerm.toLowerCase())) setSearchTerm('');
    toast.success('Leave created successfully');
    setShowModal(false);
  };

  return (
    <div className="leaves-page">
      <div className="leaves-header">
        <div className="filters">
          <select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Status</option>
            <option>Pending</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
          <input
            type="text"
            placeholder="Search"
            aria-label="Search leave requests"
            className="search-input"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button type="button" className="add-btn" onClick={() => setShowModal(true)} disabled={loading}>Apply Leave</button>
      </div>

      <div className="leaves-content">
        <div className="leaves-table-wrapper" role="region" aria-label="Leave requests" tabIndex={0}>
          <LeaveTable
            leaves={leaves}
            searchTerm={searchTerm}
            statusFilter={statusFilter}
            onStatusChange={handleStatusChange}
          />
        </div>
        <div className="leaves-calendar-wrapper">
          <LeaveCalendar leaves={leaves} />
        </div>
      </div>

      {showModal && (
        <LeaveModal
          onClose={() => setShowModal(false)}
          onSubmit={handleAddLeave}
          employees={employees}
        />
      )}
    </div>
  );
}
