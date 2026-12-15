const router = require('express').Router();
const c = require('../controllers/profileController');
const { auth } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

router.use(auth);
router.get('/', c.show);
router.post('/', upload.single('avatar'), c.update);
router.post('/password', c.changePassword);

module.exports = router;
