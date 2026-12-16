const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Category = require('../models/Category');
const Result = require('../models/Result');

// Tỉ lệ 25 câu theo 5 chủ đề GPLX chuẩn
const CATEGORY_QUOTAS = new Map([
  ['khái niệm và quy tắc', 8],
  ['văn hóa giao thông', 2],
  ['kỹ thuật lái xe', 2],
  ['biển báo đường bộ', 7],
  ['sa hình', 6],
]);

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Tạo đề ngẫu nhiên 25 câu đúng tỉ lệ chủ đề và bắt buộc có câu điểm liệt bằng $sample
async function buildRandomQuestions(targetTotal = 25) {
  const categories = await Category.find();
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
  return Question.populate(pickedDocs, { path: 'category' });
}

function signExamToken({ examId, questionIds, duration, passScore }) {
  return jwt.sign(
    {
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

// Trang chính Thi thử: đề ngẫu nhiên + danh sách đề cố định đang bật
exports.index = async (req, res, next) => {
  try {
    const [fixedExams, totalQuestions, totalCritical, historyCount, passedCount, wrongAgg] = await Promise.all([
      Exam.find({ type: 'fixed', isActive: true }).sort({ createdAt: -1 }),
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

    res.render('exams/index', {
      title: 'Thi thử GPLX',
      fixedExams,
      totalQuestions,
      totalCritical,
      historyCount,
      passedCount,
      wrongQuestionCount: wrongAgg[0] ? wrongAgg[0].total : 0,
    });
  } catch (err) {
    next(err);
  }
};

// Bắt đầu thi đề ngẫu nhiên 25 câu / 19 phút
exports.takeRandom = async (req, res, next) => {
  try {
    const questions = await buildRandomQuestions(25);
    if (!questions.length) {
      return res.redirect('/exams?message=' + encodeURIComponent('Ngân hàng câu hỏi hiện đang trống'));
    }

    const duration = 19;
    const passScore = Math.min(21, questions.length);
    const examToken = signExamToken({
      examId: null,
      questionIds: questions.map((q) => q._id),
      duration,
      passScore,
    });

    res.render('exams/take', {
      title: 'Thi thử đề ngẫu nhiên',
      examTitle: 'Đề thi ngẫu nhiên',
      examSubtitle: `${questions.length} câu hỏi chuẩn tỉ lệ chủ đề • Có câu điểm liệt`,
      questions,
      duration,
      passScore,
      examToken,
    });
  } catch (err) {
    next(err);
  }
};

// Bắt đầu thi đề cố định
exports.takeFixed = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.redirect('/exams?message=' + encodeURIComponent('Đề thi không hợp lệ'));
    }
    const exam = await Exam.findOne({ _id: req.params.id, type: 'fixed', isActive: true })
      .populate({ path: 'questions', populate: { path: 'category' } });

    if (!exam || !exam.questions.length) {
      return res.redirect('/exams?message=' + encodeURIComponent('Đề thi không tồn tại hoặc đang tạm khóa'));
    }

    const passScore = Math.min(exam.passScore || 21, exam.questions.length);
    const examToken = signExamToken({
      examId: exam._id,
      questionIds: exam.questions.map((q) => q._id),
      duration: exam.duration || 19,
      passScore,
    });

    res.render('exams/take', {
      title: exam.title,
      examTitle: exam.title,
      examSubtitle: `Đề thi cố định • ${exam.questions.length} câu • Đạt từ ${passScore}/${exam.questions.length}`,
      questions: exam.questions,
      duration: exam.duration || 19,
      passScore,
      examToken,
    });
  } catch (err) {
    next(err);
  }
};

// Nộp bài thi & chấm điểm (áp dụng luật điểm liệt)
exports.submit = async (req, res, next) => {
  try {
    let payload;
    try {
      payload = jwt.verify(req.body.examToken, process.env.JWT_SECRET);
    } catch (e) {
      return res.redirect('/exams?message=' + encodeURIComponent('Phiên làm bài không hợp lệ hoặc đã hết hạn'));
    }

    const questionIds = Array.isArray(payload.questionIds) ? payload.questionIds : [];
    if (!questionIds.length) {
      return res.redirect('/exams?message=' + encodeURIComponent('Không có dữ liệu câu hỏi để chấm'));
    }

    const docs = await Question.find({ _id: { $in: questionIds } });
    const questionMap = new Map(docs.map((q) => [String(q._id), q]));
    const submitted = req.body.answers && typeof req.body.answers === 'object' ? req.body.answers : {};

    let score = 0;
    let failedByCritical = false;
    const gradedAnswers = [];

    for (const qId of questionIds) {
      const q = questionMap.get(String(qId));
      if (!q) continue;

      const raw = submitted[String(qId)];
      const parsed = raw !== undefined && raw !== '' ? Number(raw) : -1;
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

    res.redirect(`/exams/results/${result._id}`);
  } catch (err) {
    next(err);
  }
};

// Xem chi tiết kết quả thi (chủ bài thi hoặc admin)
exports.resultDetail = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).render('error', { title: '404', message: 'Không tìm thấy kết quả thi' });
    }
    const result = await Result.findById(req.params.id)
      .populate('user', 'username email')
      .populate('exam', 'title duration passScore type')
      .populate({ path: 'answers.question', populate: { path: 'category' } });

    if (!result) {
      return res.status(404).render('error', { title: '404', message: 'Không tìm thấy kết quả thi' });
    }

    const isOwner = String(result.user._id) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).render('error', { title: '403', message: 'Bạn không có quyền xem kết quả này' });
    }

    const wrongCount = result.answers.filter((a) => !a.isCorrect).length;
    const skippedCount = result.answers.filter((a) => a.selectedIndex === -1).length;

    res.render('exams/result', {
      title: 'Kết quả bài thi',
      result,
      wrongCount,
      skippedCount,
      isAdminView: !isOwner && req.user.role === 'admin',
    });
  } catch (err) {
    next(err);
  }
};

// Lịch sử thi cá nhân
exports.history = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = 10;
    const filter = { user: req.user._id };

    const [results, total, passedTotal] = await Promise.all([
      Result.find(filter)
        .populate('exam', 'title type')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Result.countDocuments(filter),
      Result.countDocuments({ ...filter, isPassed: true }),
    ]);

    res.render('exams/history', {
      title: 'Lịch sử thi của tôi',
      results,
      total,
      passedTotal,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (err) {
    next(err);
  }
};

// Ôn lại câu sai tổng hợp từ tất cả các lần thi
exports.wrongQuestions = async (req, res, next) => {
  try {
    const selectedCategory = req.query.category || '';
    const categories = await Category.find();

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

    res.render('exams/wrong-questions', {
      title: 'Ôn lại câu sai',
      items,
      categories,
      selectedCategory,
    });
  } catch (err) {
    next(err);
  }
};

// Bảng xếp hạng: ưu tiên Đạt, điểm cao, thời gian làm bài nhanh
exports.leaderboard = async (req, res, next) => {
  try {
    const examFilter = req.query.exam || 'all';
    const mode = req.query.mode === 'attempts' ? 'attempts' : 'best';
    const exams = await Exam.find({ type: 'fixed' }).sort({ title: 1 });

    const matchStage = {};
    if (examFilter === 'random') {
      matchStage.exam = null;
    } else if (examFilter !== 'all' && mongoose.isValidObjectId(examFilter)) {
      matchStage.exam = new mongoose.Types.ObjectId(examFilter);
    }

    const basePipeline = [
      { $match: matchStage },
      { $sort: { isPassed: -1, score: -1, timeSpent: 1, createdAt: 1 } },
    ];

    if (mode === 'best') {
      basePipeline.push({
        $group: {
          _id: '$user',
          resultId: { $first: '$_id' },
          user: { $first: '$user' },
          exam: { $first: '$exam' },
          score: { $first: '$score' },
          total: { $first: '$total' },
          isPassed: { $first: '$isPassed' },
          failedByCritical: { $first: '$failedByCritical' },
          timeSpent: { $first: '$timeSpent' },
          createdAt: { $first: '$createdAt' },
          attempts: { $sum: 1 },
        },
      });
      basePipeline.push({ $sort: { isPassed: -1, score: -1, timeSpent: 1, createdAt: 1 } });
    } else {
      basePipeline.push({
        $project: {
          resultId: '$_id',
          user: 1,
          exam: 1,
          score: 1,
          total: 1,
          isPassed: 1,
          failedByCritical: 1,
          timeSpent: 1,
          createdAt: 1,
          attempts: { $literal: 1 },
        },
      });
    }

    basePipeline.push(
      { $limit: 20 },
      { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'userDoc' } },
      { $unwind: '$userDoc' },
      { $lookup: { from: 'exams', localField: 'exam', foreignField: '_id', as: 'examDoc' } },
      { $unwind: { path: '$examDoc', preserveNullAndEmptyArrays: true } }
    );

    const rankings = await Result.aggregate(basePipeline);

    res.render('exams/leaderboard', {
      title: 'Bảng xếp hạng',
      rankings,
      exams,
      examFilter,
      mode,
    });
  } catch (err) {
    next(err);
  }
};
