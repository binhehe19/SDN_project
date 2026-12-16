const ExcelJS = require('exceljs');

const COLUMNS = [
  { header: 'Nội dung', key: 'content', width: 60 },
  { header: 'Đáp án 1', key: 'a1', width: 30 },
  { header: 'Đáp án 2', key: 'a2', width: 30 },
  { header: 'Đáp án 3', key: 'a3', width: 30 },
  { header: 'Đáp án 4', key: 'a4', width: 30 },
  { header: 'Đáp án đúng (1-4)', key: 'correct', width: 18 },
  { header: 'Giải thích', key: 'explanation', width: 50 },
  { header: 'Chủ đề', key: 'category', width: 25 },
  { header: 'Điểm liệt (x)', key: 'critical', width: 14 },
];

// Tạo file Excel mới có sẵn dòng tiêu đề
const newSheet = () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('CauHoi');
  sheet.columns = COLUMNS;
  sheet.getRow(1).font = { bold: true };
  return { workbook, sheet };
};

// Chuyển danh sách câu hỏi thành file Excel
async function buildQuestionWorkbook(questions) {
  const { workbook, sheet } = newSheet();
  questions.forEach((q) => {
    sheet.addRow({
      content: q.content,
      a1: q.answers[0] || '', a2: q.answers[1] || '', a3: q.answers[2] || '', a4: q.answers[3] || '',
      correct: q.correctIndex + 1,
      explanation: q.explanation || '',
      category: q.category ? q.category.name : '',
      critical: q.isCritical ? 'x' : '',
    });
  });
  return workbook.xlsx.writeBuffer();
}

// Tạo file Excel mẫu kèm sheet hướng dẫn
async function buildTemplate(categoryNames) {
  const { workbook, sheet } = newSheet();
  sheet.addRow({
    content: 'Ví dụ: Biển báo hình tròn nền đỏ là loại biển gì?',
    a1: 'Biển cấm', a2: 'Biển chỉ dẫn', a3: 'Biển nguy hiểm', a4: '',
    correct: 1, explanation: 'Biển tròn nền đỏ hoặc viền đỏ là biển cấm.',
    category: categoryNames[0] || 'Biển báo đường bộ', critical: '',
  });
  const guide = workbook.addWorksheet('HuongDan');
  [
    ['Hướng dẫn nhập câu hỏi'],
    ['- Mỗi dòng ở sheet CauHoi là 1 câu, dòng 1 là tiêu đề, không xóa.'],
    ['- Nhập 2 đến 4 đáp án, bỏ trống đáp án thừa.'],
    ['- Đáp án đúng: số thứ tự 1-4 của đáp án.'],
    ['- Điểm liệt: nhập x nếu là câu điểm liệt.'],
    ['- Chủ đề phải trùng tên một trong các chủ đề sau:'],
    ...categoryNames.map((n) => ['    ' + n]),
  ].forEach((r) => guide.addRow(r));
  guide.getColumn(1).width = 70;
  return workbook.xlsx.writeBuffer();
}

// Lấy nội dung chữ của một ô
const cellText = (cell) => {
  const v = cell.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map((t) => t.text).join('');
    if (v.text !== undefined) return String(v.text);
    if (v.result !== undefined) return String(v.result);
  }
  return String(v);
};

// Đọc file Excel thành danh sách các dòng câu hỏi
async function readQuestionRows(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.getWorksheet('CauHoi') || workbook.worksheets[0];
  if (!sheet) throw new Error('File không có sheet dữ liệu.');

  const rows = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const get = (i) => cellText(row.getCell(i)).trim();
    const values = COLUMNS.map((_, i) => get(i + 1));
    if (values.every((v) => !v)) return;
    rows.push({
      row: rowNumber,
      content: values[0],
      answers: values.slice(1, 5),
      correct: values[5],
      explanation: values[6],
      category: values[7],
      critical: values[8],
    });
  });
  return rows;
}

module.exports = { buildQuestionWorkbook, buildTemplate, readQuestionRows };
