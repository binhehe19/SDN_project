const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Category = require('../models/Category');
const Result = require('../models/Result');
const { attachExamMeta } = require('../utils/examHelper');

// Tỉ lệ 25 câu theo 5 chủ đề GPLX chuẩn
const CATEGORY_QUOTAS = new Map([
  ['khái niệm và quy tắc', 8],
  ['văn hóa giao thông', 2],
  ['kỹ thuật lái xe', 2],
  ['biển báo đường bộ', 7],
  ['sa hình', 6],
]);

// Cache attemptId đã nộp trong 3 giờ để chống double-submit
const submittedAttempts = new Map();
const ATTEMPT_TTL_MS = 3 * 60 * 60 * 1000;

function rememberAttempt(attemptId, resultId) {
  const now = Date.now();
  if (submittedAttempts.size > 500) {
    for (const [key, value] of submittedAttempts.entries()) {
      if (now - value.createdAt > ATTEMPT_TTL_MS) {
        submittedAttempts.delete(key);
      }
    }
  }
  submittedAttempts.set(attemptId, { resultId: String(resultId), createdAt: now });
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sanitizeQuestionsForExam(questions) {
  return questions.filter(Boolean).map((q) => ({
    _id: q._id,
    content: q.content,
    image: q.image || '',
    answers: Array.isArray(q.answers) ? q.answers : [],
    category: q.category ? { _id: q.category._id, name: q.category.name } : null,
    isCritical: Boolean(q.isCritical),
  }));
}

// Tạo đề ngẫu nhiên 25 câu đúng tỉ lệ chủ đề và bắt buộc có câu điểm liệt bằng $sample
async function buildRandomQuestions(targetTotal = 25) {
  const categories = await Category.find().lean();
  const quotaByCatId = new Map();

  for (const cat of categories) {
    const key = cat.name.trim().toLowerCase();
    quotaByCatId.set(String(cat._id), CATEGORY_QUOTAS.get(key) || 0);
  }

  const pickedDocs = [];
  const pickedIds = [];

  // 1. Bắt buộc lấy ít nhất 1 câu điểm liệt trước bằng $sample
  const criticalSample = await Question.aggregate([
    { $match: { isCritical: true } },
    { $sample: { size: 1 } },
  ]);

  if (criticalSample.length > 0) {
    const q = criticalSample[0];
    pickedDocs.push(q);
    pickedIds.push(q._id);
    const catKey = String(q.category);
    if (quotaByCatId.has(catKey) && quotaByCatId.get(catKey) > 0) {
      quotaByCatId.set(catKey, quotaByCatId.get(catKey) - 1);
    }
  }

  // 2. Lấy ngẫu nhiên theo đúng tỉ lệ từng chủ đề bằng $sample
  for (const cat of categories) {
    const need = quotaByCatId.get(String(cat._id)) || 0;
    if (need <= 0 || pickedDocs.length >= targetTotal) continue;
    const size = Math.min(need, targetTotal - pickedDocs.length);
    const sampled = await Question.aggregate([
      { $match: { category: cat._id, _id: { $nin: pickedIds } } },
      { $sample: { size } },
    ]);
    for (const doc of sampled) {
      pickedDocs.push(doc);
      pickedIds.push(doc._id);
    }
  }

  // 3. Nếu chủ đề nào thiếu câu hỏi trong DB, bù thêm bằng $sample từ ngân hàng còn lại
  if (pickedDocs.length < targetTotal) {
    const missing = targetTotal - pickedDocs.length;
    const fallback = await Question.aggregate([
      { $match: { _id: { $nin: pickedIds } } },
      { $sample: { size: missing } },
    ]);
    pickedDocs.push(...fallback);
  }

  shuffle(pickedDocs);
  return Question.populate(pickedDocs, { path: 'category', select: 'name' });
}

function signExamToken({ userId, examId, questionIds, duration, passScore }) {
  return jwt.sign(
    {
      attemptId: crypto.randomUUID(),
      userId: String(userId),
      examId: examId ? String(examId) : null,
      questionIds: questionIds.map(String),
      startedAt: Date.now(),
      duration,
      passScore,
    },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}

// Trang chính Thi thử: đề ngẫu nhiên + danh sách đề cố định đang bật + thống kê user
exports.index = async (req, res, next) => {
  try {
    const [fixedExams, totalQuestions, totalCritical, historyCount, passedCount, wrongAgg] = await Promise.all([
      Exam.find({ type: 'fixed', isActive: true }).sort({ createdAt: -1 }).lean(),
      Question.countDocuments(),
      Question.countDocuments({ isCritical: true }),
      Result.countDocuments({ user: req.user._id }),
      Result.countDocuments({ user: req.user._id, isPassed: true }),
      Result.aggregate([
        { $match: { user: req.user._id } },
        { $unwind: '$answers' },
        { $match: { 'answers.isCorrect': false } },
        { $group: { _id: '$answers.question' } },
        { $count: 'total' },
      ]),
    ]);

    return res.json({
      fixedExams: fixedExams.map((exam) => ({
        _id: exam._id,
        title: exam.title,
        questionCount: Array.isArray(exam.questions) ? exam.questions.length : 0,
        duration: exam.duration || 19,
        passScore: Math.min(exam.passScore || 21, Array.isArray(exam.questions) ? exam.questions.length : 0),
      })),
      stats: {
        totalQuestions,
        totalCritical,
        historyCount,
        passedCount,
        wrongQuestionCount: wrongAgg[0] ? wrongAgg[0].total : 0,
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Bắt đầu thi đề ngẫu nhiên 25 câu / 19 phút
exports.takeRandom = async (req, res, next) => {
  try {
    const questions = await buildRandomQuestions(25);
    if (!questions.length) {
      return res.status(400).json({ message: 'Ngân hàng câu hỏi hiện đang trống.' });
    }

    const safeQuestions = sanitizeQuestionsForExam(questions);
    const duration = 19;
    const passScore = Math.min(21, safeQuestions.length);
    const examToken = signExamToken({
      userId: req.user._id,
      examId: null,
      questionIds: safeQuestions.map((q) => q._id),
      duration,
      passScore,
    });

    return res.json({
      examId: null,
      examType: 'random',
      examTitle: 'Đề thi ngẫu nhiên',
      examSubtitle: `${safeQuestions.length} câu hỏi chuẩn tỉ lệ chủ đề • Có câu điểm liệt`,
      questions: safeQuestions,
      duration,
      passScore,
      examToken,
    });
  } catch (err) {
    return next(err);
  }
};

// Bắt đầu thi đề cố định
exports.takeFixed = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã đề thi không hợp lệ.' });
    }

    const exam = await Exam.findOne({ _id: req.params.id, type: 'fixed', isActive: true })
      .populate({ path: 'questions', populate: { path: 'category', select: 'name' } })
      .lean();

    if (!exam) {
      return res.status(404).json({ message: 'Đề thi không tồn tại hoặc đang tạm khóa.' });
    }

    const safeQuestions = sanitizeQuestionsForExam(exam.questions || []);
    if (!safeQuestions.length) {
      return res.status(400).json({ message: 'Đề thi hiện không còn câu hỏi hợp lệ.' });
    }

    const duration = exam.duration || 19;
    const passScore = Math.min(exam.passScore || 21, safeQuestions.length);
    const examToken = signExamToken({
      userId: req.user._id,
      examId: exam._id,
      questionIds: safeQuestions.map((q) => q._id),
      duration,
      passScore,
    });

    return res.json({
      examId: exam._id,
      examType: 'fixed',
      examTitle: exam.title,
      examSubtitle: `Đề thi cố định • ${safeQuestions.length} câu • Đạt từ ${passScore}/${safeQuestions.length}`,
      questions: safeQuestions,
      duration,
      passScore,
      examToken,
    });
  } catch (err) {
    return next(err);
  }
};

// Nộp bài thi & chấm điểm (áp dụng luật điểm liệt)
exports.submit = async (req, res, next) => {
  try {
    let payload;
    try {
      payload = jwt.verify(req.body.examToken, process.env.JWT_SECRET);
    } catch (e) {
      return res.status(400).json({ message: 'Phiên làm bài không hợp lệ hoặc đã hết hạn.' });
    }

    if (payload.userId && String(payload.userId) !== String(req.userId)) {
      return res.status(403).json({ message: 'Phiên làm bài không thuộc tài khoản hiện tại.' });
    }

    if (payload.attemptId && submittedAttempts.has(payload.attemptId)) {
      const existing = submittedAttempts.get(payload.attemptId);
      return res.status(200).json({
        message: 'Bài thi này đã được nộp trước đó.',
        resultId: existing.resultId,
        duplicate: true,
      });
    }

    const questionIds = Array.isArray(payload.questionIds) ? payload.questionIds : [];
    if (!questionIds.length) {
      return res.status(400).json({ message: 'Không có dữ liệu câu hỏi để chấm.' });
    }

    const docs = await Question.find({ _id: { $in: questionIds } }).lean();
    const questionMap = new Map(docs.map((q) => [String(q._id), q]));
    const submitted = req.body.answers && typeof req.body.answers === 'object' ? req.body.answers : {};

    let score = 0;
    let failedByCritical = false;
    const gradedAnswers = [];

    for (const qId of questionIds) {
      const q = questionMap.get(String(qId));
      if (!q) continue;

      const raw = submitted[String(qId)];
      const parsed = raw !== undefined && raw !== null && raw !== '' ? Number(raw) : -1;
      const selectedIndex = Number.isInteger(parsed) && parsed >= 0 && parsed < q.answers.length ? parsed : -1;
      const isCorrect = selectedIndex === q.correctIndex;

      if (isCorrect) score++;
      if (q.isCritical && !isCorrect) failedByCritical = true;

      gradedAnswers.push({
        question: q._id,
        selectedIndex,
        isCorrect,
      });
    }

    const total = gradedAnswers.length;
    if (!total) {
      return res.status(400).json({ message: 'Không tìm thấy câu hỏi hợp lệ để chấm điểm.' });
    }

    const passScore = Math.min(payload.passScore || 21, total);
    const isPassed = score >= passScore && !failedByCritical;

    const maxSeconds = (payload.duration || 19) * 60;
    const elapsedSeconds = Math.round((Date.now() - payload.startedAt) / 1000);
    const timeSpent = Math.max(1, Math.min(maxSeconds, elapsedSeconds));

    const result = await Result.create({
      user: req.user._id,
      exam: payload.examId || undefined,
      answers: gradedAnswers,
      score,
      total,
      isPassed,
      failedByCritical,
      timeSpent,
    });

    if (payload.attemptId) {
      rememberAttempt(payload.attemptId, result._id);
    }

    return res.status(201).json({
      message: 'Nộp bài thành công.',
      resultId: result._id,
    });
  } catch (err) {
    return next(err);
  }
};

// Xem chi tiết kết quả thi (chủ bài thi hoặc admin)
exports.resultDetail = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy kết quả thi.' });
    }

    const rawResult = await Result.findById(req.params.id)
      .populate('user', 'username email')
      .populate({ path: 'answers.question', populate: { path: 'category', select: 'name' } })
      .lean();

    if (!rawResult) {
      return res.status(404).json({ message: 'Không tìm thấy kết quả thi.' });
    }

    const ownerId = rawResult.user ? String(rawResult.user._id) : null;
    const isOwner = ownerId === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Bạn không có quyền xem kết quả này.' });
    }

    const [result] = await attachExamMeta([rawResult]);
    const answers = result.answers || [];
    const wrongCount = answers.filter((a) => !a.isCorrect).length;
    const skippedCount = answers.filter((a) => a.selectedIndex === -1).length;
    const wrongAnsweredCount = wrongCount - skippedCount;

    return res.json({
      result,
      correctCount: result.score,
      wrongCount,
      wrongAnsweredCount,
      skippedCount,
      isAdminView: !isOwner && req.user.role === 'admin',
    });
  } catch (err) {
    return next(err);
  }
};

// Lịch sử thi cá nhân
exports.history = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 10;
    const status = req.query.status || '';

    const baseFilter = { user: req.user._id };
    const filter = { ...baseFilter };
    if (status === 'passed') filter.isPassed = true;
    if (status === 'failed') filter.isPassed = false;

    const [rawResults, total, totalAll, passedTotal] = await Promise.all([
      Result.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Result.countDocuments(filter),
      Result.countDocuments(baseFilter),
      Result.countDocuments({ ...baseFilter, isPassed: true }),
    ]);

    const results = await attachExamMeta(rawResults);

    return res.json({
      results,
      total,
      totalAll,
      passedTotal,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    return next(err);
  }
};

// Ôn lại câu sai tổng hợp từ tất cả các lần thi
exports.wrongQuestions = async (req, res, next) => {
  try {
    const selectedCategory = req.query.category || '';
    const categories = await Category.find().sort({ name: 1 }).lean();

    const pipeline = [
      { $match: { user: req.user._id } },
      { $unwind: '$answers' },
      { $match: { 'answers.isCorrect': false } },
      {
        $group: {
          _id: '$answers.question',
          wrongCount: { $sum: 1 },
          lastWrongAt: { $max: '$createdAt' },
        },
      },
      { $lookup: { from: 'questions', localField: '_id', foreignField: '_id', as: 'question' } },
      { $unwind: '$question' },
      { $lookup: { from: 'categories', localField: 'question.category', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    ];

    if (selectedCategory && mongoose.isValidObjectId(selectedCategory)) {
      pipeline.push({
        $match: { 'question.category': new mongoose.Types.ObjectId(selectedCategory) },
      });
    }

    pipeline.push({ $sort: { wrongCount: -1, lastWrongAt: -1 } });

    const items = await Result.aggregate(pipeline);

    return res.json({
      items,
      categories,
      selectedCategory,
    });
  } catch (err) {
    return next(err);
  }
};

