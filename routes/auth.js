const router = require('express').Router();
const c = require('../controllers/authController');

router.get('/login', c.getLogin);
router.post('/login', c.postLogin);
router.get('/register', c.getRegister);
router.post('/register', c.postRegister);
router.get('/forgot-password', c.getForgotPassword);
router.post('/forgot-password', c.postForgotPassword);
router.get('/reset-password/:token', c.getResetPassword);
router.post('/reset-password/:token', c.postResetPassword);
router.get('/logout', c.logout);

module.exports = router;
