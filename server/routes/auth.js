const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateFacebookAuth } = require('../middleware/validation');

// Facebook authentication
router.post('/facebook', validateFacebookAuth, authController.facebookAuth);

// Logout
router.post('/logout', authController.logout);

// Verify token
router.get('/verify', authController.verifyToken);

// Refresh token
router.post('/refresh', authController.refreshToken);

module.exports = router;
