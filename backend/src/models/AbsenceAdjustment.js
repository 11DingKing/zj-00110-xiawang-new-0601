const mongoose = require('mongoose');

const absenceAdjustmentSchema = new mongoose.Schema({
  itineraryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Itinerary', required: true },
  applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },
  pointId: { type: mongoose.Schema.Types.ObjectId, ref: 'Itinerary.points' },
  adjustedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  adjustedByName: { type: String, required: true },
  originalCount: { type: Number, required: true },
  newCount: { type: Number, required: true },
  absentCount: { type: Number, required: true },
  reason: { type: String },
  affectedPoints: [{
    baseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Base' },
    baseName: { type: String },
    order: { type: Number }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('AbsenceAdjustment', absenceAdjustmentSchema);
