const express = require('express');
const { getOverview, getRoutePopularity, getBaseSaturation, getItineraryCompletion, getTeacherStats, getBaseOperatorStats, getBaseReputationStats } = require('../controllers/statsController');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/overview', auth, requireRole('admin'), getOverview);
router.get('/route-popularity', auth, getRoutePopularity);
router.get('/base-saturation', auth, requireRole('admin'), getBaseSaturation);
router.get('/itinerary-completion', auth, requireRole('admin'), getItineraryCompletion);
router.get('/teacher', auth, requireRole('teacher'), getTeacherStats);
router.get('/base-operator', auth, requireRole('base_operator'), getBaseOperatorStats);
router.get('/base-reputation', auth, getBaseReputationStats);

module.exports = router;
