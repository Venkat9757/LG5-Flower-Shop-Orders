const mongoose = require("mongoose");
const Bouquet = require("../models/Bouquet");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Create a new bouquet record.
 */
const createBouquet = async (req, res, next) => {
    try {
        const { name, description, price, flowers, available } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Bouquet name is required"
            });
        }

        const numericPrice = Number(price);
        if (price === undefined || price === null || Number.isNaN(numericPrice) || numericPrice < 0) {
            return res.status(400).json({
                message: "A valid non-negative bouquet price is required"
            });
        }

        const bouquet = await Bouquet.create({
            name: name.trim(),
            description: typeof description === "string" ? description.trim() : "",
            price: numericPrice,
            flowers: Array.isArray(flowers) ? flowers : [],
            available: available !== undefined ? Boolean(available) : true,
            createdBy: req.user.id
        });

        return res.status(201).json({
            message: "Bouquet created successfully",
            bouquet
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * Get all bouquets (optionally filtered by ?available=true/false).
 */
const getAllBouquets = async (req, res, next) => {
    try {
        const filter = {};
        if (req.query.available === "true") {
            filter.available = true;
        } else if (req.query.available === "false") {
            filter.available = false;
        }

        const bouquets = await Bouquet.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            count: bouquets.length,
            bouquets
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * Get a single bouquet by ID.
 */
const getBouquetById = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid bouquet ID" });
        }

        const bouquet = await Bouquet.findById(req.params.id);
        if (!bouquet) {
            return res.status(404).json({ message: "Bouquet not found" });
        }

        return res.status(200).json({ bouquet });
    } catch (error) {
        return next(error);
    }
};

/**
 * Update an existing bouquet by ID.
 */
const updateBouquet = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid bouquet ID" });
        }

        const updates = {};
        const { name, description, price, flowers, available } = req.body;

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({ message: "Bouquet name cannot be empty" });
            }
            updates.name = name.trim();
        }

        if (description !== undefined) {
            updates.description = String(description).trim();
        }

        if (price !== undefined) {
            const numericPrice = Number(price);
            if (Number.isNaN(numericPrice) || numericPrice < 0) {
                return res.status(400).json({
                    message: "Price must be a valid non-negative number"
                });
            }
            updates.price = numericPrice;
        }

        if (flowers !== undefined) {
            if (!Array.isArray(flowers)) {
                return res.status(400).json({ message: "Flowers must be an array of names" });
            }
            updates.flowers = flowers;
        }

        if (available !== undefined) {
            updates.available = Boolean(available);
        }

        const bouquet = await Bouquet.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        if (!bouquet) {
            return res.status(404).json({ message: "Bouquet not found" });
        }

        return res.status(200).json({
            message: "Bouquet updated successfully",
            bouquet
        });
    } catch (error) {
        return next(error);
    }
};

/**
 * Delete a bouquet by ID.
 */
const deleteBouquet = async (req, res, next) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid bouquet ID" });
        }

        const bouquet = await Bouquet.findByIdAndDelete(req.params.id);
        if (!bouquet) {
            return res.status(404).json({ message: "Bouquet not found" });
        }

        return res.status(200).json({
            message: "Bouquet deleted successfully",
            bouquet
        });
    } catch (error) {
        return next(error);
    }
};

module.exports = {
    createBouquet,
    getAllBouquets,
    getBouquetById,
    updateBouquet,
    deleteBouquet
};
