import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import { ageFrom } from '../services/format';

const styles = `
.tq-wrap {
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  padding: 20px 24px;
  box-sizing: border-box;
  text-align: left;
}
.tq-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.tq-head h1 {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 26px;
  color: var(--color-primary, #0f2a47);
}
.tq-sub { margin: 4px 0 0; color: var(--color-muted, #5b6b7a); font-size: 14px; }
.tq-top { display: flex; align-items: center; gap: 10px; }
.tq-count {
  padding: 8px 14px;
  border-radius: 10px;
  background: #0f2a47;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}
.tq-refresh {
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
.tq-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
}
.tq-row {
  display: grid;
  grid-template-columns: 44px 1.6fr 1.6fr 100px 130px;
  gap: 10px;
  align-items: center;
  padding: 12px 18px;
  border-bottom: 1px solid #eef2f6;
  font-size: 14px;
}
.tq-row:last-child { border-bottom: none; }
.tq-row--head {
  background: #f5f8fa;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
}
.tq-pos { font-weight: 700; color: var(--color-muted, #5b6b7a); }
.tq-name { font-weight: 700; color: var(--color-primary, #0f2a47); }
.tq-meta { font-size: 12.5px; color: var(--color-muted, #5b6b7a); }
.tq-wait { color: var(--color-muted, #5b6b7a); }
.tq-btn {
  display: inline-block;
  padding: 8px 12px;
  border-radius: 10px;
  background: var(--color-teal, #1aa58a);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  text-align: center;
  text-decoration: none;
}
.tq-empty { padding: 40px 16px; text-align: center; color: var(--color-muted, #5b6b7a); }
.tq-error {
  margin-bottom: 12px;
  padding: 9px 14px;
  border-radius: 8px;
  background: #fdecec;
  color: #9b1c1c;
  font-size: 13px;
}
.tq-note { margin-top: 10px; font-size: 12.5px; color: var(--color-muted, #5b6b7a); }

@media (max-width: 760px) {
  .tq-row { grid-template-columns: 34px 1fr 110px; }
  .tq-hide-sm { display: none; }
}
`;

function formatWait(value) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

function TriageQueue() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadQueue() {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/encounter/triage-queue`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Failed to load the triage queue.');
        return;
      }
      setQueue(data.queue || []);
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  // Load once, then again every 20 seconds
  useEffect(() => {
    loadQueue();
    const timer = setInterval(loadQueue, 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <PageLayout>
      <style>{styles}</style>
      <div className="tq-wrap">
        <div className="tq-head">
          <div>
            <h1>Triage queue</h1>
            <p className="tq-sub">Patients checked in by the clerk who are waiting for vitals. Longest wait first.</p>
          </div>
          <div className="tq-top">
            <span className="tq-count">{queue.length} waiting</span>
            <button type="button" className="tq-refresh" onClick={loadQueue} disabled={loading}>
              {loading ? 'Loading…' : 'Refresh'}
            </button>
          </div>
        </div>

        {error && <div className="tq-error">{error}</div>}

        <div className="tq-card">
          <div className="tq-row tq-row--head">
            <span>#</span>
            <span>Patient</span>
            <span className="tq-hide-sm">Reason for visit</span>
            <span>Waiting</span>
            <span></span>
          </div>

          {!loading && queue.length === 0 && !error && (
            <div className="tq-empty">No patients are waiting for triage.</div>
          )}

          {queue.map((q, index) => {
            const age = ageFrom(q.dateOfBirth);
            return (
              <div className="tq-row" key={q.id}>
                <span className="tq-pos">{index + 1}</span>
                <div>
                  <div className="tq-name">{q.patientName}</div>
                  <div className="tq-meta">
                    ID {q.nationalId}
                    {age !== null ? ` · ${age} yrs` : ''}
                    {q.bloodType ? ` · Blood ${q.bloodType}` : ''}
                  </div>
                </div>
                <span className="tq-hide-sm">{q.complaint || '—'}</span>
                <span className="tq-wait">{formatWait(q.time)}</span>
                <Link
                  className="tq-btn"
                  to={`/record-vitals?nationalId=${encodeURIComponent(q.nationalId)}&complaint=${encodeURIComponent(q.complaint || '')}`}
                >
                  Take vitals
                </Link>
              </div>
            );
          })}
        </div>

        <p className="tq-note">This list refreshes by itself every 20 seconds.</p>
      </div>
    </PageLayout>
  );
}

export default TriageQueue;