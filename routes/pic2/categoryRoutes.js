// PIC 2 - /admin/categories
const router = require('express').Router();
const c = require('../../controllers/pic2/categoryController');
const { auth, isAdmin } = require('../../middlewares/auth');
const validateId = require('./validateId')('/admin/categories');

router.use(auth, isAdmin);
router.get('/', c.list);
router.get('/create', c.getCreate);
router.post('/', c.postCreate);
router.get('/:id/edit', validateId, c.getEdit);
router.put('/:id', validateId, c.putEdit);
router.delete('/:id', validateId, c.remove);

module.exports = router;
