import { useEffect, useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import './AiFeatures.css';

const CandidateAiPanel = ({ candidate, onClose, onUpdated }) => {
  const [summary, setSummary] = useState(candidate.aiAnalysis?.summary || '');
  const [experienceSummary, setExperienceSummary] = useState(candidate.aiAnalysis?.experienceSummary || '');
  const [skillsText, setSkillsText] = useState((candidate.aiAnalysis?.skills || []).join('\n'));
  const [questions, setQuestions] = useState([]);
  const [focus, setFocus] = useState('');
  const [working, setWorking] = useState('');
  const [availability, setAvailability] = useState(null);

  useEffect(() => {
    api.get('ai/status').then(response => setAvailability(response.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setSummary(candidate.aiAnalysis?.summary || '');
    setExperienceSummary(candidate.aiAnalysis?.experienceSummary || '');
    setSkillsText((candidate.aiAnalysis?.skills || []).join('\n'));
  }, [
    candidate._id,
    candidate.aiAnalysis?.analyzedAt,
    candidate.aiAnalysis?.status,
    candidate.aiAnalysis?.summary,
    candidate.aiAnalysis?.experienceSummary,
    candidate.aiAnalysis?.skills
  ]);

  const runAnalysis = async () => {
    try {
      setWorking('analysis');
      const response = await api.post(`candidates/${candidate._id}/ai/analyze`);
      onUpdated(response.data.candidate);
      if (response.data.candidate.aiAnalysis?.status === 'completed') toast.success('Resume analysis complete');
      else toast.info(response.data.candidate.aiAnalysis?.error || 'AI is not ready yet');
    } catch (error) {
      if (error.response?.data?.candidate) onUpdated(error.response.data.candidate);
      toast.error(error.response?.data?.message || 'Could not analyze resume');
    } finally { setWorking(''); }
  };

  const saveNotes = async event => {
    event.preventDefault();
    try {
      setWorking('save');
      const response = await api.patch(`candidates/${candidate._id}/ai-analysis`, {
        summary,
        experienceSummary,
        skills: skillsText.split('\n').map(skill => skill.trim()).filter(Boolean)
      });
      onUpdated(response.data.candidate);
      toast.success(response.data.embeddingReady ? 'AI notes saved and search profile refreshed' : 'AI notes saved');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save AI notes');
    } finally { setWorking(''); }
  };

  const generateQuestions = async () => {
    try {
      setWorking('questions');
      const response = await api.post(`candidates/${candidate._id}/ai/interview-questions`, { focus });
      setQuestions(response.data.questions || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not generate interview questions');
    } finally { setWorking(''); }
  };

  const copyQuestions = async () => {
    try {
      await navigator.clipboard.writeText(questions.map((item, index) => `${index + 1}. ${item.question}\nFocus: ${item.focus}\nFollow-up: ${item.followUp}`).join('\n\n'));
      toast.success('Questions copied');
    } catch { toast.error('Clipboard access is unavailable'); }
  };

  const analysis = candidate.aiAnalysis || {};

  return (
    <div className="ai-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="ai-panel" role="dialog" aria-modal="true" aria-labelledby="candidate-ai-title">
        <header className="ai-panel-header">
          <div><h2 id="candidate-ai-title">AI assistance</h2><p>{candidate.name} · {candidate.position}</p></div>
          <button type="button" className="ai-close" onClick={onClose} aria-label="Close AI panel">×</button>
        </header>

        <div className="ai-panel-content">
          <section className="ai-section">
            <div className="ai-section-heading">
              <div><h3>Resume summary</h3><span className={`ai-status ai-status-${analysis.status || 'not_configured'}`}>{(analysis.status || 'not_configured').replace('_', ' ')}</span></div>
              <button type="button" className="ai-secondary-button" onClick={runAnalysis} disabled={Boolean(working)}>
                {working === 'analysis' ? 'Analyzing…' : analysis.status === 'completed' ? 'Reanalyze resume' : 'Analyze resume'}
              </button>
            </div>
            {analysis.error && <p className="ai-notice">{analysis.error}</p>}
            {availability && (!availability.configured || !availability.enabled) && <p className="ai-notice">{availability.configured ? 'AI is disabled in server configuration.' : 'Add OPENAI_API_KEY to server/.env, then restart the API to enable analysis.'}</p>}
            <form onSubmit={saveNotes} className="ai-edit-form">
              <label>Summary<textarea value={summary} onChange={event => setSummary(event.target.value)} maxLength={1800} rows={4} placeholder="AI summary appears here after analysis. You can edit it." /></label>
              <label>Experience context<textarea value={experienceSummary} onChange={event => setExperienceSummary(event.target.value)} maxLength={800} rows={3} placeholder="Evidence-based experience notes" /></label>
              <label>Skills, one per line<textarea value={skillsText} onChange={event => setSkillsText(event.target.value)} rows={4} placeholder="React&#10;Node.js&#10;MongoDB" /></label>
              <button type="submit" className="ai-primary-button" disabled={Boolean(working)}>{working === 'save' ? 'Saving…' : 'Save edited notes'}</button>
            </form>
          </section>

          <section className="ai-section">
            <h3>Interview question ideas</h3>
            <label>Optional interview focus<input value={focus} maxLength={500} onChange={event => setFocus(event.target.value)} placeholder="e.g. API design and mentoring" /></label>
            <button type="button" className="ai-secondary-button" onClick={generateQuestions} disabled={Boolean(working)}>{working === 'questions' ? 'Generating…' : 'Generate questions'}</button>
            {questions.length > 0 && <>
              <div className="ai-questions-list">{questions.map((item, index) => <article className="ai-question" key={`${index}-${item.question}`}>
                <label>Question {index + 1}<textarea rows={2} value={item.question} onChange={event => setQuestions(previous => previous.map((question, i) => i === index ? { ...question, question: event.target.value } : question))} /></label>
                <label>Focus<input value={item.focus} onChange={event => setQuestions(previous => previous.map((question, i) => i === index ? { ...question, focus: event.target.value } : question))} /></label>
                <label>Optional follow-up<textarea rows={2} value={item.followUp} onChange={event => setQuestions(previous => previous.map((question, i) => i === index ? { ...question, followUp: event.target.value } : question))} /></label>
              </article>)}</div>
              <button type="button" className="ai-secondary-button" onClick={copyQuestions}>Copy reviewed questions</button>
            </>}
          </section>
          <p className="ai-human-review-note">AI output is a drafting aid. Review it for accuracy and relevance; it does not make hiring decisions.</p>
        </div>
      </section>
    </div>
  );
};

export default CandidateAiPanel;
