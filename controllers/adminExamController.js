const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Category = require('../models/Category');
const Result = require('../models/Result');

function normalizeSelectedIds(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return [...new Set(arr.filter((id) => mongoose.isValidObjectId(id)).map(String))];
}

function validateExamPayload(body) {
  const errors = [];
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const duration = Number(body.duration);
  const passScore = Number(body.passScore);
  const selectedIds = normalizeSelectedIds(body.questions);
  const isActive = Boolean(body.isActive);

  if (!title) {
    errors.push('Vui lòng nhập tên đề thi.');
  }
  if (!Number.isInteger(duration) || duration < 1) {
    errors.push('Thời gian làm bài phải là số nguyên lớn hơn hoặc bằng 1 phút.');
  }
  if (selectedIds.length === 0) {
    errors.push('Vui lòng chọn ít nhất 1 câu hỏi từ ngân hàng.');
  }
  if (!Number.isInteger(passScore) || passScore < 1) {
    errors.push('Điểm đạt phải là số nguyên lớn hơn hoặc bằng 1.');
  } else if (selectedIds.length > 0 && passScore > selectedIds.length) {
    errors.push(`Điểm đạt (${passScore}) không được vượt quá số câu đã chọn (${selectedIds.length}).`);
  }

  return {
    errors,
    data: {
      title,
      questions: selectedIds,
      duration,
      passScore,
      isActive,
    },
  };
}

// Danh sách đề thi cố định
exports.list = async (req, res, next) => {
  try {
    const { q = '', status = '' } = req.query;
    const filter = { type: 'fixed' };
    if (q.trim()) filter.title = { $regex: q.trim(), $options: 'i' };
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const exams = await Exam.find(filter).sort({ createdAt: -1 }).lean();
    const attemptCounts = exams.length
      ? await Result.aggregate([
          { $match: { exam: { $in: exams.map((e) => e._id) } } },
          { $group: { _id: '$exam', count: { $sum: 1 } } },
        ])
      : [];

    const countMap = Object.fromEntries(attemptCounts.map((c) => [String(c._id), c.count]));

    return res.json({
      exams: exams.map((exam) => ({
        ...exam,
        questionCount: Array.isArray(exam.questions) ? exam.questions.length : 0,
        attemptCount: countMap[String(exam._id)] || 0,
      })),
    });
  } catch (err) {
    return next(err);
  }
};

// Ngân hàng câu hỏi + chủ đề cho form tạo/sửa đề cố định
exports.getBank = async (req, res, next) => {
  try {
    const [questions, categories] = await Promise.all([
      Question.find().populate('category', 'name').sort({ category: 1, createdAt: -1 }).lean(),
      Category.find().sort({ name: 1 }).lean(),
    ]);

    return res.json({ questions, categories });
  } catch (err) {
    return next(err);
  }
};

// Chi tiết đề cố định + ngân hàng câu hỏi để sửa
exports.getOne = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã đề thi không hợp lệ.' });
    }

    const [exam, questions, categories] = await Promise.all([
      Exam.findOne({ _id: req.params.id, type: 'fixed' }).lean(),
      Question.find().populate('category', 'name').sort({ category: 1, createdAt: -1 }).lean(),
      Category.find().sort({ name: 1 }).lean(),
    ]);

    if (!exam) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi cố định.' });
    }

    return res.json({
      exam: {
        ...exam,
        questions: (exam.questions || []).map(String),
      },
      questions,
      categories,
    });
  } catch (err) {
    return next(err);
  }
};

// Tạo đề thi cố định mới
exports.postCreate = async (req, res, next) => {
  try {
    const { errors, data } = validateExamPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const existingQuestions = await Question.countDocuments({ _id: { $in: data.questions } });
    if (existingQuestions !== data.questions.length) {
      return res.status(400).json({
        message: 'Một số câu hỏi được chọn không tồn tại trong ngân hàng.',
        errors: ['Một số câu hỏi được chọn không tồn tại trong ngân hàng.'],
      });
    }

    const exam = await Exam.create({
      ...data,
      type: 'fixed',
    });

    return res.status(201).json({
      message: 'Đã tạo đề thi cố định mới.',
      exam,
    });
  } catch (err) {
    return next(err);
  }
};

// Cập nhật đề cố định
exports.putEdit = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã đề thi không hợp lệ.' });
    }

    const { errors, data } = validateExamPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const existingQuestions = await Question.countDocuments({ _id: { $in: data.questions } });
    if (existingQuestions !== data.questions.length) {
      return res.status(400).json({
        message: 'Một số câu hỏi được chọn không tồn tại trong ngân hàng.',
        errors: ['Một số câu hỏi được chọn không tồn tại trong ngân hàng.'],
      });
    }

    const exam = await Exam.findOneAndUpdate(
      { _id: req.params.id, type: 'fixed' },
      data,
      { new: true, runValidators: true }
    );

    if (!exam) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi cố định.' });
    }

    return res.json({
      message: 'Đã cập nhật đề thi.',
      exam,
    });
  } catch (err) {
    return next(err);
  }
};

// Bật / tắt đề thi nhanh
exports.toggle = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã đề thi không hợp lệ.' });
    }

    const exam = await Exam.findOne({ _id: req.params.id, type: 'fixed' });
    if (!exam) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi cố định.' });
    }

    exam.isActive = !exam.isActive;
    await exam.save();

    return res.json({
      message: exam.isActive ? 'Đã bật đề thi.' : 'Đã tắt đề thi.',
      exam,
    });
  } catch (err) {
    return next(err);
  }
};

// Xóa đề thi cố định
exports.remove = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã đề thi không hợp lệ.' });
    }

    const exam = await Exam.findOneAndDelete({ _id: req.params.id, type: 'fixed' });
    if (!exam) {
      return res.status(404).json({ message: 'Không tìm thấy đề thi cố định.' });
    }

    return res.json({ message: 'Đã xóa đề thi.' });
  } catch (err) {
    return next(err);
  }
};
