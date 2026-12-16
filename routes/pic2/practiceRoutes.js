const router = require('express').Router();
const c = require('../../controllers/pic2/practiceController');
const { auth } = require('../../middlewares/auth');

router.use(auth);
router.get('/', c.index);
router.get('/list', c.list);
router.post('/check/:id', c.check);
router.post('/bookmark/:id', c.toggleBookmark);

module.exports = router;
