import { useState } from 'react';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import ChipWriter from '../components/ChipWriter.jsx';
import { formatDate, ageFrom } from '../services/format';
import '../styles/RegisterPatient.css';

const successStyles = `
.rs-wrap {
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
.rs-top {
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
.rs-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 700;
  color: #0b6b58;
}
.rs-badge-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #e6f6f1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.rs-another {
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
.rs-grid {
  display: grid;
  grid-template-columns: 1.3fr 0.85fr 1fr;
  gap: 12px;
  align-items: stretch;
}
.rs-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  padding: 14px 16px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
  min-width: 0;
  box-sizing: border-box;
}
.rs-card h2 {
  margin: 0 0 10px;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
}

/* Patient details */
.rs-who { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.rs-avatar {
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
.rs-name {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 21px;
  line-height: 1.15;
  color: var(--color-primary, #0f2a47);
  overflow-wrap: anywhere;
}
.rs-id { margin: 2px 0 0; font-size: 13px; color: var(--color-muted, #5b6b7a); }
.rs-id strong { color: var(--color-ink, #1f2430); }
.rs-rows { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.rs-row { padding: 8px 12px; border-radius: 10px; background: #f5f8fa; min-width: 0; }
.rs-row--wide { grid-column: 1 / -1; }
.rs-row--alert { background: #fdf1f1; }
.rs-label {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
  margin-bottom: 2px;
}
.rs-row--alert .rs-label { color: #9b1c1c; }
.rs-value { font-size: 14px; color: var(--color-ink, #1f2430); overflow-wrap: anywhere; }

/* QR column */
.rs-qr { text-align: center; display: flex; flex-direction: column; align-items: center; }
.rs-qr h2 { align-self: flex-start; }
.rs-qr img {
  width: 100%;
  max-width: 190px;
  height: auto;
  padding: 6px;
  background: #fff;
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 10px;
}
.rs-caption { margin: 10px 0 0; font-size: 12.5px; color: var(--color-muted, #5b6b7a); }
.rs-qr-missing { margin: 0; font-size: 13px; color: #9b1c1c; }

/* Chip column: make the chip box line up with the other cards */
.rs-chipcol .cw-box { margin-top: 0; height: 100%; box-sizing: border-box; padding: 14px 16px; }

@media (max-width: 960px) {
  .rs-grid { grid-template-columns: 1fr; }
  .rs-wrap { padding: 12px 12px 20px; }
}

/* Short screens: tighten so nothing needs scrolling */
@media (max-height: 700px) {
  .rs-wrap { padding: 8px 20px 10px; gap: 8px; }
  .rs-top { padding: 7px 14px; }
  .rs-card { padding: 10px 14px; }
  .rs-who { margin-bottom: 8px; }
  .rs-qr img { max-width: 160px; }
}
`;

const EMPTY_FORM = {
  nationalId: '',
  fullName: '',
  dateOfBirth: '',
  bloodType: '',
  allergies: '',
  chronicConditions: '',
  currentMedications: '',
};

function RegisterPatient() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registeredPatient, setRegisteredPatient] = useState(null); // name, id, qr and card data after success

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/patient/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Registration failed.');
        return;
      }

      const submitted = { ...form };

      // QR: use the one from the server if there is one, otherwise ask for it.
      let qrImage = data.qrImage || null;
      if (!qrImage) {
        try {
          const cardResponse = await fetch(`${API_BASE_URL}/api/patient/generate-card`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ nationalId: submitted.nationalId.trim() }),
          });
          const cardData = await cardResponse.json();
          if (cardResponse.ok) qrImage = cardData.qrImage;
        } catch (cardErr) {
          // The QR is optional here. The chip card can still be written.
        }
      }

      // What goes on the chip card: the server's version if sent, otherwise what was just typed.
      const healthRecord = data.healthRecord || {
        nationalId: submitted.nationalId.trim(),
        fullName: submitted.fullName.trim(),
        dateOfBirth: submitted.dateOfBirth,
        bloodType: submitted.bloodType.trim(),
        allergies: submitted.allergies.trim(),
        chronicConditions: submitted.chronicConditions.trim(),
        currentMedications: submitted.currentMedications.trim(),
        mostRecentVisit: null,
      };

      // Switch to success view
      setRegisteredPatient({
        fullName: submitted.fullName,
        nationalId: submitted.nationalId,
        qrImage,
        healthRecord,
      });

      // Reset form for next time
      setForm(EMPTY_FORM);
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  function handleRegisterAnother() {
    setRegisteredPatient(null);
    setError('');
  }

  const done = registeredPatient;
  const hr = done ? done.healthRecord : null;
  const age = hr ? ageFrom(hr.dateOfBirth) : null;

  return (
    <PageLayout>
      <style>{successStyles}</style>
      <main className="rp-main">
        {/* The big title only shows on the form, to save space on the result */}
        {!done && (
          <div className="rp-header">
            <h1 className="rp-title">Register Patient</h1>
            <p className="rp-subtitle">
              Create a new patient record and issue their first Health Passport card.
            </p>
          </div>
        )}

        {/* ========== SUCCESS VIEW ========== */}
        {done ? (
          <div className="rs-wrap">
            <header className="rs-top">
              <div className="rs-badge">
                <span className="rs-badge-icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0b6b58" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </span>
                Registration successful
              </div>
              <button type="button" className="rs-another" onClick={handleRegisterAnother}>
                Register another patient
              </button>
            </header>

            <div className="rs-grid">
              {/* Column 1: patient details */}
              <section className="rs-card">
                <h2>Patient</h2>
                <div className="rs-who">
                  <div className="rs-avatar" aria-hidden="true">
                    {(done.fullName || '?').trim().charAt(0)}
                  </div>
                  <div>
                    <h3 className="rs-name">{done.fullName}</h3>
                    <p className="rs-id">National ID <strong>{done.nationalId}</strong></p>
                  </div>
                </div>

                <div className="rs-rows">
                  <div className="rs-row">
                    <span className="rs-label">Date of birth</span>
                    <span className="rs-value">
                      {formatDate(hr.dateOfBirth)}{age !== null ? ` · ${age} yrs` : ''}
                    </span>
                  </div>
                  <div className="rs-row">
                    <span className="rs-label">Blood type</span>
                    <span className="rs-value">{hr.bloodType || '—'}</span>
                  </div>
                  <div className="rs-row rs-row--alert rs-row--wide">
                    <span className="rs-label">Allergies</span>
                    <span className="rs-value">{hr.allergies || 'None recorded'}</span>
                  </div>
                  <div className="rs-row">
                    <span className="rs-label">Chronic conditions</span>
                    <span className="rs-value">{hr.chronicConditions || 'None recorded'}</span>
                  </div>
                  <div className="rs-row">
                    <span className="rs-label">Current medications</span>
                    <span className="rs-value">{hr.currentMedications || 'None recorded'}</span>
                  </div>
                </div>
              </section>

              {/* Column 2: QR card */}
              <section className="rs-card rs-qr">
                <h2>QR card</h2>
                {done.qrImage ? (
                  <>
                    <img src={done.qrImage} alt="Patient QR card" />
                    <p className="rs-caption">Show or print this for the patient</p>
                  </>
                ) : (
                  <p className="rs-qr-missing">
                    Patient registered, but the QR could not be generated.
                  </p>
                )}
              </section>

              {/* Column 3: chip card */}
              <section className="rs-chipcol">
                <ChipWriter healthRecord={done.healthRecord} />
              </section>
            </div>
          </div>
        ) : (
          /* ========== FORM VIEW ========== */
          <div className="rp-box">
            <form onSubmit={handleSubmit} className="rp-form">
              <div className="rp-row">
                <div className="rp-field">
                  <label htmlFor="nationalId">National ID</label>
                  <input
                    id="nationalId"
                    name="nationalId"
                    type="text"
                    value={form.nationalId}
                    onChange={handleChange}
                    placeholder="e.g. MW001"
                    required
                  />
                </div>

                <div className="rp-field">
                  <label htmlFor="fullName">Full Name</label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="e.g. Grace Banda"
                    required
                  />
                </div>
              </div>

              <div className="rp-row">
                <div className="rp-field">
                  <label htmlFor="dateOfBirth">Date of Birth</label>
                  <input
                    id="dateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="rp-field">
                  <label htmlFor="bloodType">Blood Type</label>
                  <input
                    id="bloodType"
                    name="bloodType"
                    type="text"
                    value={form.bloodType}
                    onChange={handleChange}
                    placeholder="e.g. O+"
                  />
                </div>
              </div>

              <div className="rp-row">
                <div className="rp-field">
                  <label htmlFor="allergies">Allergies</label>
                  <input
                    id="allergies"
                    name="allergies"
                    type="text"
                    value={form.allergies}
                    onChange={handleChange}
                    placeholder="e.g. Penicillin"
                  />
                </div>

                <div className="rp-field">
                  <label htmlFor="chronicConditions">Chronic Conditions</label>
                  <input
                    id="chronicConditions"
                    name="chronicConditions"
                    type="text"
                    value={form.chronicConditions}
                    onChange={handleChange}
                    placeholder="e.g. Hypertension"
                  />
                </div>
              </div>

              <div className="rp-field">
                <label htmlFor="currentMedications">Current Medications</label>
                <input
                  id="currentMedications"
                  name="currentMedications"
                  type="text"
                  value={form.currentMedications}
                  onChange={handleChange}
                  placeholder="e.g. Amlodipine 5mg"
                />
              </div>

              {error && <p className="rp-error">{error}</p>}

              <button type="submit" disabled={loading}>
                {loading ? 'Registering…' : 'Register Patient & Issue Card'}
              </button>
            </form>
          </div>
        )}
      </main>
    </PageLayout>
  );
}

export default RegisterPatient;