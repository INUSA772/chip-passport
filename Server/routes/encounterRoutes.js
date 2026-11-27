const express = require('express');
const router = express.Router();

const {
  checkIn,
  getTriageQueue,
  getClinicianQueue,
  getPatientSummary,
} = require('../controllers/encounterController');

const { protect, restrictTo } = require('../middleware/authMiddleware');

// Clerk checks a patient in
router.post('/check-in', protect, restrictTo('records_clerk'), checkIn);

// Nurse sees who is waiting for triage
router.get('/triage-queue', protect, restrictTo('nurse'), getTriageQueue);

// Clinician and dentist see who is waiting for them
router.get('/clinician-queue', protect, restrictTo('clinician', 'dentist'), getClinicianQueue);

// Look a patient up by National ID
router.get(
  '/patient/:nationalId',
  protect,
  restrictTo('records_clerk', 'nurse', 'clinician', 'dentist'),
  getPatientSummary
);

module.exports = router;