const mongoose = require('mongoose');

// One patient's trip to the hospital today. It moves through the departments.
const encounterSchema = new mongoose.Schema(
  {
    nationalId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    status: {
      type: String,
      required: true,
      enum: [
        'waiting_triage',
        'waiting_clinician',
        'in_consultation',
        'awaiting_lab',
        'results_ready',
        'completed',
        'cancelled',
      ],
      default: 'waiting_triage',
      index: true,
    },

    triageLevel: {
      type: String,
      enum: ['emergency', 'urgent', 'routine'],
      default: 'routine',
    },

    complaint: { type: String, trim: true, default: '' },

    checkedInBy: { type: String, required: true, trim: true },
    checkedInAt: { type: Date, default: Date.now },

    triagedBy: { type: String, trim: true },
    triagedAt: { type: Date },

    seenBy: { type: String, trim: true },
    completedAt: { type: Date },

    vitalsId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vitals' },
    visitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Visit' },

    facility: {
      type: String,
      default: 'Queen Elizabeth Central Hospital',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Encounter', encounterSchema);