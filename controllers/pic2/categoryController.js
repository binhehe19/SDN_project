const Category = require('../../models/Category');
const Question = require('../../models/Question');
const { validateCategory } = require('../../validators/pic2/categoryValidator');

// Chuyển về danh sách chủ đề kèm thông báo
const redirectMsg = (res, msg) => res.redirect('/admin/categories?message=' + encodeURIComponent(msg));

// Hiển thị danh sách chủ đề kèm số câu hỏi
exports.list = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 }).lean();
    const counts = await Question.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
    categories.forEach((c) => { c.questionCount = countMap[String(c._id)] || 0; });
    res.render('pic2/categories/index', { title: 'Quản lý chủ đề', categories });
  } catch (err) { next(err); }
};

// Hiển thị form thêm chủ đề
exports.getCreate = (req, res) => {
  res.render('pic2/categories/form', { title: 'Thêm chủ đề', category: null, errors: [] });
};

// Thêm chủ đề mới
exports.postCreate = async (req, res, next) => {
  try {
    const { errors, data } = await validateCategory(req.body);
    if (errors.length) {
      return res.status(400).render('pic2/categories/form', { title: 'Thêm chủ đề', category: req.body, errors });
    }
    await Category.create(data);
    redirectMsg(res, 'Đã thêm chủ đề');
  } catch (err) { next(err); }
};

// Hiển thị form sửa chủ đề
exports.getEdit = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return redirectMsg(res, 'Không tìm thấy chủ đề');
    res.render('pic2/categories/form', { title: 'Sửa chủ đề', category, errors: [] });
  } catch (err) { next(err); }
};

// Cập nhật chủ đề
exports.putEdit = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return redirectMsg(res, 'Không tìm thấy chủ đề');

    const { errors, data } = await validateCategory(req.body, category._id);
    if (errors.length) {
      return res.status(400).render('pic2/categories/form', {
        title: 'Sửa chủ đề', category: { ...req.body, _id: category._id }, errors,
      });
    }
    Object.assign(category, data);
    await category.save();
    redirectMsg(res, 'Đã cập nhật chủ đề');
  } catch (err) { next(err); }
};

// Xóa chủ đề, không cho xóa nếu còn câu hỏi
exports.remove = async (req, res, next) => {
  try {
    const used = await Question.countDocuments({ category: req.params.id });
    if (used > 0) return redirectMsg(res, `Không thể xóa: chủ đề đang có ${used} câu hỏi`);
    await Category.findByIdAndDelete(req.params.id);
    redirectMsg(res, 'Đã xóa chủ đề');
  } catch (err) { next(err); }
};
