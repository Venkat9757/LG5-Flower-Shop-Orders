const floristOnly = (req, res, next) => {
    if (!req.user || req.user.role !== "florist") {
        return res.status(403).json({
            message: "Access denied. Only the florist can update order status."
        });
    }

    next();
};

module.exports = { floristOnly };