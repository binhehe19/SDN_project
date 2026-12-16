const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Category = require('../models/Category');
const Result = require('../models/Result');

function normalizeSelectedIds(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return [...new Set(arr.filter((id) => mongoose.isValidObjectId(id)))];
}

// Danh sách đề thi cố định
exports.list = async (req, res, next) => {
  try {
    const { q = '', status = '' } = req.query;
    const filter = { type: 'fixed' };
    if (q.trim()) filter.title = { $regex: q.trim(), $options: 'i' };
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const exams = await Exam.find(filter).sort({ createdAt: -1 });
    const attemptCounts = await Result.aggregate([
      { $match: { exam: { $in: exams.map((e) => e._id) } } },
      { $group: { _id: '$exam', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(attemptCounts.map((c) => [String(c._id), c.count]));

    res.render('admin/exams/index', {
      title: 'Quản lý đề thi cố định',
      exams,
      countMap,
      query: req.query,
    });
  } catch (err) {
    next(err);
  }
};

// Form tạo đề cố định (chọn câu từ ngân hàng)
exports.getCreate = async (req, res, next) => {
  try {
    const [questions, categories] = await Promise.all([
      Question.find().populate('category').sort({ category: 1, createdAt: -1 }),
      Category.find().sort({ name: 1 }),
    ]);

    res.render('admin/exams/form', {
      title: 'Tạo đề thi cố định',
      exam: null,
      questions,
      categories,
      selectedSet: new Set(),
      error: null,
    });
  } catch (err) {
    next(err);
  }
};

// Tạo đề thi cố định mới
exports.postCreate = async (req, res, next) => {
  try {
    const selectedIds = normalizeSelectedIds(req.body.questions);
    const title = (req.body.title || '').trim();
    const duration = Math.max(1, parseInt(req.body.duration, 10) || 19);
    const passScore = Math.max(1, parseInt(req.body.passScore, 10) || 21);
    const isActive = req.body.isActive === 'on';

    if (!title || selectedIds.length === 0) {
      const [questions, categories] = await Promise.all([
        Question.find().populate('category').sort({ category: 1, createdAt: -1 }),
        Category.find().sort({ name: 1 }),
      ]);
      return res.render('admin/exams/form', {
        title: 'Tạo đề thi cố định',
        exam: { title, duration, passScore, isActive },
        questions,
        categories,
        selectedSet: new Set(selectedIds),
        error: !title ? 'Vui lòng nhập tên đề thi' : 'Vui lòng chọn ít nhất 1 câu hỏi từ ngân hàng',
      });
    }

    await Exam.create({
      title,
      questions: selectedIds,
      duration,
      passScore: Math.min(passScore, selectedIds.length),
      type: 'fixed',
      isActive,
    });

    res.redirect('/admin/exams?message=' + encodeURIComponent('Đã tạo đề thi cố định mới'));
  } catch (err) {
    next(err);
  }
};

// Form sửa đề cố định
exports.getEdit = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.redirect('/admin/exams');
    }
    const [exam, questions, categories] = await Promise.all([
      Exam.findOne({ _id: req.params.id, type: 'fixed' }),
      Question.find().populate('category').sort({ category: 1, createdAt: -1 }),
      Category.find().sort({ name: 1 }),
    ]);

    if (!exam) return res.redirect('/admin/exams');

    res.render('admin/exams/form', {
      title: 'Sửa đề thi cố định',
      exam,
      questions,
      categories,
      selectedSet: new Set(exam.questions.map(String)),
      error: null,
    });
  } catch (err) {
    next(err);
  }
};

// Cập nhật đề cố định
exports.putEdit = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.redirect('/admin/exams');
    }
    const selectedIds = normalizeSelectedIds(req.body.questions);
    const title = (req.body.title || '').trim();
    const duration = Math.max(1, parseInt(req.body.duration, 10) || 19);
    const passScore = Math.max(1, parseInt(req.body.passScore, 10) || 21);
    const isActive = req.body.isActive === 'on';

    if (!title || selectedIds.length === 0) {
      const [questions, categories] = await Promise.all([
        Question.find().populate('category').sort({ category: 1, createdAt: -1 }),
        Category.find().sort({ name: 1 }),
      ]);
      return res.render('admin/exams/form', {
        title: 'Sửa đề thi cố định',
        exam: { _id: req.params.id, title, duration, passScore, isActive },
        questions,
        categories,
        selectedSet: new Set(selectedIds),
        error: !title ? 'Vui lòng nhập tên đề thi' : 'Vui lòng chọn ít nhất 1 câu hỏi từ ngân hàng',
      });
    }

    await Exam.findOneAndUpdate(
      { _id: req.params.id, type: 'fixed' },
      {
        title,
        questions: selectedIds,
        duration,
        passScore: Math.min(passScore, selectedIds.length),
        isActive,
      },
      { runValidators: true }
    );

    res.redirect('/admin/exams?message=' + encodeURIComponent('Đã cập nhật đề thi'));
  } catch (err) {
    next(err);
  }
};

// Bật / tắt đề thi nhanh
exports.toggle = async (req, res, next) => {
  try {
    if (mongoose.isValidObjectId(req.params.id)) {
      const exam = await Exam.findOne({ _id: req.params.id, type: 'fixed' });
      if (exam) {
        exam.isActive = !exam.isActive;
        await exam.save();
      }
    }
    res.redirect('/admin/exams');
  } catch (err) {
    next(err);
  }
};

// Xóa đề thi cố định
exports.remove = async (req, res, next) => {
  try {
    if (mongoose.isValidObjectId(req.params.id)) {
      await Exam.findOneAndDelete({ _id: req.params.id, type: 'fixed' });
    }
    res.redirect('/admin/exams?message=' + encodeURIComponent('Đã xóa đề thi'));
  } catch (err) {
    next(err);
  }
};
