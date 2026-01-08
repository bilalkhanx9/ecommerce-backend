const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const orderController = require('../controllers/orderController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Validation rules
const createOrderValidation = [
  body('full_name').notEmpty().withMessage('Full name is required'),
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('address').notEmpty().withMessage('Address is required'),
  body('order_note').optional()
];

const updateStatusValidation = [
  body('status').isIn(['pending', 'shipped', 'cancelled', 'delivered']).withMessage('Invalid order status')
];

// Customer routes
router.use(authenticate);
router.post('/', createOrderValidation, orderController.createOrder);
router.get('/', orderController.getOrders);
router.get('/:id', orderController.getOrderById);
router.put('/:id/cancel', orderController.cancelOrder);

// Admin routes
router.get('/admin/all', isAdmin, orderController.getAllOrders);
router.get('/admin/:id', isAdmin, orderController.getAdminOrderById);
router.put('/admin/:id/status', isAdmin, updateStatusValidation, orderController.updateOrderStatus);

module.exports = router;

