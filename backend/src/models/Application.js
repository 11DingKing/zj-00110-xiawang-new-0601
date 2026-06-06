const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  schoolName: { type: String, required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  teacherName: { type: String, required: true },
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
  routeName: { type: String, required: true },
  studentCount: { type: Number, required: true },
  grade: { type: String, required: true, enum: ['primary', 'junior', 'senior', 'university'] },
  travelDate: { type: Date, required: true },
  status: { type: String, required: true, default: 'pending', enum: ['pending', 'approved', 'rejected', 'cancelled'] },
  conflictInfo: {
    hasConflict: { type: Boolean, default: false },
    conflictPoints: [{
      baseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Base' },
      baseName: { type: String },
      available: { type: Number },
      requested: { type: Number }
    }]
  },
  rejectionReason: { type: String },
  itineraryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Itinerary' },
  createdAt: { type: Date, default: Date.now },
  reviewedAt: { type: Date }
});

module.exports = mongoose.model('Application', applicationSchema);
