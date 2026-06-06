const mongoose = require("mongoose");

const studentEssaySchema = new mongoose.Schema({
  studentName: { type: String, required: true },
  className: { type: String },
  title: { type: String },
  content: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
});

const teacherReviewSchema = new mongoose.Schema({
  baseId: { type: mongoose.Schema.Types.ObjectId, ref: "Base", required: true },
  baseName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String },
  guideQuality: { type: Number, min: 1, max: 5 },
  contentQuality: { type: Number, min: 1, max: 5 },
  createdAt: { type: Date, default: Date.now },
});

const reviewSchema = new mongoose.Schema({
  itineraryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Itinerary",
    required: true,
  },
  applicationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Application",
    required: true,
  },
  schoolName: { type: String, required: true },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  routeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Route",
    required: true,
  },
  routeName: { type: String, required: true },
  studentEssays: [studentEssaySchema],
  teacherReviews: [teacherReviewSchema],
  overallRating: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Review", reviewSchema);
