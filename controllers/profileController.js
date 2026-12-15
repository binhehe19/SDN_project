const User = require('../models/User');

exports.show = (req, res) => res.render('profile/index', { title: 'Hồ sơ', error: null, success: null });

exports.update = async (req, res) => {
  try {
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!username || !email) throw new Error('Vui lòng nhập tên người dùng và email');
    req.user.username = username;
    req.user.email = email;
    if (req.file) req.user.avatar = `/uploads/${req.file.filename}`;
    await req.user.save();
    res.render('profile/index', { title: 'Hồ sơ', error: null, success: 'Đã cập nhật hồ sơ.' });
  } catch (err) {
    const error = err.code === 11000 ? 'Username hoặc email đã tồn tại' : err.name === 'ValidationError' ? err.message : err.message;
    res.status(400).render('profile/index', { title: 'Hồ sơ', error, success: null });
  }
};

exports.changePassword = async (req, res) => {
  const { currentPassword, password, confirmPassword } = req.body;
  const user = await User.findById(req.user._id);
  if (!(await user.comparePassword(currentPassword || ''))) {
    return res.status(400).render('profile/index', { title: 'Hồ sơ', error: 'Mật khẩu hiện tại không chính xác', success: null });
  }
  if (!password || password.length < 6 || password !== confirmPassword) {
    const error = !password || password.length < 6 ? 'Mật khẩu mới cần có ít nhất 6 ký tự' : 'Mật khẩu xác nhận không khớp';
    return res.status(400).render('profile/index', { title: 'Hồ sơ', error, success: null });
  }
  user.password = password;
  await user.save();
  res.render('profile/index', { title: 'Hồ sơ', error: null, success: 'Đã đổi mật khẩu.' });
};
