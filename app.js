require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const methodOverride = require('method-override');
const connectDB = require('./config/db');
const { loadUser } = require('./middlewares/auth');

const app = express();
connectDB();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(loadUser);

// Routes
app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));            // Người 1
app.use('/admin/questions', require('./routes/question')); // Người 2
app.use('/practice', require('./routes/practice'));    // Người 2
// TODO: app.use('/exams', ...)      Người 3

// 404
app.use((req, res) => res.status(404).render('error', { title: '404', message: 'Không tìm thấy trang' }));
// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Lỗi', message: err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server: http://localhost:${PORT}`));
