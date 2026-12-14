const Question = require('../models/Question');
const Category = require('../models/Category');
const Progress = require('../models/Progress');

exports.index = async (req, res) => {
  const categories = await Category.find();
  const total = await Question.countDocuments();
  const done = await Progress.countDocuments({ user: req.user._id });
  const correct = await Progress.countDocuments({ user: req.user._id, isCorrect: true });
  res.render('practice/index', { title: 'Ôn luyện', categories, total, done, correct });
};

// /practice/list?category=...&critical=1
exports.list = async (req, res) => {
  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.critical === '1') filter.isCritical = true;
  const questions = await Question.find(filter).populate('category');
  res.render('practice/list', { title: 'Ôn luyện', questions });
};

// API: kiểm tra đáp án, trả đúng/sai + giải thích, lưu tiến độ
exports.check = async (req, res) => {
  const q = await Question.findById(req.params.id);
  if (!q) return res.status(404).json({ error: 'Không tìm thấy câu hỏi' });
  const isCorrect = Number(req.body.selectedIndex) === q.correctIndex;
  await Progress.findOneAndUpdate(
    { user: req.user._id, question: q._id },
    { isCorrect },
    { upsert: true }
  );
  res.json({ isCorrect, correctIndex: q.correctIndex, explanation: q.explanation });
};
