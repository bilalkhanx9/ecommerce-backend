const messageModel = require('../models/message');
const { validationResult } = require('express-validator');

const createMessage = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const userId = req.user.id;
    const { subject, message } = req.body;

    const messageId = await messageModel.createMessage({
      user_id: userId,
      subject,
      message
    });

    const newMessage = await messageModel.getMessageById(messageId);

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: newMessage
    });
  } catch (error) {
    next(error);
  }
};

const getMessages = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const messages = await messageModel.getMessagesByUserId(userId);

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    next(error);
  }
};

// Admin functions
const getAllMessages = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      search: req.query.search,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const messages = await messageModel.getAllMessages(filters);

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    next(error);
  }
};

const replyToMessage = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { reply } = req.body;
    const adminId = req.user.id;

    const updatedMessage = await messageModel.replyToMessage(id, reply, adminId);

    res.json({
      success: true,
      message: 'Reply sent successfully',
      data: updatedMessage
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMessage,
  getMessages,
  getAllMessages,
  replyToMessage
};

