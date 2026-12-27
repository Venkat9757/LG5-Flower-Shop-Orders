const User = require("../models/User");
const bcrypt = require("bcryptjs");

const registerUser = async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;

        // Florist accounts are privileged: never allow public self-registration.
        if (role === "florist") {
            const configuredKey = process.env.FLORIST_REGISTRATION_KEY;
            const suppliedKey = req.get("x-florist-registration-key");
            if (!configuredKey || !suppliedKey || suppliedKey !== configuredKey) {
                return res.status(403).json({
                    message: "Florist registration is restricted."
                });
            }
        }

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please provide name, email and password"
            });
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already registered"
            });
        }

        const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

        const hashedPassword = await bcrypt.hash(password, saltRounds);

        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            role: role === "florist" ? "florist" : "customer"
        });

        res.status(201).json({
            message: "Registration successful",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email is already registered"
            });
        }

        return next(error);
    }
};

module.exports = { registerUser };