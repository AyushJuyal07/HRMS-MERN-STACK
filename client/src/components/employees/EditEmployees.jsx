import './EditEmployees.css';
import { useState } from 'react';

const fields = [
  { name: 'name', label: 'Full name', autoComplete: 'name' },
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
  { name: 'phoneNumber', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
  { name: 'department', label: 'Department' },
  { name: 'position', label: 'Position' },
  { name: 'joiningDate', label: 'Joining date', type: 'date' }
];

export default function EmployeeForm({ onClose, onSubmit, initialData }) {
  const [formData, setFormData] = useState(() => Object.fromEntries(
    fields.map(({ name }) => [name, initialData?.[name] || ''])
  ));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = event => {
    const { name, value } = event.target;
    setFormData(previous => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (saving) return;

    const values = Object.fromEntries(
      Object.entries(formData).map(([name, value]) => [name, value.trim()])
    );
    if (Object.values(values).some(value => !value)) {
      setError('Fill in all employee details.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the employee. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="employee-form-title">
        <div className="modal-header">
          <h3 id="employee-form-title">{initialData ? 'Edit Employee Details' : 'Add Employee'}</h3>
          <button type="button" onClick={onClose} className="close-btn" aria-label="Close employee form" disabled={saving}>&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-form" aria-busy={saving}>
          <div className="employee-form-fields">
            {fields.map(({ name, label, type = 'text', autoComplete }) => (
              <label key={name}>
                {label}
                <input
                  name={name}
                  type={name === 'joiningDate' && initialData?.joiningDate && !/^\d{4}-\d{2}-\d{2}$/.test(initialData.joiningDate) ? 'text' : type}
                  autoComplete={autoComplete}
                  value={formData[name]}
                  onChange={handleChange}
                  disabled={saving}
                  required
                />
              </label>
            ))}
          </div>
          {error && <p className="employee-form-error" role="alert">{error}</p>}
          <button type="submit" className="submit-btn" disabled={saving}>
            {saving ? 'Saving…' : initialData ? 'Save Changes' : 'Add Employee'}
          </button>
        </form>
      </section>
    </div>
  );
}
