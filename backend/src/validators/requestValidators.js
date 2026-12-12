/**
 * Role 5: Centralized request validation.
 *
 * Each validator is an Express middleware. It checks req.body (or req.params)
 * and, if anything is wrong, answers 400 with a list of every problem found:
 *
 *   {
 *     "message": "Validation failed",
 *     "errors": [ { "field": "email", "message": "Email must be a valid email address" } ]
 *   }
 *
 * If the request is valid, it calls next() and the controller runs.
 *
 * The Data rule of Brief 47 ("Delivery date cannot be in the past") lives here
 * too, in checkDeliveryDate(), and is applied on order create and order update.
 */

const mongoose = require("mongoose");
const { ORDER_STATUSES } = require("../models/Order");
const { parseDeliveryDate } = require("../controllers/orderController");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const USER_ROLES = ["customer", "florist"];

// ---------- small helpers ----------

const isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;

const isValidObjectId = (value) =>
    typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

/**
 * Turns a value into a number only if it really is one.
 * "12.5" -> 12.5, 12 -> 12, "" / "abc" / true / null -> NaN
 */
const toNumber = (value) => {
    if (typeof value === "number") return value;
    if (typeof value === "string" && value.trim() !== "") return Number(value);
    return NaN;
};

/**
 * Start of the current day (00:00) in the server's local time.
 */
const startOfToday = (now = new Date()) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate());

/**
 * Data rule: Delivery date cannot be in the past.
 *
 * Today is allowed (the Role 4 Limit rule then decides if it is before noon).
 * Any calendar day before today is rejected.
 * Returns an error message, or null when the date is fine.
 */
const checkDeliveryDate = (value, now = new Date()) => {
    const parsed = parseDeliveryDate(value);

    if (!parsed) {
        return "Delivery date must be a valid date (YYYY-MM-DD)";
    }

    if (parsed < startOfToday(now)) {
        return "Delivery date cannot be in the past";
    }

    return null;
};

/**
 * Sends the 400 response if there are errors, otherwise moves on.
 */
const finish = (errors, res, next) => {
    if (errors.length > 0) {
        return res.status(400).json({
            message: "Validation failed",
            errors
        });
    }
    return next();
};

/**
 * Express gives req.body = undefined when no JSON body is sent.
 * Treat that the same as an empty object so the checks below are simple.
 */
const bodyOf = (req) =>
    req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};

// ---------- auth ----------

const validateRegister = (req, res, next) => {
    const { name, email, password, role } = bodyOf(req);
    const errors = [];

    if (!isNonEmptyString(name)) {
        errors.push({ field: "name", message: "Name is required" });
    }

    if (!isNonEmptyString(email)) {
        errors.push({ field: "email", message: "Email is required" });
    } else if (!EMAIL_PATTERN.test(email.trim())) {
        errors.push({ field: "email", message: "Email must be a valid email address" });
    }

    if (typeof password !== "string" || password.length === 0) {
        errors.push({ field: "password", message: "Password is required" });
    } else if (password.length < MIN_PASSWORD_LENGTH) {
        errors.push({
            field: "password",
            message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
        });
    }

    if (role !== undefined && !USER_ROLES.includes(role)) {
        errors.push({ field: "role", message: `Role must be one of: ${USER_ROLES.join(", ")}` });
    }

    return finish(errors, res, next);
};

const validateLogin = (req, res, next) => {
    const { email, password } = bodyOf(req);
    const errors = [];

    if (!isNonEmptyString(email)) {
        errors.push({ field: "email", message: "Email is required" });
    } else if (!EMAIL_PATTERN.test(email.trim())) {
        errors.push({ field: "email", message: "Email must be a valid email address" });
    }

    if (typeof password !== "string" || password.length === 0) {
        errors.push({ field: "password", message: "Password is required" });
    }

    return finish(errors, res, next);
};

// ---------- bouquets ----------

/**
 * Shared bouquet checks. When isUpdate is true, every field is optional,
 * but at least one field must be sent.
 */
const checkBouquet = (body, isUpdate) => {
    const { name, description, price, flowers, available } = body;
    const errors = [];

    if (isUpdate) {
        const fields = ["name", "description", "price", "flowers", "available"];
        if (!fields.some((field) => body[field] !== undefined)) {
            errors.push({
                field: "body",
                message: `Send at least one of: ${fields.join(", ")}`
            });
        }
    }

    if (name !== undefined || !isUpdate) {
        if (!isNonEmptyString(name)) {
            errors.push({ field: "name", message: "Bouquet name is required" });
        }
    }

    if (description !== undefined && typeof description !== "string") {
        errors.push({ field: "description", message: "Description must be text" });
    }

    if (price !== undefined || !isUpdate) {
        const numericPrice = toNumber(price);
        if (Number.isNaN(numericPrice) || numericPrice < 0) {
            errors.push({ field: "price", message: "Price must be a number of 0 or more" });
        }
    }

    if (flowers !== undefined) {
        if (!Array.isArray(flowers) || !flowers.every(isNonEmptyString)) {
            errors.push({ field: "flowers", message: "Flowers must be a list of flower names" });
        }
    }

    if (available !== undefined && typeof available !== "boolean") {
        errors.push({ field: "available", message: "Available must be true or false" });
    }

    return errors;
};

const validateBouquetCreate = (req, res, next) =>
    finish(checkBouquet(bodyOf(req), false), res, next);

const validateBouquetUpdate = (req, res, next) =>
    finish(checkBouquet(bodyOf(req), true), res, next);

// ---------- orders ----------

/**
 * Shared order checks, including the Data rule on deliveryDate.
 */
const checkOrder = (body, isUpdate) => {
    const { quantity, deliveryDate, deliveryAddress, note, status } = body;
    const bouquetId = body.bouquetId !== undefined ? body.bouquetId : body.bouquet;
    const errors = [];

    if (isUpdate) {
        // Status has its own florist-only endpoint (Role 3 Access rule),
        // so the controller answers 403 for it. Do not count it here.
        const fields = ["bouquetId", "bouquet", "quantity", "deliveryDate", "deliveryAddress", "note"];
        if (status === undefined && !fields.some((field) => body[field] !== undefined)) {
            errors.push({
                field: "body",
                message: "Send at least one of: bouquetId, quantity, deliveryDate, deliveryAddress, note"
            });
        }
    }

    if (bouquetId !== undefined || !isUpdate) {
        if (!isValidObjectId(bouquetId)) {
            errors.push({ field: "bouquetId", message: "A valid bouquetId is required" });
        }
    }

    if (quantity !== undefined) {
        const numericQuantity = toNumber(quantity);
        if (!Number.isInteger(numericQuantity) || numericQuantity < 1) {
            errors.push({ field: "quantity", message: "Quantity must be a whole number of at least 1" });
        }
    }

    if (deliveryDate !== undefined || !isUpdate) {
        if (deliveryDate === undefined || deliveryDate === null || deliveryDate === "") {
            errors.push({ field: "deliveryDate", message: "Delivery date is required" });
        } else {
            // Data rule
            const dateError = checkDeliveryDate(deliveryDate);
            if (dateError) {
                errors.push({ field: "deliveryDate", message: dateError });
            }
        }
    }

    if (deliveryAddress !== undefined || !isUpdate) {
        if (!isNonEmptyString(deliveryAddress)) {
            errors.push({ field: "deliveryAddress", message: "Delivery address is required" });
        }
    }

    if (note !== undefined && typeof note !== "string") {
        errors.push({ field: "note", message: "Note must be text" });
    }

    return errors;
};

const validateOrderCreate = (req, res, next) =>
    finish(checkOrder(bodyOf(req), false), res, next);

const validateOrderUpdate = (req, res, next) =>
    finish(checkOrder(bodyOf(req), true), res, next);

const validateOrderStatus = (req, res, next) => {
    const { status } = bodyOf(req);
    const errors = [];

    if (!ORDER_STATUSES.includes(status)) {
        errors.push({
            field: "status",
            message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`
        });
    }

    return finish(errors, res, next);
};

// ---------- route params ----------

const validateIdParam = (req, res, next) => {
    const errors = [];

    if (!isValidObjectId(req.params.id)) {
        errors.push({ field: "id", message: "ID in the URL is not a valid MongoDB ObjectId" });
    }

    return finish(errors, res, next);
};

module.exports = {
    checkDeliveryDate,
    validateRegister,
    validateLogin,
    validateBouquetCreate,
    validateBouquetUpdate,
    validateOrderCreate,
    validateOrderUpdate,
    validateOrderStatus,
    validateIdParam
};
