const express = require("express");
const merchantBankRoutes = express.Router();

const { auth } = require("../../middleware/authMiddleware");
const bankController = require("../../controllers/Merchants/bankDetailController");


merchantBankRoutes.post("/", auth, bankController.createBankDetail);
merchantBankRoutes.get(
  "/:merchantId",
  auth,
  bankController.getBankDetailsByMerchant
);

merchantBankRoutes.get(
  "/primary/:id",
  auth,
  bankController.getPrimaryBankDetail
);

merchantBankRoutes.put(
  "/:id",
  auth,
  bankController.updateBankDetail
);

merchantBankRoutes.delete(
  "/:id",
  auth,
  bankController.deleteBankDetail
);

module.exports = merchantBankRoutes;
