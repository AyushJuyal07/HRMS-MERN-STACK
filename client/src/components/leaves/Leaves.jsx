import { useEffect, useState } from 'react';
import './Leaves.css';
import api from '../../services/api';
import LeaveTable from './LeaveTable';
import LeaveCalendar from './LeaveCalender';
import LeaveModal from './LeaveModal';
import { toast } from 'react-toastify';


const Leaves = () => {
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLeaves();
    fetchEmployees();
  }, []);


const fetchLeaves = async () => {
  try {
    const res = await api.get('leaves/get');
    setLeaves(res.data);
  } catch (err) {
    toast.error(err.response?.data?.message || 'Could not load leave requests');
  }
};


const handleStatusChange = async () => {
  await fetchLeaves(); // Refresh after status update
};


  const fetchEmployees = async () => {
    try {
      const res = await api.get('employees/get');
      const presentEmployees = res.data.filter(emp => {
        const today = new Date().toLocaleDateString('en-CA', { timeZone: process.env.REACT_APP_BUSINESS_TIME_ZONE || 'Asia/Kolkata' });
        const entry = emp.attendanceStatus?.find(item => new Date(item.date).toLocaleDateString('en-CA', { timeZone: process.env.REACT_APP_BUSINESS_TIME_ZONE || 'Asia/Kolkata' }) === today);
        return entry?.status === 'Present';
      });
      setEmployees(presentEmployees);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load employees');
    }
  };

const handleAddLeave = async (formData) => {
  try {
    const response = await api.post('leaves/create', formData);

    const newLeave = response.data.leave;

    // Append the new leave to the current state immediately
    setLeaves(prev => [...prev, newLeave]);

    toast.success('Leave created successfully');
    setShowModal(false);
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to create leave');
  }
};


  return (
    <div className="leaves-page">
      <div className="leaves-header">
        <div className="filters">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Status</option>
            <option>Pending</option>
            <option>Approved</option>
            <option>Rejected</option>
          </select>
          <input
            type="text"
            placeholder="Search"
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="add-btn" onClick={() => setShowModal(true)}>Apply Leave</button>
      </div>

      <div className="leaves-content">
        <div className="leaves-table-wrapper">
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
};

export default Leaves;


