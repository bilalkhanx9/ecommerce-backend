const caseModel = require('../models/case');
const orderModel = require('../models/order');
const { validationResult } = require('express-validator');

const createCase = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const userId = req.user.id;
    const { order_id, case_type, subject, description } = req.body;

    // If order_id is provided, verify it belongs to user
    if (order_id) {
      const order = await orderModel.getOrderById(order_id, userId);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }
    }

    const caseId = await caseModel.createCase({
      user_id: userId,
      order_id: order_id || null,
      case_type: case_type || 'order_not_received',
      subject,
      description
    });

    const supportCase = await caseModel.getCaseById(caseId);

    res.status(201).json({
      success: true,
      message: 'Support case created successfully',
      case: supportCase
    });
  } catch (error) {
    next(error);
  }
};

const getCases = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const cases = await caseModel.getCasesByUserId(userId);

    res.json({
      success: true,
      cases
    });
  } catch (error) {
    next(error);
  }
};

// Admin functions
const getAllCases = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      case_type: req.query.case_type,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const cases = await caseModel.getAllCases(filters);

    res.json({
      success: true,
      cases
    });
  } catch (error) {
    next(error);
  }
};

const updateCaseStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { status, admin_notes } = req.body;

    const validStatuses = ['open', 'in_progress', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid case status' });
    }

    const supportCase = await caseModel.updateCaseStatus(id, status, admin_notes);

    res.json({
      success: true,
      message: 'Case status updated successfully',
      case: supportCase
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCase,
  getCases,
  getAllCases,
  updateCaseStatus
};

