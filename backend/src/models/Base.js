const mongoose = require('mongoose');

const baseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, required: true, enum: ['museum', 'revolutionary_site', 'archaeological_site', 'cultural_center', 'other'] },
  address: { type: String, required: true },
  description: { type: String },
  themes: [{ type: String }],
  suitableGrades: [{ type: String, enum: ['primary', 'junior', 'senior', 'university'] }],
  maxCapacity: { type: Number, required: true, default: 100 },
  dailyCapacity: { type: Number, required: true, default: 200 },
  contactName: { type: String },
  contactPhone: { type: String },
  images: [{ type: String }],
  status: { type: String, default: 'active', enum: ['active', 'inactive'] },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Base', baseSchema);
