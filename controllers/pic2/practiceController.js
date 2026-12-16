const mongoose = require('mongoose');
const Question = require('../../models/Question');
const Category = require('../../models/Category');
const Progress = require('../../models/Progress');

const ANSWERED = { isCorrect: { $exists: true } };

// Trang ôn luyện: danh sách chủ đề và tiến độ (chỉ tính câu đã trả lời)
exports.index = async (req, res, next) => {
  try {
    const user = req.user._id;
    const [categories, total, done, correct, bookmarkCount] = await Promise.all([
      Category.find().sort({ name: 1 }),
      Question.countDocuments(),
      Progress.countDocuments({ user, ...ANSWERED }),
      Progress.countDocuments({ user, isCorrect: true }),
      Progress.countDocuments({ user, isBookmarked: true }),
    ]);
    res.render('pic2/practice/index', { title: 'Ôn luyện', categories, total, done, correct, bookmarkCount });
  } catch (err) { next(err); }
};

// Hiển thị câu hỏi theo chủ đề, câu điểm liệt hoặc câu đã đánh dấu
exports.list = async (req, res, next) => {
  try {
    const user = req.user._id;
    const bookmarks = await Progress.find({ user, isBookmarked: true }).select('question');
    const bookmarkedIds = bookmarks.map((b) => String(b.question));

    const filter = {};
    let heading = 'Tất cả câu hỏi';

    if (req.query.bookmarked === '1') {
      filter._id = { $in: bookmarkedIds };
      heading = 'Câu đã đánh dấu';
    } else if (req.query.critical === '1') {
      filter.isCritical = true;
      heading = 'Câu điểm liệt';
    } else if (req.query.category) {
      if (!mongoose.isValidObjectId(req.query.category)) return res.redirect('/practice');
      const category = await Category.findById(req.query.category);
      if (!category) return res.redirect('/practice');
      filter.category = category._id;
      heading = category.name;
    }

    const questions = await Question.find(filter).select('content image answers isCritical').sort({ createdAt: 1 });
    res.render('pic2/practice/list', {
      title: 'Ôn luyện', heading, questions,
      bookmarkedIds, isBookmarkPage: req.query.bookmarked === '1',
    });
  } catch (err) { next(err); }
};

// Chấm 1 câu và lưu tiến độ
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
    await Progress.updateOne(
      { user: req.user._id, question: question._id },
      { $set: { isCorrect } },
      { upsert: true }
    );
    res.json({ isCorrect, correctIndex: question.correctIndex, explanation: question.explanation });
  } catch (err) { next(err); }
};

// Bật/tắt đánh dấu câu khó
exports.toggleBookmark = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã câu hỏi không hợp lệ' });
    }
    if (!(await Question.exists({ _id: req.params.id }))) {
      return res.status(404).json({ message: 'Không tìm thấy câu hỏi' });
    }

    const key = { user: req.user._id, question: req.params.id };
    const current = await Progress.findOne(key).select('isBookmarked');
    const isBookmarked = !(current && current.isBookmarked);

    await Progress.updateOne(key, { $set: { isBookmarked } }, { upsert: true, setDefaultsOnInsert: false });
    res.json({ isBookmarked });
  } catch (err) { next(err); }
};
