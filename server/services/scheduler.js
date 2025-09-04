const cron = require('node-cron');
const { getDatabase } = require('../models/database');
const { postToFacebook } = require('./facebookService');
const logger = require('../utils/logger');

let schedulerRunning = false;

const startScheduler = () => {
  if (schedulerRunning) {
    logger.info('Scheduler already running');
    return;
  }

  // Run every minute to check for pending posts
  cron.schedule('* * * * *', async () => {
    await processPendingPosts();
  });

  // Clean up old completed posts every hour
  cron.schedule('0 * * * *', async () => {
    await cleanupOldPosts();
  });

  schedulerRunning = true;
  logger.info('Post scheduler started');
};

const processPendingPosts = async () => {
  try {
    const db = getDatabase();
    const now = new Date().toISOString();

    // Get pending posts that are due
    const pendingPosts = await new Promise((resolve, reject) => {
      db.all(
        `SELECT sp.*, c.message, c.media_type, c.media_url, u.access_token, u.name as user_name
         FROM scheduled_posts sp
         JOIN content c ON sp.content_id = c.id
         JOIN users u ON sp.user_id = u.id
         WHERE sp.status = 'pending' 
         AND (sp.scheduled_time IS NULL OR sp.scheduled_time <= ?)
         AND sp.retry_count < 3
         ORDER BY sp.scheduled_time ASC
         LIMIT 10`,
        [now],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    for (const post of pendingPosts) {
      await processPost(post);
      
      // Add delay between posts to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

  } catch (error) {
    logger.error('Error processing pending posts:', error);
  }
};

const processPost = async (post) => {
  const db = getDatabase();
  
  try {
    // Check rate limiting
    const canPost = await checkRateLimit(post.user_id);
    if (!canPost) {
      logger.info(`Rate limit reached for user ${post.user_id}, postponing post ${post.id}`);
      return;
    }

    // Update status to 'posting'
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE scheduled_posts SET status = ?, posted_time = CURRENT_TIMESTAMP WHERE id = ?',
        ['posting', post.id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Get groups for this post
    const groups = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM post_groups WHERE scheduled_post_id = ? AND status = ?',
        [post.id, 'pending'],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    let successCount = 0;
    let failCount = 0;

    // Post to each group
    for (const group of groups) {
      try {
        const result = await postToFacebook({
          groupId: group.group_id,
          message: post.message,
          mediaType: post.media_type,
          mediaUrl: post.media_url,
          accessToken: post.access_token
        });

        // Update group post status
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE post_groups SET status = ?, facebook_post_id = ?, posted_at = CURRENT_TIMESTAMP WHERE id = ?',
            ['posted', result.postId, group.id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });

        successCount++;
        logger.info(`Posted successfully to group ${group.group_id} for post ${post.id}`);

        // Add delay between group posts
        await new Promise(resolve => setTimeout(resolve, 5000));

      } catch (error) {
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE post_groups SET status = ?, error_message = ? WHERE id = ?',
            ['failed', error.message, group.id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });

        failCount++;
        logger.error(`Failed to post to group ${group.group_id} for post ${post.id}:`, error);
      }
    }

    // Update overall post status
    const finalStatus = successCount > 0 ? 'posted' : 'failed';
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE scheduled_posts SET status = ? WHERE id = ?',
        [finalStatus, post.id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    // Update analytics
    await updateAnalytics(post.user_id, successCount, failCount, groups.length);

    logger.info(`Post ${post.id} completed: ${successCount} successful, ${failCount} failed`);

  } catch (error) {
    // Mark as failed and increment retry count
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE scheduled_posts SET status = ?, error_message = ?, retry_count = retry_count + 1 WHERE id = ?',
        ['failed', error.message, post.id],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    logger.error(`Error processing post ${post.id}:`, error);
  }
};

const checkRateLimit = async (userId) => {
  const db = getDatabase();
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const maxPostsPerHour = parseInt(process.env.MAX_POSTS_PER_HOUR) || 20;
  const maxPostsPerDay = parseInt(process.env.MAX_POSTS_PER_DAY) || 100;

  // Check hourly limit
  const hourlyPosts = await new Promise((resolve, reject) => {
    db.get(
      `SELECT COUNT(*) as count FROM scheduled_posts sp
       JOIN post_groups pg ON sp.id = pg.scheduled_post_id
       WHERE sp.user_id = ? AND pg.status = 'posted' AND pg.posted_at > ?`,
      [userId, oneHourAgo.toISOString()],
      (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      }
    );
  });

  if (hourlyPosts >= maxPostsPerHour) {
    return false;
  }

  // Check daily limit
  const dailyPosts = await new Promise((resolve, reject) => {
    db.get(
      `SELECT COUNT(*) as count FROM scheduled_posts sp
       JOIN post_groups pg ON sp.id = pg.scheduled_post_id
       WHERE sp.user_id = ? AND pg.status = 'posted' AND pg.posted_at > ?`,
      [userId, oneDayAgo.toISOString()],
      (err, row) => {
        if (err) reject(err);
        else resolve(row.count);
      }
    );
  });

  return dailyPosts < maxPostsPerDay;
};

const updateAnalytics = async (userId, successCount, failCount, totalGroups) => {
  const db = getDatabase();
  const today = new Date().toISOString().split('T')[0];

  await new Promise((resolve, reject) => {
    db.run(
      `INSERT OR REPLACE INTO posting_analytics 
       (user_id, date, posts_scheduled, posts_successful, posts_failed, groups_posted_to)
       VALUES (?, ?, 
         COALESCE((SELECT posts_scheduled FROM posting_analytics WHERE user_id = ? AND date = ?), 0) + 1,
         COALESCE((SELECT posts_successful FROM posting_analytics WHERE user_id = ? AND date = ?), 0) + ?,
         COALESCE((SELECT posts_failed FROM posting_analytics WHERE user_id = ? AND date = ?), 0) + ?,
         COALESCE((SELECT groups_posted_to FROM posting_analytics WHERE user_id = ? AND date = ?), 0) + ?
       )`,
      [userId, today, userId, today, userId, today, successCount, userId, today, failCount, userId, today, totalGroups],
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
};

const cleanupOldPosts = async () => {
  try {
    const db = getDatabase();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    await new Promise((resolve, reject) => {
      db.run(
        `DELETE FROM scheduled_posts 
         WHERE status IN ('posted', 'failed') 
         AND (posted_time < ? OR created_at < ?)`,
        [thirtyDaysAgo.toISOString(), thirtyDaysAgo.toISOString()],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    logger.info('Cleaned up old posts');
  } catch (error) {
    logger.error('Error cleaning up old posts:', error);
  }
};

module.exports = {
  startScheduler,
  processPendingPosts,
  processPost,
  checkRateLimit
};
