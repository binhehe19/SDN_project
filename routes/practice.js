const router = require('express').Router();
const c = require('../controllers/practiceController');
const { auth } = require('../middlewares/auth');

router.use(auth);
router.get('/', c.index);
router.get('/list', c.list);
router.post('/check/:id', c.check);

module.exports = router;
