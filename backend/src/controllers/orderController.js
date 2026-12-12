const mongoose = require("mongoose");
const Bouquet = require("../models/Bouquet");
const { Order, ORDER_STATUSES } = require("../models/Order");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Parse YYYY-MM-DD in local time so date-only inputs do not shift across UTC offsets.
 */
const parseDeliveryDate = (value) => {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    if (typeof value === "string") {
        const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
        if (dateOnlyMatch) {
            const year = Number(dateOnlyMatch[1]);
            const month = Number(dateOnlyMatch[2]);
            const day = Number(dateOnlyMatch[3]);
            const localDate = new Date(year, month - 1, day);

            if (
                localDate.getFullYear() !== year ||
                localDate.getMonth() !== month - 1 ||
                localDate.getDate() !== day
            ) {
                return null;
            }
            return localDate;
        }
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Limit rule: Same-day orders close at noon (12:00 PM local server time).
 */
const isSameDayAfterNoon = (deliveryDate, now = new Date()) => {
    const isSameDay =
        deliveryDate.getFullYear() === now.getFullYear() &&
        deliveryDate.getMonth() === now.getMonth() &&
        deliveryDate.getDate() === now.getDate();

    return isSameDay && now.getHours() >= 12;
};

const canAccessOrder = (user, order) => {
    const customerId = order.customer._id
        ? order.customer._id.toString()
        : order.customer.toString();

    return user.role === "florist" || customerId === user.id;
};

const populateOrder = (query) =>
    query
        .populate("bouquet", "name price available")
        .populate("customer", "name email role")
        .populate("updatedBy", "name email role");

/**
 * Create a new flower shop order, enforcing the same-day noon limit rule.
 */
const createOrder = async (req, res) => {
    try {
        const bouquetId = req.body.bouquetId || req.body.bouquet;
        const { quantity = 1, deliveryDate, deliveryAddress, note } = req.body;

        if (!bouquetId || !deliveryDate || !deliveryAddress) {
            return res.status(400).json({
                message: "Please provide bouquetId, deliveryDate and deliveryAddress"
            });
        }

        if (!isValidId(bouquetId)) {
            return res.status(400).json({ message: "Invalid bouquet ID" });
        }

        const numericQuantity = Number(quantity);
        if (!Number.isInteger(numericQuantity) || numericQuantity < 1) {
            return res.status(400).json({
                message: "Quantity must be an integer of at least 1"
            });
        }

        const parsedDate = parseDeliveryDate(deliveryDate);
        if (!parsedDate) {
            return res.status(400).json({ message: "Invalid deliveryDate" });
        }

        if (isSameDayAfterNoon(parsedDate)) {
            return res.status(400).json({
                message: "Same-day orders close at 12:00 PM (noon). Please select a future delivery date."
            });
        }

        if (typeof deliveryAddress !== "string" || !deliveryAddress.trim()) {
            return res.status(400).json({ message: "Delivery address cannot be empty" });
        }

        const bouquet = await Bouquet.findById(bouquetId);
        if (!bouquet) {
            return res.status(404).json({ message: "Bouquet not found" });
        }

        if (!bouquet.available) {
            return res.status(400).json({ message: "Selected bouquet is currently unavailable" });
        }

        const totalPrice = Number((bouquet.price * numericQuantity).toFixed(2));

        const createdOrder = await Order.create({
            customer: req.user.id,
            bouquet: bouquet._id,
            quantity: numericQuantity,
            totalPrice,
            deliveryDate: parsedDate,
            deliveryAddress: deliveryAddress.trim(),
            note: typeof note === "string" ? note.trim() : "",
            status: "pending"
        });

        const order = await populateOrder(Order.findById(createdOrder._id));

        return res.status(201).json({
            message: "Order created successfully",
            order
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to create order",
            error: error.message
        });
    }
};

/**
 * Get orders (florists see all orders; customers see their own orders).
 */
const getAllOrders = async (req, res) => {
    try {
        const filter = req.user.role === "florist" ? {} : { customer: req.user.id };
        const orders = await populateOrder(Order.find(filter).sort({ createdAt: -1 }));

        return res.status(200).json({
            count: orders.length,
            orders
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch orders",
            error: error.message
        });
    }
};

/**
 * Get a single order by ID.
 */
const getOrderById = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        const order = await populateOrder(Order.findById(req.params.id));
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!canAccessOrder(req.user, order)) {
            return res.status(403).json({
                message: "Access denied. You can only view your own orders."
            });
        }

        return res.status(200).json({ order });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch order",
            error: error.message
        });
    }
};

/**
 * Update an order's details (status changes must go through the florist-only status endpoint).
 */
const updateOrder = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        if (req.body.status !== undefined) {
            return res.status(403).json({
                message: "Access denied. Only the florist can update order status via PATCH /api/orders/:id/status."
            });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!canAccessOrder(req.user, order)) {
            return res.status(403).json({
                message: "Access denied. You can only update your own orders."
            });
        }

        const requestedBouquetId = req.body.bouquetId || req.body.bouquet;
        let bouquetDoc = null;

        if (requestedBouquetId !== undefined) {
            if (!isValidId(requestedBouquetId)) {
                return res.status(400).json({ message: "Invalid bouquet ID" });
            }
            bouquetDoc = await Bouquet.findById(requestedBouquetId);
            if (!bouquetDoc) {
                return res.status(404).json({ message: "Bouquet not found" });
            }
            if (!bouquetDoc.available) {
                return res.status(400).json({ message: "Selected bouquet is currently unavailable" });
            }
            order.bouquet = bouquetDoc._id;
        }

        if (req.body.quantity !== undefined) {
            const numericQuantity = Number(req.body.quantity);
            if (!Number.isInteger(numericQuantity) || numericQuantity < 1) {
                return res.status(400).json({
                    message: "Quantity must be an integer of at least 1"
                });
            }
            order.quantity = numericQuantity;
        }

        if (requestedBouquetId !== undefined || req.body.quantity !== undefined) {
            const activeBouquet = bouquetDoc || (await Bouquet.findById(order.bouquet));
            if (!activeBouquet) {
                return res.status(404).json({ message: "Bouquet not found" });
            }
            order.totalPrice = Number((activeBouquet.price * order.quantity).toFixed(2));
        }

        if (req.body.deliveryDate !== undefined) {
            const parsedDate = parseDeliveryDate(req.body.deliveryDate);
            if (!parsedDate) {
                return res.status(400).json({ message: "Invalid deliveryDate" });
            }
            if (isSameDayAfterNoon(parsedDate)) {
                return res.status(400).json({
                    message: "Same-day orders close at 12:00 PM (noon). Please select a future delivery date."
                });
            }
            order.deliveryDate = parsedDate;
        }

        if (req.body.deliveryAddress !== undefined) {
            if (typeof req.body.deliveryAddress !== "string" || !req.body.deliveryAddress.trim()) {
                return res.status(400).json({ message: "Delivery address cannot be empty" });
            }
            order.deliveryAddress = req.body.deliveryAddress.trim();
        }

        if (req.body.note !== undefined) {
            order.note = String(req.body.note).trim();
        }

        await order.save();
        const populated = await populateOrder(Order.findById(order._id));

        return res.status(200).json({
            message: "Order updated successfully",
            order: populated
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update order",
            error: error.message
        });
    }
};

/**
 * Delete an order by ID.
 */
const deleteOrder = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!canAccessOrder(req.user, order)) {
            return res.status(403).json({
                message: "Access denied. You can only delete your own orders."
            });
        }

        await order.deleteOne();

        return res.status(200).json({
            message: "Order deleted successfully",
            order
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to delete order",
            error: error.message
        });
    }
};

/**
 * Florist-only status update endpoint (Role 3 Access rule + Role 4 persistence).
 */
const updateOrderStatus = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }

        const { status } = req.body;
        if (!status || !ORDER_STATUSES.includes(status)) {
            return res.status(400).json({
                message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(", ")}`
            });
        }

        const order = await populateOrder(
            Order.findByIdAndUpdate(
                req.params.id,
                { status, updatedBy: req.user.id },
                { new: true, runValidators: true }
            )
        );

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        return res.status(200).json({
            message: "Order status updated successfully.",
            order,
            updatedBy: {
                id: req.user.id,
                role: req.user.role
            }
        });
    } catch (error) {
        return res.status(500).json({
            message: "Failed to update order status",
            error: error.message
        });
    }
};

module.exports = {
    parseDeliveryDate,
    isSameDayAfterNoon,
    createOrder,
    getAllOrders,
    getOrderById,
    updateOrder,
    deleteOrder,
    updateOrderStatus
};
