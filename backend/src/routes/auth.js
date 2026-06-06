const express = require('express');
const { login, register, getCurrentUser } = require('../controllers/authController');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.get('/me', auth, getCurrentUser);

module.exports = router;
