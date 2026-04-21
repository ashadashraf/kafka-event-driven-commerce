const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

require("dotenv").config();

const router = express.Router();

const generateAccessToken = (user) => {
    return jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "15m" });
};

const generateRefreshToken = (user) => {
    return jwt.sign(user, process.env.JWT_REFRESH_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" });
};

router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;

    const userExists = await db.query('SELECT * FROM users WHERE email = $1', [email]);

    if (userExists.rows.length > 0) {
        return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await db.query(
        "INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING *",
        [username, email, hashedPassword]
    );

    const user = newUser.rows[0];
    delete user.password;
    delete user.refresh_token;

    return res
        .status(201)
        .json({ message: "User created", user });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    const userResult = await db.query("SELECT * FROM users WHERE email = $1", [email]);

    if (userResult.rows.length == 0) {
        return res.status(404).json({ message: "User not found" });
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
    }

    const payload = { id: user.id, email: user.email };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);
    
    await db.query("UPDATE users SET refresh_token = $1 WHERE id = $2", [refreshToken, user.id]);
    
    return res.status(200).json({ message: "Login successful", accessToken, refreshToken });
});

router.post("/refresh", async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({ message: "Refresh token required" });
    }

    const userResult = await db.query("SELECT * FROM users WHERE refresh_token = $1", [refreshToken]);
    if (userResult.rows.length === 0) {
        return res.status(403).json({ message: "Invalid refresh token" });
    }

    try {
        const user = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        const newAccessToken = generateAccessToken({ id: user.id, email: user.email });
        const newRefreshToken = generateRefreshToken({ id: user.id, email: user.email });

        // update db with new refresh token (rotation)
        await db.query("UPDATE users SET refresh_token = $1 WHERE id = $2", [newRefreshToken, user.id]);

        return res.status(200).json({
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
        });
    } catch (error) {
        return res.status(403).json({ message: "Invalid refresh token" });
    }
});

router.post("/logout", async (req, res) => {
    const { refreshToken } = req.body;
    await db.query("UPDATE users SET refresh_token = NULL WHERE refresh_token = $1", [refreshToken]);
    return res.status(200).json({ message: "Logged out successfully" });
});

router.get("/validate", async (req, res) => {
    const token = req.headers["authorization"];

    if (!token) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    try {
        const tokenData = token.split(" ")[1];
        const user = jwt.verify(tokenData, process.env.JWT_SECRET);
        return res.status(200).json({ ...user });
    } catch (error) {
        return res.status(403).json({ message: "Invalid token" });
    }
});

module.exports = router;