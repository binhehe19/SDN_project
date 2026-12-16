const router = require('express').Router();
const c = require('../controllers/adminResultController');
const { auth, isAdmin } = require('../middlewares/auth');

router.use(auth, isAdmin);
router.get('/', c.list);

module.exports = router;
