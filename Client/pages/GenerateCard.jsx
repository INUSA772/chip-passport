import { useState } from 'react';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import ChipWriter from '../components/ChipWriter.jsx';
import { formatDate, ageFrom } from '../services/format';
import '../styles/GenerateCard.css';

const successStyles = `
.gs-wrap {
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

/* ---------- Top bar ---------- */
.gs-top {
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
.gs-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #0b6b58;
}
.gs-badge-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #e6f6f1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.gs-another {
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

/* ---------- Three columns ---------- */
.gs-grid {
  display: grid;
  grid-template-columns: 1.3fr 0.85fr 1fr;
  gap: 12px;
  align-items: stretch;
}
.gs-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  padding: 14px 16px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
  min-width: 0;
  box-sizing: border-box;
}
.gs-card h2 {
  margin: 0 0 10px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
}

/* Patient details */
.gs-who { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.gs-avatar {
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
.gs-name {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 21px;
  line-height: 1.15;
  color: var(--color-primary, #0f2a47);
  overflow-wrap: anywhere;
}
.gs-id { margin: 2px 0 0; font-size: 13px; color: var(--color-muted, #5b6b7a); }
.gs-id strong { color: var(--color-ink, #1f2430); }
.gs-rows { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.gs-row { padding: 8px 12px; border-radius: 10px; background: #f5f8fa; min-width: 0; }
.gs-row--wide { grid-column: 1 / -1; }
.gs-row--alert { background: #fdf1f1; }
.gs-label {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
  margin-bottom: 2px;
}
.gs-row--alert .gs-label { color: #9b1c1c; }
.gs-value { font-size: 14px; color: var(--color-ink, #1f2430); overflow-wrap: anywhere; }

/* QR column */
.gs-qr { text-align: center; display: flex; flex-direction: column; align-items: center; }
.gs-qr h2 { align-self: flex-start; }
.gs-qr img {
  width: 100%;
  max-width: 190px;
  height: auto;
  padding: 6px;
  background: #fff;
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 10px;
}
.gs-caption { margin: 10px 0 0; font-size: 12.5px; color: var(--color-muted, #5b6b7a); }

/* Chip column: make the chip box line up with the other cards */
.gs-chipcol .cw-box { margin-top: 0; height: 100%; box-sizing: border-box; padding: 14px 16px; }

@media (max-width: 960px) {
  .gs-grid { grid-template-columns: 1fr; }
  .gs-wrap { padding: 12px 12px 20px; }
}

/* Short screens: tighten so nothing needs scrolling */
@media (max-height: 700px) {
  .gs-wrap { padding: 8px 20px 10px; gap: 8px; }
  .gs-top { padding: 7px 14px; }
  .gs-card { padding: 10px 14px; }
  .gs-who { margin-bottom: 8px; }
  .gs-qr img { max-width: 160px; }
}
`;

function GenerateCard() {
  const [nationalId, setNationalId] = useState('');
  const [qrImage, setQrImage] = useState(null);
  const [healthRecord, setHealthRecord] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/patient/generate-card`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nationalId: nationalId.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to generate card.');
        return;
      }

      setQrImage(data.qrImage);
      setHealthRecord(data.healthRecord);
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  function handleGenerateAnother() {
    setQrImage(null);
    setHealthRecord(null);
    setNationalId('');
    setError('');
  }

  const done = Boolean(qrImage && healthRecord);
  const hr = healthRecord;
  const age = hr ? ageFrom(hr.dateOfBirth) : null;
  const visit = hr && hr.mostRecentVisit;
  const visitDate = visit ? visit.date || visit.visitDate : null;

  return (
    <PageLayout>
      <style>{successStyles}</style>

      {/* ========== SUCCESS VIEW ========== */}
      {done ? (
        <div className="gs-wrap">
          <header className="gs-top">
            <div className="gs-badge">
              <span className="gs-badge-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0b6b58" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
              Card generated successfully
            </div>
            <button type="button" className="gs-another" onClick={handleGenerateAnother}>
              Generate another card
            </button>
          </header>

          <div className="gs-grid">
            {/* Column 1: patient details */}
            <section className="gs-card">
              <h2>Patient</h2>
              <div className="gs-who">
                <div className="gs-avatar" aria-hidden="true">
                  {(hr.fullName || '?').trim().charAt(0)}
                </div>
                <div>
                  <h3 className="gs-name">{hr.fullName || '—'}</h3>
                  <p className="gs-id">National ID <strong>{hr.nationalId || '—'}</strong></p>
                </div>
              </div>

              <div className="gs-rows">
                <div className="gs-row">
                  <span className="gs-label">Date of birth</span>
                  <span className="gs-value">
                    {formatDate(hr.dateOfBirth)}{age !== null ? ` · ${age} yrs` : ''}
                  </span>
                </div>
                <div className="gs-row">
                  <span className="gs-label">Blood type</span>
                  <span className="gs-value">{hr.bloodType || '—'}</span>
                </div>
                <div className="gs-row gs-row--alert gs-row--wide">
                  <span className="gs-label">Allergies</span>
                  <span className="gs-value">{hr.allergies || 'None recorded'}</span>
                </div>
                <div className="gs-row">
                  <span className="gs-label">Chronic conditions</span>
                  <span className="gs-value">{hr.chronicConditions || 'None recorded'}</span>
                </div>
                <div className="gs-row">
                  <span className="gs-label">Current medications</span>
                  <span className="gs-value">{hr.currentMedications || 'None recorded'}</span>
                </div>
                <div className="gs-row gs-row--wide">
                  <span className="gs-label">
                    Most recent visit{visitDate ? ` · ${formatDate(visitDate)}` : ''}
                  </span>
                  <span className="gs-value">
                    {visit ? visit.diagnosis || '—' : 'No visits recorded'}
                  </span>
                </div>
              </div>
            </section>

            {/* Column 2: QR card */}
            <section className="gs-card gs-qr">
              <h2>QR card</h2>
              <img src={qrImage} alt="Patient QR card" />
              <p className="gs-caption">Show or print this for the patient</p>
            </section>

            {/* Column 3: chip card */}
            <section className="gs-chipcol">
              <ChipWriter healthRecord={healthRecord} />
            </section>
          </div>
        </div>
      ) : (
        /* ========== FORM VIEW ========== */
        <main className="gc-main">
          <div className="gc-header">
            <h1 className="gc-title">Re-issue Card</h1>
            <p className="gc-subtitle">
              Enter the patient’s National ID to create or update their Health Passport card.
            </p>
          </div>

          <div className="gc-box">
            <form onSubmit={handleSubmit} className="gc-form">
              <div className="gc-field">
                <label htmlFor="nationalId">National ID</label>
                <input
                  id="nationalId"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder="e.g. MW001"
                  required
                />
              </div>

              {error && <p className="gc-error">{error}</p>}

              <button type="submit" disabled={loading}>
                {loading ? 'Generating…' : 'Generate Card'}
              </button>
            </form>
          </div>
        </main>
      )}
    </PageLayout>
  );
}

export default GenerateCard;