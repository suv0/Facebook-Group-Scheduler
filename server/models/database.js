const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const logger = require('../utils/logger');

const dbPath = process.env.DATABASE_URL || path.join(__dirname, '../database.sqlite');
let db;

const initializeDatabase = () => {
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      logger.error('Error opening database:', err.message);
      return;
    }
    logger.info('Connected to SQLite database');
  });

  // Create tables
  createTables();
};

const createTables = () => {
  const tables = [
    // Users table
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      facebook_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT,
      profile_picture TEXT,
      access_token TEXT NOT NULL,
      token_expires_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    // Facebook Groups table
    `CREATE TABLE IF NOT EXISTS facebook_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      privacy TEXT,
      member_count INTEGER,
      category TEXT,
      custom_category TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      UNIQUE(user_id, group_id)
    )`,

    // Group Categories table
    `CREATE TABLE IF NOT EXISTS group_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT DEFAULT '#1976d2',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      UNIQUE(user_id, name)
    )`,

    // Content table
    `CREATE TABLE IF NOT EXISTS content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT,
      message TEXT,
      media_type TEXT, -- 'photo', 'video', 'text'
      media_url TEXT,
      thumbnail_url TEXT,
      file_size INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )`,

    // Scheduled Posts table
    `CREATE TABLE IF NOT EXISTS scheduled_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      content_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending', -- 'pending', 'posting', 'posted', 'failed'
      scheduled_time DATETIME,
      posted_time DATETIME,
      error_message TEXT,
      retry_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (content_id) REFERENCES content (id) ON DELETE CASCADE
    )`,

    // Post Groups (junction table for many-to-many relationship)
    `CREATE TABLE IF NOT EXISTS post_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      scheduled_post_id INTEGER NOT NULL,
      group_id TEXT NOT NULL,
      facebook_post_id TEXT,
      status TEXT DEFAULT 'pending', -- 'pending', 'posted', 'failed'
      error_message TEXT,
      posted_at DATETIME,
      FOREIGN KEY (scheduled_post_id) REFERENCES scheduled_posts (id) ON DELETE CASCADE
    )`,

    // Posting Analytics table
    `CREATE TABLE IF NOT EXISTS posting_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date DATE NOT NULL,
      posts_scheduled INTEGER DEFAULT 0,
      posts_successful INTEGER DEFAULT 0,
      posts_failed INTEGER DEFAULT 0,
      groups_posted_to INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      UNIQUE(user_id, date)
    )`
  ];

  tables.forEach((tableSQL, index) => {
    db.run(tableSQL, (err) => {
      if (err) {
        logger.error(`Error creating table ${index + 1}:`, err.message);
      } else {
        logger.info(`Table ${index + 1} created successfully`);
      }
    });
  });

  // Create indexes for better performance
  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_users_facebook_id ON users(facebook_id)',
    'CREATE INDEX IF NOT EXISTS idx_facebook_groups_user_id ON facebook_groups(user_id)',
    'CREATE INDEX IF NOT EXISTS idx_facebook_groups_category ON facebook_groups(custom_category)',
    'CREATE INDEX IF NOT EXISTS idx_scheduled_posts_status ON scheduled_posts(status)',
    'CREATE INDEX IF NOT EXISTS idx_scheduled_posts_scheduled_time ON scheduled_posts(scheduled_time)',
    'CREATE INDEX IF NOT EXISTS idx_post_groups_status ON post_groups(status)',
    'CREATE INDEX IF NOT EXISTS idx_posting_analytics_date ON posting_analytics(date)'
  ];

  indexes.forEach((indexSQL, index) => {
    db.run(indexSQL, (err) => {
      if (err) {
        logger.error(`Error creating index ${index + 1}:`, err.message);
      }
    });
  });
};

const getDatabase = () => {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
};

const closeDatabase = () => {
  if (db) {
    db.close((err) => {
      if (err) {
        logger.error('Error closing database:', err.message);
      } else {
        logger.info('Database connection closed');
      }
    });
  }
};

module.exports = {
  initializeDatabase,
  getDatabase,
  closeDatabase
};
