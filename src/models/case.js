const db = require('../config/database');

const createCase = async (caseData) => {
  const { user_id, order_id, case_type, subject, description } = caseData;

  const [result] = await db.execute(
    'INSERT INTO cases (user_id, order_id, case_type, subject, description, status) VALUES (?, ?, ?, ?, ?, ?)',
    [user_id, order_id || null, case_type, subject, description, 'open']
  );

  return result.insertId;
};

const getCaseById = async (caseId) => {
  const [rows] = await db.execute(
    `SELECT 
      c.*,
      o.order_number,
      u.email as user_email,
      u.full_name as user_name
    FROM cases c
    LEFT JOIN orders o ON c.order_id = o.id
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.id = ?`,
    [caseId]
  );
  return rows[0];
};

const getCasesByUserId = async (userId) => {
  const [rows] = await db.execute(
    `SELECT 
      c.*,
      o.order_number
    FROM cases c
    LEFT JOIN orders o ON c.order_id = o.id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC`,
    [userId]
  );
  return rows;
};

const getAllCases = async (filters = {}) => {
  let query = `
    SELECT 
      c.*,
      o.order_number,
      u.email as user_email,
      u.full_name as user_name
    FROM cases c
    LEFT JOIN orders o ON c.order_id = o.id
    LEFT JOIN users u ON c.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.status) {
    query += ' AND c.status = ?';
    params.push(filters.status);
  }

  if (filters.case_type) {
    query += ' AND c.case_type = ?';
    params.push(filters.case_type);
  }

  if (filters.search) {
    query += ' AND (c.subject LIKE ? OR c.description LIKE ? OR o.order_number LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ' ORDER BY c.created_at DESC';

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

const updateCaseStatus = async (caseId, status, adminNotes = null) => {
  await db.execute(
    'UPDATE cases SET status = ?, admin_notes = ? WHERE id = ?',
    [status, adminNotes || null, caseId]
  );
  return getCaseById(caseId);
};

module.exports = {
  createCase,
  getCaseById,
  getCasesByUserId,
  getAllCases,
  updateCaseStatus
};

