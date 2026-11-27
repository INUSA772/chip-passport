import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import PatientStrip from '../components/PatientStrip.jsx';
import {
  isSupported,
  isConnected,
  connect,
  onMessage,
  parseRecord,
} from '../services/cardReader';

const styles = `
.ci-wrap {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  padding: 20px 24px;
  box-sizing: border-box;
  text-align: left;
}
.ci-head h1 {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 26px;
  color: var(--color-primary, #0f2a47);
}
.ci-head p { margin: 4px 0 16px; font-size: 14px; color: var(--color-muted, #5b6b7a); }
.ci-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  padding: 18px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
}
.ci-reader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 14px;
  border-radius: 10px;
  background: #eef3f8;
  font-size: 13px;
  color: var(--color-primary, #0f2a47);
}
.ci-reader button {
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 8px;
  border: 1px solid var(--color-primary, #0f2a47);
  background: transparent;
  color: var(--color-primary, #0f2a47);
  cursor: pointer;
  width: auto;
  min-height: auto;
  box-shadow: none;
}
.ci-reader button:disabled { opacity: 0.6; cursor: not-allowed; }
.ci-note { margin: 0 0 12px; font-size: 13px; font-weight: 600; color: #0b6b58; }
.ci-field { margin-bottom: 12px; }
.ci-field label {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 700;
  color: #33465a;
}
.ci-field input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  font-size: 14px;
  font-family: inherit;
  background: #f3f7f9;
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 10px;
  outline: none;
}
.ci-field input:focus {
  background: #fff;
  border-color: var(--color-teal, #1aa58a);
  box-shadow: 0 0 0 3px rgba(26, 165, 138, 0.15);
}
.ci-submit {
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
.ci-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.ci-error { margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #9b1c1c; }
.ci-hint { margin: 8px 0 0; font-size: 12.5px; color: var(--color-muted, #5b6b7a); }

.ci-done { text-align: center; padding: 10px 6px 4px; }
.ci-done-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 10px;
  border-radius: 50%;
  background: #e6f6f1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ci-done h2 { margin: 0; font-size: 20px; color: var(--color-primary, #0f2a47); }
.ci-done p { margin: 6px 0 16px; font-size: 14px; color: var(--color-muted, #5b6b7a); }
`;

function CheckIn() {
  const [nationalId, setNationalId] = useState('');
  const [complaint, setComplaint] = useState('');
  const [patient, setPatient] = useState(null);
  const [encounter, setEncounter] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [readerConnected, setReaderConnected] = useState(isConnected());
  const [readerBusy, setReaderBusy] = useState(false);
  const [cardNote, setCardNote] = useState('');

  // The clerk can tap the patient's chip card to fill in the National ID
  useEffect(() => {
    const unsubscribe = onMessage((msg) => {
      if (msg.type === 'CARD') {
        const card = parseRecord(msg.record);
        if (card && card.id) {
          setDone(null);
          setError('');
          setNationalId(card.id.trim());
          setCardNote('Card read. Please confirm the patient below.');
        } else {
          setCardNote('This card is blank. Type the National ID instead.');
        }
      } else if (msg.type === 'ERROR') {
        setCardNote(`Reader: ${msg.message}`);
      }
    });
    return () => {
      unsubscribe();
    };
  }, []);

  async function handleConnectReader() {
    setReaderBusy(true);
    try {
      await connect();
      // Opening the USB port restarts the Arduino, so give it a moment.
      await new Promise((r) => setTimeout(r, 2500));
      setReaderConnected(true);
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        setCardNote(err.message || 'Could not connect to the reader.');
      }
    } finally {
      setReaderBusy(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/encounter/check-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nationalId: nationalId.trim(), complaint: complaint.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Could not check in this patient.');
        return;
      }

      setDone({ name: data.patientName, id: nationalId.trim() });
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  function handleNext() {
    setDone(null);
    setNationalId('');
    setComplaint('');
    setPatient(null);
    setEncounter(null);
    setError('');
    setCardNote('');
  }

  const alreadyIn = Boolean(encounter);

  return (
    <PageLayout>
      <style>{styles}</style>
      <div className="ci-wrap">
        <div className="ci-head">
          <h1>Check in patient</h1>
          <p>
            Tap the patient’s card or type their National ID, confirm who they are, then send them
            to the nurse.
          </p>
        </div>

        <div className="ci-card">
          {done ? (
            <div className="ci-done">
              <div className="ci-done-icon" aria-hidden="true">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0b6b58" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </div>
              <h2>{done.name} is checked in</h2>
              <p>National ID {done.id}. They are now waiting for the nurse.</p>
              <button type="button" className="ci-submit" onClick={handleNext}>
                Check in another patient
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {isSupported() && (
                <div className="ci-reader">
                  {readerConnected ? (
                    <span>Chip reader connected. Tap the patient’s card to fill in the ID.</span>
                  ) : (
                    <>
                      <span>Connect the chip reader to scan cards.</span>
                      <button type="button" onClick={handleConnectReader} disabled={readerBusy}>
                        {readerBusy ? 'Connecting…' : 'Connect reader'}
                      </button>
                    </>
                  )}
                </div>
              )}
              {cardNote && <p className="ci-note">{cardNote}</p>}

              <div className="ci-field">
                <label htmlFor="ciId">National ID</label>
                <input
                  id="ciId"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder="e.g. MW001"
                  required
                />
              </div>

              <PatientStrip
                nationalId={nationalId}
                onResult={(p, enc) => {
                  setPatient(p);
                  setEncounter(enc);
                }}
              />

              <div className="ci-field">
                <label htmlFor="ciComplaint">Reason for visit (optional)</label>
                <input
                  id="ciComplaint"
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  placeholder="e.g. Fever and headache"
                />
              </div>

              {error && <p className="ci-error">{error}</p>}

              <button type="submit" className="ci-submit" disabled={loading || !patient || alreadyIn}>
                {loading ? 'Checking in…' : 'Check in patient'}
              </button>
              {alreadyIn && (
                <p className="ci-hint">This patient is already in today’s queue.</p>
              )}
            </form>
          )}
        </div>
      </div>
    </PageLayout>
  );
}

export default CheckIn;