const Question = require('../models/Question');
const Category = require('../models/Category');

// Gom form -> object câu hỏi
const parseBody = (req) => ({
  content: req.body.content,
  answers: (Array.isArray(req.body.answers) ? req.body.answers : [req.body.answers]).filter((a) => a && a.trim()),
  correctIndex: Number(req.body.correctIndex),
  explanation: req.body.explanation,
  category: req.body.category,
  isCritical: req.body.isCritical === 'on',
});

exports.list = async (req, res) => {
  const { q = '', category = '', critical = '' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 10;
  const filter = {};
  if (q) filter.content = { $regex: q, $options: 'i' };
  if (category) filter.category = category;
  if (critical === '1') filter.isCritical = true;

  const [questions, total, categories] = await Promise.all([
    Question.find(filter).populate('category').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Question.countDocuments(filter),
    Category.find(),
  ]);
  res.render('admin/questions/index', {
    title: 'Ngân hàng câu hỏi', questions, categories, query: req.query,
    page, totalPages: Math.ceil(total / limit) || 1,
  });
};

exports.getCreate = async (req, res) => {
  res.render('admin/questions/form', { title: 'Thêm câu hỏi', question: null, categories: await Category.find(), error: null });
};

exports.postCreate = async (req, res) => {
  try {
    const data = parseBody(req);
    if (req.file) data.image = '/uploads/' + req.file.filename;
    await Question.create(data);
    res.redirect('/admin/questions');
  } catch (err) {
    res.render('admin/questions/form', { title: 'Thêm câu hỏi', question: req.body, categories: await Category.find(), error: err.message });
  }
};

exports.getEdit = async (req, res) => {
  const question = await Question.findById(req.params.id);
  if (!question) return res.redirect('/admin/questions');
  res.render('admin/questions/form', { title: 'Sửa câu hỏi', question, categories: await Category.find(), error: null });
};

exports.putEdit = async (req, res) => {
  const data = parseBody(req);
  if (req.file) data.image = '/uploads/' + req.file.filename;
  await Question.findByIdAndUpdate(req.params.id, data, { runValidators: true });
  res.redirect('/admin/questions');
};

exports.remove = async (req, res) => {
  await Question.findByIdAndDelete(req.params.id);
  res.redirect('/admin/questions');
};
