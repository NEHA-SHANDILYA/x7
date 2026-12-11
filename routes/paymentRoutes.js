const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const pagination = require('../middleware/pagination');
const { auth, restrictTo } = require('../middleware/authMiddleware');


router.post('/', auth, paymentController.createPayment);
router.get('/', auth, paymentController.getAllPayments);
router.get('/:id', auth, paymentController.getPaymentById);
router.put('/:id', auth, paymentController.updatePaymentById);
router.delete('/:id', auth, paymentController.deletePaymentById);


module.exports = router;
