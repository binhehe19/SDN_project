const jwt = require('jsonwebtoken');
const User = require('../models/User');

const sign = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES || '1d',
});

exports.getLogin = (req, res) => res.render('auth/login', { title: 'Đăng nhập', error: null });
exports.getRegister = (req, res) => res.render('auth/register', { title: 'Đăng ký', error: null });

exports.postRegister = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const user = await User.create({ username, email, password });
    res.cookie('token', sign(user), { httpOnly: true });
    res.redirect('/');
  } catch (err) {
    res.render('auth/register', { title: 'Đăng ký', error: err.code === 11000 ? 'Username/email đã tồn tại' : err.message });
  }
};

exports.postLogin = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await user.comparePassword(password))) {
    return res.render('auth/login', { title: 'Đăng nhập', error: 'Sai email hoặc mật khẩu' });
  }
  if (!user.isActive) return res.render('auth/login', { title: 'Đăng nhập', error: 'Tài khoản đã bị khóa' });
  res.cookie('token', sign(user), { httpOnly: true });
  res.redirect('/');
};

exports.logout = (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
};
