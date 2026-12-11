const express = require('express');
const router = express.Router();
const cardController = require('../controllers/customerCardController');

const { auth, restrictTo } = require('../middleware/authMiddleware');


router.post('/',auth, cardController.addCustomerCard);
router.get('/', auth, cardController.getAllCards);
router.get('/:id', auth,cardController.getCardById);
router.put('/:id', auth, cardController.updateCardById);
router.delete('/:id', auth,cardController.deleteCardById);


module.exports = router;
