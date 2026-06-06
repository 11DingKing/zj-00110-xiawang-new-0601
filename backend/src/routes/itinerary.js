const express = require("express");
const {
  getItineraries,
  getItineraryById,
  checkInPoint,
  completePoint,
  updateStudentCount,
  getCurrentPoint,
  getAbsenceHistory,
  skipPoint,
} = require("../controllers/itineraryController");
const { auth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", auth, getItineraries);
router.get("/:id", auth, getItineraryById);
router.get("/:id/current-point", auth, getCurrentPoint);
router.get("/:id/absence-history", auth, getAbsenceHistory);
router.put("/:id/checkin/:pointId", auth, requireRole('admin', 'teacher'), checkInPoint);
router.put("/:id/complete/:pointId", auth, requireRole('admin', 'teacher'), completePoint);
router.put("/:id/skip/:pointId", auth, requireRole('admin', 'teacher'), skipPoint);
router.put('/:id/student-count', auth, requireRole('admin', 'teacher'), updateStudentCount);

module.exports = router;
