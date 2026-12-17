require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const methodOverride = require('method-override');
const connectDB = require('./config/db');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('./models/User');
const Question = require('./models/Question');
const Result = require('./models/Result');
const upload = require('./middlewares/upload');

const {
    loadUser,
    setAuthCookie,
    clearAuthCookie,
    verifyToken,
    authorizeRole
} = require('./middlewares/auth');

const app = express();

const publicUser = (user) => ({
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    avatar: user.avatar || '',
    isActive: user.isActive,
    lockReason: user.lockReason || '',
    createdAt: user.createdAt,
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

connectDB();

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Config
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));

app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

app.use(loadUser);

app.use((req, res, next) => {
    res.locals.flash = req.query.message || null;
    next();
});


// ==========================================
// PIC 1 - AUTHENTICATION API
// ==========================================

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: user.lockReason
                    ? `Tài khoản đã bị khóa. Lý do: ${user.lockReason}`
                    : 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.'
            });
        }

        const token = jwt.sign(
            { id: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES || '1d' }
        );

        setAuthCookie(res, token);

        return res.status(200).json({
            message: 'Login successful',
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                avatar: user.avatar
            }
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    clearAuthCookie(res);

    return res.status(200).json({
        message: 'Logout successful'
    });
});

// Get Current User
app.get('/api/auth/me', verifyToken, (req, res) => {
    const user = req.user;

    return res.status(200).json({
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            avatar: user.avatar
        }
    });
});

// Register
app.post('/api/auth/register', async (req, res) => {
    try {
        const username = String(req.body.username || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = req.body.password;

        if (!username || !email || typeof password !== 'string' || password.length < 6) {
            return res.status(400).json({ message: 'Vui lòng nhập tên, email và mật khẩu từ 6 ký tự.' });
        }

        const user = await User.create({ username, email, password });
        const token = jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || '1d' });
        setAuthCookie(res, token);

        return res.status(201).json({ message: 'Đăng ký thành công', user: publicUser(user) });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'Username hoặc email đã tồn tại.' });
        if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
        console.error(error);
        return res.status(500).json({ message: 'Không thể tạo tài khoản lúc này.' });
    }
});

// Forgot password
app.post('/api/auth/forgot-password', async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const genericMessage = 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư.';
    if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) {
        return res.status(503).json({ message: 'Dịch vụ email chưa được cấu hình.' });
    }

    try {
        const user = await User.findOne({ email, isActive: true });
        if (user) {
            const token = crypto.randomBytes(32).toString('hex');
            user.passwordResetToken = crypto.createHash('sha256').update(token).digest('hex');
            user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
            await user.save();

            const transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST,
                port: Number(process.env.SMTP_PORT) || 587,
                secure: process.env.SMTP_SECURE === 'true',
                auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
            });
            const clientUrl = process.env.REACT_URL || 'http://localhost:3000';
            await transporter.sendMail({
                from: process.env.SMTP_FROM,
                to: user.email,
                subject: 'Đặt lại mật khẩu tài khoản GPLX',
                text: `Mở liên kết sau để đặt lại mật khẩu (có hiệu lực trong 30 phút): ${clientUrl}/auth/reset-password/${token}`,
            });
        }
        return res.json({ message: genericMessage });
    } catch (error) {
        console.error('Password reset email error:', error.message);
        if (email) await User.updateOne({ email }, { $set: { passwordResetToken: null, passwordResetExpires: null } }).catch(() => { });
        return res.status(503).json({ message: 'Không thể gửi email lúc này. Vui lòng thử lại sau.' });
    }
});

// Reset password
app.post('/api/auth/reset-password/:token', async (req, res) => {
    try {
        const tokenHash = crypto.createHash('sha256').update(req.params.token).digest('hex');
        const user = await User.findOne({ passwordResetToken: tokenHash, passwordResetExpires: { $gt: Date.now() } });
        const { password, confirmPassword } = req.body;

        if (!user) return res.status(400).json({ message: 'Liên kết không hợp lệ hoặc đã hết hạn.' });
        if (typeof password !== 'string' || password.length < 6 || password !== confirmPassword) {
            return res.status(400).json({ message: password !== confirmPassword ? 'Mật khẩu xác nhận không khớp.' : 'Mật khẩu cần có ít nhất 6 ký tự.' });
        }

        user.password = password;
        user.passwordResetToken = null;
        user.passwordResetExpires = null;
        await user.save();
        return res.json({ message: 'Đặt lại mật khẩu thành công.' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Không thể đặt lại mật khẩu lúc này.' });
    }
});


// ==========================================
// PIC 1 - PROFILE API
// ==========================================

// Get Profile
app.get('/api/profile', verifyToken, (req, res) => {
    return res.status(200).json({ user: publicUser(req.user) });
});

// Update profile
app.put('/api/profile', verifyToken, async (req, res) => {
    try {
        const username = String(req.body.username || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        if (!username || !email) return res.status(400).json({ message: 'Tên người dùng và email không được để trống.' });

        req.user.username = username;
        req.user.email = email;
        await req.user.save();
        return res.json({ message: 'Cập nhật hồ sơ thành công.', user: publicUser(req.user) });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'Username hoặc email đã được sử dụng.' });
        if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
        console.error(error);
        return res.status(500).json({ message: 'Không thể cập nhật hồ sơ lúc này.' });
    }
});

// Upload avatar
app.post('/api/profile/avatar', verifyToken, upload.single('avatar'), async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'Vui lòng chọn ảnh đại diện.' });
    try {
        req.user.avatar = `/uploads/${req.file.filename}`;
        await req.user.save();
        return res.json({ message: 'Cập nhật ảnh đại diện thành công.', user: publicUser(req.user) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Không thể lưu ảnh đại diện.' });
    }
});

// Change password
app.put('/api/profile/password', verifyToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (typeof newPassword !== 'string' || newPassword.length < 6) {
            return res.status(400).json({ message: 'Mật khẩu mới cần có ít nhất 6 ký tự.' });
        }
        const user = await User.findById(req.userId);
        if (!user || !(await bcrypt.compare(currentPassword || '', user.password))) {
            return res.status(400).json({ message: 'Mật khẩu hiện tại không chính xác.' });
        }
        user.password = newPassword;
        await user.save();
        return res.json({ message: 'Đổi mật khẩu thành công.' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Không thể đổi mật khẩu lúc này.' });
    }
});


// ==========================================
// PIC 1 - ADMIN USER MANAGEMENT API
// ==========================================

const adminOnly = [verifyToken, authorizeRole('admin')];

// List and search users
app.get('/api/admin/users', ...adminOnly, async (req, res) => {
    try {
        const query = String(req.query.q || req.query.search || '').trim();
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const filter = query ? {
            $or: [
                { username: { $regex: escapeRegex(query), $options: 'i' } },
                { email: { $regex: escapeRegex(query), $options: 'i' } },
            ]
        } : {};
        if (req.query.status === 'active') filter.isActive = true;
        if (req.query.status === 'locked') filter.isActive = false;

        const [users, total] = await Promise.all([
            User.find(filter).select('-password -passwordResetToken -passwordResetExpires').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            User.countDocuments(filter),
        ]);
        return res.json({ users: users.map(publicUser), page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Không thể tải danh sách người dùng.' });
    }
});

// Lock or unlock user
app.patch('/api/admin/users/:id/status', ...adminOnly, async (req, res) => {
    try {
        const { isActive } = req.body;
        const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';

        if (typeof isActive !== 'boolean') return res.status(400).json({ message: 'Trạng thái tài khoản không hợp lệ.' });
        if (String(req.params.id) === req.userId && !isActive) return res.status(400).json({ message: 'Bạn không thể tự khóa tài khoản của mình.' });
        if (!isActive && !reason) return res.status(400).json({ message: 'Vui lòng nhập lý do khóa tài khoản.' });
        if (reason.length > 500) return res.status(400).json({ message: 'Lý do khóa không được vượt quá 500 ký tự.' });

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isActive, lockReason: isActive ? '' : reason },
            { new: true, runValidators: true }
        ).select('-password -passwordResetToken -passwordResetExpires');
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        return res.json({ message: 'Cập nhật trạng thái thành công.', user: publicUser(user) });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Mã người dùng không hợp lệ.' });
        console.error(error);
        return res.status(500).json({ message: 'Không thể cập nhật trạng thái.' });
    }
});

// Update user role
app.patch('/api/admin/users/:id/role', ...adminOnly, async (req, res) => {
    try {
        const { role } = req.body;
        if (!['user', 'admin'].includes(role)) return res.status(400).json({ message: 'Vai trò không hợp lệ.' });
        if (String(req.params.id) === req.userId && role !== 'admin') return res.status(400).json({ message: 'Bạn không thể tự hạ quyền tài khoản của mình.' });
        const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true, runValidators: true }).select('-password -passwordResetToken -passwordResetExpires');
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        return res.json({ message: 'Cập nhật quyền thành công.', user: publicUser(user) });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Mã người dùng không hợp lệ.' });
        console.error(error);
        return res.status(500).json({ message: 'Không thể cập nhật quyền.' });
    }
});


// ==========================================
// PIC 1 - ADMIN DASHBOARD API
// ==========================================

app.get(
    '/api/admin/dashboard',
    verifyToken,
    authorizeRole('admin'),
    async (req, res) => {
        try {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - 13);
            startDate.setHours(0, 0, 0, 0);
            const [userCount, questionCount, examCount, passedCount, dailyRows, wrongRows] = await Promise.all([
                User.countDocuments(),
                Question.countDocuments(),
                Result.countDocuments(),
                Result.countDocuments({ isPassed: true }),
                Result.aggregate([
                    { $match: { createdAt: { $gte: startDate } } },
                    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
                    { $sort: { _id: 1 } },
                ]),
                Result.aggregate([
                    { $unwind: '$answers' },
                    { $match: { 'answers.isCorrect': false, 'answers.question': { $ne: null }, 'answers.selectedIndex': { $gte: 0 } } },
                    { $group: { _id: '$answers.question', wrongCount: { $sum: 1 } } },
                    { $sort: { wrongCount: -1 } },
                    { $limit: 5 },
                    { $lookup: { from: 'questions', localField: '_id', foreignField: '_id', as: 'question' } },
                    { $unwind: '$question' },
                    { $project: { content: '$question.content', wrongCount: 1 } },
                ]),
            ]);

            const dailyMap = new Map(dailyRows.map((item) => [item._id, item.count]));
            const dailyExams = Array.from({ length: 14 }, (_, index) => {
                const date = new Date(startDate);
                date.setDate(startDate.getDate() + index);
                const key = date.toISOString().slice(0, 10);
                return { date: key, label: date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }), count: dailyMap.get(key) || 0 };
            });

            return res.status(200).json({
                userCount,
                questionCount,
                examCount,
                passRate: examCount ? Math.round((passedCount / examCount) * 100) : 0,
                dailyExams,
                topWrongQuestions: wrongRows.map((item) => ({ id: item._id, content: item.content, wrongCount: item.wrongCount })),
            });

        } catch (error) {
            console.error(error);

            return res.status(500).json({
                message: 'Internal Server Error'
            });
        }
    }
);


// ==========================================
// PIC 1 - REDIRECT TO REACT
// ==========================================

const REACT_URL = 'http://localhost:3000';

app.get('/', (req, res) => {
    res.redirect(`${REACT_URL}/`);
});

app.get('/auth/login', (req, res) => {
    res.redirect(`${REACT_URL}/auth/login`);
});

app.get('/auth/register', (req, res) => {
    res.redirect(`${REACT_URL}/auth/register`);
});

app.get('/profile', (req, res) => {
    res.redirect(`${REACT_URL}/profile`);
});

app.get('/admin/dashboard', (req, res) => {
    res.redirect(`${REACT_URL}/admin/dashboard`);
});


// ==========================================
// PIC 1 - LEGACY EJS ROUTES
// ==========================================

// Tạm ngừng sử dụng trong quá trình migrate

// app.use('/', require('./routes/index'));
// app.use('/profile', require('./routes/profile'));
// app.use('/admin/users', require('./routes/user'));
// app.use('/admin', require('./routes/dashboard'));
// app.use('/auth', require('./routes/auth'));


// ==========================================
// PIC 2 - EJS ROUTES
// ==========================================

app.use('/admin/questions', require('./routes/question'));
app.use('/practice', require('./routes/practice'));


// ==========================================
// PIC 3 - EJS ROUTES
// ==========================================

app.use('/exams', require('./routes/exam'));
app.use('/admin/exams', require('./routes/adminExam'));
app.use('/admin/results', require('./routes/adminResult'));


// ==========================================
// ERROR HANDLING
// ==========================================

// API 404
app.use('/api', (req, res) => {
    return res.status(404).json({
        message: 'API endpoint not found'
    });
});

// EJS 404
app.use((req, res) => {
    return res.status(404).render('error', {
        title: '404',
        message: 'Không tìm thấy trang'
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    if (req.originalUrl.startsWith('/api/')) {
        const status = err.name === 'MulterError' ? 400 : 500;
        return res.status(status).json({ message: status === 400 ? err.message : 'Internal Server Error' });
    }

    return res.status(500).render('error', {
        title: 'Lỗi',
        message: 'Internal Server Error'
    });
});


// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`Server: http://localhost:${PORT}`);
});
