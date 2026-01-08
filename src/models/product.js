const db = require('../config/database');

const getAllProducts = async (filters = {}) => {
  let query = `
    SELECT 
      p.*,
      c.name as category_name,
      c.slug as category_slug,
      (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as primary_image
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (filters.category_id) {
    query += ' AND p.category_id = ?';
    params.push(filters.category_id);
  }

  if (filters.search) {
    query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
    const searchTerm = `%${filters.search}%`;
    params.push(searchTerm, searchTerm);
  }

  if (filters.is_active !== undefined) {
    query += ' AND p.is_active = ?';
    params.push(filters.is_active);
  }

  query += ' ORDER BY p.created_at DESC';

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

const getProductById = async (id) => {
  const [rows] = await db.execute(
    `SELECT 
      p.*,
      c.name as category_name,
      c.slug as category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?`,
    [id]
  );
  return rows[0];
};

const getProductImages = async (productId) => {
  const [rows] = await db.execute(
    'SELECT * FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, display_order ASC',
    [productId]
  );
  return rows;
};

const createProduct = async (productData) => {
  const { name, description, price, category_id, stock } = productData;
  const [result] = await db.execute(
    'INSERT INTO products (name, description, price, category_id, stock, is_active) VALUES (?, ?, ?, ?, ?, ?)',
    [name, description || null, price, category_id, stock || 0, true]
  );
  return result.insertId;
};

const updateProduct = async (id, productData) => {
  const { name, description, price, category_id, stock, is_active } = productData;
  await db.execute(
    'UPDATE products SET name = ?, description = ?, price = ?, category_id = ?, stock = ?, is_active = ? WHERE id = ?',
    [name, description || null, price, category_id, stock || 0, is_active !== undefined ? is_active : true, id]
  );
  return getProductById(id);
};

const deleteProduct = async (id) => {
  await db.execute('DELETE FROM products WHERE id = ?', [id]);
  return true;
};

const addProductImage = async (productId, imageUrl, isPrimary = false) => {
  // If this is primary, unset other primary images
  if (isPrimary) {
    await db.execute(
      'UPDATE product_images SET is_primary = FALSE WHERE product_id = ?',
      [productId]
    );
  }

  const [result] = await db.execute(
    'INSERT INTO product_images (product_id, image_url, is_primary) VALUES (?, ?, ?)',
    [productId, imageUrl, isPrimary]
  );
  return result.insertId;
};

const deleteProductImage = async (imageId) => {
  await db.execute('DELETE FROM product_images WHERE id = ?', [imageId]);
  return true;
};

const setPrimaryImage = async (productId, imageId) => {
  // Unset all primary images for this product
  await db.execute(
    'UPDATE product_images SET is_primary = FALSE WHERE product_id = ?',
    [productId]
  );
  // Set the new primary image
  await db.execute(
    'UPDATE product_images SET is_primary = TRUE WHERE id = ? AND product_id = ?',
    [imageId, productId]
  );
  return true;
};

module.exports = {
  getAllProducts,
  getProductById,
  getProductImages,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductImage,
  deleteProductImage,
  setPrimaryImage
};

