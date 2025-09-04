const { getDatabase } = require('../models/database');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');

const getUserContent = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    const content = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM content WHERE user_id = ? ORDER BY created_at DESC',
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({ success: true, content });
  } catch (error) {
    logger.error('Error fetching user content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content' });
  }
};

const createContent = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { title, message, mediaType } = req.body;
    const file = req.file;

    let mediaUrl = null;
    let thumbnailUrl = null;
    let fileSize = 0;

    if (file) {
      mediaUrl = `/uploads/${file.filename}`;
      fileSize = file.size;
      
      // For videos, you might want to generate thumbnails here
      if (file.mimetype.startsWith('video/')) {
        // TODO: Implement video thumbnail generation
        thumbnailUrl = null;
      }
    }

    const contentId = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO content (user_id, title, message, media_type, media_url, thumbnail_url, file_size)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, title || '', message || '', mediaType || (file ? (file.mimetype.startsWith('image/') ? 'photo' : 'video') : 'text'), mediaUrl, thumbnailUrl, fileSize],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    const newContent = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM content WHERE id = ?', [contentId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    res.json({ 
      success: true, 
      content: newContent,
      message: 'Content created successfully' 
    });

  } catch (error) {
    logger.error('Error creating content:', error);
    res.status(500).json({ success: false, error: 'Failed to create content' });
  }
};

const updateContent = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { contentId } = req.params;
    const { title, message } = req.body;

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE content SET title = ?, message = ? WHERE id = ? AND user_id = ?',
        [title || '', message || '', contentId, userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ success: true, message: 'Content updated successfully' });
  } catch (error) {
    logger.error('Error updating content:', error);
    res.status(500).json({ success: false, error: 'Failed to update content' });
  }
};

const deleteContent = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { contentId } = req.params;

    // Get content to delete associated files
    const content = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM content WHERE id = ? AND user_id = ?',
        [contentId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!content) {
      return res.status(404).json({ success: false, error: 'Content not found' });
    }

    // Delete associated file
    if (content.media_url) {
      const filePath = path.join(__dirname, '../uploads', path.basename(content.media_url));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Delete from database
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM content WHERE id = ? AND user_id = ?',
        [contentId, userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ success: true, message: 'Content deleted successfully' });
  } catch (error) {
    logger.error('Error deleting content:', error);
    res.status(500).json({ success: false, error: 'Failed to delete content' });
  }
};

const getContentById = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { contentId } = req.params;

    const content = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM content WHERE id = ? AND user_id = ?',
        [contentId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!content) {
      return res.status(404).json({ success: false, error: 'Content not found' });
    }

    res.json({ success: true, content });
  } catch (error) {
    logger.error('Error fetching content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content' });
  }
};

module.exports = {
  getUserContent,
  createContent,
  updateContent,
  deleteContent,
  getContentById
};
