const mongoose = require('mongoose');
const Result = require('../models/Result');
const User = require('../models/User');
const Exam = require('../models/Exam');

// Admin xem kết quả thi của tất cả user, lọc theo user, đề hoặc ngày
exports.list = async (req, res, next) => {
  try {
    const { user = '', exam = '', date = '', status = '' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 15;

    const filter = {};
    if (user && mongoose.isValidObjectId(user)) {
      filter.user = user;
    }
    if (exam === 'random') {
      filter.exam = null;
    } else if (exam && mongoose.isValidObjectId(exam)) {
      filter.exam = exam;
    }
    if (status === 'passed') filter.isPassed = true;
    if (status === 'failed') filter.isPassed = false;

    if (date) {
      const start = new Date(`${date}T00:00:00`);
      if (!Number.isNaN(start.getTime())) {
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        filter.createdAt = { $gte: start, $lt: end };
      }
    }

    const [results, total, users, exams] = await Promise.all([
      Result.find(filter)
        .populate('user', 'username email')
        .populate('exam', 'title type')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Result.countDocuments(filter),
      User.find().select('username email').sort({ username: 1 }),
      Exam.find({ type: 'fixed' }).select('title').sort({ title: 1 }),
    ]);

    res.render('admin/results/index', {
      title: 'Kết quả thi của người dùng',
      results,
      total,
      users,
      exams,
      query: req.query,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};
