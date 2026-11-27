import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../services/api';
import { ageFrom } from '../services/format';

const styles = `
.ps-strip {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 9px 12px;
  margin: 0 0 12px;
  border-radius: 12px;
  border: 1px solid var(--color-border, #dbe3ea);
  background: #f5f8fa;
  text-align: left;
}
.ps-avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--color-primary, #0f2a47);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 700;
  text-transform: uppercase;
}
.ps-main { flex: 1 1 180px; min-width: 0; }
.ps-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--color-primary, #0f2a47);
  overflow-wrap: anywhere;
}
.ps-meta { margin: 1px 0 0; font-size: 12.5px; color: var(--color-muted, #5b6b7a); }
.ps-allergy { flex-basis: 100%; font-size: 12.5px; font-weight: 700; color: #9b1c1c; }
.ps-pill {
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  background: #eef3f8;
  color: var(--color-primary, #0f2a47);
  white-space: nowrap;
}
.ps-pill--busy { background: #fff3dc; color: #8a5a00; }
.ps-state { margin: 0 0 12px; font-size: 13px; color: var(--color-muted, #5b6b7a); }
.ps-state--bad { color: #9b1c1c; font-weight: 600; }
`;

const STATUS_LABELS = {
  waiting_triage: 'Waiting for triage',
  waiting_clinician: 'Waiting for clinician',
  in_consultation: 'In consultation',
  awaiting_lab: 'Awaiting lab',
  results_ready: 'Lab results ready',
};

// Allergy text that means "nothing to worry about"
const NO_ALLERGY = /^(none|nil|n\/a|no|nka|nkda|none recorded|none known)\.?$/i;

// Shows who a National ID belongs to, so staff can confirm it is the right patient.
// onResult(patient, encounter) tells the page what was found (both null if nothing).
function PatientStrip({ nationalId, onResult }) {
  const [state, setState] = useState({ phase: 'idle', patient: null, encounter: null, message: '' });

  useEffect(() => {
    const id = String(nationalId || '').trim();

    if (id.length < 3) {
      setState({ phase: 'idle', patient: null, encounter: null, message: '' });
      if (onResult) onResult(null, null);
      return undefined;
    }

    let cancelled = false;
    setState((s) => ({ ...s, phase: 'loading' }));

    const timer = setTimeout(async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(
          `${API_BASE_URL}/api/encounter/patient/${encodeURIComponent(id)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await response.json();
        if (cancelled) return;

        if (!response.ok) {
          setState({
            phase: response.status === 404 ? 'notfound' : 'error',
            patient: null,
            encounter: null,
            message: data.message || 'Could not look up this patient.',
          });
          if (onResult) onResult(null, null);
          return;
        }

        setState({ phase: 'found', patient: data.patient, encounter: data.encounter, message: '' });
        if (onResult) onResult(data.patient, data.encounter);
      } catch (err) {
        if (cancelled) return;
        setState({
          phase: 'error',
          patient: null,
          encounter: null,
          message: 'Could not reach the server. Is it running?',
        });
        if (onResult) onResult(null, null);
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [nationalId]);

  const { phase, patient, encounter, message } = state;

  if (phase === 'idle') return null;

  if (phase === 'loading') {
    return (
      <>
        <style>{styles}</style>
        <p className="ps-state">Looking up patient…</p>
      </>
    );
  }

  if (phase === 'notfound' || phase === 'error') {
    return (
      <>
        <style>{styles}</style>
        <p className="ps-state ps-state--bad">{message}</p>
      </>
    );
  }

  const age = ageFrom(patient.dateOfBirth);
  const allergy = patient.allergies ? String(patient.allergies).trim() : '';
  const hasAllergy = allergy !== '' && !NO_ALLERGY.test(allergy);

  return (
    <div className="ps-strip">
      <style>{styles}</style>
      <div className="ps-avatar" aria-hidden="true">
        {(patient.fullName || '?').trim().charAt(0)}
      </div>
      <div className="ps-main">
        <p className="ps-name">{patient.fullName}</p>
        <p className="ps-meta">
          ID {patient.nationalId}
          {age !== null ? ` · ${age} yrs` : ''}
          {patient.bloodType ? ` · Blood ${patient.bloodType}` : ''}
        </p>
      </div>
      {encounter && (
        <span className="ps-pill ps-pill--busy">
          {STATUS_LABELS[encounter.status] || encounter.status}
        </span>
      )}
      {hasAllergy && <span className="ps-allergy">Allergies: {allergy}</span>}
    </div>
  );
}

export default PatientStrip;