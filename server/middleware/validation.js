const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

const validateFacebookAuth = [
  body('accessToken')
    .notEmpty()
    .withMessage('Facebook access token is required')
    .isLength({ min: 10 })
    .withMessage('Invalid access token format'),
  handleValidationErrors
];

const validateGroupCategories = [
  body('categories')
    .isArray({ min: 1 })
    .withMessage('Categories array is required'),
  body('categories.*.groupId')
    .notEmpty()
    .withMessage('Group ID is required'),
  body('categories.*.category')
    .notEmpty()
    .withMessage('Category is required'),
  handleValidationErrors
];

const validateSchedulePost = [
  body('contentId')
    .isInt({ min: 1 })
    .withMessage('Valid content ID is required'),
  body('groupIds')
    .isArray({ min: 1 })
    .withMessage('At least one group must be selected'),
  body('scheduledTime')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  handleValidationErrors
];

const validateContent = [
  body('title')
    .optional()
    .isLength({ max: 255 })
    .withMessage('Title must be less than 255 characters'),
  body('message')
    .optional()
    .isLength({ max: 5000 })
    .withMessage('Message must be less than 5000 characters'),
  body('mediaType')
    .optional()
    .isIn(['photo', 'video', 'text'])
    .withMessage('Invalid media type'),
  handleValidationErrors
];

module.exports = {
  validateFacebookAuth,
  validateGroupCategories,
  validateSchedulePost,
  validateContent
};
