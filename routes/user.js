const router = require('express').Router();
const c = require('../controllers/userController');
const { auth, isAdmin } = require('../middlewares/auth');

router.use(auth, isAdmin);
router.get('/', c.list);
router.post('/:id', c.update);

module.exports = router;
