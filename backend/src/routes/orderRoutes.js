const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { floristOnly } = require("../middleware/roleMiddleware");

// Checkpoint 3 & Role 4 Order Status Endpoint
// Access rule: Only the florist updates status
router.patch("/:id/status", authMiddleware, floristOnly, (req, res) => {
    res.status(200).json({
        message: "Order status update authorized for florist.",
        orderId: req.params.id,
        status: req.body.status || "updated",
        updatedBy: {
            id: req.user.id,
            role: req.user.role
        }
    });
});

module.exports = router;