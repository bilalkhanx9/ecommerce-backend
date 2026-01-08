const orderModel = require('../models/order');
const cartModel = require('../models/cart');
const productModel = require('../models/product');
const { validationResult } = require('express-validator');

const createOrder = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const userId = req.user.id;
    const { full_name, phone, address, order_note } = req.body;

    // Get user's cart
    const cartItems = await cartModel.getCartByUserId(userId);
    if (cartItems.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    // Calculate totals
    const subtotal = cartItems.reduce((sum, item) => {
      return sum + (item.product_price * item.quantity);
    }, 0);
    const tax = parseFloat((subtotal * 0.1).toFixed(2)); // 10% tax
    const total = parseFloat((subtotal + tax).toFixed(2));

    // Prepare order items
    const orderItems = cartItems.map(item => ({
      product_id: item.product_id,
      product_name: item.product_name,
      product_price: item.product_price,
      quantity: item.quantity,
      subtotal: item.product_price * item.quantity
    }));

    // Check stock availability and update stock
    for (const item of cartItems) {
      const product = await productModel.getProductById(item.product_id);
      if (product.stock < item.quantity) {
        return res.status(400).json({ 
          message: `Insufficient stock for ${item.product_name}` 
        });
      }
      // Update stock
      await productModel.updateProduct(item.product_id, {
        stock: product.stock - item.quantity
      });
    }

    // Create order
    const { id: orderId, order_number } = await orderModel.createOrder({
      user_id: userId,
      full_name,
      phone,
      address,
      order_note,
      subtotal,
      tax,
      total
    });

    // Create order items
    await orderModel.createOrderItems(orderId, orderItems);

    // Clear cart
    await cartModel.clearCart(userId);

    // Get complete order details
    const order = await orderModel.getOrderById(orderId);
    const items = await orderModel.getOrderItems(orderId);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order: { ...order, items }
    });
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const orders = await orderModel.getOrdersByUserId(userId);

    // Get items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const items = await orderModel.getOrderItems(order.id);
        return { ...order, items };
      })
    );

    res.json({
      success: true,
      orders: ordersWithItems
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const order = await orderModel.getOrderById(id, userId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const items = await orderModel.getOrderItems(id);

    res.json({
      success: true,
      order: { ...order, items }
    });
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const order = await orderModel.cancelOrder(id, userId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Restore product stock
    const items = await orderModel.getOrderItems(id);
    for (const item of items) {
      const product = await productModel.getProductById(item.product_id);
      if (product) {
        await productModel.updateProduct(item.product_id, {
          stock: product.stock + item.quantity
        });
      }
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    if (error.message === 'Only pending orders can be cancelled') {
      return res.status(400).json({ message: error.message });
    }
    next(error);
  }
};

// Admin order management
const getAllOrders = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const orders = await orderModel.getAllOrders(filters);

    res.json({
      success: true,
      orders
    });
  } catch (error) {
    next(error);
  }
};

const getAdminOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await orderModel.getOrderById(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const items = await orderModel.getOrderItems(id);

    res.json({
      success: true,
      order: { ...order, items }
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'shipped', 'cancelled', 'delivered'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await orderModel.updateOrderStatus(id, status);

    res.json({
      success: true,
      message: 'Order status updated successfully',
      order
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  getAdminOrderById,
  updateOrderStatus
};

