const express = require('express');
const router = express.Router();
const contentController = require('../controllers/contentController');
const { authenticate } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

// Get user's content
router.get('/', authenticate, contentController.getUserContent);

// Upload new content
router.post('/', authenticate, upload.single('media'), contentController.createContent);

// Update content
router.put('/:contentId', authenticate, contentController.updateContent);

// Delete content
router.delete('/:contentId', authenticate, contentController.deleteContent);

// Get content by ID
router.get('/:contentId', authenticate, contentController.getContentById);

module.exports = router;
