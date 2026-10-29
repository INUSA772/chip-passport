import { useState, useEffect, useRef } from 'react';
import {
  isSupported,
  isConnected,
  connect,
  onMessage,
  writeCard,
  cancelWrite,
  buildRecord,
  parseRecord,
  healthRecordToCard,
} from '../services/cardReader';

const styles = `
.cw-box {
  margin-top: 22px;
  padding: 16px 18px;
  border: 1px solid var(--color-border, #dbe3ea);
  border-radius: 14px;
  background: var(--color-surface, #fff);
  text-align: left;
}
.cw-box h3 {
  margin: 0 0 6px;
  font-size: 16px;
  color: var(--color-primary, #0f2a47);
}
.cw-box p { margin: 0 0 10px; font-size: 13px; color: var(--color-muted, #5b6b7a); }
.cw-btn {
  padding: 10px 16px;
  font-size: 14px;
  font-weight: 600;
  border-radius: 10px;
  border: 1px solid var(--color-primary, #0f2a47);
  background: var(--color-primary, #0f2a47);
  color: #fff;
  cursor: pointer;
  width: auto;
}
.cw-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.cw-btn--ghost { background: transparent; color: var(--color-primary, #0f2a47); margin-left: 8px; }
.cw-btn--danger { background: #9b1c1c; border-color: #9b1c1c; margin-top: 4px; }
.cw-status { margin-top: 10px; font-size: 14px; font-weight: 600; }
.cw-status--ok { color: #0b6b58; }
.cw-status--error { color: #9b1c1c; }
.cw-status--wait { color: #8a5a00; }
.cw-warn { margin-top: 8px; font-size: 13px; color: var(--color-muted, #5b6b7a); }
`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Writes a patient's summary onto their chip card.
// Step 1: the card is read and checked (it must be blank or belong to this patient).
// Step 2: the reader is told what to write, and confirms it is ready.
// Step 3: the card is tapped again and written.
// If the card belongs to someone else, staff can choose to overwrite it on purpose.
function ChipWriter({ healthRecord }) {
  const [readerConnected, setReaderConnected] = useState(isConnected());
  const [readerBusy, setReaderBusy] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | checking | writing | done | error
  const [message, setMessage] = useState('');
  const [foreign, setForeign] = useState(null); // { id, name } of the card's current owner

  const modeRef = useRef('idle'); // idle | checking | writing
  const sentRef = useRef('');
  const recordRef = useRef(null);
  const readyRef = useRef(false); // true once the reader confirms it has the write command
  const timerRef = useRef(null);
  recordRef.current = healthRecord;

  function clearTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function fail(text) {
    clearTimer();
    modeRef.current = 'idle';
    setStatus('error');
    setMessage(text);
  }

  // A new patient or a new visit starts fresh
  useEffect(() => {
    clearTimer();
    modeRef.current = 'idle';
    setStatus('idle');
    setMessage('');
    setForeign(null);
  }, [healthRecord]);

  // Stop any waiting timer when the page is left
  useEffect(() => {
    return () => clearTimer();
  }, []);

  // Builds the card text and sends it to the reader (it is written on the next tap)
  async function beginWrite() {
    try {
      const record = buildRecord(healthRecordToCard(recordRef.current));
      sentRef.current = record;
      readyRef.current = false;
      modeRef.current = 'writing';
      setForeign(null);
      setStatus('writing');
      setMessage('Preparing the reader…');

      // The reader is busy for a moment after reading a card. Give it time first.
      await sleep(900);
      if (modeRef.current !== 'writing') return; // cancelled in the meantime

      await writeCard(record);

      // The reader answers READY when it has the command. If it doesn't, say so.
      clearTimer();
      timerRef.current = setTimeout(() => {
        if (modeRef.current === 'writing' && !readyRef.current) {
          fail(
            'The reader did not accept the update. Refresh the page, reconnect the reader and try again.'
          );
        }
      }, 5000);
    } catch (err) {
      fail(err.message);
    }
  }

  useEffect(() => {
    const unsubscribe = onMessage(async (msg) => {
      const mode = modeRef.current;
      if (mode === 'idle') return;

      if (msg.type === 'ERROR') {
        fail(msg.message || 'The reader reported an error.');
        return;
      }

      // ----- Step 1: check whose card this is -----
      if (mode === 'checking' && msg.type === 'CARD') {
        const existing = parseRecord(msg.record);
        const existingId = existing && existing.id ? existing.id.trim() : '';
        const wantedId = String(recordRef.current.nationalId).trim();

        if (existingId && existingId !== wantedId) {
          modeRef.current = 'idle';
          setStatus('error');
          setForeign({ id: existingId, name: existing.name || '' });
          setMessage('This card already belongs to another patient. Nothing was changed.');
          return;
        }

        await beginWrite();
        return;
      }

      // ----- Steps 2 and 3: the write itself -----
      if (mode === 'writing') {
        if (msg.type === 'READY') {
          readyRef.current = true;
          clearTimer();
          setMessage(
            'Reader ready. Lift the card away from the reader, then tap it again and hold it still.'
          );
        } else if (msg.type === 'CARD') {
          fail(
            'The reader read the card instead of writing to it, so the update was not received. Refresh the page, reconnect the reader and try again.'
          );
        } else if (msg.type === 'WRITTEN') {
          clearTimer();
          modeRef.current = 'idle';
          if (msg.record === sentRef.current) {
            const cut = sentRef.current.split('|').some((f) => f.endsWith('~'));
            setStatus('done');
            setMessage(
              cut
                ? 'Card updated and checked. Some long entries were shortened to fit - the full record is on the server.'
                : 'Card updated and checked successfully.'
            );
          } else {
            setStatus('error');
            setMessage('The data read back from the card did not match. Please try again.');
          }
        } else if (msg.type === 'CANCELLED') {
          clearTimer();
          modeRef.current = 'idle';
          setStatus('idle');
          setMessage('');
        }
      }
    });
    return () => {
      unsubscribe();
    };
  }, []);

  async function handleConnect() {
    setMessage('');
    setReaderBusy(true);
    try {
      await connect();
      // Opening the USB port restarts the Arduino, so give it a moment.
      await new Promise((r) => setTimeout(r, 2500));
      setReaderConnected(true);
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        setStatus('error');
        setMessage(err.message || 'Could not connect to the reader.');
      }
    } finally {
      setReaderBusy(false);
    }
  }

  function handleStart() {
    clearTimer();
    modeRef.current = 'checking';
    setStatus('checking');
    setForeign(null);
    setMessage("Tap the patient's chip card on the reader so it can be checked.");
  }

  // Staff chose to reuse a card that belongs to someone else
  async function handleOverwrite() {
    await beginWrite();
  }

  async function handleCancel() {
    clearTimer();
    try {
      await cancelWrite();
    } catch (err) {
      // ignore
    }
    modeRef.current = 'idle';
    setStatus('idle');
    setMessage('');
    setForeign(null);
  }

  if (!healthRecord) return null;

  const busy = status === 'checking' || status === 'writing';

  return (
    <div className="cw-box">
      <style>{styles}</style>
      <h3>Chip card</h3>

      {!isSupported() ? (
        <p>Writing to chip cards needs Chrome or Edge on a computer.</p>
      ) : !readerConnected ? (
        <>
          <p>Connect the card reader (USB) to save this patient’s summary onto their chip card.</p>
          <button type="button" className="cw-btn" onClick={handleConnect} disabled={readerBusy}>
            {readerBusy ? 'Connecting…' : 'Connect reader'}
          </button>
        </>
      ) : (
        <>
          <p>Reader connected. The card will be checked first, then written.</p>
          <button type="button" className="cw-btn" onClick={handleStart} disabled={busy}>
            Write to chip card
          </button>
          {busy && (
            <button type="button" className="cw-btn cw-btn--ghost" onClick={handleCancel}>
              Cancel
            </button>
          )}
        </>
      )}

      {message && (
        <p
          className={`cw-status cw-status--${
            status === 'done' ? 'ok' : status === 'error' ? 'error' : 'wait'
          }`}
        >
          {message}
        </p>
      )}

      {foreign && (
        <>
          <p className="cw-warn">
            Current owner of this card: <b>{foreign.name || 'unknown'}</b> (ID {foreign.id}).
            Overwrite only if this card is being reused. That patient’s record stays safe on the
            server, but their card will no longer hold it.
          </p>
          <button type="button" className="cw-btn cw-btn--danger" onClick={handleOverwrite}>
            Overwrite this card anyway
          </button>
        </>
      )}
    </div>
  );
}

export default ChipWriter;