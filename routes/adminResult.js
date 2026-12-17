const router = require('express').Router();
const c = require('../controllers/adminResultController');
const { verifyToken, authorizeRole } = require('../middlewares/auth');

router.use(verifyToken, authorizeRole('admin'));
router.get('/', c.list);

module.exports = router;
