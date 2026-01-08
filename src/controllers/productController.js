const productModel = require('../models/product');
const categoryModel = require('../models/category');
const { upload, deleteLocalFile } = require('../utils/fileUpload');
const ftpClient = require('../config/ftp');
const path = require('path');
const { validationResult } = require('express-validator');

const getAllProducts = async (req, res, next) => {
  try {
    const filters = {
      category_id: req.query.category_id,
      search: req.query.search,
      is_active: req.query.is_active !== undefined ? req.query.is_active === 'true' : true,
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset) : undefined
    };

    const products = await productModel.getAllProducts(filters);
    
    // Get images for each product
    const productsWithImages = await Promise.all(
      products.map(async (product) => {
        if (product.id) {
          const images = await productModel.getProductImages(product.id);
          return { ...product, images };
        }
        return product;
      })
    );

    res.json({
      success: true,
      products: productsWithImages
    });
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await productModel.getProductById(id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const images = await productModel.getProductImages(id);

    res.json({
      success: true,
      product: { ...product, images }
    });
  } catch (error) {
    next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { name, description, price, category_id, stock } = req.body;

    // Verify category exists
    const category = await categoryModel.getCategoryById(category_id);
    if (!category) {
      return res.status(400).json({ message: 'Category not found' });
    }

    const productId = await productModel.createProduct({
      name,
      description,
      price: parseFloat(price),
      category_id: parseInt(category_id),
      stock: parseInt(stock) || 0
    });

    const product = await productModel.getProductById(productId);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { name, description, price, category_id, stock, is_active } = req.body;

    const existingProduct = await productModel.getProductById(id);
    if (!existingProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Verify category exists if provided
    if (category_id) {
      const category = await categoryModel.getCategoryById(category_id);
      if (!category) {
        return res.status(400).json({ message: 'Category not found' });
      }
    }

    const product = await productModel.updateProduct(id, {
      name,
      description,
      price: price ? parseFloat(price) : existingProduct.price,
      category_id: category_id ? parseInt(category_id) : existingProduct.category_id,
      stock: stock !== undefined ? parseInt(stock) : existingProduct.stock,
      is_active: is_active !== undefined ? is_active === 'true' || is_active === true : existingProduct.is_active
    });

    res.json({
      success: true,
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await productModel.getProductById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await productModel.deleteProduct(id);

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

const uploadProductImage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isPrimary } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
    }

    const product = await productModel.getProductById(id);
    if (!product) {
      deleteLocalFile(req.file.path);
      return res.status(404).json({ message: 'Product not found' });
    }

    // Generate unique filename
    const ext = path.extname(req.file.originalname);
    const fileName = `product-${id}-${Date.now()}${ext}`;

    // Upload to FTP
    const imageUrl = await ftpClient.uploadFile(req.file.path, fileName);

    // Delete local file
    deleteLocalFile(req.file.path);

    // Save image URL to database
    const imageId = await productModel.addProductImage(
      id,
      imageUrl,
      isPrimary === 'true' || isPrimary === true
    );

    res.status(201).json({
      success: true,
      message: 'Image uploaded successfully',
      image: {
        id: imageId,
        image_url: imageUrl,
        is_primary: isPrimary === 'true' || isPrimary === true
      }
    });
  } catch (error) {
    if (req.file) {
      deleteLocalFile(req.file.path);
    }
    next(error);
  }
};

const deleteProductImage = async (req, res, next) => {
  try {
    const { imageId } = req.params;

    await productModel.deleteProductImage(imageId);

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

const setPrimaryImage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { imageId } = req.body;

    await productModel.setPrimaryImage(id, imageId);

    res.json({
      success: true,
      message: 'Primary image updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
  deleteProductImage,
  setPrimaryImage
};

