const db = require('../config/database');

const getCartByUserId = async (userId) => {
  const [rows] = await db.execute(
    `SELECT 
      c.*,
      p.name as product_name,
      p.price as product_price,
      p.stock,
      (SELECT image_url FROM product_images WHERE product_id = p.id AND is_primary = TRUE LIMIT 1) as product_image
    FROM carts c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC`,
    [userId]
  );
  return rows;
};

const getCartItem = async (userId, productId) => {
  const [rows] = await db.execute(
    'SELECT * FROM carts WHERE user_id = ? AND product_id = ?',
    [userId, productId]
  );
  return rows[0];
};

const addToCart = async (userId, productId, quantity) => {
  const existingItem = await getCartItem(userId, productId);
  
  if (existingItem) {
    // Update quantity
    await db.execute(
      'UPDATE carts SET quantity = quantity + ? WHERE id = ?',
      [quantity, existingItem.id]
    );
    return existingItem.id;
  } else {
    // Create new cart item
    const [result] = await db.execute(
      'INSERT INTO carts (user_id, product_id, quantity) VALUES (?, ?, ?)',
      [userId, productId, quantity]
    );
    return result.insertId;
  }
};

const updateCartItem = async (cartId, quantity) => {
  await db.execute(
    'UPDATE carts SET quantity = ? WHERE id = ?',
    [quantity, cartId]
  );
  return true;
};

const removeFromCart = async (cartId, userId) => {
  await db.execute(
    'DELETE FROM carts WHERE id = ? AND user_id = ?',
    [cartId, userId]
  );
  return true;
};

const clearCart = async (userId) => {
  await db.execute('DELETE FROM carts WHERE user_id = ?', [userId]);
  return true;
};

module.exports = {
  getCartByUserId,
  getCartItem,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
};

