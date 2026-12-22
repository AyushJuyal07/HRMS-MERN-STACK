import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { FiMoreVertical, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { toast } from 'react-toastify';
import EmployeeForm from './EditEmployees';
import './Employees.css';

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [positionFilter, setPositionFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeAction, setActiveAction] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [currentEmployee, setCurrentEmployee] = useState(null);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await api.get('employees/get');
        setEmployees(response.data);

      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not load employees');
      }
    };

    fetchEmployees();
  }, []);

  const positions = Array.from(new Set(employees.map(employee => employee.position).filter(Boolean))).sort();

  const filteredEmployees = useMemo(() => employees.filter(emp =>
    (!positionFilter || emp.position === positionFilter) &&
    [emp.name, emp.email, emp.position, emp.department].some(value => value?.toLowerCase().includes(searchTerm.trim().toLowerCase()))
  ), [employees, positionFilter, searchTerm]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`employees/${id}`);
      const updated = employees.filter(e => e._id !== id);
      setEmployees(updated);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete employee');
    }
  };

  // Errors propagate to EmployeeForm, which shows them inside the form.
  const handleSaveEmployee = async formData => {
    if (currentEmployee) {
      const { data } = await api.patch(`employees/update/${currentEmployee._id}`, formData);
      setEmployees(previous => previous.map(employee => (
        employee._id === data.employee._id ? data.employee : employee
      )));
      toast.success('Employee updated');
    } else {
      const { data } = await api.post('employees/create', formData);
      setEmployees(previous => [data.employee, ...previous]);
      setSearchTerm('');
      setPositionFilter('');
      toast.success('Employee added');
    }
    setShowModal(false);
    setActiveAction(null);
  };

  return (
    <div className="candidates-page">
      <div className="candidates-header">
        <div className="filters">
          <select value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)}>
            <option value="">Position</option>
            {positions.map(pos => (
              <option key={pos}>{pos}</option>
            ))}
          </select>
        </div>

        <div className="right-tools">
          <input
            type="text"
            placeholder="Search"
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="button" className="add-btn" onClick={() => {
            setCurrentEmployee(null);
            setShowModal(true);
          }}>
            Add Employee
          </button>
        </div>
      </div>

      <div className="candidates-table">
        <table>
          <thead>
            <tr>
              <th>Profile</th>
              <th>Employee Name</th>
              <th>Email Address</th>
              <th>Phone Number</th>
              <th>Position</th>
              <th>Department</th>
              <th>Date of Joining</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.map((e) => (
              <tr key={e._id}>
                <td>
                  <img className='profileImage'
                    src={e.profileUrl || 'https://img.freepik.com/premium-vector/avatar-profile-icon-flat-style-female-user-profile-vector-illustration-isolated-background-women-profile-sign-business-concept_157943-38866.jpg?semt=ais_hybrid&w=740'}
                    alt="Profile"
                  />
                </td>
                <td>{e.name}</td>
                <td>{e.email}</td>
                <td>{e.phoneNumber}</td>
                <td>{e.position}</td>
                <td>{e.department}</td>
                <td>{e.joiningDate}</td>
                <td className="action-cell">
                  <div className="action-wrapper">
                    <FiMoreVertical
                      className="action-icon"
                      onClick={() => setActiveAction(activeAction === e._id ? null : e._id)}
                    />
                    {activeAction === e._id && (
                      <div className="dropdown-actions employee-actions">
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentEmployee(e);
                            setShowModal(true);
                          }}
                        >
                          <FiEdit2 aria-hidden="true" /> Edit
                        </button>
                        <button type="button" className="employee-action-delete" onClick={() => handleDelete(e._id)}>
                          <FiTrash2 aria-hidden="true" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showModal && (
        <EmployeeForm
          onClose={() => setShowModal(false)}
          onSubmit={handleSaveEmployee}
          initialData={currentEmployee}
        />
      )}
    </div>
  );
};

export default Employees;

