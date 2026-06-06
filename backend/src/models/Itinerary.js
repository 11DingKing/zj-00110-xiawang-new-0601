const mongoose = require("mongoose");

const itineraryPointSchema = new mongoose.Schema({
  baseId: { type: mongoose.Schema.Types.ObjectId, ref: "Base", required: true },
  baseName: { type: String, required: true },
  theme: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  duration: { type: Number, required: true },
  order: { type: Number, required: true },
  maxCapacity: { type: Number, required: true },
  checkInStatus: {
    type: String,
    default: "pending",
    enum: ["pending", "checked_in", "completed", "skipped"],
  },
  checkInTime: { type: Date },
  completeTime: { type: Date },
  checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  actualStudentCount: { type: Number },
  absentCount: { type: Number, default: 0 },
  notes: { type: String },
});

const itinerarySchema = new mongoose.Schema({
  applicationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Application",
    required: true,
  },
  schoolName: { type: String, required: true },
  routeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Route",
    required: true,
  },
  routeName: { type: String, required: true },
  travelDate: { type: Date, required: true },
  studentCount: { type: Number, required: true },
  actualStudentCount: { type: Number },
  totalAbsentCount: { type: Number, default: 0 },
  points: [itineraryPointSchema],
  status: {
    type: String,
    default: "pending",
    enum: ["pending", "in_progress", "completed", "cancelled"],
  },
  progress: { type: Number, default: 0 },
  currentPointIndex: { type: Number, default: 0 },
  absenceAdjustments: [
    { type: mongoose.Schema.Types.ObjectId, ref: "AbsenceAdjustment" },
  ],
  completedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Itinerary", itinerarySchema);
