const express = require("express");
const merchantDashboard = express.Router();
const { auth } = require("../../middleware/authMiddleware");
const dashboard = require("../../controllers/Merchants/dashboardContoller");

merchantDashboard.get("/overview", auth, dashboard.getDashboardOverview);
merchantDashboard.get("/sales-trends", auth, dashboard.getDashboardSalesTrends);
merchantDashboard.get("/recent-orders", auth, dashboard.recentOrders);
merchantDashboard.get("/orderData", auth, dashboard.orderData);
merchantDashboard.get("/reviewData", auth, dashboard.reviewData);



module.exports = merchantDashboard;
