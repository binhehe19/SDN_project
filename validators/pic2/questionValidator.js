// PIC 2 - Validate dữ liệu form câu hỏi
const mongoose = require('mongoose');
const Category = require('../../models/Category');

/**
 * Kiểm tra và chuẩn hóa dữ liệu câu hỏi từ form.
 * Trả về { errors: [], data: {...} }
 */
async function validateQuestion(body) {
  const errors = [];

  const content = String(body.content || '').trim();
  const explanation = String(body.explanation || '').trim();
  const rawAnswers = Array.isArray(body.answers) ? body.answers : [body.answers];
  const correctIndex = Number(body.correctIndex);

  // Nội dung
  if (!content) errors.push('Nội dung câu hỏi không được để trống.');
  else if (content.length < 5) errors.push('Nội dung câu hỏi phải có ít nhất 5 ký tự.');
  else if (content.length > 1000) errors.push('Nội dung câu hỏi tối đa 1000 ký tự.');

  // Đáp án: giữ lại ô có nhập, nhớ vị trí gốc để map lại đáp án đúng
  const answers = [];
  let newCorrectIndex = -1;
  rawAnswers.forEach((a, i) => {
    const text = String(a || '').trim();
    if (!text) return;
    if (i === correctIndex) newCorrectIndex = answers.length;
    answers.push(text);
  });

  if (answers.length < 2) errors.push('Cần nhập ít nhất 2 đáp án.');
  if (answers.length > 4) errors.push('Tối đa 4 đáp án.');
  if (answers.some((a) => a.length > 500)) errors.push('Mỗi đáp án tối đa 500 ký tự.');
  const lower = answers.map((a) => a.toLowerCase());
  if (new Set(lower).size !== lower.length) errors.push('Các đáp án không được trùng nhau.');

  if (!Number.isInteger(correctIndex)) errors.push('Vui lòng chọn đáp án đúng.');
  else if (newCorrectIndex === -1) errors.push('Đáp án đúng phải là ô đã nhập nội dung.');

  // Giải thích
  if (explanation.length > 1000) errors.push('Giải thích tối đa 1000 ký tự.');

  // Chủ đề
  if (!mongoose.isValidObjectId(body.category)) {
    errors.push('Vui lòng chọn chủ đề.');
  } else if (!(await Category.exists({ _id: body.category }))) {
    errors.push('Chủ đề không tồn tại.');
  }

  return {
    errors,
    data: {
      content,
      answers,
      correctIndex: newCorrectIndex,
      explanation,
      category: body.category,
      isCritical: body.isCritical === 'on' || body.isCritical === 'true',
    },
  };
}

module.exports = { validateQuestion };
