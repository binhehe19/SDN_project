const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Cấu hình dùng chung cho Cookie
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
};

// Set JWT vào HttpOnly Cookie
const setAuthCookie = (res, token) => {
    res.cookie('accessToken', token, {
        ...cookieOptions,
        maxAge: 24 * 60 * 60 * 1000
    });
};

// Xóa JWT Cookie khi Logout
const clearAuthCookie = (res) => {
    res.clearCookie('accessToken', cookieOptions);
};

// Load User cho các trang EJS
const loadUser = async (req, res, next) => {
    req.user = null;
    res.locals.currentUser = null;

    const token = req.cookies?.accessToken;

    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.id)
            .select('-password');

        if (user && user.isActive !== false) {
            req.userId = user._id.toString();
            req.user = user;
            res.locals.currentUser = user;
        }

    } catch (error) {
        req.user = null;
        res.locals.currentUser = null;
    }

    next();
};

// Middleware xác thực JWT cho API
const verifyToken = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Authentication required'
        });
    }

    next();
};

// Middleware phân quyền cho API
const authorizeRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                message: 'Authentication required'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Access denied'
            });
        }

        next();
    };
};

module.exports = {
    loadUser,
    setAuthCookie,
    clearAuthCookie,
    verifyToken,
    authorizeRole
};