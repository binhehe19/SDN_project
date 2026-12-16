const mongoose = require('mongoose');

// Chặn id không hợp lệ trên URL
module.exports = (redirectTo) => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.redirect(redirectTo + '?message=' + encodeURIComponent('Mã không hợp lệ'));
  }
  next();
};
