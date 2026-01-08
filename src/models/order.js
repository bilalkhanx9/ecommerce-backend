const db = require('../config/database');

const generateOrderNumber = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `ORD-${timestamp}-${random}`;
};

const createOrder = async (orderData) => {
  const {
    user_id,
    full_name,
    phone,
    address,
    order_note,
    subtotal,
    tax,
    total
  } = orderData;

  const order_number = generateOrderNumber();

  const [result] = await db.execute(
    `INSERT INTO orders 
    (user_id, order_number, full_name, phone, address, order_note, subtotal, tax, total, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [user_id, order_number, full_name, phone, address, order_note || null, subtotal, tax, total]
  );

  return { id: result.insertId, order_number };
};

const createOrderItems = async (orderId, items) => {
  const values = items.map(item => [
    orderId,
    item.product_id,
    item.product_name,
    item.product_price,
    item.quantity,
    item.subtotal
  ]);

  const query = `
    INSERT INTO order_items 
    (order_id, product_id, product_name, product_price, quantity, subtotal) 
    VALUES ?
  `;

  await db.query(query, [values]);
  return true;
};

const getOrderById = async (orderId, userId = null) => {
  let query = `
    SELECT 
      o.*,
      u.email as user_email
    FROM orders o
    LEFT JOIN users u ON o.user_id = u.id
    WHERE o.id = ?
  `;
  const params = [orderId];

  if (userId) {
    query += ' AND o.user_id = ?';
    params.push(userId);
  }

  const [rows] = await db.execute(query, params);
  return rows[0];
};

const getOrderItems = async (orderId) => {
  const [rows] = await db.execute(
    `SELECT 
      oi.*,
      p.id as product_id,
      (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as product_image
    FROM order_items oi
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
    ORDER BY oi.id ASC`,
    [orderId]
  );
  return rows;
};

const getOrdersByUserId = async (userId) => {
  const [rows] = await db.execute(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );
  return rows;
};

const getAllOrders = async (filters = {}) => {
  let query = 'SELECT o.*, u.email as user_email FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE 1=1';
  const params = [];

  if (filters.status) {
    query += ' AND o.status = ?';
    params.push(filters.status);
  }

  if (filters.search) {
    query += ' AND (o.order_number LIKE ? OR o.full_name LIKE ? OR u.email LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ' ORDER BY o.created_at DESC';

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

const updateOrderStatus = async (orderId, status) => {
  await db.execute(
    'UPDATE orders SET status = ? WHERE id = ?',
    [status, orderId]
  );
  return getOrderById(orderId);
};

const cancelOrder = async (orderId, userId) => {
  // Only allow cancellation if order is pending
  const order = await getOrderById(orderId, userId);
  if (!order) {
    return null;
  }

  if (order.status !== 'pending') {
    throw new Error('Only pending orders can be cancelled');
  }

  await db.execute(
    'UPDATE orders SET status = ? WHERE id = ?',
    ['cancelled', orderId]
  );

  return getOrderById(orderId, userId);
};

module.exports = {
  createOrder,
  createOrderItems,
  getOrderById,
  getOrderItems,
  getOrdersByUserId,
  getAllOrders,
  updateOrderStatus,
  cancelOrder
};

