const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const pagination = require("../middleware/pagination");
const { auth, restrictTo } = require("../middleware/authMiddleware");

router.post("/", auth, orderController.addOrder);
router.get("/", auth, orderController.getAllOrders);
router.get("/:id", auth, orderController.getOrderById);
router.put("/:orderId", auth, orderController.updateOrderById);
router.delete("/", auth, orderController.deleteOrder);

module.exports = router;
