const express = require("express");
const merchantProfile = express.Router();
const { auth } = require("../../middleware/authMiddleware");
const profile = require("../../controllers/Merchants/profileController");

merchantProfile.post("/", auth, profile.createMerchant);
merchantProfile.get("/", auth, profile.getAll);
merchantProfile.get("/getAllPendings", auth, profile.getAllPendings);
merchantProfile.get("/getById", auth, profile.getById);
merchantProfile.get("/status", auth, profile.getByStatus);
merchantProfile.get(
    "/search",
    auth,
    profile.searchMerchants
);
merchantProfile.get("/:id", auth, profile.getById);
merchantProfile.put("/:id", auth, profile.updateMerchantById);
merchantProfile.put("/", auth, profile.updateMerchantById);
merchantProfile.delete("/", auth, profile.deleteByIds);
merchantProfile.post("/checkMerchantExists", profile.checkMerchantExists);

// business owner
merchantProfile.put("/businessOwner/:id", auth, profile.updateBusinessOwner);
// admin
merchantProfile.post("/admin", auth, profile.createMerchantWithOwner);



module.exports = merchantProfile;
