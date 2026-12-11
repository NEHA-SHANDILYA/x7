const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');


// -----Authentication----

router.put('/updateFcmToken', authController.updateFcmToken);




module.exports = router;
