import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import ChipWriter from '../components/ChipWriter.jsx';
import PatientStrip from '../components/PatientStrip.jsx';
import { formatDate, ageFrom } from '../services/format';

const styles = `
.rv2-wrap {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 14px 24px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: left;
}

/* ---------- Heading / top bar ---------- */
.rv2-head h1 {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 26px;
  color: var(--color-primary, #0f2a47);
}
.rv2-head p { margin: 4px 0 0; font-size: 14px; color: var(--color-muted, #5b6b7a); }

.rv2-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 16px;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
}
.rv2-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #0b6b58;
}
.rv2-badge-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #e6f6f1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rv2-new {
  padding: 9px 16px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 10px;
  border: 1px solid transparent;
  background: var(--color-teal, #1aa58a);
  color: #fff;
  cursor: pointer;
  width: auto;
  min-height: auto;
  box-shadow: none;
}

/* ---------- Grid ---------- */
.rv2-grid {
  display: grid;
  grid-template-columns: 1.15fr 1fr 0.75fr;
  gap: 12px;
  align-items: stretch;
}
.rv2-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  padding: 14px 16px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
  min-width: 0;
  box-sizing: border-box;
}
.rv2-card h2 {
  margin: 0 0 10px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
}

/* ---------- Form ---------- */
.rv2-field { margin-bottom: 12px; }
.rv2-field label {
  display: block;
  margin: 0 0 4px;
  font-size: 12px;
  font-weight: 700;
  color: #33465a;
}
.rv2-field input,
.rv2-field textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  font-size: 14px;
  font-family: inherit;
  color: var(--color-ink, #1f2430);
  background: #f3f7f9;
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 10px;
  outline: none;
}
.rv2-field input:focus,
.rv2-field textarea:focus {
  background: #fff;
  border-color: var(--color-teal, #1aa58a);
  box-shadow: 0 0 0 3px rgba(26, 165, 138, 0.15);
}
.rv2-field textarea { resize: vertical; min-height: 92px; max-height: 150px; }
.rv2-save {
  width: 100%;
  padding: 12px 16px;
  font-size: 15px;
  font-weight: 700;
  border-radius: 10px;
  border: none;
  background: var(--color-teal, #1aa58a);
  color: #fff;
  cursor: pointer;
  min-height: auto;
}
.rv2-save:disabled { opacity: 0.6; cursor: not-allowed; }
.rv2-error { margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #9b1c1c; }

/* ---------- Waiting card (before saving) ---------- */
.rv2-wait { grid-column: 2 / span 2; }
.rv2-steps { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
.rv2-steps li { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; color: var(--color-ink, #1f2430); }
.rv2-num {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #eef3f8;
  color: var(--color-primary, #0f2a47);
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rv2-hint { margin: 12px 0 0; font-size: 12.5px; color: var(--color-muted, #5b6b7a); }

/* ---------- Saved summary ---------- */
.rv2-who { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.rv2-avatar {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--color-primary, #0f2a47);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
  font-weight: 700;
  text-transform: uppercase;
}
.rv2-name {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 21px;
  line-height: 1.15;
  color: var(--color-primary, #0f2a47);
  overflow-wrap: anywhere;
}
.rv2-id { margin: 2px 0 0; font-size: 13px; color: var(--color-muted, #5b6b7a); }
.rv2-id strong { color: var(--color-ink, #1f2430); }
.rv2-row { padding: 8px 12px; border-radius: 10px; background: #f5f8fa; margin-bottom: 8px; }
.rv2-label {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
  margin-bottom: 2px;
}
.rv2-value { font-size: 14px; color: var(--color-ink, #1f2430); overflow-wrap: anywhere; }
.rv2-value--strong { font-weight: 700; color: var(--color-primary, #0f2a47); }

/* ---------- QR ---------- */
.rv2-qr { text-align: center; display: flex; flex-direction: column; align-items: center; }
.rv2-qr h2 { align-self: flex-start; }
.rv2-qr img {
  width: 100%;
  max-width: 150px;
  height: auto;
  padding: 6px;
  background: #fff;
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 10px;
}
.rv2-caption { margin: 8px 0 0; font-size: 12px; color: var(--color-muted, #5b6b7a); }

/* Chip box lines up with the other cards */
.rv2-chipcol .cw-box { margin-top: 0; height: 100%; box-sizing: border-box; padding: 14px 16px; }

@media (max-width: 960px) {
  .rv2-grid { grid-template-columns: 1fr; }
  .rv2-wait { grid-column: auto; }
  .rv2-wrap { padding: 12px 12px 20px; }
}

/* Short screens: tighten so nothing needs scrolling */
@media (max-height: 700px) {
  .rv2-wrap { padding: 8px 20px 10px; gap: 8px; }
  .rv2-head h1 { font-size: 22px; }
  .rv2-top { padding: 7px 14px; }
  .rv2-card { padding: 10px 14px; }
  .rv2-field { margin-bottom: 8px; }
  .rv2-field textarea { min-height: 70px; }
  .rv2-qr img { max-width: 130px; }
}
`;

function RecordVisit() {
  const [searchParams] = useSearchParams();
  const [nationalId, setNationalId] = useState(searchParams.get('nationalId') || '');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatmentNotes, setTreatmentNotes] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null); // { healthRecord, qrImage } after a successful save
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/visit/record`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nationalId, diagnosis, treatmentNotes }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to record visit.');
        return;
      }

      setSaved({
        healthRecord: data.healthRecord || null,
        qrImage: data.qrImage || null,
      });
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  function handleNewVisit() {
    setSaved(null);
    setNationalId('');
    setDiagnosis('');
    setTreatmentNotes('');
    setError('');
  }

  const hr = saved ? saved.healthRecord : null;
  const visit = hr ? hr.mostRecentVisit : null;
  const age = hr ? ageFrom(hr.dateOfBirth) : null;

  return (
    <PageLayout>
      <style>{styles}</style>

      <div className="rv2-wrap">
        {/* ---------- Heading or "saved" bar ---------- */}
        {saved ? (
          <header className="rv2-top">
            <div className="rv2-badge">
              <span className="rv2-badge-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0b6b58" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              Visit recorded
            </div>
            <button type="button" className="rv2-new" onClick={handleNewVisit}>
              New visit
            </button>
          </header>
        ) : (
          <div className="rv2-head">
            <h1>Record visit</h1>
            <p>Save the visit to the patient’s file, then update their chip card.</p>
          </div>
        )}

        <div className="rv2-grid">
          {/* ---------- Column 1: form, or saved summary ---------- */}
          {!saved ? (
            <section className="rv2-card">
              <h2>Visit details</h2>
              <form onSubmit={handleSubmit}>
                <div className="rv2-field">
                  <label htmlFor="nationalId">National ID</label>
                  <input
                    id="nationalId"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="e.g. MW001"
                    required
                  />
                </div>

                {/* Confirms who this ID belongs to before anything is saved */}
                <PatientStrip nationalId={nationalId} />

                <div className="rv2-field">
                  <label htmlFor="diagnosis">Diagnosis</label>
                  <input
                    id="diagnosis"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="e.g. Malaria"
                    required
                  />
                </div>

                <div className="rv2-field">
                  <label htmlFor="treatmentNotes">Treatment notes</label>
                  <textarea
                    id="treatmentNotes"
                    value={treatmentNotes}
                    onChange={(e) => setTreatmentNotes(e.target.value)}
                    placeholder="e.g. Prescribed Coartem, review in 3 days"
                    rows="4"
                  />
                </div>

                {error && <p className="rv2-error">{error}</p>}

                <button type="submit" className="rv2-save" disabled={loading}>
                  {loading ? 'Saving…' : 'Save visit'}
                </button>
              </form>
            </section>
          ) : (
            <section className="rv2-card">
              <h2>Visit saved</h2>
              {hr ? (
                <>
                  <div className="rv2-who">
                    <div className="rv2-avatar" aria-hidden="true">
                      {(hr.fullName || '?').trim().charAt(0)}
                    </div>
                    <div>
                      <h3 className="rv2-name">{hr.fullName || '—'}</h3>
                      <p className="rv2-id">
                        National ID <strong>{hr.nationalId || '—'}</strong>
                        {age !== null ? ` · ${age} yrs` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="rv2-row">
                    <span className="rv2-label">
                      Diagnosis{visit && visit.date ? ` · ${formatDate(visit.date)}` : ''}
                    </span>
                    <span className="rv2-value rv2-value--strong">
                      {visit ? visit.diagnosis || '—' : '—'}
                    </span>
                  </div>
                  <div className="rv2-row">
                    <span className="rv2-label">Treatment notes</span>
                    <span className="rv2-value">
                      {visit && visit.treatmentNotes ? visit.treatmentNotes : 'None entered'}
                    </span>
                  </div>
                  <p className="rv2-hint">
                    The chip card holds the diagnosis and date. The full notes stay on the server.
                  </p>
                </>
              ) : (
                <p className="rv2-hint">The visit was saved.</p>
              )}
            </section>
          )}

          {/* ---------- Columns 2 and 3 ---------- */}
          {saved ? (
            <>
              <section className="rv2-chipcol">
                <ChipWriter healthRecord={hr} />
              </section>

              <section className="rv2-card rv2-qr">
                <h2>QR card</h2>
                {saved.qrImage ? (
                  <>
                    <img src={saved.qrImage} alt="Updated patient QR card" />
                    <p className="rv2-caption">Updated card — scan to verify</p>
                  </>
                ) : (
                  <p className="rv2-hint">No QR was returned.</p>
                )}
              </section>
            </>
          ) : (
            <section className="rv2-card rv2-wait">
              <h2>Chip card</h2>
              <ol className="rv2-steps">
                <li>
                  <span className="rv2-num">1</span>
                  <span>Fill in the visit details and click <b>Save visit</b>.</span>
                </li>
                <li>
                  <span className="rv2-num">2</span>
                  <span>Connect the card reader if it is not connected yet.</span>
                </li>
                <li>
                  <span className="rv2-num">3</span>
                  <span>
                    Tap the patient’s card to check it, lift it away, then tap it again to write
                    the update.
                  </span>
                </li>
              </ol>
              <p className="rv2-hint">
                The card is checked first, so a different patient’s card is never overwritten by
                accident.
              </p>
            </section>
          )}
        </div>
      </div>
    </PageLayout>
  );
}

export default RecordVisit;