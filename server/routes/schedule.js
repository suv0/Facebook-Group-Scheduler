const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');
const { authenticate } = require('../middleware/auth');
const { validateSchedulePost } = require('../middleware/validation');

// Get scheduled posts
router.get('/', authenticate, scheduleController.getScheduledPosts);

// Schedule a new post
router.post('/', authenticate, validateSchedulePost, scheduleController.schedulePost);

// Update scheduled post
router.put('/:postId', authenticate, scheduleController.updateScheduledPost);

// Cancel scheduled post
router.delete('/:postId', authenticate, scheduleController.cancelScheduledPost);

// Get posting queue status
router.get('/queue', authenticate, scheduleController.getQueueStatus);

// Manual trigger for immediate posting (for testing)
router.post('/:postId/trigger', authenticate, scheduleController.triggerPost);

module.exports = router;
