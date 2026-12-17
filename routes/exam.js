const router = require('express').Router();
const c = require('../controllers/examController');
const { verifyToken } = require('../middlewares/auth');

router.use(verifyToken);
router.get('/', c.index);
router.get('/random', c.takeRandom);
router.post('/submit', c.submit);
router.get('/history', c.history);
router.get('/wrong-questions', c.wrongQuestions);
router.get('/results/:id', c.resultDetail);
router.get('/:id/take', c.takeFixed);

module.exports = router;
