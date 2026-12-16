require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const methodOverride = require('method-override');
const connectDB = require('./config/db');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('./models/User');

const {
    loadUser,
    setAuthCookie,
    clearAuthCookie,
    verifyToken,
    authorizeRole
} = require('./middlewares/auth');

const app = express();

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

// Global Authentication Middleware
app.use(loadUser);

// Flash Message
app.use((req, res, next) => {
    res.locals.flash = req.query.message || null;
    next();
});


// ==========================================
// PIC 1 - AUTHENTICATION API
// ==========================================

// API Login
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
            email: email.trim()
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
                message: 'Account is disabled'
            });
        }

        const token = jwt.sign(
            { id: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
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


// API Logout
app.post('/api/auth/logout', (req, res) => {
    clearAuthCookie(res);

    return res.status(200).json({
        message: 'Logout successful'
    });
});


// API Get Current User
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


// ==========================================
// PIC 1 - PROFILE API
// ==========================================

app.get('/api/profile', verifyToken, (req, res) => {
    return res.status(200).json({
        user: req.user
    });
});


// ==========================================
// PIC 1 - ADMIN API
// ==========================================

app.get(
    '/api/admin/dashboard',
    verifyToken,
    authorizeRole('admin'),
    async (req, res) => {
        try {
            // TODO: Xử lý dữ liệu Dashboard

            return res.status(200).json({
                message: 'Welcome to Admin Dashboard'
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
// EXISTING EJS ROUTES
// ==========================================

// PIC 1
app.use('/', require('./routes/index'));
app.use('/profile', require('./routes/profile'));
app.use('/admin/users', require('./routes/user'));
app.use('/admin', require('./routes/dashboard'));
app.use('/auth', require('./routes/auth'));

// PIC 2
app.use('/admin/questions', require('./routes/question'));
app.use('/practice', require('./routes/practice'));

// PIC 3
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
        return res.status(500).json({
            message: 'Internal Server Error'
        });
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