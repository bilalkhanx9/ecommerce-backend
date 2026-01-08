const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const messageController = require('../controllers/messageController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Validation rules
const createMessageValidation = [
  body('subject').notEmpty().withMessage('Subject is required'),
  body('message').notEmpty().withMessage('Message is required')
];

const replyValidation = [
  body('reply').notEmpty().withMessage('Reply is required')
];

// Customer routes
router.use(authenticate);
router.post('/', createMessageValidation, messageController.createMessage);
router.get('/', messageController.getMessages);

// Admin routes
router.get('/admin/all', isAdmin, messageController.getAllMessages);
router.post('/admin/:id/reply', isAdmin, replyValidation, messageController.replyToMessage);

module.exports = router;

