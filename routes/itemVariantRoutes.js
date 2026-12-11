const express = require('express');
const router = express.Router();
const itemVariantController = require('../controllers/itemVariantController');

const { auth, restrictTo } = require('../middleware/authMiddleware');


router.post('/',auth, itemVariantController.addItemVariant);
router.get('/', auth, itemVariantController.getAllItemVariants);
router.get('/:id', auth,itemVariantController.getItemVariantById);
router.put('/:id', auth, itemVariantController.updateItemVariantById);
router.delete('/:id', auth,itemVariantController.deleteItemVariantById);


module.exports = router;
