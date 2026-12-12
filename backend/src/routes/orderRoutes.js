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
const {
    validateOrderCreate,
    validateOrderUpdate,
    validateOrderStatus,
    validateIdParam
} = require("../validators/requestValidators");

// Checkpoint 4: Order CRUD works only when logged in
// Checkpoint 5: validators run after auth and before the controller.
// validateOrderCreate / validateOrderUpdate also enforce the Data rule
// (delivery date cannot be in the past).
router.post("/", authMiddleware, validateOrderCreate, createOrder);
router.get("/", authMiddleware, getAllOrders);
router.get("/:id", authMiddleware, validateIdParam, getOrderById);
router.put("/:id", authMiddleware, validateIdParam, validateOrderUpdate, updateOrder);
router.delete("/:id", authMiddleware, validateIdParam, deleteOrder);

// Checkpoint 3 & Role 4 Order Status Endpoint
// Access rule: Only the florist updates status
router.patch("/:id/status", authMiddleware, floristOnly, validateIdParam, validateOrderStatus, updateOrderStatus);

module.exports = router;