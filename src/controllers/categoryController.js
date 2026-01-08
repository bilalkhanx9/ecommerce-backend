const categoryModel = require('../models/category');
const { validationResult } = require('express-validator');

const getAllCategories = async (req, res, next) => {
  try {
    const categories = await categoryModel.getAllCategories();
    res.json({
      success: true,
      categories
    });
  } catch (error) {
    next(error);
  }
};

const getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const category = await categoryModel.getCategoryById(id);

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json({
      success: true,
      category
    });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { name, slug, description } = req.body;

    // Check if slug already exists
    const existingCategory = await categoryModel.getCategoryBySlug(slug);
    if (existingCategory) {
      return res.status(400).json({ message: 'Category with this slug already exists' });
    }

    const categoryId = await categoryModel.createCategory({
      name,
      slug,
      description
    });

    const category = await categoryModel.getCategoryById(categoryId);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { name, slug, description } = req.body;

    const existingCategory = await categoryModel.getCategoryById(id);
    if (!existingCategory) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Check if slug is being changed and already exists
    if (slug && slug !== existingCategory.slug) {
      const slugExists = await categoryModel.getCategoryBySlug(slug);
      if (slugExists) {
        return res.status(400).json({ message: 'Category with this slug already exists' });
      }
    }

    const category = await categoryModel.updateCategory(id, {
      name,
      slug,
      description
    });

    res.json({
      success: true,
      message: 'Category updated successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await categoryModel.getCategoryById(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    await categoryModel.deleteCategory(id);

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};

