const db = require('../config/database');

const createUser = async (userData) => {
  const { email, password, full_name, phone } = userData;
  const [result] = await db.execute(
    'INSERT INTO users (email, password, full_name, phone, role) VALUES (?, ?, ?, ?, ?)',
    [email, password, full_name, phone || null, 'customer']
  );
  return result.insertId;
};

const getUserByEmail = async (email) => {
  const [rows] = await db.execute(
    'SELECT * FROM users WHERE email = ?',
    [email]
  );
  return rows[0];
};

const getUserById = async (id) => {
  const [rows] = await db.execute(
    'SELECT id, email, full_name, phone, role, created_at FROM users WHERE id = ?',
    [id]
  );
  return rows[0];
};

const updateUser = async (id, userData) => {
  const { full_name, phone } = userData;
  await db.execute(
    'UPDATE users SET full_name = ?, phone = ? WHERE id = ?',
    [full_name, phone || null, id]
  );
  return getUserById(id);
};

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  updateUser
};

