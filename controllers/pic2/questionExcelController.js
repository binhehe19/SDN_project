const Question = require('../../models/Question');
const Category = require('../../models/Category');
const { buildFilter } = require('./questionController');
const { validateQuestion } = require('../../validators/pic2/questionValidator');
const excel = require('../../services/pic2/questionExcelService');

const MAX_ROWS = 500;
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Gửi file Excel về trình duyệt để tải
const sendXlsx = (res, filename, buffer) => {
  res.setHeader('Content-Type', XLSX_TYPE);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(Buffer.from(buffer));
};

// Xuất các câu hỏi đang lọc ra file Excel
exports.exportExcel = async (req, res, next) => {
  try {
    const { filter } = buildFilter(req.query);
    const questions = await Question.find(filter).populate('category').sort({ createdAt: 1 });
    const buffer = await excel.buildQuestionWorkbook(questions);
    const date = new Date().toLocaleDateString('sv-SE');
    sendXlsx(res, `cau-hoi-${date}.xlsx`, buffer);
  } catch (err) { next(err); }
};

// Tải file Excel mẫu
exports.downloadTemplate = async (req, res, next) => {
  try {
    const names = (await Category.find().sort({ name: 1 })).map((c) => c.name);
    sendXlsx(res, 'mau-nhap-cau-hoi.xlsx', await excel.buildTemplate(names));
  } catch (err) { next(err); }
};

// Hiển thị trang nhập Excel
exports.getImport = (req, res) => {
  res.render('pic2/questions/import', { title: 'Nhập câu hỏi từ Excel', result: null, errors: [] });
};

// Nhập câu hỏi từ file Excel, bỏ qua các dòng lỗi
exports.postImport = async (req, res, next) => {
  const render = (status, errors, result = null) =>
    res.status(status).render('pic2/questions/import', { title: 'Nhập câu hỏi từ Excel', result, errors });

  try {
    if (!req.file) return render(400, ['Vui lòng chọn file Excel (.xlsx).']);

    let rows;
    try {
      rows = await excel.readQuestionRows(req.file.buffer);
    } catch (e) {
      return render(400, ['Không đọc được file. Hãy dùng file .xlsx theo đúng mẫu.']);
    }
    if (!rows.length) return render(400, ['File không có dòng dữ liệu nào.']);
    if (rows.length > MAX_ROWS) return render(400, [`Mỗi lần chỉ nhập tối đa ${MAX_ROWS} câu.`]);

    const categoryMap = new Map((await Category.find()).map((c) => [c.name.trim().toLowerCase(), c._id]));
    const existing = new Set((await Question.find().select('content')).map((q) => q.content.trim().toLowerCase()));

    const toInsert = [];
    const rowErrors = [];

    for (const r of rows) {
      const messages = [];

      const correct = Number(r.correct);
      if (!Number.isInteger(correct) || correct < 1 || correct > 4) {
        messages.push('Đáp án đúng phải là số từ 1 đến 4.');
      }

      const categoryId = categoryMap.get(r.category.toLowerCase());
      if (!r.category) messages.push('Thiếu chủ đề.');
      else if (!categoryId) messages.push(`Chủ đề "${r.category}" không tồn tại.`);

      const { errors, data } = await validateQuestion({
        content: r.content,
        answers: r.answers,
        correctIndex: correct - 1,
        explanation: r.explanation,
        category: categoryId ? String(categoryId) : '',
        isCritical: ['x', 'có', 'co', '1', 'true'].includes(r.critical.toLowerCase()) ? 'true' : '',
      });
      errors
        .filter((e) => {
          const lower = e.toLowerCase();
          if (lower.includes('chủ đề')) return false;
          if (lower.includes('đáp án đúng') && messages.some((m) => m.startsWith('Đáp án đúng'))) return false;
          return true;
        })
        .forEach((e) => messages.push(e));

      const key = data.content.toLowerCase();
      if (data.content && existing.has(key)) messages.push('Câu hỏi đã tồn tại (trùng nội dung).');

      if (messages.length) {
        rowErrors.push({ row: r.row, content: r.content, messages });
      } else {
        existing.add(key);
        toInsert.push(data);
      }
    }

    if (toInsert.length) await Question.insertMany(toInsert);

    render(200, [], { total: rows.length, added: toInsert.length, rowErrors });
  } catch (err) { next(err); }
};
