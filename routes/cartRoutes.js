const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');

const { auth, restrictTo } = require('../middleware/authMiddleware');


router.post('/', auth, cartController.addCartItem);
router.get('/', auth, cartController.getAllCartItems);
router.get('/:id', auth, cartController.getCartItemById);
router.put('/:id', auth, cartController.updateCartItemById);
router.delete('/:id', auth, cartController.deleteCartItemById);
router.delete('/deleteAll/:customerId', auth, cartController.deleteAllCartItems);


module.exports = router;
