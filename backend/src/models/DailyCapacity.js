const mongoose = require('mongoose');

const dailyCapacitySchema = new mongoose.Schema({
  baseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Base', required: true },
  date: { type: Date, required: true },
  totalBooked: { type: Number, default: 0 },
  maxCapacity: { type: Number, required: true },
  bookings: [{
    itineraryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Itinerary' },
    studentCount: { type: Number, required: true },
    timeSlot: { type: String }
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

dailyCapacitySchema.index({ baseId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyCapacity', dailyCapacitySchema);
