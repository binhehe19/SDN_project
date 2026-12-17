const router = require('express').Router();
const c = require('../controllers/adminExamController');
const { verifyToken, authorizeRole } = require('../middlewares/auth');

router.use(verifyToken, authorizeRole('admin'));
router.get('/', c.list);
router.get('/bank', c.getBank);
router.post('/', c.postCreate);
router.get('/:id', c.getOne);
router.put('/:id', c.putEdit);
router.patch('/:id/toggle', c.toggle);
router.delete('/:id', c.remove);

module.exports = router;
