const cartModel = require('../models/cart');
const productModel = require('../models/product');
const { validationResult } = require('express-validator');

const getCart = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const cartItems = await cartModel.getCartByUserId(userId);

    // Calculate totals
    const subtotal = cartItems.reduce((sum, item) => {
      return sum + (item.product_price * item.quantity);
    }, 0);

    res.json({
      success: true,
      cart: cartItems,
      subtotal: parseFloat(subtotal.toFixed(2)),
      itemCount: cartItems.length
    });
  } catch (error) {
    next(error);
  }
};

const addToCart = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const userId = req.user.id;
    const { product_id, quantity } = req.body;

    // Verify product exists and is active
    const product = await productModel.getProductById(product_id);
    if (!product || !product.is_active) {
      return res.status(404).json({ message: 'Product not found or unavailable' });
    }

    // Check stock availability
    if (product.stock < quantity) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    await cartModel.addToCart(userId, product_id, quantity);

    res.json({
      success: true,
      message: 'Product added to cart'
    });
  } catch (error) {
    next(error);
  }
};

const updateCartItem = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const userId = req.user.id;
    const { id } = req.params;
    const { quantity } = req.body;

    if (quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than 0' });
    }

    await cartModel.updateCartItem(id, quantity);

    res.json({
      success: true,
      message: 'Cart item updated'
    });
  } catch (error) {
    next(error);
  }
};

const removeFromCart = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    await cartModel.removeFromCart(id, userId);

    res.json({
      success: true,
      message: 'Item removed from cart'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart
};

