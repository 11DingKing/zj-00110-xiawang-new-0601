const express = require("express");
const {
  addStudentEssay,
  addTeacherReview,
  getReviews,
  getReviewById,
  getBaseReviews,
  getHotRoutes,
  getBaseReputation,
  getMyReviews,
  getFeaturedEssays,
  getMyEssays,
  getStudentAvailableReviews,
  createReview,
} = require("../controllers/reviewController");
const { auth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", auth, getReviews);
router.get("/my", auth, requireRole("teacher"), getMyReviews);
router.get("/my-essays", auth, requireRole("student"), getMyEssays);
router.get("/student-available", auth, requireRole("student"), getStudentAvailableReviews);
router.get("/featured-essays", auth, getFeaturedEssays);
router.get("/hot-routes", auth, getHotRoutes);
router.get("/base-reputation", auth, getBaseReputation);
router.get("/base/:baseId", auth, getBaseReviews);
router.get("/:id", auth, getReviewById);
router.post("/", auth, requireRole("teacher"), createReview);
router.post("/:id/essay", auth, addStudentEssay);
router.post("/:id/review", auth, requireRole("teacher"), addTeacherReview);

module.exports = router;
