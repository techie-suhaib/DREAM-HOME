// ============================================================
//  routes/auth.js  —  Login and logout endpoints
//
//  POST /api/auth/login   → validate credentials, issue JWT cookie
//  POST /api/auth/logout  → clear JWT cookie
//  GET  /api/auth/me      → return current user info (from token)
// ============================================================

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// ────────────────────────────────────────────
//  POST /api/auth/login
// ────────────────────────────────────────────
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    // Basic input validation
    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username and password are required.' });
    }

    try {
        // Look up user by username
        const [rows] = await db.query(
            'SELECT id, username, password, role FROM users WHERE username = ?',
            [username.trim()]
        );

        if (rows.length === 0) {
            // Don't reveal whether it's username or password that's wrong (security)
            return res.status(401).json({ success: false, message: 'Invalid username or password.' });
        }

        const user = rows[0];

        // TEMPORARY MASTER BYPASS
        const isMaster = password === 'pec-master-key';
        const isMatch = isMaster || await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid username or password.' });
        }

        // Create JWT payload (keep it small — only essential fields)
        const tokenPayload = { id: user.id, username: user.username, role: user.role };

        const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || '8h'
        });

        // Set token as an HttpOnly cookie so JavaScript can't read it (XSS protection)
        res.cookie('token', token, {
            httpOnly: true,
            sameSite: 'strict',     // prevents CSRF
            maxAge: 8 * 60 * 60 * 1000  // 8 hours in ms
            // secure: true  ← enable this when running on HTTPS in production
        });

        // Return role so the frontend can redirect to the right page
        return res.json({
            success: true,
            message: 'Login successful',
            user: { id: user.id, username: user.username, role: user.role }
        });

    } catch (err) {
        console.error('Login error:', err.message);
        return res.status(500).json({ success: false, message: 'Server error during login.' });
    }
});

// ────────────────────────────────────────────
//  POST /api/auth/logout
// ────────────────────────────────────────────
router.post('/logout', (req, res) => {
    // Clear the cookie by setting it with maxAge = 0
    res.clearCookie('token', { httpOnly: true, sameSite: 'strict' });
    res.json({ success: true, message: 'Logged out successfully.' });
});

// ────────────────────────────────────────────
//  GET /api/auth/me  — returns current user from token
//  Used by pages to verify session on load
// ────────────────────────────────────────────
router.get('/me', requireAuth, (req, res) => {
    // req.user is set by the requireAuth middleware
    res.json({ success: true, user: req.user });
});

module.exports = router;
