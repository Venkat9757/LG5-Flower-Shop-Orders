const mongoose = require("mongoose");

const ORDER_STATUSES = [
    "pending",
    "preparing",
    "out_for_delivery",
    "delivered",
    "cancelled"
];

const orderSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        bouquet: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Bouquet",
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1
        },

        totalPrice: {
            type: Number,
            required: true,
            min: 0
        },

        deliveryDate: {
            type: Date,
            required: true
        },

        deliveryAddress: {
            type: String,
            required: true,
            trim: true
        },

        note: {
            type: String,
            trim: true,
            default: ""
        },

        status: {
            type: String,
            enum: ORDER_STATUSES,
            default: "pending"
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

const Order = mongoose.model("Order", orderSchema);

module.exports = { Order, ORDER_STATUSES };
