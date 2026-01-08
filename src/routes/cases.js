const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const caseController = require('../controllers/caseController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Validation rules
const createCaseValidation = [
  body('subject').notEmpty().withMessage('Subject is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('case_type').optional().isIn(['order_not_received', 'other']).withMessage('Invalid case type'),
  body('order_id').optional().isInt().withMessage('Order ID must be a valid integer')
];

const updateCaseValidation = [
  body('status').isIn(['open', 'in_progress', 'resolved', 'closed']).withMessage('Invalid case status'),
  body('admin_notes').optional()
];

// Customer routes
router.use(authenticate);
router.post('/', createCaseValidation, caseController.createCase);
router.get('/', caseController.getCases);

// Admin routes
router.get('/admin/all', isAdmin, caseController.getAllCases);
router.put('/admin/:id/status', isAdmin, updateCaseValidation, caseController.updateCaseStatus);

module.exports = router;

