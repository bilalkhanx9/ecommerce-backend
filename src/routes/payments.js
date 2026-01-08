const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const paymentController = require('../controllers/paymentController');
const { authenticate, isAdmin } = require('../middleware/auth');
const transactionModel = require('../models/transaction');

// Validation rules
const createIntentValidation = [
  body('order_id').isInt().withMessage('Order ID must be a valid integer'),
  body('save_card').optional().isBoolean().withMessage('save_card must be a boolean')
];

// Webhook endpoint (no authentication, uses Stripe signature)
router.post('/webhook', express.raw({ type: 'application/json' }), paymentController.handleWebhook);

// Customer routes
router.post('/create-intent', authenticate, createIntentValidation, paymentController.createPaymentIntent);
router.post('/confirm', authenticate, paymentController.confirmPayment);

// Admin routes - get all transactions
router.get('/admin/transactions', authenticate, isAdmin, async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const transactions = await transactionModel.getAllTransactions(filters);

    res.json({
      success: true,
      transactions
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

