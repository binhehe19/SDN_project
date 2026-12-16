// PIC 2 - User ôn luyện câu hỏi
const mongoose = require('mongoose');
const Question = require('../../models/Question');
const Category = require('../../models/Category');
const Progress = require('../../models/Progress');

// GET /practice  - chọn chủ đề + thanh tiến độ
exports.index = async (req, res, next) => {
  try {
    const [categories, total, done, correct] = await Promise.all([
      Category.find().sort({ name: 1 }),
      Question.countDocuments(),
      Progress.countDocuments({ user: req.user._id }),
      Progress.countDocuments({ user: req.user._id, isCorrect: true }),
    ]);
    res.render('pic2/practice/index', { title: 'Ôn luyện', categories, total, done, correct });
  } catch (err) { next(err); }
};

// GET /practice/list?category=...  hoặc  ?critical=1
exports.list = async (req, res, next) => {
  try {
    const filter = {};
    let heading = 'Tất cả câu hỏi';

    if (req.query.critical === '1') {
      filter.isCritical = true;
      heading = 'Câu điểm liệt';
    } else if (req.query.category) {
      if (!mongoose.isValidObjectId(req.query.category)) return res.redirect('/practice');
      const category = await Category.findById(req.query.category);
      if (!category) return res.redirect('/practice');
      filter.category = category._id;
      heading = category.name;
    }

    // không gửi correctIndex/explanation xuống trình duyệt để tránh lộ đáp án
    const questions = await Question.find(filter).select('content image answers isCritical').sort({ createdAt: 1 });
    res.render('pic2/practice/list', { title: 'Ôn luyện', heading, questions });
  } catch (err) { next(err); }
};

// POST /practice/check/:id  (JSON)  - chấm 1 câu, lưu tiến độ
exports.check = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã câu hỏi không hợp lệ' });
    }
    const question = await Question.findById(req.params.id);
    if (!question) return res.status(404).json({ message: 'Không tìm thấy câu hỏi' });

    const selectedIndex = Number(req.body.selectedIndex);
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= question.answers.length) {
      return res.status(400).json({ message: 'Đáp án đã chọn không hợp lệ' });
    }

    const isCorrect = selectedIndex === question.correctIndex;
    await Progress.findOneAndUpdate(
      { user: req.user._id, question: question._id },
      { isCorrect },
      { upsert: true }
    );
    res.json({ isCorrect, correctIndex: question.correctIndex, explanation: question.explanation });
  } catch (err) { next(err); }
};
