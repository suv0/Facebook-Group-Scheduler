const { getDatabase } = require('../models/database');
const logger = require('../utils/logger');

const getAnalytics = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const analytics = await new Promise((resolve, reject) => {
      db.all(
        `SELECT date, posts_scheduled, posts_successful, posts_failed, groups_posted_to
         FROM posting_analytics 
         WHERE user_id = ? AND date >= ?
         ORDER BY date ASC`,
        [userId, startDate.toISOString().split('T')[0]],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    // Calculate totals
    const totals = analytics.reduce((acc, day) => ({
      scheduled: acc.scheduled + day.posts_scheduled,
      successful: acc.successful + day.posts_successful,
      failed: acc.failed + day.posts_failed,
      groups: acc.groups + day.groups_posted_to
    }), { scheduled: 0, successful: 0, failed: 0, groups: 0 });

    res.json({ 
      success: true, 
      analytics,
      totals,
      successRate: totals.scheduled > 0 ? (totals.successful / totals.scheduled * 100).toFixed(2) : 0
    });

  } catch (error) {
    logger.error('Error fetching analytics:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch analytics' });
  }
};

const getRecentActivity = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { limit = 20 } = req.query;

    const activity = await new Promise((resolve, reject) => {
      db.all(
        `SELECT sp.id, sp.status, sp.posted_time, sp.error_message,
                c.title, c.message, c.media_type,
                COUNT(pg.id) as total_groups,
                SUM(CASE WHEN pg.status = 'posted' THEN 1 ELSE 0 END) as successful_groups
         FROM scheduled_posts sp
         JOIN content c ON sp.content_id = c.id
         LEFT JOIN post_groups pg ON sp.id = pg.scheduled_post_id
         WHERE sp.user_id = ?
         GROUP BY sp.id
         ORDER BY sp.created_at DESC
         LIMIT ?`,
        [userId, parseInt(limit)],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({ success: true, activity });

  } catch (error) {
    logger.error('Error fetching recent activity:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch recent activity' });
  }
};

const getPostingStats = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    // Overall stats
    const overallStats = await new Promise((resolve, reject) => {
      db.get(
        `SELECT 
           COUNT(*) as total_posts,
           COUNT(CASE WHEN status = 'posted' THEN 1 END) as successful_posts,
           COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_posts,
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_posts
         FROM scheduled_posts 
         WHERE user_id = ?`,
        [userId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    // Group stats
    const groupStats = await new Promise((resolve, reject) => {
      db.all(
        `SELECT fg.name, fg.group_id,
                COUNT(pg.id) as total_posts,
                COUNT(CASE WHEN pg.status = 'posted' THEN 1 END) as successful_posts,
                COUNT(CASE WHEN pg.status = 'failed' THEN 1 END) as failed_posts
         FROM facebook_groups fg
         LEFT JOIN post_groups pg ON fg.group_id = pg.group_id
         LEFT JOIN scheduled_posts sp ON pg.scheduled_post_id = sp.id AND sp.user_id = ?
         WHERE fg.user_id = ?
         GROUP BY fg.group_id, fg.name
         ORDER BY total_posts DESC`,
        [userId, userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    // Content type stats
    const contentStats = await new Promise((resolve, reject) => {
      db.all(
        `SELECT c.media_type,
                COUNT(sp.id) as post_count,
                COUNT(CASE WHEN sp.status = 'posted' THEN 1 END) as successful_count
         FROM content c
         LEFT JOIN scheduled_posts sp ON c.id = sp.content_id AND sp.user_id = ?
         WHERE c.user_id = ?
         GROUP BY c.media_type
         ORDER BY post_count DESC`,
        [userId, userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({
      success: true,
      overall: overallStats,
      groups: groupStats,
      content: contentStats
    });

  } catch (error) {
    logger.error('Error fetching posting stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch posting stats' });
  }
};

const getGroupPerformance = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    const performance = await new Promise((resolve, reject) => {
      db.all(
        `SELECT fg.name, fg.group_id, fg.custom_category, fg.member_count,
                COUNT(pg.id) as total_attempts,
                COUNT(CASE WHEN pg.status = 'posted' THEN 1 END) as successful_posts,
                COUNT(CASE WHEN pg.status = 'failed' THEN 1 END) as failed_posts,
                MAX(pg.posted_at) as last_posted,
                (CAST(COUNT(CASE WHEN pg.status = 'posted' THEN 1 END) AS FLOAT) / 
                 NULLIF(COUNT(pg.id), 0) * 100) as success_rate
         FROM facebook_groups fg
         LEFT JOIN post_groups pg ON fg.group_id = pg.group_id
         LEFT JOIN scheduled_posts sp ON pg.scheduled_post_id = sp.id AND sp.user_id = ?
         WHERE fg.user_id = ? AND fg.is_active = 1
         GROUP BY fg.group_id, fg.name, fg.custom_category, fg.member_count
         ORDER BY success_rate DESC, total_attempts DESC`,
        [userId, userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({ success: true, performance });

  } catch (error) {
    logger.error('Error fetching group performance:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch group performance' });
  }
};

module.exports = {
  getAnalytics,
  getRecentActivity,
  getPostingStats,
  getGroupPerformance
};
