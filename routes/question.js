const router = require('express').Router();
const c = require('../controllers/questionController');
const { auth, isAdmin } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

router.use(auth, isAdmin);
router.get('/', c.list);
router.get('/create', c.getCreate);
router.post('/', upload.single('image'), c.postCreate);
router.get('/:id/edit', c.getEdit);
router.put('/:id', upload.single('image'), c.putEdit);
router.delete('/:id', c.remove);

module.exports = router;
