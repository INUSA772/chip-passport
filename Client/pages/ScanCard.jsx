import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Link } from 'react-router-dom';
import { API_BASE_URL } from '../services/api';
import PageLayout from '../components/PageLayout.jsx';
import {
  isSupported,
  isConnected,
  connect,
  onMessage,
  parseRecord,
  cardToHealthRecord,
} from '../services/cardReader';
import { formatDate, ageFrom } from '../services/format';
import '../styles/ScanCard.css';

const resultStyles = `
.sr-wrap {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 14px 24px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* ---------- Header strip ---------- */
.sr-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
  padding: 12px 16px;
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
}
.sr-who { display: flex; align-items: center; gap: 14px; min-width: 0; }
.sr-avatar {
  flex-shrink: 0;
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: var(--color-primary, #0f2a47);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 700;
  text-transform: uppercase;
}
.sr-ident { min-width: 0; }
.sr-name {
  margin: 0;
  font-family: var(--font-display, inherit);
  font-size: 22px;
  line-height: 1.15;
  color: var(--color-primary, #0f2a47);
  overflow-wrap: anywhere;
}
.sr-meta {
  margin: 3px 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 16px;
  font-size: 13px;
  color: var(--color-muted, #5b6b7a);
}
.sr-meta strong { color: var(--color-ink, #1f2430); font-weight: 600; }
.sr-blood-box {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 60px;
  padding: 5px 12px;
  border-radius: 10px;
  background: #fdecec;
  color: #9b1c1c;
  line-height: 1.1;
}
.sr-blood-box span {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}
.sr-blood-box strong { font-size: 20px; }

.sr-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.sr-source {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 5px 11px;
  border-radius: 999px;
  background: #eef3f8;
  color: var(--color-primary, #0f2a47);
}
.sr-btn {
  padding: 9px 14px;
  font-size: 13px;
  font-weight: 600;
  border-radius: 10px;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  min-height: auto;
  box-shadow: none;
}
.sr-btn--primary { background: var(--color-teal, #1aa58a); color: #fff; }
.sr-btn--ghost {
  background: transparent;
  color: var(--color-primary, #0f2a47);
  border-color: var(--color-primary, #0f2a47);
}
.sr-btn--dark { background: var(--color-primary, #0f2a47); color: #fff; }

/* ---------- Allergies banner ---------- */
.sr-alert {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 16px;
  border-radius: 12px;
  border: 1px solid #efc4c4;
  background: #fdf1f1;
}
.sr-alert-label {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #9b1c1c;
}
.sr-alert-value {
  font-size: 16px;
  font-weight: 700;
  color: #7a1414;
  overflow-wrap: anywhere;
}
.sr-alert--clear {
  background: #f5f8fa;
  border-color: var(--color-border, #dbe3ea);
}
.sr-alert--clear .sr-alert-label { color: var(--color-muted, #5b6b7a); }
.sr-alert--clear .sr-alert-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-ink, #1f2430);
}

/* ---------- Cards ---------- */
.sr-three {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.sr-card {
  background: var(--color-surface, #fff);
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  padding: 12px 16px;
  box-shadow: 0 2px 10px rgba(15, 40, 70, 0.06);
  min-width: 0;
}
.sr-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.sr-card-head h2 {
  margin: 0;
  font-family: inherit;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
}
.sr-value {
  font-size: 15px;
  line-height: 1.35;
  color: var(--color-ink, #1f2430);
  overflow-wrap: anywhere;
}
.sr-value--strong { font-weight: 700; color: var(--color-primary, #0f2a47); }
.sr-sub { margin-top: 4px; font-size: 13px; color: var(--color-muted, #5b6b7a); overflow-wrap: anywhere; }
.sr-time { font-size: 12px; color: var(--color-muted, #5b6b7a); }
.sr-empty { margin: 0; font-size: 14px; color: var(--color-muted, #5b6b7a); }

/* ---------- Vitals ---------- */
.sr-vitals-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.sr-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 8px;
}
.sr-tile {
  background: #f5f8fa;
  border-radius: 10px;
  padding: 9px 12px 8px;
}
.sr-tile strong {
  display: block;
  font-size: 20px;
  line-height: 1.1;
  color: var(--color-primary, #0f2a47);
}
.sr-tile span {
  display: block;
  margin-top: 3px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-muted, #5b6b7a);
}
.sr-notes {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  font-size: 13px;
}
.sr-notes b { color: var(--color-primary, #0f2a47); }
.sr-badge {
  display: inline-block;
  padding: 3px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  text-transform: capitalize;
}
.sr-badge--emergency { background: #fdecec; color: #9b1c1c; }
.sr-badge--urgent { background: #fff3dc; color: #8a5a00; }
.sr-badge--routine { background: #e6f6f1; color: #0b6b58; }

/* ---------- Scan view extras ---------- */
.upload-btn {
  margin-top: 10px;
  padding: 10px 16px;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--color-primary);
  background: transparent;
  border: 1px solid var(--color-primary);
  border-radius: 8px;
  cursor: pointer;
}
.upload-btn:hover { background: #eef3f8; }
.upload-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.chip-ready {
  margin: 12px 0 0;
  font-size: 14px;
  font-weight: 600;
  color: #0b6b58;
}

@media (max-width: 900px) {
  .sr-three { grid-template-columns: 1fr; }
  .sr-wrap { padding: 12px 12px 20px; }
}

/* Short screens: tighten everything so nothing needs scrolling */
@media (max-height: 700px) {
  .sr-wrap { padding: 8px 20px 10px; gap: 8px; }
  .sr-head { padding: 8px 14px; }
  .sr-avatar { width: 38px; height: 38px; font-size: 17px; }
  .sr-name { font-size: 19px; }
  .sr-blood-box { padding: 3px 10px; }
  .sr-blood-box strong { font-size: 17px; }
  .sr-alert { padding: 7px 14px; }
  .sr-alert-value { font-size: 15px; }
  .sr-card { padding: 9px 14px; }
  .sr-value { font-size: 14px; }
  .sr-tile { padding: 7px 10px 6px; }
  .sr-tile strong { font-size: 17px; }
}
`;

// Allergy text that means "nothing to worry about" gets the calm grey banner
const NO_ALLERGY = /^(none|nil|n\/a|no|nka|nkda|none recorded|none known)\.?$/i;

function ScanCard() {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [healthRecord, setHealthRecord] = useState(null);
  const [latestVitals, setLatestVitals] = useState(null);
  const [dataSource, setDataSource] = useState('qr'); // 'qr' or 'chip'
  const [readerConnected, setReaderConnected] = useState(isConnected());
  const [readerBusy, setReaderBusy] = useState(false);
  const scannerRef = useRef(null);
  const isRunningRef = useRef(false);
  const fileInputRef = useRef(null);

  const role = localStorage.getItem('role') || '';
  const canSeeVitals = ['nurse', 'clinician', 'dentist'].includes(role);
  const canRecordVisit = ['clinician', 'dentist'].includes(role);

  useEffect(() => {
    if (!scanning) return;

    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;

    async function launchCamera() {
      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: 250 },
          (decodedText) => handleScanSuccess(decodedText),
          () => {}
        );
        isRunningRef.current = true;
      } catch (envError) {
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (cameras.length === 0) {
            setError('No camera found on this device.');
            setScanning(false);
            return;
          }
          await scanner.start(
            cameras[0].id,
            { fps: 10, qrbox: 250 },
            (decodedText) => handleScanSuccess(decodedText),
            () => {}
          );
          isRunningRef.current = true;
        } catch (fallbackError) {
          setError('Could not access camera. Check permissions and try again.');
          setScanning(false);
        }
      }
    }

    launchCamera();

    return () => {
      if (scannerRef.current && isRunningRef.current) {
        isRunningRef.current = false;
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [scanning]);

  // Listen for chip cards tapped on the Arduino reader
  useEffect(() => {
    const unsubscribe = onMessage((msg) => {
      if (msg.type === 'CARD') {
        handleChipCard(msg);
      } else if (msg.type === 'ERROR') {
        setError(`Reader: ${msg.message}`);
      }
    });
    return () => {
      unsubscribe();
    };
  }, []);

  function startScan() {
    setError('');
    setHealthRecord(null);
    setLatestVitals(null);
    setScanning(true);
  }

  // Back to the ready screen for the next patient
  function clearResult() {
    setError('');
    setHealthRecord(null);
    setLatestVitals(null);
  }

  async function stopScan() {
    if (scannerRef.current && isRunningRef.current) {
      isRunningRef.current = false;
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        // ignore
      }
    }
    setScanning(false);
  }

  // Get the most recent vitals the nurse recorded for this patient
  async function loadLatestVitals(nationalId) {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${API_BASE_URL}/api/vitals/history/${encodeURIComponent(nationalId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (response.ok && data.vitals && data.vitals.length > 0) {
        setLatestVitals(data.vitals[0]); // newest first
      }
    } catch (err) {
      // Vitals are an extra. If they fail (or there is no internet),
      // the health summary still shows.
    }
  }

  // A chip card was tapped: show the data stored on the card itself
  function handleChipCard(msg) {
    setScanning(false);
    setError('');
    setLatestVitals(null);

    const card = parseRecord(msg.record);
    if (!card || !card.id || !card.name) {
      setHealthRecord(null);
      setError('This chip card has no patient data. Write it first from Re-issue Card.');
      return;
    }

    setHealthRecord(cardToHealthRecord(card));
    setDataSource('chip');

    if (canSeeVitals) {
      loadLatestVitals(card.id);
    }
  }

  async function handleConnectReader() {
    setError('');
    setReaderBusy(true);
    try {
      await connect();
      // Opening the USB port restarts the Arduino, so give it a moment.
      await new Promise((r) => setTimeout(r, 2500));
      setReaderConnected(true);
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        setError(err.message || 'Could not connect to the reader.');
      }
    } finally {
      setReaderBusy(false);
    }
  }

  // Send the text read from the QR to the server (used by camera and upload)
  async function processScannedText(scannedText) {
    setError('');
    setLatestVitals(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/patient/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ scannedData: scannedText }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Could not read card.');
        return;
      }

      setHealthRecord(data.healthRecord);
      setDataSource('qr');

      if (canSeeVitals && data.healthRecord && data.healthRecord.nationalId) {
        loadLatestVitals(data.healthRecord.nationalId);
      }
    } catch (err) {
      setError('Could not reach the server. Is it running?');
    }
  }

  async function handleScanSuccess(scannedText) {
    isRunningRef.current = false;
    await stopScan();
    await processScannedText(scannedText);
  }

  // Read a QR from a saved image file instead of the camera
  async function handleFileChosen(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = ''; // lets the same file be picked again
    if (!file) return;

    setError('');
    setHealthRecord(null);
    setLatestVitals(null);

    try {
      const fileScanner = new Html5Qrcode('qr-file-reader');
      const text = await fileScanner.scanFile(file, false);
      await processScannedText(text);
    } catch (err) {
      setError('Could not find a QR code in that image. Use a clear, full image of the card.');
    }
  }

  // Build the list of readings the nurse actually filled in
  const readings = [];
  if (latestVitals) {
    const v = latestVitals;
    if (v.temperature != null) readings.push({ label: 'Temperature', value: `${v.temperature} °C` });
    if (v.systolic != null && v.diastolic != null) {
      readings.push({ label: 'Blood pressure', value: `${v.systolic}/${v.diastolic}` });
    }
    if (v.pulse != null) readings.push({ label: 'Pulse', value: `${v.pulse} bpm` });
    if (v.respiratoryRate != null) readings.push({ label: 'Breathing rate', value: `${v.respiratoryRate} /min` });
    if (v.oxygenSaturation != null) readings.push({ label: 'Oxygen', value: `${v.oxygenSaturation}%` });
    if (v.weight != null) readings.push({ label: 'Weight', value: `${v.weight} kg` });
  }

  const hr = healthRecord;
  const age = hr ? ageFrom(hr.dateOfBirth) : null;
  const allergyText = hr && hr.allergies ? String(hr.allergies).trim() : '';
  const hasAllergy = allergyText !== '' && !NO_ALLERGY.test(allergyText);
  const visit = hr && hr.mostRecentVisit;

  return (
    <PageLayout>
      <style>{resultStyles}</style>

      {/* Hidden helper the image scanner needs. Not visible. */}
      <div id="qr-file-reader" style={{ display: 'none' }}></div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChosen}
      />

      {/* ================= RESULT VIEW ================= */}
      {hr ? (
        <div className="sr-wrap">
          {/* Header strip */}
          <header className="sr-head">
            <div className="sr-who">
              <div className="sr-avatar" aria-hidden="true">
                {(hr.fullName || '?').trim().charAt(0)}
              </div>
              <div className="sr-ident">
                <h1 className="sr-name">{hr.fullName || '—'}</h1>
                <p className="sr-meta">
                  <span>National ID <strong>{hr.nationalId || '—'}</strong></span>
                  <span>
                    Born <strong>{formatDate(hr.dateOfBirth)}{age !== null ? ` · ${age} yrs` : ''}</strong>
                  </span>
                </p>
              </div>
              <div className="sr-blood-box" title="Blood type">
                <span>Blood</span>
                <strong>{hr.bloodType || '—'}</strong>
              </div>
            </div>

            <div className="sr-actions">
              <span className="sr-source">{dataSource === 'chip' ? 'Chip card' : 'QR code'}</span>
              {canRecordVisit && hr.nationalId && (
                <Link
                  to={`/record-visit?nationalId=${encodeURIComponent(hr.nationalId)}`}
                  className="sr-btn sr-btn--dark"
                >
                  Record visit
                </Link>
              )}
              <button type="button" className="sr-btn sr-btn--primary" onClick={clearResult}>
                Next patient
              </button>
              <button
                type="button"
                className="sr-btn sr-btn--ghost"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
              >
                Upload QR image
              </button>
            </div>
          </header>

          {/* Allergies: the first thing staff should see */}
          <div className={`sr-alert ${hasAllergy ? '' : 'sr-alert--clear'}`}>
            <span className="sr-alert-label">Allergies</span>
            <span className="sr-alert-value">{allergyText || 'None recorded'}</span>
          </div>

          {/* Conditions, medications, last visit */}
          <div className="sr-three">
            <section className="sr-card">
              <div className="sr-card-head"><h2>Chronic conditions</h2></div>
              <div className="sr-value">{hr.chronicConditions || 'None recorded'}</div>
            </section>

            <section className="sr-card">
              <div className="sr-card-head"><h2>Current medications</h2></div>
              <div className="sr-value">{hr.currentMedications || 'None recorded'}</div>
            </section>

            <section className="sr-card">
              <div className="sr-card-head">
                <h2>Most recent visit</h2>
                {visit && visit.date && <span className="sr-time">{formatDate(visit.date)}</span>}
              </div>
              {visit ? (
                <>
                  <div className="sr-value sr-value--strong">{visit.diagnosis || '—'}</div>
                  {visit.treatmentNotes && <div className="sr-sub">{visit.treatmentNotes}</div>}
                </>
              ) : (
                <div className="sr-value">No visits recorded</div>
              )}
            </section>
          </div>

          {/* Latest vitals: nurse, clinician and dentist only */}
          {canSeeVitals && (
            <section className="sr-card">
              <div className="sr-card-head">
                <h2>Latest vitals</h2>
                {latestVitals && (
                  <div className="sr-vitals-meta">
                    <span className={`sr-badge sr-badge--${latestVitals.triageLevel}`}>
                      {latestVitals.triageLevel}
                    </span>
                    <span className="sr-time">
                      Taken {new Date(latestVitals.createdAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {latestVitals ? (
                <>
                  <div className="sr-grid">
                    {readings.map((r) => (
                      <div className="sr-tile" key={r.label}>
                        <strong>{r.value}</strong>
                        <span>{r.label}</span>
                      </div>
                    ))}
                  </div>
                  {(latestVitals.complaint || latestVitals.notes) && (
                    <div className="sr-notes">
                      {latestVitals.complaint && (
                        <div><b>Reason for visit:</b> {latestVitals.complaint}</div>
                      )}
                      {latestVitals.notes && (
                        <div><b>Nurse notes:</b> {latestVitals.notes}</div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="sr-empty">No vitals recorded for this patient yet.</p>
              )}
            </section>
          )}
        </div>
      ) : (
        /* ================= SCAN VIEW ================= */
        <main className="scan-main">
          <h1 className="scan-title">Scan Patient Card</h1>

          {!scanning && (
            <div className="scan-idle-card">
              <div className="scan-icon" aria-hidden="true">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                  <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                  <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                  <path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM19 19h2v2h-2z"/>
                </svg>
              </div>
              <h2>Ready to scan</h2>
              <p>Point the camera at the patient’s QR card, or tap a chip card on the reader, to view their critical health summary.</p>
              <button className="scan-start-btn" onClick={startScan}>
                Start scanning
              </button>
              <button
                type="button"
                className="upload-btn"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
              >
                Upload QR image instead
              </button>

              {isSupported() && (
                readerConnected ? (
                  <p className="chip-ready">Chip reader connected. Tap a chip card on the reader.</p>
                ) : (
                  <button
                    type="button"
                    className="upload-btn"
                    onClick={handleConnectReader}
                    disabled={readerBusy}
                  >
                    {readerBusy ? 'Connecting…' : 'Connect chip reader'}
                  </button>
                )
              )}
            </div>
          )}

          {scanning && (
            <div className="scan-camera-wrap">
              <div id="qr-reader"></div>
              <button className="scan-cancel-btn" onClick={stopScan}>Cancel</button>
            </div>
          )}

          {error && <p className="scan-error">{error}</p>}
        </main>
      )}
    </PageLayout>
  );
}

export default ScanCard;