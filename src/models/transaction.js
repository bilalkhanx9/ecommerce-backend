const db = require('../config/database');

const createTransaction = async (transactionData) => {
  const {
    order_id,
    stripe_payment_intent_id,
    stripe_customer_id,
    amount,
    currency,
    status,
    payment_method
  } = transactionData;

  const [result] = await db.execute(
    `INSERT INTO transactions 
    (order_id, stripe_payment_intent_id, stripe_customer_id, amount, currency, status, payment_method) 
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [order_id, stripe_payment_intent_id, stripe_customer_id || null, amount, currency || 'usd', status, payment_method || null]
  );

  return result.insertId;
};

const getTransactionByOrderId = async (orderId) => {
  const [rows] = await db.execute(
    'SELECT * FROM transactions WHERE order_id = ?',
    [orderId]
  );
  return rows[0];
};

const getTransactionByPaymentIntentId = async (paymentIntentId) => {
  const [rows] = await db.execute(
    'SELECT * FROM transactions WHERE stripe_payment_intent_id = ?',
    [paymentIntentId]
  );
  return rows[0];
};

const updateTransactionStatus = async (paymentIntentId, status) => {
  await db.execute(
    'UPDATE transactions SET status = ? WHERE stripe_payment_intent_id = ?',
    [status, paymentIntentId]
  );
  return getTransactionByPaymentIntentId(paymentIntentId);
};

const getAllTransactions = async (filters = {}) => {
  let query = `
    SELECT 
      t.*,
      o.order_number,
      o.user_id,
      u.email as user_email,
      u.full_name as user_name
    FROM transactions t
    LEFT JOIN orders o ON t.order_id = o.id
    LEFT JOIN users u ON o.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.status) {
    query += ' AND t.status = ?';
    params.push(filters.status);
  }

  if (filters.search) {
    query += ' AND (o.order_number LIKE ? OR u.email LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm);
  }

  query += ' ORDER BY t.created_at DESC';

  if (filters.limit) {
    query += ' LIMIT ?';
    params.push(filters.limit);
  }

  if (filters.offset) {
    query += ' OFFSET ?';
    params.push(filters.offset);
  }

  const [rows] = await db.execute(query, params);
  return rows;
};

module.exports = {
  createTransaction,
  getTransactionByOrderId,
  getTransactionByPaymentIntentId,
  updateTransactionStatus,
  getAllTransactions
};

