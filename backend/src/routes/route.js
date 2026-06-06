const express = require('express');
const { createRoute, getRoutes, getRouteById, updateRoute, deleteRoute, checkRouteAvailability } = require('../controllers/routeController');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, getRoutes);
router.get('/availability', auth, checkRouteAvailability);
router.get('/:id', auth, getRouteById);
router.post('/', auth, requireRole('admin'), createRoute);
router.put('/:id', auth, requireRole('admin'), updateRoute);
router.delete('/:id', auth, requireRole('admin'), deleteRoute);

module.exports = router;
