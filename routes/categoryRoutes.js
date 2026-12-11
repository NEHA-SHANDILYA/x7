const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');

const { auth, restrictTo } = require('../middleware/authMiddleware');


router.post('/',auth, categoryController.addCategory);
router.get('/', auth, categoryController.getAllCategories);
router.get('/:id', auth,categoryController.getCategoryById);
// router.get('/merchant/:merchantId', auth, categoryController.getCategoriesByMerchantId);
router.put('/:id', auth, categoryController.updateCategoryById);
router.delete('/:id', auth,categoryController.deleteCategoryById);



module.exports = router;
