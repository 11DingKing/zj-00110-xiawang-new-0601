const express = require('express');
const { createBase, getBases, getBaseById, updateBase, deleteBase, getBaseCapacity } = require('../controllers/baseController');
const { auth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, getBases);
router.get('/:id', auth, getBaseById);
router.get('/capacity/:baseId/:date', auth, getBaseCapacity);
router.post('/', auth, requireRole('admin'), createBase);
router.put('/:id', auth, requireRole('admin'), updateBase);
router.delete('/:id', auth, requireRole('admin'), deleteBase);

module.exports = router;
