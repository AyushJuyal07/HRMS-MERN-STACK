import './LeaveModal.css';
import { useState } from 'react';

const LeaveModal = ({ onClose, onSubmit, employees }) => {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: process.env.REACT_APP_BUSINESS_TIME_ZONE || 'Asia/Kolkata' });
  const presentEmployees = employees.filter(emp => emp.attendanceStatus?.some(entry =>
    new Date(entry.date).toLocaleDateString('en-CA', { timeZone: process.env.REACT_APP_BUSINESS_TIME_ZONE || 'Asia/Kolkata' }) === today && entry.status === 'Present'
  ));

  const [formData, setFormData] = useState({
    employeeId: '',
    date: '',
    reason: '',
    document: null
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = new FormData();
    data.append('employeeId', formData.employeeId);
    data.append('date', formData.date);
    data.append('reason', formData.reason);
    if (formData.document) data.append('document', formData.document);
    onSubmit(data);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>Apply for Leave</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="row">
            <select
              name="employeeId"
              value={formData.employeeId}
              onChange={handleChange}
              required
            >
              <option value="">Select Employee</option>
              {presentEmployees.map(emp => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="row">
            <input
              type="text"
              name="reason"
              placeholder="Reason*"
              value={formData.reason}
              onChange={handleChange}
              required
            />
            <label>Supporting document (PDF, optional)
              <input type="file" accept="application/pdf,.pdf" onChange={e => setFormData(prev => ({ ...prev, document: e.target.files?.[0] || null }))} />
            </label>
          </div>

          <button type="submit" className="submit-btn">Save</button>
        </form>
      </div>
    </div>
  );
};

export default LeaveModal;
