import './Candidatess.css';
import { useEffect, useState } from 'react';
import api from '../../services/api';
import { FiMoreVertical, FiDownload, FiTrash2 } from 'react-icons/fi';
import AddCandidateModal from './AddCandidatesModal';
import { toast } from 'react-toastify';

const Candidates = () => {
  const [candidates, setCandidates] = useState([]);
  const [filteredCandidates, setFilteredCandidates] = useState([]);
  const [positions, setPositions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeAction, setActiveAction] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await api.get('candidates/get', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setCandidates(response.data);
        setFilteredCandidates(response.data);

        const positionMap = {};
        response.data.forEach(c => {
          const raw = c.position || '';
          const normalized = raw.trim().toLowerCase();
          if (!positionMap[normalized]) {
            positionMap[normalized] = raw.trim();
          }
        });

        const uniquePositions = Object.values(positionMap);
        setPositions(uniquePositions);
      } catch (error) {
        console.error('Error fetching candidates:', error);
      }
    };

    fetchCandidates();
  }, []);

  useEffect(() => {
    const filtered = candidates.filter(candidate => {
      const statusMatch = statusFilter ? candidate.status === statusFilter : true;
      const positionMatch = positionFilter ? candidate.position === positionFilter : true;
      return statusMatch && positionMatch;
    });
    setFilteredCandidates(filtered);
  }, [statusFilter, positionFilter, candidates]);

  const handleSearch = (e) => {
    if (e.key === 'Enter') {
      const filtered = candidates.filter(candidate =>
        candidate.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCandidates(filtered);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await api.patch(`candidates/update/${id}`, { status: newStatus }, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 200) {
        const updated = candidates.map(candidate =>
          candidate._id === id ? { ...candidate, status: newStatus } : candidate
        );
        setCandidates(updated);
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await api.delete(`candidates/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const updated = candidates.filter(c => c._id !== id);
      setCandidates(updated);
    } catch (err) {
      console.error('Error deleting candidate:', err);
    }
  };

  const handleDownload = async candidate => {
    try {
      const response = await api.get(`candidates/${candidate._id}/resume`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        responseType: 'blob'
      });
      const objectUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = candidate.resumeUrl?.split(/[\\/]/).pop()?.replace(/^\d+-/, '') || 'resume.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      const status = error.response?.status;
      const message = status === 404 ? 'Resume file not found.'
        : status === 401 ? 'Sign in again to download the resume.'
          : 'Could not download the resume. Please try again.';
      toast.error(message);
    }
  };

  const handleAddCandidate = async (formData) => {
    try {
      const token = localStorage.getItem('token');
      await api.post('candidates/create', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      setShowModal(false);
      const updated = await api.get('candidates/get', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCandidates(updated.data);
    } catch (err) {
      console.error('Error adding candidate:', err);
    }
  };

  return (
    <div className="candidates-page">
      <div className="candidates-header">
        <div className="filters">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Status</option>
            <option>New</option>
            <option>Scheduled</option>
            <option>Ongoing</option>
            <option>Selected</option>
            <option>Rejected</option>
          </select>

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
            onKeyDown={handleSearch}
          />
          <button className="add-btn" onClick={() => setShowModal(true)}>
            Add Candidate
          </button>
        </div>
      </div>

      <div className="candidates-table">
        <table>
          <thead>
            <tr>
              <th>Sr no.</th>
              <th>Candidates Name</th>
              <th>Email Address</th>
              <th>Phone Number</th>
              <th>Position</th>
              <th>Status</th>
              <th>Experience</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredCandidates.map((c, idx) => (
              <tr key={c._id}>
                <td>{String(idx + 1).padStart(2, '0')}</td>
                <td>{c.name}</td>
                <td>{c.email}</td>
                <td>{c.phoneNumber}</td>
                <td>{c.position}</td>
                <td>
                  <select
                    value={c.status}
                    className={`status-select ${c.status.toLowerCase()}`}
                    onChange={(e) => handleStatusChange(c._id, e.target.value)}
                  >
                    <option value="New">New</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Selected">Selected</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </td>
                <td>{c.experience}</td>
                <td className="action-cell">
                  <div className="action-wrapper">
                    <FiMoreVertical
                      className="action-icon"
                      onClick={() => setActiveAction(activeAction === c._id ? null : c._id)}
                    />
                    {activeAction === c._id && (
                      <div className="dropdown-actions">
                        <button type="button" onClick={() => handleDownload(c)}><FiDownload /> Download</button>
                        <div onClick={() => handleDelete(c._id)}><FiTrash2 /> Delete</div>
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
        <AddCandidateModal
          onClose={() => setShowModal(false)}
          onSubmit={handleAddCandidate}
        />
      )}
    </div>
  );
};

export default Candidates;
