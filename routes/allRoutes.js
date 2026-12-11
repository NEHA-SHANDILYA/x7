const express = require("express");
const router = express.Router();

router.use("/auth", require("./authRoutes"));

router.use("/admins", require("./adminRoutes"));
router.use("/merchants", require("../routes/MerchantsRoutes/index"));
router.use("/customers", require("./customerRoutes"));
router.use("/drivers", require("./driverRoutes"));
router.use("/category", require("./categoryRoutes"));
router.use("/food-type", require("./foodTypeRoutes"));
router.use("/items", require("./itemRoutes"));
router.use("/itemVariant", require("./itemVariantRoutes"));
router.use("/inventory", require("./inventoryRoutes"));
router.use("/cart", require("./cartRoutes"));
router.use("/order", require("./orderRoutes"));
router.use("/payment", require("./paymentRoutes"));
router.use("/dispatchJob", require("./dispatchJobRoutes"));
router.use("/card", require("./customerCardRoutes"));
router.use("/catalog", require("./catalogRoutes"));
router.use("/promotionalCatalog", require("./promotionalCatalogRoutes"));
router.use("/upload", require("./uploadRoutes"));
router.use("/filter", require("./filterRoutes"));
router.use("/wallet", require("./walletRoutes"));
router.use("/message", require("./messageRoute"));
router.use("/review", require("./reviewRoutes"));
router.use("/business-staff", require("./businessStaffRoutes"));


module.exports = router;
