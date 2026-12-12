/**
 * Role 5: Error handling middleware.
 *
 * notFound     -> runs when no route matched, answers 404 in JSON.
 * errorHandler -> catches every error passed to next(err) or thrown inside a
 *                 route (Express 5 also forwards rejected async functions here),
 *                 and turns it into one consistent JSON shape:
 *
 *   { "message": "...", "errors": [ ... ] }   // errors only when useful
 *
 * Stack traces are only included when NODE_ENV is "development".
 */

const notFound = (req, res) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

// Express knows this is an error handler because it has 4 parameters.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || "Something went wrong on the server";
    let errors;

    // Body was not valid JSON, e.g. a missing comma in Postman
    if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Request body is not valid JSON";
    }

    // Body too large
    if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body is too large";
    }

    // Mongoose: a value has the wrong type, e.g. a bad ObjectId
    if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid value for ${err.path}`;
    }

    // Mongoose: schema rules failed (required, min, enum ...)
    if (err.name === "ValidationError" && err.errors) {
        statusCode = 400;
        message = "Validation failed";
        errors = Object.values(err.errors).map((e) => ({
            field: e.path,
            message: e.message
        }));
    }

    // MongoDB: unique index broken, e.g. email already registered
    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "field";
        message = `${field} already exists`;
    }

    // JWT problems, if a token error ever reaches here
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired token.";
    }

    // Never leak internal details of unexpected errors
    if (statusCode >= 500) {
        console.error(err);
        if (process.env.NODE_ENV !== "development") {
            message = "Internal server error";
        }
    }

    const body = { message };
    if (errors) body.errors = errors;
    if (process.env.NODE_ENV === "development") body.stack = err.stack;

    res.status(statusCode).json(body);
};

module.exports = { notFound, errorHandler };
