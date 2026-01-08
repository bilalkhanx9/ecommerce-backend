const stripe = require('../config/stripe');
const orderModel = require('../models/order');
const transactionModel = require('../models/transaction');
const { validationResult } = require('express-validator');

const createPaymentIntent = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { order_id, save_card } = req.body;
    const userId = req.user.id;

    // Get order details
    const order = await orderModel.getOrderById(order_id, userId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order already has a transaction
    const existingTransaction = await transactionModel.getTransactionByOrderId(order_id);
    if (existingTransaction) {
      return res.status(400).json({ message: 'Payment intent already exists for this order' });
    }

    // Check if order is already paid
    if (existingTransaction && existingTransaction.status === 'succeeded') {
      return res.status(400).json({ message: 'Order is already paid' });
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(order.total * 100), // Convert to cents
      currency: 'usd',
      metadata: {
        order_id: order_id.toString(),
        user_id: userId.toString()
      },
      setup_future_usage: save_card ? 'off_session' : undefined
    });

    // Create transaction record
    await transactionModel.createTransaction({
      order_id,
      stripe_payment_intent_id: paymentIntent.id,
      amount: order.total,
      currency: 'usd',
      status: 'pending',
      payment_method: null
    });

    res.json({
      success: true,
      client_secret: paymentIntent.client_secret,
      payment_intent_id: paymentIntent.id
    });
  } catch (error) {
    next(error);
  }
};

const confirmPayment = async (req, res, next) => {
  try {
    const { payment_intent_id } = req.body;

    // Retrieve payment intent from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);

    // Update transaction status
    await transactionModel.updateTransactionStatus(
      payment_intent_id,
      paymentIntent.status
    );

    // If payment succeeded, update order status
    if (paymentIntent.status === 'succeeded') {
      // Order status will remain pending until admin ships it
      // You might want to update it here or let it remain pending
    }

    res.json({
      success: true,
      status: paymentIntent.status,
      payment_intent: paymentIntent
    });
  } catch (error) {
    next(error);
  }
};

const handleWebhook = async (req, res, next) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    // Handle the event
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        await transactionModel.updateTransactionStatus(
          paymentIntent.id,
          'succeeded'
        );
        break;

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object;
        await transactionModel.updateTransactionStatus(
          failedPayment.id,
          'failed'
        );
        break;

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  handleWebhook
};

