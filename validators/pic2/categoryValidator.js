// PIC 2 - Validate dữ liệu form chủ đề
const Category = require('../../models/Category');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @param body  dữ liệu form
 * @param id    id chủ đề đang sửa (bỏ qua khi kiểm tra trùng tên)
 */
async function validateCategory(body, id = null) {
  const errors = [];
  const name = String(body.name || '').trim();
  const description = String(body.description || '').trim();

  if (!name) errors.push('Tên chủ đề không được để trống.');
  else if (name.length < 2 || name.length > 100) errors.push('Tên chủ đề phải từ 2 đến 100 ký tự.');

  if (description.length > 500) errors.push('Mô tả tối đa 500 ký tự.');

  if (name) {
    const filter = { name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' } };
    if (id) filter._id = { $ne: id };
    if (await Category.exists(filter)) errors.push('Tên chủ đề đã tồn tại.');
  }

  return { errors, data: { name, description } };
}

module.exports = { validateCategory };
