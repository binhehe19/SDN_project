const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../../models/Question');
const Category = require('../../models/Category');
const Progress = require('../../models/Progress');
const { validateQuestion } = require('../../validators/pic2/questionValidator');

const PAGE_SIZE = 10;

// Thoát ký tự đặc biệt khi tìm kiếm bằng regex
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Xóa file ảnh đã upload
const removeImage = (imagePath) => {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  fs.unlink(path.join(__dirname, '../../public', imagePath), () => {});
};

// Hiển thị form câu hỏi, kèm lỗi nếu có
const renderForm = async (res, title, question, errors = []) => {
  const categories = await Category.find().sort({ name: 1 });
  res.status(errors.length ? 400 : 200).render('pic2/questions/form', { title, question, categories, errors });
};

// Tạo điều kiện lọc từ ô tìm kiếm và bộ lọc
const buildFilter = (reqQuery) => {
  const q = String(reqQuery.q || '').trim();
  const category = mongoose.isValidObjectId(reqQuery.category) ? reqQuery.category : '';
  const critical = reqQuery.critical === '1' ? '1' : '';

  const filter = {};
  if (q) filter.content = { $regex: escapeRegex(q), $options: 'i' };
  if (category) filter.category = category;
  if (critical) filter.isCritical = true;
  return { query: { q, category, critical }, filter };
};
exports.buildFilter = buildFilter;

// Danh sách câu hỏi: tìm kiếm, lọc, phân trang
exports.list = async (req, res, next) => {
  try {
    const { query, filter } = buildFilter(req.query);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const [questions, total, categories] = await Promise.all([
      Question.find(filter).populate('category').sort({ createdAt: -1 })
        .skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
      Question.countDocuments(filter),
      Category.find().sort({ name: 1 }),
    ]);

    res.render('pic2/questions/index', {
      title: 'Ngân hàng câu hỏi',
      questions, categories, total,
      query,
      page, pageSize: PAGE_SIZE,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    });
  } catch (err) { next(err); }
};

// Hiển thị form thêm câu hỏi
exports.getCreate = (req, res, next) => renderForm(res, 'Thêm câu hỏi', null).catch(next);

// Thêm câu hỏi mới
exports.postCreate = async (req, res, next) => {
  try {
    const { errors, data } = await validateQuestion(req.body);
    if (errors.length) {
      if (req.file) removeImage('/uploads/' + req.file.filename);
      return renderForm(res, 'Thêm câu hỏi', req.body, errors);
    }
    if (req.file) data.image = '/uploads/' + req.file.filename;
    await Question.create(data);
    res.redirect('/admin/questions?message=' + encodeURIComponent('Đã thêm câu hỏi'));
  } catch (err) { next(err); }
};

// Hiển thị form sửa câu hỏi
exports.getEdit = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.redirect('/admin/questions?message=' + encodeURIComponent('Không tìm thấy câu hỏi'));
    await renderForm(res, 'Sửa câu hỏi', question);
  } catch (err) { next(err); }
};

// Cập nhật câu hỏi
exports.putEdit = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.redirect('/admin/questions?message=' + encodeURIComponent('Không tìm thấy câu hỏi'));

    const { errors, data } = await validateQuestion(req.body);
    if (errors.length) {
      if (req.file) removeImage('/uploads/' + req.file.filename);
      return renderForm(res, 'Sửa câu hỏi', { ...req.body, _id: question._id, image: question.image }, errors);
    }

    if (req.file) {
      removeImage(question.image);
      data.image = '/uploads/' + req.file.filename;
    } else if (req.body.removeImage === 'on') {
      removeImage(question.image);
      data.image = '';
    }

    Object.assign(question, data);
    await question.save();
    res.redirect('/admin/questions?message=' + encodeURIComponent('Đã cập nhật câu hỏi'));
  } catch (err) { next(err); }
};

// Xóa câu hỏi, ảnh và tiến độ liên quan
exports.remove = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (question) {
      removeImage(question.image);
      await Progress.deleteMany({ question: question._id });
    }
    res.redirect('/admin/questions?message=' + encodeURIComponent('Đã xóa câu hỏi'));
  } catch (err) { next(err); }
};
