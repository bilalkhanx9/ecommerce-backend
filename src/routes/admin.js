const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { authenticate, isAdmin } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(isAdmin);

// Analytics routes
router.get('/analytics/sales', analyticsController.getSalesAnalytics);
router.get('/analytics/overview', analyticsController.getOverviewStats);

module.exports = router;

