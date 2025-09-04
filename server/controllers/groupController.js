const axios = require('axios');
const { getDatabase } = require('../models/database');
const { categorizeGroupsWithAI } = require('../services/aiCategorizer');
const logger = require('../utils/logger');

const getUserGroups = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    const groups = await new Promise((resolve, reject) => {
      db.all(
        `SELECT fg.*, gc.name as category_name, gc.color as category_color 
         FROM facebook_groups fg 
         LEFT JOIN group_categories gc ON fg.custom_category = gc.name 
         WHERE fg.user_id = ? 
         ORDER BY fg.custom_category, fg.name`,
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    res.json({ success: true, groups });
  } catch (error) {
    logger.error('Error fetching user groups:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch groups' });
  }
};

const fetchFacebookGroups = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    // Get user's access token
    const user = await new Promise((resolve, reject) => {
      db.get('SELECT access_token FROM users WHERE id = ?', [userId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!user || !user.access_token) {
      return res.status(401).json({ success: false, error: 'Invalid access token' });
    }

    // Fetch groups from Facebook API
    const response = await axios.get(
      `https://graph.facebook.com/me/groups?access_token=${user.access_token}&fields=id,name,description,privacy,member_count`
    );

    const groups = response.data.data;

    // Save groups to database
    for (const group of groups) {
      await new Promise((resolve, reject) => {
        db.run(
          `INSERT OR REPLACE INTO facebook_groups 
           (user_id, group_id, name, description, privacy, member_count, updated_at) 
           VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [userId, group.id, group.name, group.description || '', group.privacy, group.member_count || 0],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    // Auto-categorize groups
    const categorizedGroups = await categorizeGroupsWithAI(groups);
    
    // Update categories in database
    for (const group of categorizedGroups) {
      if (group.suggestedCategory) {
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE facebook_groups SET category = ? WHERE user_id = ? AND group_id = ?',
            [group.suggestedCategory, userId, group.id],
            (err) => {
              if (err) reject(err);
              else resolve();
            }
          );
        });
      }
    }

    res.json({ 
      success: true, 
      message: `Fetched ${groups.length} groups successfully`,
      groups: categorizedGroups 
    });

  } catch (error) {
    logger.error('Error fetching Facebook groups:', error);
    
    if (error.response?.status === 401) {
      res.status(401).json({ success: false, error: 'Facebook access token expired' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to fetch Facebook groups' });
    }
  }
};

const categorizeGroups = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { categories } = req.body; // Array of { groupId, category }

    for (const item of categories) {
      await new Promise((resolve, reject) => {
        db.run(
          'UPDATE facebook_groups SET custom_category = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND group_id = ?',
          [item.category, userId, item.groupId],
          (err) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });
    }

    res.json({ success: true, message: 'Groups categorized successfully' });
  } catch (error) {
    logger.error('Error categorizing groups:', error);
    res.status(500).json({ success: false, error: 'Failed to categorize groups' });
  }
};

const getCategories = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;

    const categories = await new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM group_categories WHERE user_id = ? ORDER BY name',
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });

    // Also get unique categories from groups
    const usedCategories = await new Promise((resolve, reject) => {
      db.all(
        'SELECT DISTINCT custom_category as name FROM facebook_groups WHERE user_id = ? AND custom_category IS NOT NULL',
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => ({ name: row.name, color: '#1976d2', isAuto: true })));
        }
      );
    });

    const allCategories = [...categories, ...usedCategories.filter(
      auto => !categories.find(cat => cat.name === auto.name)
    )];

    res.json({ success: true, categories: allCategories });
  } catch (error) {
    logger.error('Error fetching categories:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
};

const createCategory = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { name, description, color } = req.body;

    const categoryId = await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO group_categories (user_id, name, description, color) VALUES (?, ?, ?, ?)',
        [userId, name, description || '', color || '#1976d2'],
        function(err) {
          if (err) reject(err);
          else resolve(this.lastID);
        }
      );
    });

    res.json({ 
      success: true, 
      category: { id: categoryId, name, description, color },
      message: 'Category created successfully' 
    });
  } catch (error) {
    logger.error('Error creating category:', error);
    if (error.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ success: false, error: 'Category name already exists' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to create category' });
    }
  }
};

const updateGroupCategory = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { groupId } = req.params;
    const { category } = req.body;

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE facebook_groups SET custom_category = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND group_id = ?',
        [category, userId, groupId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ success: true, message: 'Group category updated successfully' });
  } catch (error) {
    logger.error('Error updating group category:', error);
    res.status(500).json({ success: false, error: 'Failed to update group category' });
  }
};

const toggleGroupStatus = async (req, res) => {
  try {
    const db = getDatabase();
    const userId = req.user.userId;
    const { groupId } = req.params;

    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE facebook_groups SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND group_id = ?',
        [userId, groupId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    res.json({ success: true, message: 'Group status updated successfully' });
  } catch (error) {
    logger.error('Error toggling group status:', error);
    res.status(500).json({ success: false, error: 'Failed to update group status' });
  }
};

module.exports = {
  getUserGroups,
  fetchFacebookGroups,
  categorizeGroups,
  getCategories,
  createCategory,
  updateGroupCategory,
  toggleGroupStatus
};
