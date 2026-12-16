// PIC 2 - /admin/questions
const router = require('express').Router();
const c = require('../../controllers/pic2/questionController');
const { auth, isAdmin } = require('../../middlewares/auth');
const upload = require('../../middlewares/upload');
const validateId = require('./validateId')('/admin/questions');

// Bọc multer để lỗi upload (sai định dạng, quá 2MB) quay về danh sách với thông báo
const uploadImage = (req, res, next) => upload.single('image')(req, res, (err) => {
  if (err) return res.redirect('/admin/questions?message=' + encodeURIComponent('Lỗi ảnh: ' + err.message));
  next();
});

router.use(auth, isAdmin);
router.get('/', c.list);
router.get('/create', c.getCreate);
router.post('/', uploadImage, c.postCreate);
router.get('/:id/edit', validateId, c.getEdit);
router.put('/:id', validateId, uploadImage, c.putEdit);
router.delete('/:id', validateId, c.remove);

module.exports = router;
