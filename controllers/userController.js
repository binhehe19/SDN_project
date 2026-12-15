const User = require('../models/User');

exports.list = async (req, res) => {
  const q = String(req.query.q || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 15;
  const filter = q ? { $or: [{ username: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }] } : {};
  const [users, total] = await Promise.all([
    User.find(filter).select('-password -passwordResetToken -passwordResetExpires').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.render('admin/users/index', { title: 'Quản lý người dùng', users, q, page, totalPages: Math.max(1, Math.ceil(total / limit)), currentUserId: String(req.user._id) });
};

exports.update = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.redirect('/admin/users');
  if (String(user._id) === String(req.user._id)) return res.redirect('/admin/users?message=Không thể tự khóa hoặc đổi quyền tài khoản của bạn');
  const { action, role } = req.body;
  if (action === 'role' && ['admin', 'user'].includes(role)) user.role = role;
  else if (action === 'toggle') user.isActive = !user.isActive;
  else return res.status(400).render('error', { title: '400', message: 'Thao tác không hợp lệ' });
  await user.save();
  res.redirect('/admin/users?message=Đã cập nhật tài khoản');
};
