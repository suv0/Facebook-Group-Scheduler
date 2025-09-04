const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');

// Get dashboard analytics
router.get('/analytics', authenticate, dashboardController.getAnalytics);

// Get recent activity
router.get('/activity', authenticate, dashboardController.getRecentActivity);

// Get posting statistics
router.get('/stats', authenticate, dashboardController.getPostingStats);

// Get group performance
router.get('/groups/performance', authenticate, dashboardController.getGroupPerformance);

module.exports = router;
