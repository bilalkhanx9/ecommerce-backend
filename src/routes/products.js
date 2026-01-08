const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const productController = require('../controllers/productController');
const { authenticate, isAdmin } = require('../middleware/auth');
const { upload } = require('../utils/fileUpload');

// Validation rules
const productValidation = [
  body('name').notEmpty().withMessage('Product name is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category_id').isInt().withMessage('Category ID must be a valid integer'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer')
];

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Admin routes
router.post('/', authenticate, isAdmin, productValidation, productController.createProduct);
router.put('/:id', authenticate, isAdmin, productValidation, productController.updateProduct);
router.delete('/:id', authenticate, isAdmin, productController.deleteProduct);
router.post('/:id/images', authenticate, isAdmin, upload.single('image'), productController.uploadProductImage);
router.delete('/images/:imageId', authenticate, isAdmin, productController.deleteProductImage);
router.put('/:id/images/primary', authenticate, isAdmin, productController.setPrimaryImage);

module.exports = router;

