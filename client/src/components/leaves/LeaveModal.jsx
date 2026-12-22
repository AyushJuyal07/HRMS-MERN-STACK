import './LeaveModal.css';
import { useState } from 'react';

const LeaveModal = ({ onClose, onSubmit, employees }) => {
  const [formData, setFormData] = useState({
    employeeId: '',
    date: '',
    reason: '',
    document: null
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const data = new FormData();
    data.append('employeeId', formData.employeeId);
    data.append('date', formData.date);
    data.append('reason', formData.reason);
    if (formData.document) data.append('document', formData.document);

    setSaving(true);
    setError('');
    try {
      await onSubmit(data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not save the leave request.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>Apply for Leave</h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close leave form" disabled={saving}>×</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form" aria-busy={saving}>
          <div className="row">
            <select
              name="employeeId"
              value={formData.employeeId}
              onChange={handleChange}
              required
            >
              <option value="">Select Employee</option>
              {employees.map(emp => (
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

          {error && <p className="leave-form-error" role="alert">{error}</p>}
          <button type="submit" className="submit-btn" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </form>
      </div>
    </div>
  );
};

export default LeaveModal;
