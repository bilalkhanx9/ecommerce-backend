const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const returnController = require('../controllers/returnController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Validation rules
const createReturnValidation = [
  body('order_id').isInt().withMessage('Order ID must be a valid integer'),
  body('reason').notEmpty().withMessage('Reason is required')
];

const updateReturnValidation = [
  body('status').isIn(['pending', 'approved', 'rejected', 'completed']).withMessage('Invalid return status'),
  body('admin_notes').optional()
];

// Customer routes
router.use(authenticate);
router.post('/', createReturnValidation, returnController.createReturn);
router.get('/', returnController.getReturns);

// Admin routes
router.get('/admin/all', isAdmin, returnController.getAllReturns);
router.put('/admin/:id/status', isAdmin, updateReturnValidation, returnController.updateReturnStatus);

module.exports = router;

