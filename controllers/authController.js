const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES || '1d',
});

const cookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 24 * 60 * 60 * 1000,
});

const renderAuth = (res, view, title, error, values = {}) =>
  res.status(error ? 400 : 200).render(`auth/${view}`, { title, error, values });

exports.getLogin = (req, res) => renderAuth(res, 'login', 'Đăng nhập', null);
exports.getRegister = (req, res) => renderAuth(res, 'register', 'Đăng ký', null);
exports.getForgotPassword = (req, res) => renderAuth(res, 'forgot-password', 'Quên mật khẩu', null);
exports.getResetPassword = async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ passwordResetToken: tokenHash, passwordResetExpires: { $gt: Date.now() } });
  if (!user) return res.redirect('/auth/forgot-password?message=Liên kết không hợp lệ hoặc đã hết hạn');
  res.render('auth/reset-password', { title: 'Đặt lại mật khẩu', error: null, token: req.params.token });
};

exports.postRegister = async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const user = await User.create({ username, email, password });
    res.cookie('token', sign(user), cookieOptions());
    res.redirect('/');
  } catch (err) {
    const error = err.code === 11000 ? 'Username hoặc email đã tồn tại' : err.name === 'ValidationError' ? err.message : 'Không thể tạo tài khoản';
    renderAuth(res, 'register', 'Đăng ký', error, { username, email });
  }
};

exports.postLogin = async (req, res) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').trim().toLowerCase() });
    if (!user || !(await user.comparePassword(req.body.password || ''))) {
      return renderAuth(res, 'login', 'Đăng nhập', 'Email hoặc mật khẩu không chính xác', { email: req.body.email });
    }
    if (!user.isActive) return renderAuth(res, 'login', 'Đăng nhập', 'Tài khoản đã bị khóa', { email: req.body.email });
    res.cookie('token', sign(user), cookieOptions());
    res.redirect('/');
  } catch (err) {
    renderAuth(res, 'login', 'Đăng nhập', 'Không thể đăng nhập lúc này', { email: req.body.email });
  }
};

exports.postForgotPassword = async (req, res) => {
  const message = 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn.';
  const email = String(req.body.email || '').trim().toLowerCase();
  const user = await User.findOne({ email, isActive: true });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(token).digest('hex');
    user.passwordResetExpires = Date.now() + 30 * 60 * 1000;
    await user.save();
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    try {
      const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: user.email,
        subject: 'Đặt lại mật khẩu',
        text: `Mở liên kết sau để đặt lại mật khẩu (có hiệu lực trong 30 phút): ${baseUrl}/auth/reset-password/${token}`,
      });
    } catch (err) {
      console.error('Password reset email error:', err.message);
      user.passwordResetToken = null;
      user.passwordResetExpires = null;
      await user.save();
      return res.status(503).render('auth/forgot-password', { title: 'Quên mật khẩu', error: 'Chưa cấu hình được dịch vụ email. Vui lòng thử lại sau.' });
    }
  }
  res.render('auth/forgot-password', { title: 'Quên mật khẩu', error: null, success: message });
};

exports.postResetPassword = async (req, res) => {
  const tokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ passwordResetToken: tokenHash, passwordResetExpires: { $gt: Date.now() } });
  if (!user) return res.status(400).render('auth/reset-password', { title: 'Đặt lại mật khẩu', error: 'Liên kết không hợp lệ hoặc đã hết hạn', token: req.params.token });
  const password = req.body.password || '';
  if (password.length < 6 || password !== req.body.confirmPassword) {
    return res.status(400).render('auth/reset-password', { title: 'Đặt lại mật khẩu', error: password.length < 6 ? 'Mật khẩu cần có ít nhất 6 ký tự' : 'Mật khẩu xác nhận không khớp', token: req.params.token });
  }
  user.password = password;
  user.passwordResetToken = null;
  user.passwordResetExpires = null;
  await user.save();
  res.redirect('/auth/login?message=Đặt lại mật khẩu thành công');
};

exports.logout = (req, res) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  res.redirect('/');
};
