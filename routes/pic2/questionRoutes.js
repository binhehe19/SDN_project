const router = require('express').Router();
const c = require('../../controllers/pic2/questionController');
const excel = require('../../controllers/pic2/questionExcelController');
const uploadExcel = require('./uploadExcel');
const { auth, isAdmin } = require('../../middlewares/auth');
const upload = require('../../middlewares/upload');
const validateId = require('./validateId')('/admin/questions');

// Upload ảnh, lỗi thì quay về danh sách kèm thông báo
const uploadImage = (req, res, next) => upload.single('image')(req, res, (err) => {
  if (err) return res.redirect('/admin/questions?message=' + encodeURIComponent('Lỗi ảnh: ' + err.message));
  next();
});

router.use(auth, isAdmin);
router.get('/', c.list);
router.get('/create', c.getCreate);

router.get('/export', excel.exportExcel);
router.get('/template', excel.downloadTemplate);
router.get('/import', excel.getImport);
router.post('/import', uploadExcel, excel.postImport);

router.post('/', uploadImage, c.postCreate);
router.get('/:id/edit', validateId, c.getEdit);
router.put('/:id', validateId, uploadImage, c.putEdit);
router.delete('/:id', validateId, c.remove);

module.exports = router;
