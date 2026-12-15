const router = require('express').Router();
const c = require('../controllers/dashboardController');
const { auth, isAdmin } = require('../middlewares/auth');

router.get('/dashboard', auth, isAdmin, c.index);

module.exports = router;
