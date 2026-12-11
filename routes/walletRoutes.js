const express = require("express");
const router = express.Router();
const { auth } = require("../middleware/authMiddleware");
const walletController = require("../controllers/walletController")

router.post("/", auth, walletController.createWallet);
router.get("/", auth, walletController.getWallet);
router.get("/:id", auth, walletController.getWalletById);
router.put("/:id", auth, walletController.updateWallet);
router.delete("/:id", auth, walletController.deleteWallet);

module.exports = router;