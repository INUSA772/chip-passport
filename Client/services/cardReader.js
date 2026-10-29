// Client/services/cardReader.js
// Talks to the Arduino card reader over USB using Web Serial (Chrome/Edge only).

let port = null;
let reader = null;
let writer = null;
let readableClosed = null;
let writableClosed = null;
let keepReading = false;
const listeners = new Set();

export const MAX_RECORD_LENGTH = 200; // bytes, must match the Arduino sketch

// Set to false if you don't want messages in the browser console.
const DEBUG = true;

function log(...args) {
  if (DEBUG) console.log("[reader]", ...args);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isSupported() {
  return "serial" in navigator;
}

export function isConnected() {
  return port !== null;
}

// Subscribe to messages from the reader. Returns a function that unsubscribes.
export function onMessage(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(msg) {
  log("message:", msg);
  listeners.forEach((fn) => fn(msg));
}

// Turns one line from the Arduino into an object the page can use.
function parseLine(line) {
  const parts = line.split("|");
  const type = parts[0];

  if (type === "CARD" || type === "WRITTEN") {
    return { type, uid: parts[1], record: parts.slice(2).join("|") };
  }
  if (type === "READY" || type === "ERROR" || type === "CANCELLED") {
    return { type, message: parts.slice(1).join("|") };
  }
  return { type: "UNKNOWN", raw: line };
}

function resetState() {
  keepReading = false;
  port = null;
  reader = null;
  writer = null;
  readableClosed = null;
  writableClosed = null;
}

async function readLoop() {
  const decoder = new TextDecoderStream();
  readableClosed = port.readable.pipeTo(decoder.writable);
  reader = decoder.readable.getReader();
  log("read loop started");

  let buffer = "";
  try {
    while (keepReading) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;

      let idx;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (line) {
          log("raw line:", line);
          emit(parseLine(line));
        }
      }
    }
  } catch (err) {
    log("read error:", err);
    if (keepReading) {
      emit({ type: "ERROR", message: err.message });
    }
  } finally {
    try {
      reader.releaseLock();
    } catch (err) {
      // ignore
    }
    log("read loop ended");

    // If we did not stop on purpose, the cable was probably unplugged.
    if (keepReading) {
      resetState();
      emit({
        type: "ERROR",
        message: "Reader disconnected. Refresh the page and connect again.",
      });
    }
  }
}

// Must be called from a button click (browser security rule).
export async function connect() {
  if (!isSupported()) {
    throw new Error("This browser can't talk to the reader. Use Chrome or Edge.");
  }
  if (port) return;

  // If the person closes the popup without choosing, this throws NotFoundError.
  const chosen = await navigator.serial.requestPort();

  try {
    await chosen.open({ baudRate: 9600 });
  } catch (err) {
    log("open failed:", err);
    throw new Error(
      "Could not open the reader. Close Serial Monitor in the Arduino IDE (and any other program using it), then try again."
    );
  }

  // Only now do we count the reader as connected.
  port = chosen;
  log("port opened");

  const encoder = new TextEncoderStream();
  writableClosed = encoder.readable.pipeTo(port.writable);
  writer = encoder.writable.getWriter();

  keepReading = true;
  readLoop();
}

export async function disconnect() {
  keepReading = false;
  try {
    await reader?.cancel();
    await readableClosed?.catch(() => {});
    await writer?.close();
    await writableClosed?.catch(() => {});
    await port?.close();
  } catch (err) {
    // ignore errors while closing
  }
  resetState();
}

// Ask the reader to write a record. The next tap on the card writes it.
export async function writeCard(record) {
  if (!writer) throw new Error("Reader is not connected.");
  if (/[\r\n]/.test(record)) {
    throw new Error("Record cannot contain line breaks.");
  }
  const bytes = new TextEncoder().encode(record).length;
  if (bytes > MAX_RECORD_LENGTH) {
    throw new Error(
      `Record is too long for the card (${bytes} of ${MAX_RECORD_LENGTH} bytes).`
    );
  }

  log("sending WRITE command");
  const line = `WRITE|${record}\n`;

  // Send in small pieces so the Arduino's small input buffer never overflows.
  for (let i = 0; i < line.length; i += 24) {
    await writer.write(line.slice(i, i + 24));
    await sleep(40);
  }
}

export async function cancelWrite() {
  if (writer) await writer.write("CANCEL\n");
}

// ---------------------------------------------------------------------------
// Card record format (one line, fields separated by |):
// ID|Name|DOB|BloodGroup|Allergies|Conditions|LastVisit|Medications|LastDiagnosis
// The first 7 fields are the same as before, so older cards still read fine.
// ---------------------------------------------------------------------------

const FIELD_LIMITS = {
  id: 16,
  name: 28,
  dob: 10,
  bloodGroup: 3,
  allergies: 25,
  conditions: 30,
  lastVisit: 10,
  medications: 35,
  lastDiagnosis: 25,
};

// Added to the end of a field that had to be shortened to fit on the card.
const CUT_MARK = "~";

const clean = (v) =>
  String(v ?? "")
    .replace(/[|\r\n]/g, " ")
    .replace(/~/g, "-")
    .trim();

function fit(value, limit) {
  const text = clean(value);
  if (text.length <= limit) return text;
  return text.slice(0, limit - 1).trimEnd() + CUT_MARK;
}

export function buildRecord(p) {
  const id = clean(p.id);
  if (!id) throw new Error("This patient has no National ID.");
  if (id.length > FIELD_LIMITS.id) {
    throw new Error("National ID is too long to store on the card.");
  }

  return [
    id,
    fit(p.name, FIELD_LIMITS.name),
    fit(p.dob, FIELD_LIMITS.dob),
    fit(p.bloodGroup, FIELD_LIMITS.bloodGroup),
    fit(p.allergies, FIELD_LIMITS.allergies),
    fit(p.conditions, FIELD_LIMITS.conditions),
    fit(p.lastVisit, FIELD_LIMITS.lastVisit),
    fit(p.medications, FIELD_LIMITS.medications),
    fit(p.lastDiagnosis, FIELD_LIMITS.lastDiagnosis),
  ].join("|");
}

// Shows staff clearly when something was cut off to fit on the card.
const showCut = (v) =>
  v && v.endsWith(CUT_MARK)
    ? v.slice(0, -1) + " … (cut off - see full record)"
    : v;

export function parseRecord(text) {
  if (!text) return null;
  const [
    id,
    name,
    dob,
    bloodGroup,
    allergies,
    conditions,
    lastVisit,
    medications,
    lastDiagnosis,
  ] = text.split("|");

  return {
    id,
    name: showCut(name),
    dob,
    bloodGroup,
    allergies: showCut(allergies),
    conditions: showCut(conditions),
    lastVisit,
    medications: showCut(medications), // undefined on older cards
    lastDiagnosis: showCut(lastDiagnosis),
  };
}

// "2001-05-14T00:00:00.000Z" -> "2001-05-14"
function shortDate(value) {
  if (!value) return "";
  const text = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : text;
}

// Server healthRecord -> the pieces buildRecord() needs
export function healthRecordToCard(hr) {
  const visit = hr.mostRecentVisit || {};
  return {
    id: hr.nationalId,
    name: hr.fullName,
    dob: shortDate(hr.dateOfBirth),
    bloodGroup: hr.bloodType,
    allergies: hr.allergies,
    conditions: hr.chronicConditions,
    lastVisit: shortDate(visit.date || visit.visitDate),
    medications: hr.currentMedications,
    lastDiagnosis: visit.diagnosis,
  };
}

// Parsed card -> the healthRecord shape the Scan Card page displays
export function cardToHealthRecord(card) {
  return {
    nationalId: card.id,
    fullName: card.name,
    dateOfBirth: card.dob,
    bloodType: card.bloodGroup,
    allergies: card.allergies,
    chronicConditions: card.conditions,
    currentMedications:
      card.medications === undefined
        ? "Not stored on this older card"
        : card.medications,
    mostRecentVisit: card.lastVisit
      ? { date: card.lastVisit, diagnosis: card.lastDiagnosis || "" }
      : null,
  };
}