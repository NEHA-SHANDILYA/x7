const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');

const { auth, restrictTo } = require('../middleware/authMiddleware');


router.post('/',auth, inventoryController.createInventory);
router.get('/', auth, inventoryController.getInventories);
router.get('/:id', auth,inventoryController.getInventoryById);
router.put('/:id', auth, inventoryController.updateInventory);
router.delete('/:id', auth,inventoryController.deleteInventory);


module.exports = router;
