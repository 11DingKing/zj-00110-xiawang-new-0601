const express = require('express');
const { createApplication, getApplications, getApplicationById, reviewApplication, cancelApplication, validateCapacity, getMyApplications } = require('../controllers/applicationController');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, getApplications);
router.get('/my', auth, requireRole('teacher'), getMyApplications);
router.get('/:id', auth, getApplicationById);
router.post('/', auth, requireRole('teacher'), createApplication);
router.post('/validate-capacity', auth, requireRole('teacher'), validateCapacity);
router.put('/:id/review', auth, requireRole('admin'), reviewApplication);
router.put('/:id/cancel', auth, cancelApplication);

module.exports = router;
