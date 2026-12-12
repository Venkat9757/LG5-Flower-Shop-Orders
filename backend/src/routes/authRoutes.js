
const express = require("express");
const router = express.Router();

const { registerUser } = require("../controllers/authController");
const { loginUser } = require("../controllers/loginController");
const authMiddleware = require("../middleware/authMiddleware");
const { validateRegister, validateLogin } = require("../validators/requestValidators");

// Register
router.post("/register", validateRegister, registerUser);

// Login
router.post("/login", validateLogin, loginUser);

// Protected profile route
router.get("/me", authMiddleware, (req, res) => {
    res.status(200).json({
        message: "Authentication successful",
        user: req.user
    });
});

module.exports = router;
