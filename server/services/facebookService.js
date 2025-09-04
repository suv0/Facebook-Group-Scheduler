const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const postToFacebook = async ({ groupId, message, mediaType, mediaUrl, accessToken }) => {
  try {
    let postData = {
      message: message || '',
      access_token: accessToken
    };

    let endpoint = `https://graph.facebook.com/${groupId}/feed`;

    // Handle media uploads
    if (mediaType && mediaUrl && mediaType !== 'text') {
      const mediaPath = path.join(__dirname, '../uploads', path.basename(mediaUrl));
      
      if (fs.existsSync(mediaPath)) {
        const formData = new FormData();
        formData.append('message', message || '');
        formData.append('access_token', accessToken);

        if (mediaType === 'photo') {
          formData.append('source', fs.createReadStream(mediaPath));
          endpoint = `https://graph.facebook.com/${groupId}/photos`;
        } else if (mediaType === 'video') {
          formData.append('source', fs.createReadStream(mediaPath));
          endpoint = `https://graph.facebook.com/${groupId}/videos`;
        }

        const response = await axios.post(endpoint, formData, {
          headers: {
            ...formData.getHeaders(),
          },
          timeout: 30000, // 30 seconds timeout
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        });

        return { postId: response.data.id || response.data.post_id };
      } else {
        logger.warn(`Media file not found: ${mediaPath}, posting as text only`);
      }
    }

    // Post as text
    const response = await axios.post(endpoint, postData, {
      timeout: 15000 // 15 seconds timeout
    });

    return { postId: response.data.id };

  } catch (error) {
    logger.error('Facebook posting error:', error.response?.data || error.message);
    
    // Handle specific Facebook errors
    if (error.response?.data?.error) {
      const fbError = error.response.data.error;
      
      // Rate limiting
      if (fbError.code === 613 || fbError.code === 368) {
        throw new Error('Facebook rate limit exceeded. Please try again later.');
      }
      
      // Permission errors
      if (fbError.code === 200 || fbError.code === 240) {
        throw new Error('Permission denied. You may not have permission to post to this group.');
      }
      
      // Token errors
      if (fbError.code === 190) {
        throw new Error('Access token expired or invalid.');
      }
      
      throw new Error(`Facebook API Error: ${fbError.message}`);
    }
    
    throw error;
  }
};

const validateAccessToken = async (accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/me?access_token=${accessToken}&fields=id,name`
    );
    return { valid: true, user: response.data };
  } catch (error) {
    logger.error('Token validation error:', error.response?.data || error.message);
    return { valid: false, error: error.response?.data?.error?.message || 'Invalid token' };
  }
};

const getGroupPermissions = async (groupId, accessToken) => {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/${groupId}?access_token=${accessToken}&fields=id,name,member_request_count,unread_count`
    );
    return { hasPermission: true, group: response.data };
  } catch (error) {
    logger.error('Group permission check error:', error.response?.data || error.message);
    return { hasPermission: false, error: error.response?.data?.error?.message || 'No permission' };
  }
};

const testPost = async ({ groupId, accessToken }) => {
  try {
    // Try to get basic group info to test permissions
    const response = await axios.get(
      `https://graph.facebook.com/${groupId}?access_token=${accessToken}&fields=id,name,privacy`
    );
    
    return { 
      success: true, 
      message: 'Can access group',
      group: response.data 
    };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.error?.message || 'Cannot access group' 
    };
  }
};

module.exports = {
  postToFacebook,
  validateAccessToken,
  getGroupPermissions,
  testPost
};
