import './Candidatess.css';
import { useEffect, useMemo, useState } from 'react';
import api, { downloadFile } from '../../services/api';
import { FiMoreVertical, FiDownload, FiTrash2 } from 'react-icons/fi';
import AddCandidateModal from './AddCandidatesModal';
import { toast } from 'react-toastify';
import CandidateAiPanel from './CandidateAiPanel';
import AiWritingAssistant from './AiWritingAssistant';

const Candidates = () => {
  const [candidates, setCandidates] = useState([]);
  const [positions, setPositions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeAction, setActiveAction] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [addingCandidate, setAddingCandidate] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState(null);
  const [aiSearching, setAiSearching] = useState(false);
  const [aiCandidate, setAiCandidate] = useState(null);
  const [showWritingAssistant, setShowWritingAssistant] = useState(false);

  useEffect(() => {
    const fetchCandidates = async () => {
      try {
        const response = await api.get('candidates/get');
        setCandidates(response.data);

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
        toast.error(error.response?.data?.message || 'Could not load candidates');
      }
    };

    fetchCandidates();
  }, []);

  const sourceCandidates = aiSearchResults === null ? candidates : aiSearchResults.map(result => result.candidate);
  const filteredCandidates = useMemo(() => sourceCandidates.filter(candidate =>
    (!statusFilter || candidate.status === statusFilter) &&
    (!positionFilter || candidate.position === positionFilter) &&
    (aiSearchResults !== null || [candidate.name, candidate.email, candidate.position].some(value => value?.toLowerCase().includes(searchTerm.trim().toLowerCase())))
  ), [sourceCandidates, statusFilter, positionFilter, searchTerm, aiSearchResults]);

  const runAiSearch = async () => {
    if (!searchTerm.trim()) return toast.info('Enter a natural-language query first');
    try {
      setAiSearching(true);
      setAiSearchResults(null);
      const response = await api.post('candidates/ai-search', { query: searchTerm, status: statusFilter, position: positionFilter });
      setAiSearchResults(response.data.results);
      if (!response.data.results.length) toast.info('No analyzed resumes matched. Analyze candidate resumes and try again.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'AI candidate search is unavailable');
    } finally { setAiSearching(false); }
  };

  const updateAiCandidate = updated => {
    setAiCandidate(updated);
    setCandidates(previous => previous.map(candidate => candidate._id === updated._id ? updated : candidate));
    setAiSearchResults(previous => previous?.map(result => result.candidate._id === updated._id ? { ...result, candidate: updated } : result) ?? null);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const response = await api.patch(`candidates/update/${id}`, { status: newStatus });

      if (response.status === 200) {
        const updated = candidates.map(candidate =>
          candidate._id === id ? { ...candidate, status: newStatus } : candidate
        );
        setCandidates(updated);
        setAiSearchResults(previous => previous?.map(result => result.candidate._id === id
          ? { ...result, candidate: { ...result.candidate, status: newStatus } }
          : result) ?? null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update candidate status');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`candidates/${id}`);
      const updated = candidates.filter(c => c._id !== id);
      setCandidates(updated);
      setAiSearchResults(previous => previous?.filter(result => result.candidate._id !== id) ?? null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete candidate');
    }
  };

  const handleDownload = async id => {
    try { await downloadFile(`candidates/${id}/resume`); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not download resume'); }
  };

  const handleAddCandidate = async (formData) => {
    try {
      setAddingCandidate(true);
      await api.post('candidates/create', formData);
      setShowModal(false);
      const updated = await api.get('candidates/get');
      setCandidates(updated.data);
      setPositions(previous => {
        const positionMap = new Map(previous.map(position => [position.toLowerCase(), position]));
        updated.data.forEach(candidate => {
          const position = candidate.position?.trim();
          if (position) positionMap.set(position.toLowerCase(), positionMap.get(position.toLowerCase()) || position);
        });
        return [...positionMap.values()];
      });
      toast.success('Candidate added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add candidate');
    } finally { setAddingCandidate(false); }
  };

  return (
    <div className="candidates-page">
      <div className="candidates-header">
        <div className="filters">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setAiSearchResults(null); }}>
            <option value="">Status</option>
            <option>New</option>
            <option>Scheduled</option>
            <option>Ongoing</option>
            <option>Selected</option>
            <option>Rejected</option>
          </select>

          <select value={positionFilter} onChange={(e) => { setPositionFilter(e.target.value); setAiSearchResults(null); }}>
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
            onChange={(e) => { setSearchTerm(e.target.value); setAiSearchResults(null); }}
          />
          <button className="ai-secondary-button" onClick={runAiSearch} disabled={aiSearching}>{aiSearching ? 'Searching…' : 'Search with AI'}</button>
          <button className="ai-primary-button" onClick={() => setShowWritingAssistant(true)}>HR writing assistant</button>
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
              {aiSearchResults !== null && <th>AI match</th>}
              <th>AI</th>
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
                {aiSearchResults !== null && <td>{Math.round((aiSearchResults.find(result => result.candidate._id === c._id)?.score || 0) * 100)}%</td>}
                <td><button type="button" className="ai-row-button" onClick={() => setAiCandidate(c)}>{c.aiAnalysis?.summary ? 'Review AI' : 'Analyze'}</button></td>
                <td className="action-cell">
                  <div className="action-wrapper">
                    <FiMoreVertical
                      className="action-icon"
                      onClick={() => setActiveAction(activeAction === c._id ? null : c._id)}
                    />
                    {activeAction === c._id && (
                      <div className="dropdown-actions">
                        <button type="button" onClick={() => handleDownload(c._id)}><FiDownload /> Download</button>
                        <div onClick={() => handleDelete(c._id)}><FiTrash2 /> Delete</div>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCandidates.length === 0 && <div className="empty-state">{aiSearchResults === null ? 'No candidates found.' : 'No analyzed candidates matched this search.'}</div>}
      </div>

      {showModal && (
        <AddCandidateModal
          onClose={() => setShowModal(false)}
          onSubmit={handleAddCandidate}
          saving={addingCandidate}
        />
      )}
      {aiCandidate && <CandidateAiPanel candidate={aiCandidate} onClose={() => setAiCandidate(null)} onUpdated={updateAiCandidate} />}
      {showWritingAssistant && <AiWritingAssistant onClose={() => setShowWritingAssistant(false)} />}
    </div>
  );
};

export default Candidates;
