import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import { ageFrom } from '../services/format';

const styles = `
.wq-wrap {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 20px 24px 32px;
  box-sizing: border-box;
  text-align: left;
}
.wq-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.wq-head h1 {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 26px;
  color: var(--color-primary, #0f2a47);
}
.wq-sub { margin: 4px 0 0; color: #5b6b7a; font-size: 14px; }
.wq-refresh {
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  color: #0b6b58;
  background: #e6f6f1;
  border: 1px solid #b9e3d8;
  border-radius: 10px;
  cursor: pointer;
  width: auto;
  min-height: auto;
  box-shadow: none;
}
.wq-counts {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 14px;
}
.wq-count {
  background: #fff;
  border: 1px solid #dbe3ea;
  border-radius: 12px;
  padding: 12px;
  text-align: center;
}
.wq-count strong { display: block; font-size: 1.6rem; line-height: 1.1; }
.wq-count span {
  display: block;
  margin-top: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  color: #5b6b7a;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.wq-count--total { background: #0f2a47; border-color: #0f2a47; }
.wq-count--total strong, .wq-count--total span { color: #fff; }
.wq-count--emergency { border-top: 3px solid #c0392b; }
.wq-count--emergency strong { color: #9b1c1c; }
.wq-count--urgent { border-top: 3px solid #e0952b; }
.wq-count--urgent strong { color: #8a5a00; }
.wq-count--routine { border-top: 3px solid #1aa58a; }
.wq-count--routine strong { color: #0b6b58; }

.wq-card {
  background: #fff;
  border: 1px solid #dbe3ea;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
}
.wq-row {
  display: grid;
  grid-template-columns: 40px 1.7fr 1.2fr 1.5fr 80px 130px 80px;
  gap: 10px;
  align-items: center;
  padding: 11px 18px;
  border-bottom: 1px solid #eef2f6;
  border-left: 4px solid transparent;
  font-size: 14px;
}
.wq-row:last-child { border-bottom: none; }
.wq-row--emergency { border-left-color: #c0392b; background: #fffafa; }
.wq-row--urgent { border-left-color: #e0952b; }
.wq-row--routine { border-left-color: #1aa58a; }
.wq-row--head {
  background: #f5f8fa;
  border-left-color: transparent;
  font-size: 11px;
  font-weight: 800;
  color: #5b6b7a;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.wq-pos { font-weight: 700; color: #5b6b7a; }
.wq-name { font-weight: 700; color: #0f2a47; }
.wq-meta { font-size: 12.5px; color: #5b6b7a; }
.wq-allergy { margin-top: 2px; font-size: 12px; font-weight: 700; color: #9b1c1c; }
.wq-vitals { font-size: 12.5px; color: #33465a; line-height: 1.4; }
.wq-wait { color: #5b6b7a; }
.wq-badges { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; }
.wq-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: capitalize;
  text-align: center;
}
.wq-badge--emergency { background: #fdecec; color: #9b1c1c; }
.wq-badge--urgent { background: #fff3dc; color: #8a5a00; }
.wq-badge--routine { background: #e6f6f1; color: #0b6b58; }
.wq-badge--status { background: #e8f0fb; color: #1f4e8c; }
.wq-open {
  display: inline-block;
  padding: 8px 12px;
  border-radius: 10px;
  background: #1aa58a;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
}
.wq-empty { padding: 40px 16px; text-align: center; color: #5b6b7a; font-size: 0.95rem; }
.wq-error {
  margin-bottom: 12px;
  padding: 9px 14px;
  border-radius: 8px;
  background: #fdecec;
  color: #9b1c1c;
  font-size: 0.88rem;
}
.wq-note { margin-top: 10px; font-size: 0.8rem; color: #5b6b7a; }

@media (max-width: 900px) {
  .wq-counts { grid-template-columns: repeat(2, 1fr); }
  .wq-row { grid-template-columns: 34px 1fr 80px; }
  .wq-hide-sm { display: none; }
}
`;

const NO_ALLERGY = /^(none|nil|n\/a|no|nka|nkda|none recorded|none known)\.?$/i;

// How long the patient has been waiting, in simple words
function formatWait(value) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

// "36.8°C · BP 120/80 · 78 bpm · SpO2 98%"
function vitalsText(v) {
  if (!v) return 'No vitals';
  const parts = [];
  if (v.temperature != null) parts.push(`${v.temperature}°C`);
  if (v.systolic != null && v.diastolic != null) parts.push(`BP ${v.systolic}/${v.diastolic}`);
  if (v.pulse != null) parts.push(`${v.pulse} bpm`);
  if (v.oxygenSaturation != null) parts.push(`SpO2 ${v.oxygenSaturation}%`);
  return parts.length ? parts.join(' · ') : 'No vitals';
}

const STATUS_LABELS = {
  in_consultation: 'In consultation',
  results_ready: 'Results ready',
};

function WaitingQueue() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadQueue() {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/encounter/clinician-queue`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to load the waiting queue.');
        return;
      }

      setQueue(data.queue || []);
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  // Load once when the page opens, then again every 20 seconds
  useEffect(() => {
    loadQueue();
    const timer = setInterval(loadQueue, 20000);
    return () => clearInterval(timer);
  }, []);

  const emergencyCount = queue.filter((q) => q.triageLevel === 'emergency').length;
  const urgentCount = queue.filter((q) => q.triageLevel === 'urgent').length;
  const routineCount = queue.filter((q) => q.triageLevel === 'routine').length;

  return (
    <PageLayout>
      <style>{styles}</style>
      <div className="wq-wrap">
        <div className="wq-head">
          <div>
            <h1>Waiting Queue</h1>
            <p className="wq-sub">
              Patients who have had their vitals taken and are waiting to be seen. Most urgent first.
            </p>
          </div>
          <button type="button" className="wq-refresh" onClick={loadQueue} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>

        <div className="wq-counts">
          <div className="wq-count wq-count--total">
            <strong>{queue.length}</strong>
            <span>Waiting</span>
          </div>
          <div className="wq-count wq-count--emergency">
            <strong>{emergencyCount}</strong>
            <span>Emergency</span>
          </div>
          <div className="wq-count wq-count--urgent">
            <strong>{urgentCount}</strong>
            <span>Urgent</span>
          </div>
          <div className="wq-count wq-count--routine">
            <strong>{routineCount}</strong>
            <span>Routine</span>
          </div>
        </div>

        {error && <div className="wq-error">{error}</div>}

        <div className="wq-card">
          <div className="wq-row wq-row--head">
            <span>#</span>
            <span>Patient</span>
            <span className="wq-hide-sm">Reason for visit</span>
            <span className="wq-hide-sm">Vitals</span>
            <span>Waiting</span>
            <span>Priority</span>
            <span></span>
          </div>

          {!loading && queue.length === 0 && !error && (
            <div className="wq-empty">No patients are waiting right now.</div>
          )}

          {queue.map((q, index) => {
            const age = ageFrom(q.dateOfBirth);
            const allergy = q.allergies ? String(q.allergies).trim() : '';
            const hasAllergy = allergy !== '' && !NO_ALLERGY.test(allergy);
            return (
              <div className={`wq-row wq-row--${q.triageLevel}`} key={q.id}>
                <span className="wq-pos">{index + 1}</span>
                <div>
                  <div className="wq-name">{q.patientName}</div>
                  <div className="wq-meta">
                    ID {q.nationalId}
                    {age !== null ? ` · ${age} yrs` : ''}
                    {q.bloodType ? ` · ${q.bloodType}` : ''}
                  </div>
                  {hasAllergy && <div className="wq-allergy">Allergy: {allergy}</div>}
                </div>
                <span className="wq-hide-sm">{q.complaint || '—'}</span>
                <span className="wq-hide-sm wq-vitals">{vitalsText(q.vitals)}</span>
                <span className="wq-wait">{formatWait(q.time)}</span>
                <div className="wq-badges">
                  <span className={`wq-badge wq-badge--${q.triageLevel}`}>{q.triageLevel}</span>
                  {STATUS_LABELS[q.status] && (
                    <span className="wq-badge wq-badge--status">{STATUS_LABELS[q.status]}</span>
                  )}
                </div>
                <Link
                  className="wq-open"
                  to={`/record-visit?nationalId=${encodeURIComponent(q.nationalId)}`}
                >
                  Open
                </Link>
              </div>
            );
          })}
        </div>

        <p className="wq-note">This list refreshes by itself every 20 seconds.</p>
      </div>
    </PageLayout>
  );
}

export default WaitingQueue;