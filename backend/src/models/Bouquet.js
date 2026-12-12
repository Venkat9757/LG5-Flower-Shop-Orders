const mongoose = require("mongoose");

const bouquetSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            trim: true,
            default: ""
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        flowers: {
            type: [String],
            default: []
        },

        available: {
            type: Boolean,
            default: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps: true
    }
);

const Bouquet = mongoose.model("Bouquet", bouquetSchema);

module.exports = Bouquet;
