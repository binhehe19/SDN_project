const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Gắn user (nếu có) vào req và res.locals cho mọi request
exports.loadUser = async (req, res, next) => {
  res.locals.currentUser = null;
  const token = req.cookies.token;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id).select('-password -passwordResetToken -passwordResetExpires');
    if (user && user.isActive) {
      req.user = user;
      res.locals.currentUser = user;
    }
  } catch (e) {
    res.clearCookie('token');
  }
  next();
};

exports.auth = (req, res, next) => {
  if (!req.user) return res.redirect('/auth/login');
  next();
};

exports.isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).render('error', { title: '403', message: 'Bạn không có quyền truy cập' });
  }
  next();
};
