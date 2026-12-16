// PIC 2 - Admin quản lý câu hỏi
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Question = require('../../models/Question');
const Category = require('../../models/Category');
const Progress = require('../../models/Progress');
const { validateQuestion } = require('../../validators/pic2/questionValidator');

const PAGE_SIZE = 10;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Xóa file ảnh trong public/uploads (khi validate lỗi hoặc đổi ảnh)
const removeImage = (imagePath) => {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  fs.unlink(path.join(__dirname, '../../public', imagePath), () => {});
};

const renderForm = async (res, title, question, errors = []) => {
  const categories = await Category.find().sort({ name: 1 });
  res.status(errors.length ? 400 : 200).render('pic2/questions/form', { title, question, categories, errors });
};

// GET /admin/questions  - danh sách, tìm kiếm, lọc, phân trang
exports.list = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const category = mongoose.isValidObjectId(req.query.category) ? req.query.category : '';
    const critical = req.query.critical === '1' ? '1' : '';
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);

    const filter = {};
    if (q) filter.content = { $regex: escapeRegex(q), $options: 'i' };
    if (category) filter.category = category;
    if (critical) filter.isCritical = true;

    const [questions, total, categories] = await Promise.all([
      Question.find(filter).populate('category').sort({ createdAt: -1 })
        .skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
      Question.countDocuments(filter),
      Category.find().sort({ name: 1 }),
    ]);

    res.render('pic2/questions/index', {
      title: 'Ngân hàng câu hỏi',
      questions, categories, total,
      query: { q, category, critical },
      page, pageSize: PAGE_SIZE,
      totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    });
  } catch (err) { next(err); }
};

// GET /admin/questions/create
exports.getCreate = (req, res, next) => renderForm(res, 'Thêm câu hỏi', null).catch(next);

// POST /admin/questions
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

// GET /admin/questions/:id/edit
exports.getEdit = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.redirect('/admin/questions?message=' + encodeURIComponent('Không tìm thấy câu hỏi'));
    await renderForm(res, 'Sửa câu hỏi', question);
  } catch (err) { next(err); }
};

// PUT /admin/questions/:id
exports.putEdit = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);
    if (!question) return res.redirect('/admin/questions?message=' + encodeURIComponent('Không tìm thấy câu hỏi'));

    const { errors, data } = await validateQuestion(req.body);
    if (errors.length) {
      if (req.file) removeImage('/uploads/' + req.file.filename);
      // giữ _id và ảnh cũ để form vẫn là chế độ sửa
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

// DELETE /admin/questions/:id
exports.remove = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (question) {
      removeImage(question.image);
      await Progress.deleteMany({ question: question._id }); // xóa tiến độ ôn của câu này
    }
    res.redirect('/admin/questions?message=' + encodeURIComponent('Đã xóa câu hỏi'));
  } catch (err) { next(err); }
};
