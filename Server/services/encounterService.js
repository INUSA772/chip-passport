const Encounter = require('../models/Encounter');

// Statuses that mean "this patient is still being dealt with"
const OPEN_STATUSES = [
  'waiting_triage',
  'waiting_clinician',
  'in_consultation',
  'awaiting_lab',
  'results_ready',
];

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// The patient's open encounter from today, if there is one
async function findActiveEncounter(nationalId) {
  return Encounter.findOne({
    nationalId,
    status: { $in: OPEN_STATUSES },
    checkedInAt: { $gte: startOfToday() },
  }).sort({ checkedInAt: -1 });
}

// Called when the nurse saves vitals: waiting for triage -> waiting for clinician.
// If the patient was never checked in (walk-in), a new encounter is created.
async function advanceAfterVitals({ nationalId, staffId, triageLevel, complaint, vitalsId }) {
  const now = new Date();
  let encounter = await findActiveEncounter(nationalId);

  if (!encounter) {
    encounter = new Encounter({
      nationalId,
      checkedInBy: staffId,
      checkedInAt: now,
      status: 'waiting_clinician',
    });
  }

  if (encounter.status === 'waiting_triage') {
    encounter.status = 'waiting_clinician';
  }

  encounter.triageLevel = triageLevel;
  if (complaint) encounter.complaint = complaint;
  encounter.triagedBy = staffId;
  encounter.triagedAt = now;
  encounter.vitalsId = vitalsId;

  await encounter.save();
  return encounter;
}

// Called when the clinician records the visit: the encounter is finished.
async function completeAfterVisit({ nationalId, staffId, visitId }) {
  const encounter = await findActiveEncounter(nationalId);
  if (!encounter) return null;

  encounter.status = 'completed';
  encounter.seenBy = staffId;
  encounter.completedAt = new Date();
  encounter.visitId = visitId;

  await encounter.save();
  return encounter;
}

module.exports = {
  OPEN_STATUSES,
  startOfToday,
  findActiveEncounter,
  advanceAfterVitals,
  completeAfterVisit,
};