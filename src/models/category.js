const db = require('../config/database');

const getAllCategories = async () => {
  const [rows] = await db.execute(
    'SELECT * FROM categories ORDER BY name ASC'
  );
  return rows;
};

const getCategoryById = async (id) => {
  const [rows] = await db.execute(
    'SELECT * FROM categories WHERE id = ?',
    [id]
  );
  return rows[0];
};

const getCategoryBySlug = async (slug) => {
  const [rows] = await db.execute(
    'SELECT * FROM categories WHERE slug = ?',
    [slug]
  );
  return rows[0];
};

const createCategory = async (categoryData) => {
  const { name, slug, description } = categoryData;
  const [result] = await db.execute(
    'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
    [name, slug, description || null]
  );
  return result.insertId;
};

const updateCategory = async (id, categoryData) => {
  const { name, slug, description } = categoryData;
  await db.execute(
    'UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?',
    [name, slug, description || null, id]
  );
  return getCategoryById(id);
};

const deleteCategory = async (id) => {
  await db.execute('DELETE FROM categories WHERE id = ?', [id]);
  return true;
};

module.exports = {
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory
};

