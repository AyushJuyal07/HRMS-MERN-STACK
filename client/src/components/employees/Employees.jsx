import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { FiMoreVertical, FiEdit2, FiTrash2 } from 'react-icons/fi';
import EditEmpoyees from './EditEmployees';
import './Employees.css';
import { toast } from 'react-toastify';

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [positions, setPositions] = useState([]);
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

        const positionMap = {};
        response.data.forEach(e => {
          const raw = e.position || '';
          const normalized = raw.trim().toLowerCase();
          if (!positionMap[normalized]) {
            positionMap[normalized] = raw.trim();
          }
        });

        const uniquePositions = Object.values(positionMap);
        setPositions(uniquePositions);
      } catch (error) {
        toast.error(error.response?.data?.message || 'Could not load employees');
      }
    };

    fetchEmployees();
  }, []);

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

  const handleSaveEmployee = async updatedData => {
    try {
      if (currentEmployee) {
        const response = await api.patch(`employees/update/${currentEmployee._id}`, updatedData);
        setEmployees(previous => previous.map(emp => emp._id === currentEmployee._id ? response.data.employee : emp));
      } else {
        const response = await api.post('employees/create', updatedData);
        setEmployees(previous => [response.data.employee, ...previous]);
        setPositions(previous => previous.some(position => position.toLowerCase() === response.data.employee.position.toLowerCase()) ? previous : [...previous, response.data.employee.position]);
      }
      setShowModal(false);
      setCurrentEmployee(null);
      toast.success(currentEmployee ? 'Employee updated' : 'Employee added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save employee');
    }
  };

  return (
    <div className="candidates-page">
      <div className="candidates-header">
        <div className="filters">
          <select value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)}>
            <option value="">Position</option>
            {positions.map((pos, i) => (
              <option key={i}>{pos}</option>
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
          <button className="add-btn" onClick={() => { setCurrentEmployee(null); setShowModal(true); }}>Add Employee</button>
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
                      <div className="dropdown-actions">
                        <button
                          className="dropdown-button"
                          onClick={() => {
                            setCurrentEmployee(e);
                            setShowModal(true);
                          }}
                        >
                          <FiEdit2 /> Edit
                        </button>
                        <div className="dropdown-button" onClick={() => handleDelete(e._id)}>
                          <FiTrash2 /> Delete
                        </div>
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
        <EditEmpoyees
          onClose={() => setShowModal(false)}
          onSubmit={handleSaveEmployee}
          initialData={currentEmployee}
        />
      )}
    </div>
  );
};

export default Employees;

