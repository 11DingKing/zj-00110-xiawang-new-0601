const mongoose = require('mongoose');

const routePointSchema = new mongoose.Schema({
  baseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Base', required: true },
  theme: { type: String, required: true },
  duration: { type: Number, required: true },
  maxCapacity: { type: Number, required: true },
  suitableGrades: [{ type: String, enum: ['primary', 'junior', 'senior', 'university'] }],
  order: { type: Number, required: true },
  notes: { type: String }
});

const routeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  type: { type: String, required: true, enum: ['cultural', 'red', 'comprehensive'] },
  points: [routePointSchema],
  totalDuration: { type: Number, required: true },
  suitableGrades: [{ type: String, enum: ['primary', 'junior', 'senior', 'university'] }],
  image: { type: String },
  status: { type: String, default: 'active', enum: ['active', 'inactive'] },
  applicationCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Route', routeSchema);
