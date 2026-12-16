const multer = require('multer');
const path = require('path');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() === '.xlsx') cb(null, true);
    else cb(new Error('Chỉ chấp nhận file .xlsx'));
  },
});

// Nhận file Excel, lỗi thì báo trên trang nhập
module.exports = (req, res, next) => upload.single('file')(req, res, (err) => {
  if (!err) return next();
  const message = err.code === 'LIMIT_FILE_SIZE' ? 'File tối đa 2MB.' : err.message;
  res.status(400).render('pic2/questions/import', { title: 'Nhập câu hỏi từ Excel', result: null, errors: [message] });
});
