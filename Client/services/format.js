// Client/services/format.js
// Small helpers for showing dates nicely.

function parseDate(value) {
  if (!value) return null;
  const text = String(value);
  const m = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(text);
  return isNaN(d.getTime()) ? null : d;
}

// "2001-05-14" -> "14 May 2001"
export function formatDate(value) {
  const d = parseDate(value);
  if (!d) return value ? String(value) : '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// "2001-05-14" -> 25 (or null if the date is missing or invalid)
export function ageFrom(value) {
  const d = parseDate(value);
  if (!d) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const monthDiff = now.getMonth() - d.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d.getDate())) age -= 1;
  return age >= 0 ? age : null;
}