const db = require('../config/database');

const createMessage = async (messageData) => {
  const { user_id, subject, message } = messageData;

  const [result] = await db.execute(
    'INSERT INTO messages (user_id, subject, message, status) VALUES (?, ?, ?, ?)',
    [user_id, subject, message, 'new']
  );

  return result.insertId;
};

const getMessageById = async (messageId) => {
  const [rows] = await db.execute(
    `SELECT 
      m.*,
      u.email as user_email,
      u.full_name as user_name,
      reply_user.email as reply_by_email
    FROM messages m
    LEFT JOIN users u ON m.user_id = u.id
    LEFT JOIN users reply_user ON m.reply_by = reply_user.id
    WHERE m.id = ?`,
    [messageId]
  );
  return rows[0];
};

const getMessagesByUserId = async (userId) => {
  const [rows] = await db.execute(
    `SELECT 
      m.*,
      u.email as user_email,
      u.full_name as user_name
    FROM messages m
    LEFT JOIN users u ON m.user_id = u.id
    WHERE m.user_id = ?
    ORDER BY m.created_at DESC`,
    [userId]
  );
  return rows;
};

const getAllMessages = async (filters = {}) => {
  let query = `
    SELECT 
      m.*,
      u.email as user_email,
      u.full_name as user_name,
      reply_user.email as reply_by_email
    FROM messages m
    LEFT JOIN users u ON m.user_id = u.id
    LEFT JOIN users reply_user ON m.reply_by = reply_user.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.status) {
    query += ' AND m.status = ?';
    params.push(filters.status);
  }

  if (filters.search) {
    query += ' AND (m.subject LIKE ? OR m.message LIKE ? OR u.email LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  query += ' ORDER BY m.created_at DESC';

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

const replyToMessage = async (messageId, reply, replyBy) => {
  await db.execute(
    'UPDATE messages SET reply = ?, reply_by = ?, status = ? WHERE id = ?',
    [reply, replyBy, 'replied', messageId]
  );
  return getMessageById(messageId);
};

const updateMessageStatus = async (messageId, status) => {
  await db.execute(
    'UPDATE messages SET status = ? WHERE id = ?',
    [status, messageId]
  );
  return getMessageById(messageId);
};

module.exports = {
  createMessage,
  getMessageById,
  getMessagesByUserId,
  getAllMessages,
  replyToMessage,
  updateMessageStatus
};

