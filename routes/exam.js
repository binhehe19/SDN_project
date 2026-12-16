const router = require('express').Router();
const c = require('../controllers/examController');
const { auth } = require('../middlewares/auth');

router.use(auth);
router.get('/', c.index);
router.get('/random', c.takeRandom);
router.post('/submit', c.submit);
router.get('/history', c.history);
router.get('/wrong-questions', c.wrongQuestions);
router.get('/leaderboard', c.leaderboard);
router.get('/results/:id', c.resultDetail);
router.get('/:id/take', c.takeFixed);

module.exports = router;
