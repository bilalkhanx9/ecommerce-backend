const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

// Validation rules
const addToCartValidation = [
  body('product_id').isInt().withMessage('Product ID must be a valid integer'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];

const updateCartValidation = [
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1')
];

// All cart routes require authentication
router.use(authenticate);

router.get('/', cartController.getCart);
router.post('/', addToCartValidation, cartController.addToCart);
router.put('/:id', updateCartValidation, cartController.updateCartItem);
router.delete('/:id', cartController.removeFromCart);

module.exports = router;

