const db = require('../config/database');

const createReturn = async (returnData) => {
  const { order_id, user_id, reason } = returnData;

  const [result] = await db.execute(
    'INSERT INTO returns (order_id, user_id, reason, status) VALUES (?, ?, ?, ?)',
    [order_id, user_id, reason, 'pending']
  );

  return result.insertId;
};

const getReturnById = async (returnId) => {
  const [rows] = await db.execute(
    `SELECT 
      r.*,
      o.order_number,
      o.total as order_total
    FROM returns r
    LEFT JOIN orders o ON r.order_id = o.id
    WHERE r.id = ?`,
    [returnId]
  );
  return rows[0];
};

const getReturnsByUserId = async (userId) => {
  const [rows] = await db.execute(
    `SELECT 
      r.*,
      o.order_number,
      o.total as order_total
    FROM returns r
    LEFT JOIN orders o ON r.order_id = o.id
    WHERE r.user_id = ?
    ORDER BY r.created_at DESC`,
    [userId]
  );
  return rows;
};

const getAllReturns = async (filters = {}) => {
  let query = `
    SELECT 
      r.*,
      o.order_number,
      o.total as order_total,
      u.email as user_email,
      u.full_name as user_name
    FROM returns r
    LEFT JOIN orders o ON r.order_id = o.id
    LEFT JOIN users u ON r.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.status) {
    query += ' AND r.status = ?';
    params.push(filters.status);
  }

  if (filters.search) {
    query += ' AND (o.order_number LIKE ? OR u.email LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm);
  }

  query += ' ORDER BY r.created_at DESC';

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

const updateReturnStatus = async (returnId, status, adminNotes = null) => {
  await db.execute(
    'UPDATE returns SET status = ?, admin_notes = ? WHERE id = ?',
    [status, adminNotes || null, returnId]
  );
  return getReturnById(returnId);
};

module.exports = {
  createReturn,
  getReturnById,
  getReturnsByUserId,
  getAllReturns,
  updateReturnStatus
};

