const router = require('express').Router();
const c = require('../controllers/adminExamController');
const { auth, isAdmin } = require('../middlewares/auth');

router.use(auth, isAdmin);
router.get('/', c.list);
router.get('/create', c.getCreate);
router.post('/', c.postCreate);
router.get('/:id/edit', c.getEdit);
router.put('/:id', c.putEdit);
router.post('/:id/toggle', c.toggle);
router.delete('/:id', c.remove);

module.exports = router;
