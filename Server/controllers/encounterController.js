const Encounter = require('../models/Encounter');
const Patient = require('../models/Patient');
const Vitals = require('../models/Vitals');
const {
  startOfToday,
  findActiveEncounter,
} = require('../services/encounterService');

const RANK = { emergency: 0, urgent: 1, routine: 2 };

// Clerk checks a patient in: they now wait for the nurse
async function checkIn(req, res) {
  try {
    const { nationalId, complaint } = req.body;

    if (!nationalId || !String(nationalId).trim()) {
      return res.status(400).json({ message: 'National ID is required.' });
    }

    const id = String(nationalId).trim();

    const patient = await Patient.findOne({ nationalId: id });
    if (!patient) {
      return res.status(404).json({ message: 'Patient not found. Register the patient first.' });
    }

    const existing = await findActiveEncounter(id);
    if (existing) {
      return res.status(409).json({
        message: 'This patient is already checked in today.',
        status: existing.status,
        patientName: patient.fullName,
      });
    }

    const encounter = await Encounter.create({
      nationalId: id,
      complaint: complaint ? String(complaint).trim() : '',
      checkedInBy: req.staff.staffId,
      status: 'waiting_triage',
    });

    return res.status(201).json({
      message: 'Patient checked in. They are now waiting for the nurse.',
      encounter,
      patientName: patient.fullName,
    });
  } catch (error) {
    console.error('Check-in error:', error);
    return res.status(500).json({ message: 'Failed to check in patient.', error: error.message });
  }
}

// Patients waiting for the nurse, longest wait first
async function getTriageQueue(req, res) {
  try {
    const encounters = await Encounter.find({
      status: 'waiting_triage',
      checkedInAt: { $gte: startOfToday() },
    }).sort({ checkedInAt: 1 });

    const ids = [...new Set(encounters.map((e) => e.nationalId))];
    const patients = await Patient.find({ nationalId: { $in: ids } }).select(
      'nationalId fullName dateOfBirth bloodType'
    );
    const byId = {};
    patients.forEach((p) => {
      byId[p.nationalId] = p;
    });

    const queue = encounters.map((e) => {
      const p = byId[e.nationalId];
      return {
        id: e._id,
        nationalId: e.nationalId,
        patientName: p ? p.fullName : 'Unknown',
        dateOfBirth: p ? p.dateOfBirth : null,
        bloodType: p ? p.bloodType || '' : '',
        complaint: e.complaint,
        time: e.checkedInAt,
      };
    });

    return res.status(200).json({ queue });
  } catch (error) {
    console.error('Triage queue error:', error);
    return res.status(500).json({ message: 'Failed to load the triage queue.', error: error.message });
  }
}

// Patients waiting for the clinician: most urgent first, then longest wait
async function getClinicianQueue(req, res) {
  try {
    const encounters = await Encounter.find({
      status: { $in: ['waiting_clinician', 'in_consultation', 'results_ready'] },
      checkedInAt: { $gte: startOfToday() },
    });

    const ids = [...new Set(encounters.map((e) => e.nationalId))];
    const vitalsIds = encounters.map((e) => e.vitalsId).filter(Boolean);

    const patients = await Patient.find({ nationalId: { $in: ids } }).select(
      'nationalId fullName dateOfBirth bloodType allergies'
    );
    const patientById = {};
    patients.forEach((p) => {
      patientById[p.nationalId] = p;
    });

    const vitalsList = await Vitals.find({ _id: { $in: vitalsIds } });
    const vitalsById = {};
    vitalsList.forEach((v) => {
      vitalsById[String(v._id)] = v;
    });

    encounters.sort((a, b) => {
      if (RANK[a.triageLevel] !== RANK[b.triageLevel]) {
        return RANK[a.triageLevel] - RANK[b.triageLevel];
      }
      return (a.triagedAt || a.checkedInAt) - (b.triagedAt || b.checkedInAt);
    });

    const queue = encounters.map((e) => {
      const p = patientById[e.nationalId];
      const v = e.vitalsId ? vitalsById[String(e.vitalsId)] : null;
      return {
        id: e._id,
        nationalId: e.nationalId,
        patientName: p ? p.fullName : 'Unknown',
        dateOfBirth: p ? p.dateOfBirth : null,
        bloodType: p ? p.bloodType || '' : '',
        allergies: p ? p.allergies || '' : '',
        triageLevel: e.triageLevel,
        complaint: e.complaint,
        status: e.status,
        time: e.triagedAt || e.checkedInAt,
        vitals: v
          ? {
              temperature: v.temperature,
              systolic: v.systolic,
              diastolic: v.diastolic,
              pulse: v.pulse,
              oxygenSaturation: v.oxygenSaturation,
            }
          : null,
      };
    });

    return res.status(200).json({ queue });
  } catch (error) {
    console.error('Clinician queue error:', error);
    return res.status(500).json({ message: 'Failed to load the clinician queue.', error: error.message });
  }
}

// Look a patient up by National ID (used to confirm "is this the right patient?")
async function getPatientSummary(req, res) {
  try {
    const id = String(req.params.nationalId || '').trim();

    const patient = await Patient.findOne({ nationalId: id });
    if (!patient) {
      return res.status(404).json({ message: 'No patient found with that National ID.' });
    }

    const encounter = await findActiveEncounter(id);

    return res.status(200).json({
      patient: {
        nationalId: patient.nationalId,
        fullName: patient.fullName,
        dateOfBirth: patient.dateOfBirth,
        bloodType: patient.bloodType || '',
        allergies: patient.allergies || '',
        chronicConditions: patient.chronicConditions || '',
        currentMedications: patient.currentMedications || '',
      },
      encounter: encounter
        ? {
            id: encounter._id,
            status: encounter.status,
            triageLevel: encounter.triageLevel,
            complaint: encounter.complaint,
          }
        : null,
    });
  } catch (error) {
    console.error('Patient summary error:', error);
    return res.status(500).json({ message: 'Failed to look up the patient.', error: error.message });
  }
}

module.exports = { checkIn, getTriageQueue, getClinicianQueue, getPatientSummary };