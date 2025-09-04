const { getDatabase } = require('../models/database');
const logger = require('../utils/logger');

const getScheduledPosts = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { status, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT sp.*, c.title, c.message, c.media_type, c.media_url,
             GROUP_CONCAT(pg.group_id) as group_ids,
             COUNT(pg.id) as total_groups,
             SUM(CASE WHEN pg.status = 'posted' THEN 1 ELSE 0 END) as posted_groups,
             SUM(CASE WHEN pg.status = 'failed' THEN 1 ELSE 0 END) as failed_groups
      FROM scheduled_posts sp
      JOIN content c ON sp.content_id = c.id
      LEFT JOIN post_groups pg ON sp.id = pg.scheduled_post_id
      WHERE sp.user_id = ?
    `;

    const params = [userId];

    if (status) {
      query += ' AND sp.status = ?';
      params.push(status);
    }

    query += `
      GROUP BY sp.id
      ORDER BY sp.created_at DESC
      LIMIT ? OFFSET ?
    `;
    params.push(parseInt(limit), parseInt(offset));

    const posts = await new Promise((resolve, reject) => {
      db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    res.json({ success: true, posts });
  } catch (error) {
    logger.error('Error fetching scheduled posts:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch scheduled posts' });
  }
};

const schedulePost = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { contentId, groupIds, scheduledTime } = req.body;

    // Verify content exists and belongs to user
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

    // Verify groups exist and belong to user
    const placeholders = groupIds.map(() => '?').join(',');
    const groups = await new Promise((resolve, reject) => {
      db.all(
        `SELECT group_id FROM facebook_groups 
         WHERE user_id = ? AND group_id IN (${placeholders}) AND is_active = 1`,
        [userId, ...groupIds],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    if (groups.length !== groupIds.length) {
      return res.status(400).json({ 
        success: false, 
        error: 'Some groups not found or inactive' 
      });
    }

    // Create scheduled post
    const postId = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO scheduled_posts (user_id, content_id, scheduled_time)
         VALUES (?, ?, ?)`,
        [userId, contentId, scheduledTime || null],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    // Add groups to post
    for (const groupId of groupIds) {
      await new Promise((resolve, reject) => {
        db.run(
          'INSERT INTO post_groups (scheduled_post_id, group_id) VALUES (?, ?)',
          [postId, groupId],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    res.json({ 
      success: true, 
      postId,
      message: `Post scheduled for ${groupIds.length} groups` 
    });

  } catch (error) {
    logger.error('Error scheduling post:', error);
    res.status(500).json({ success: false, error: 'Failed to schedule post' });
  }
};

const updateScheduledPost = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { postId } = req.params;
    const { scheduledTime } = req.body;

    // Check if post exists and belongs to user
    const post = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM scheduled_posts WHERE id = ? AND user_id = ?',
        [postId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!post) {
      return res.status(404).json({ success: false, error: 'Scheduled post not found' });
    }

    if (post.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot update post that is not pending' 
      });
    }

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE scheduled_posts SET scheduled_time = ? WHERE id = ? AND user_id = ?',
        [scheduledTime, postId, userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ success: true, message: 'Scheduled post updated successfully' });
  } catch (error) {
    logger.error('Error updating scheduled post:', error);
    res.status(500).json({ success: false, error: 'Failed to update scheduled post' });
  }
};

const cancelScheduledPost = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { postId } = req.params;

    // Check if post exists and belongs to user
    const post = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM scheduled_posts WHERE id = ? AND user_id = ?',
        [postId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!post) {
      return res.status(404).json({ success: false, error: 'Scheduled post not found' });
    }

    if (post.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot cancel post that is not pending' 
      });
    }

    // Delete the scheduled post and associated post_groups
    await new Promise((resolve, reject) => {
      db.run(
        'DELETE FROM scheduled_posts WHERE id = ? AND user_id = ?',
        [postId, userId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ success: true, message: 'Scheduled post cancelled successfully' });
  } catch (error) {
    logger.error('Error cancelling scheduled post:', error);
    res.status(500).json({ success: false, error: 'Failed to cancel scheduled post' });
  }
};

const getQueueStatus = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    const stats = await new Promise((resolve, reject) => {
      db.get(
        `SELECT 
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
           COUNT(CASE WHEN status = 'posting' THEN 1 END) as posting,
           COUNT(CASE WHEN status = 'posted' THEN 1 END) as posted,
           COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
         FROM scheduled_posts 
         WHERE user_id = ?`,
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    // Get next scheduled post
    const nextPost = await new Promise((resolve, reject) => {
      db.get(
        `SELECT sp.*, c.title 
         FROM scheduled_posts sp
         JOIN content c ON sp.content_id = c.id
         WHERE sp.user_id = ? AND sp.status = 'pending'
         ORDER BY sp.scheduled_time ASC, sp.created_at ASC
         LIMIT 1`,
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    res.json({ 
      success: true, 
      queue: stats,
      nextPost 
    });

  } catch (error) {
    logger.error('Error fetching queue status:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch queue status' });
  }
};

const triggerPost = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { postId } = req.params;

    // Check if post exists and belongs to user
    const post = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM scheduled_posts WHERE id = ? AND user_id = ?',
        [postId, userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!post) {
      return res.status(404).json({ success: false, error: 'Scheduled post not found' });
    }

    if (post.status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        error: 'Can only trigger pending posts' 
      });
    }

    // Update scheduled time to now to trigger immediate processing
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE scheduled_posts SET scheduled_time = CURRENT_TIMESTAMP WHERE id = ?',
        [postId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ 
      success: true, 
      message: 'Post triggered for immediate processing' 
    });

  } catch (error) {
    logger.error('Error triggering post:', error);
    res.status(500).json({ success: false, error: 'Failed to trigger post' });
  }
};

module.exports = {
  getScheduledPosts,
  schedulePost,
  updateScheduledPost,
  cancelScheduledPost,
  getQueueStatus,
  triggerPost
};
