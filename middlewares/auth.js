const jwt = require('jsonwebtoken');
const User = require('../models/User');

// ================================
// COOKIE CONFIGURATION
// ================================

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
};

const setAuthCookie = (res, token) => {
    res.cookie('accessToken', token, {
        ...cookieOptions,
        maxAge: 24 * 60 * 60 * 1000
    });
};

const clearAuthCookie = (res) => {
    res.clearCookie('accessToken', cookieOptions);
};


// ================================
// SHARED AUTHENTICATION MIDDLEWARE
// ================================

const loadUser = async (req, res, next) => {
    req.user = null;
    req.userId = null;
    res.locals.currentUser = null;

    const token = req.cookies?.accessToken;

    if (!token) {
        return next();
    }

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );
    } catch (error) {
        return next();
    }

    try {
        const user = await User.findById(decoded.id)
            .select('-password -passwordResetToken -passwordResetExpires');

        if (user && user.isActive !== false) {
            req.userId = user._id.toString();
            req.user = user;
            res.locals.currentUser = user;
        }

        next();

    } catch (error) {
        next(error);
    }
};


// ================================
// REACT / REST API MIDDLEWARE
// ================================

const verifyToken = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Authentication required'
        });
    }

    next();
};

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


// ================================
// EJS MIDDLEWARE - PIC 2 & PIC 3
// ================================

const auth = (req, res, next) => {
    if (!req.user) {
        return res.redirect('/auth/login');
    }

    next();
};

const isAdmin = (req, res, next) => {
    if (!req.user) {
        return res.redirect('/auth/login');
    }

    if (req.user.role !== 'admin') {
        return res.status(403).render('error', {
            title: '403',
            message: 'Bạn không có quyền truy cập'
        });
    }

    next();
};


// ================================
// EXPORT
// ================================

module.exports = {
    loadUser,
    setAuthCookie,
    clearAuthCookie,
    verifyToken,
    authorizeRole,
    auth,
    isAdmin
};
