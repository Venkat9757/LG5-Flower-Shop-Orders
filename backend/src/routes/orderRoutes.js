const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { floristOnly } = require("../middleware/roleMiddleware");
const {
    createOrder,
    getAllOrders,
    getOrderById,
    updateOrder,
    deleteOrder,
    updateOrderStatus
} = require("../controllers/orderController");

// Checkpoint 4: Order CRUD works only when logged in
router.post("/", authMiddleware, createOrder);
router.get("/", authMiddleware, getAllOrders);
router.get("/:id", authMiddleware, getOrderById);
router.put("/:id", authMiddleware, updateOrder);
router.delete("/:id", authMiddleware, deleteOrder);

// Checkpoint 3 & Role 4 Order Status Endpoint
// Access rule: Only the florist updates status
router.patch("/:id/status", authMiddleware, floristOnly, updateOrderStatus);

module.exports = router;