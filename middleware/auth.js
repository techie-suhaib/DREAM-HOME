// ============================================================
//  middleware/auth.js  —  JWT verification middleware
//  Attach this to any route that requires authentication
// ============================================================

const jwt = require('jsonwebtoken');

// ── Helper: extract token from cookie OR Authorization header ──
function extractToken(req) {
    // Prefer HttpOnly cookie (more secure, set by /api/auth/login)
    if (req.cookies && req.cookies.token) {
        return req.cookies.token;
    }
    // Fall back to "Authorization: Bearer <token>" header
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7);
    }
    return null;
}

// ── Middleware: require a valid JWT ──
function requireAuth(req, res, next) {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({ success: false, message: 'Not authenticated. Please log in.' });
    }

    try {
        // Verify signature + expiry; throws if invalid
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded; // attach user payload { id, username, role } to request
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Session expired or invalid. Please log in again.' });
    }
}

// ── Middleware: require admin role ──
function requireAdmin(req, res, next) {
    requireAuth(req, res, () => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
        }
        next();
    });
}

// ── Middleware: require student role ──
function requireStudent(req, res, next) {
    requireAuth(req, res, () => {
        if (req.user.role !== 'student') {
            return res.status(403).json({ success: false, message: 'Access denied. Students only.' });
        }
        next();
    });
}

module.exports = { requireAuth, requireAdmin, requireStudent };
