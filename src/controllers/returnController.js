const returnModel = require('../models/return');
const orderModel = require('../models/order');
const { validationResult } = require('express-validator');

const createReturn = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const userId = req.user.id;
    const { order_id, reason } = req.body;

    // Verify order exists and belongs to user
    const order = await orderModel.getOrderById(order_id, userId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order is delivered or shipped
    if (order.status !== 'delivered' && order.status !== 'shipped') {
      return res.status(400).json({ message: 'Only delivered or shipped orders can be returned' });
    }

    // Check if return already exists for this order
    const existingReturns = await returnModel.getReturnsByUserId(userId);
    const hasReturn = existingReturns.some(r => r.order_id === order_id);
    if (hasReturn) {
      return res.status(400).json({ message: 'Return request already exists for this order' });
    }

    const returnId = await returnModel.createReturn({
      order_id,
      user_id: userId,
      reason
    });

    const returnRequest = await returnModel.getReturnById(returnId);

    res.status(201).json({
      success: true,
      message: 'Return request created successfully',
      return: returnRequest
    });
  } catch (error) {
    next(error);
  }
};

const getReturns = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const returns = await returnModel.getReturnsByUserId(userId);

    res.json({
      success: true,
      returns
    });
  } catch (error) {
    next(error);
  }
};

// Admin functions
const getAllReturns = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const returns = await returnModel.getAllReturns(filters);

    res.json({
      success: true,
      returns
    });
  } catch (error) {
    next(error);
  }
};

const updateReturnStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { status, admin_notes } = req.body;

    const validStatuses = ['pending', 'approved', 'rejected', 'completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid return status' });
    }

    const returnRequest = await returnModel.updateReturnStatus(id, status, admin_notes);

    res.json({
      success: true,
      message: 'Return status updated successfully',
      return: returnRequest
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createReturn,
  getReturns,
  getAllReturns,
  updateReturnStatus
};

