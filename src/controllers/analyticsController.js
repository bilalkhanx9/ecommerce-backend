const db = require('../config/database');

const getSalesAnalytics = async (req, res, next) => {
  try {
    const { period } = req.query; // daily, weekly, monthly, custom
    const { start_date, end_date } = req.query;

    let query = '';
    let params = [];

    if (period === 'custom' && start_date && end_date) {
      query = `
        SELECT 
          DATE(o.created_at) as date,
          COUNT(*) as order_count,
          SUM(o.total) as revenue,
          SUM(o.subtotal) as subtotal,
          SUM(o.tax) as tax
        FROM orders o
        WHERE DATE(o.created_at) BETWEEN ? AND ?
          AND o.status != 'cancelled'
        GROUP BY DATE(o.created_at)
        ORDER BY date ASC
      `;
      params = [start_date, end_date];
    } else if (period === 'daily') {
      query = `
        SELECT 
          DATE(o.created_at) as date,
          COUNT(*) as order_count,
          SUM(o.total) as revenue,
          SUM(o.subtotal) as subtotal,
          SUM(o.tax) as tax
        FROM orders o
        WHERE o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
          AND o.status != 'cancelled'
        GROUP BY DATE(o.created_at)
        ORDER BY date ASC
      `;
    } else if (period === 'weekly') {
      query = `
        SELECT 
          YEARWEEK(o.created_at) as week,
          DATE_FORMAT(MIN(o.created_at), '%Y-%m-%d') as date,
          COUNT(*) as order_count,
          SUM(o.total) as revenue,
          SUM(o.subtotal) as subtotal,
          SUM(o.tax) as tax
        FROM orders o
        WHERE o.created_at >= DATE_SUB(NOW(), INTERVAL 12 WEEK)
          AND o.status != 'cancelled'
        GROUP BY YEARWEEK(o.created_at)
        ORDER BY week ASC
      `;
    } else if (period === 'monthly') {
      query = `
        SELECT 
          DATE_FORMAT(o.created_at, '%Y-%m') as month,
          DATE_FORMAT(MIN(o.created_at), '%Y-%m-%d') as date,
          COUNT(*) as order_count,
          SUM(o.total) as revenue,
          SUM(o.subtotal) as subtotal,
          SUM(o.tax) as tax
        FROM orders o
        WHERE o.created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
          AND o.status != 'cancelled'
        GROUP BY DATE_FORMAT(o.created_at, '%Y-%m')
        ORDER BY month ASC
      `;
    } else {
      // Default to daily
      query = `
        SELECT 
          DATE(o.created_at) as date,
          COUNT(*) as order_count,
          SUM(o.total) as revenue,
          SUM(o.subtotal) as subtotal,
          SUM(o.tax) as tax
        FROM orders o
        WHERE o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
          AND o.status != 'cancelled'
        GROUP BY DATE(o.created_at)
        ORDER BY date ASC
      `;
    }

    const [rows] = await db.execute(query, params);

    res.json({
      success: true,
      period: period || 'daily',
      data: rows.map(row => ({
        date: row.date || row.month || row.week,
        order_count: parseInt(row.order_count),
        revenue: parseFloat(row.revenue || 0),
        subtotal: parseFloat(row.subtotal || 0),
        tax: parseFloat(row.tax || 0)
      }))
    });
  } catch (error) {
    next(error);
  }
};

const getOverviewStats = async (req, res, next) => {
  try {
    // Total orders
    const [totalOrders] = await db.execute(
      "SELECT COUNT(*) as count FROM orders WHERE status != 'cancelled'"
    );

    // Total revenue
    const [totalRevenue] = await db.execute(
      "SELECT SUM(total) as total FROM orders WHERE status != 'cancelled'"
    );

    // Pending orders
    const [pendingOrders] = await db.execute(
      "SELECT COUNT(*) as count FROM orders WHERE status = 'pending'"
    );

    // Today's orders
    const [todayOrders] = await db.execute(
      "SELECT COUNT(*) as count, SUM(total) as revenue FROM orders WHERE DATE(created_at) = CURDATE() AND status != 'cancelled'"
    );

    // This month's revenue
    const [monthRevenue] = await db.execute(
      "SELECT SUM(total) as total FROM orders WHERE MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE()) AND status != 'cancelled'"
    );

    // Total products
    const [totalProducts] = await db.execute(
      "SELECT COUNT(*) as count FROM products WHERE is_active = TRUE"
    );

    // Total customers
    const [totalCustomers] = await db.execute(
      "SELECT COUNT(*) as count FROM users WHERE role = 'customer'"
    );

    // Pending returns
    const [pendingReturns] = await db.execute(
      "SELECT COUNT(*) as count FROM returns WHERE status = 'pending'"
    );

    // Open cases
    const [openCases] = await db.execute(
      "SELECT COUNT(*) as count FROM cases WHERE status IN ('open', 'in_progress')"
    );

    res.json({
      success: true,
      stats: {
        total_orders: parseInt(totalOrders[0].count),
        total_revenue: parseFloat(totalRevenue[0].total || 0),
        pending_orders: parseInt(pendingOrders[0].count),
        today_orders: parseInt(todayOrders[0].count),
        today_revenue: parseFloat(todayOrders[0].revenue || 0),
        month_revenue: parseFloat(monthRevenue[0].total || 0),
        total_products: parseInt(totalProducts[0].count),
        total_customers: parseInt(totalCustomers[0].count),
        pending_returns: parseInt(pendingReturns[0].count),
        open_cases: parseInt(openCases[0].count)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSalesAnalytics,
  getOverviewStats
};

