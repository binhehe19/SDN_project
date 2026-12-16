// PIC 2 - chặn :id không phải ObjectId (tránh CastError)
const mongoose = require('mongoose');

module.exports = (redirectTo) => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.redirect(redirectTo + '?message=' + encodeURIComponent('Mã không hợp lệ'));
  }
  next();
};
