const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { authenticate } = require('../middleware/auth');
const { validateGroupCategories } = require('../middleware/validation');

// Get user's Facebook groups
router.get('/', authenticate, groupController.getUserGroups);

// Fetch groups from Facebook API
router.post('/fetch', authenticate, groupController.fetchFacebookGroups);

// Categorize groups
router.post('/categorize', authenticate, validateGroupCategories, groupController.categorizeGroups);

// Get group categories
router.get('/categories', authenticate, groupController.getCategories);

// Create custom category
router.post('/categories', authenticate, groupController.createCategory);

// Update group category
router.put('/:groupId/category', authenticate, groupController.updateGroupCategory);

// Toggle group active status
router.put('/:groupId/toggle', authenticate, groupController.toggleGroupStatus);

module.exports = router;
