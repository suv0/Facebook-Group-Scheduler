const axios = require('axios');
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../models/database');
const logger = require('../utils/logger');

const facebookAuth = async (req, res) => {
  try {
    const { accessToken } = req.body;

    // Verify the access token with Facebook
    const fbResponse = await axios.get(
      `https://graph.facebook.com/me?access_token=${accessToken}&fields=id,name,email,picture`
    );

    const { id: facebookId, name, email, picture } = fbResponse.data;

    const db = getDatabase();

    // Check if user exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get(
        'SELECT * FROM users WHERE facebook_id = ?',
        [facebookId],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    let userId;
    if (existingUser) {
      // Update existing user
      await new Promise((resolve, reject) => {
        db.run(
          `UPDATE users SET 
           name = ?, email = ?, profile_picture = ?, access_token = ?, 
           token_expires_at = datetime('now', '+60 days'), updated_at = CURRENT_TIMESTAMP
           WHERE facebook_id = ?`,
          [name, email, picture?.data?.url, accessToken, facebookId],
          function(err) {
            if (err) reject(err);
            else resolve();
          }
        );
      });
      userId = existingUser.id;
    } else {
      // Create new user
      userId = await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO users (facebook_id, name, email, profile_picture, access_token, token_expires_at)
           VALUES (?, ?, ?, ?, ?, datetime('now', '+60 days'))`,
          [facebookId, name, email, picture?.data?.url, accessToken],
          function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
          }
        );
      });
    }

    // Generate JWT token
    const jwtToken = jwt.sign(
      { userId, facebookId, name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      token: jwtToken,
      user: {
        id: userId,
        facebookId,
        name,
        email,
        profilePicture: picture?.data?.url
      }
    });

  } catch (error) {
    logger.error('Facebook auth error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid Facebook access token'
    });
  }
};

const logout = (req, res) => {
  // In a more complex setup, you might want to blacklist the token
  res.json({ success: true, message: 'Logged out successfully' });
};

const verifyToken = (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ success: true, user: decoded });
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

const refreshToken = async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Generate new token
    const newToken = jwt.sign(
      { userId: decoded.userId, facebookId: decoded.facebookId, name: decoded.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ success: true, token: newToken });
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

module.exports = {
  facebookAuth,
  logout,
  verifyToken,
  refreshToken
};
