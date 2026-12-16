import { useEffect, useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import './AiFeatures.css';

const templates = {
  'job-description': {
    title: 'Job description',
    fields: [
      ['title', 'Job title', 'text'], ['department', 'Department', 'text'], ['seniority', 'Seniority / level', 'text'],
      ['mustHaveSkills', 'Required skills', 'textarea'], ['responsibilities', 'Responsibilities', 'textarea']
    ]
  },
  'interview-follow-up': {
    title: 'Interview follow-up',
    fields: [
      ['candidateName', 'Candidate name', 'text'], ['position', 'Position', 'text'], ['tone', 'Tone', 'text'],
      ['interviewDate', 'Interview date', 'text'], ['nextSteps', 'Confirmed next steps', 'textarea']
    ]
  },
  'leave-policy-explanation': {
    title: 'Leave-policy explanation',
    fields: [['policyText', 'Your approved policy text', 'textarea'], ['scenario', 'Scenario to explain', 'textarea'], ['tone', 'Tone', 'text']]
  }
};

const AiWritingAssistant = ({ onClose }) => {
  const [type, setType] = useState('job-description');
  const [fields, setFields] = useState({});
  const [draft, setDraft] = useState('');
  const [working, setWorking] = useState(false);
  const [availability, setAvailability] = useState(null);
  const template = templates[type];

  useEffect(() => {
    api.get('ai/status').then(response => setAvailability(response.data)).catch(() => {});
  }, []);

  const changeTemplate = value => { setType(value); setFields({}); setDraft(''); };

  const generate = async event => {
    event.preventDefault();
    setWorking(true);
    try {
      const response = await api.post('ai/draft', { type, fields });
      setDraft(response.data.draft);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not create draft');
    } finally { setWorking(false); }
  };

  const copyDraft = async () => {
    try { await navigator.clipboard.writeText(draft); toast.success('Draft copied'); }
    catch { toast.error('Clipboard access is unavailable'); }
  };

  return (
    <div className="ai-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="ai-panel ai-writing-panel" role="dialog" aria-modal="true" aria-labelledby="ai-writing-title">
        <header className="ai-panel-header"><div><h2 id="ai-writing-title">HR writing assistant</h2><p>Generate editable drafts for HR review</p></div><button type="button" className="ai-close" onClick={onClose} aria-label="Close writing assistant">×</button></header>
        <div className="ai-panel-content">
          {availability && (!availability.configured || !availability.enabled) && <p className="ai-notice">{availability.configured ? 'AI is disabled. Set AI_ENABLED=true in server/.env.' : 'Add OPENAI_API_KEY to server/.env to enable draft generation.'}</p>}
          <label>Draft type<select value={type} onChange={event => changeTemplate(event.target.value)}>{Object.entries(templates).map(([key, item]) => <option key={key} value={key}>{item.title}</option>)}</select></label>
          <form onSubmit={generate} className="ai-edit-form">
            {template.fields.map(([key, label, kind]) => <label key={key}>{label}
              {kind === 'textarea'
                ? <textarea rows={3} maxLength={5000} required value={fields[key] || ''} onChange={event => setFields(previous => ({ ...previous, [key]: event.target.value }))} />
                : <input required maxLength={5000} value={fields[key] || ''} onChange={event => setFields(previous => ({ ...previous, [key]: event.target.value }))} />}
            </label>)}
            <button type="submit" className="ai-primary-button" disabled={working}>{working ? 'Generating…' : 'Generate editable draft'}</button>
          </form>
          {draft && <section className="ai-draft-result"><div className="ai-section-heading"><h3>Review and edit</h3><button type="button" className="ai-secondary-button" onClick={copyDraft}>Copy draft</button></div><textarea aria-label="Editable generated draft" rows={14} value={draft} onChange={event => setDraft(event.target.value)} /></section>}
          <p className="ai-human-review-note">Generated text is not sent or published. Verify details and policy wording before using it.</p>
        </div>
      </section>
    </div>
  );
};

export default AiWritingAssistant;
