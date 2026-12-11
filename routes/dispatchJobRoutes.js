const express = require("express");
const router = express.Router();
const dispatchJobController = require("../controllers/dispatchJobController");
const pagination = require("../middleware/pagination");
const { auth, restrictTo } = require("../middleware/authMiddleware");

router.post("/", auth, dispatchJobController.createDispatchJob);
router.get("/", auth, dispatchJobController.getAllDispatchJobs);
router.get("/:id", auth, dispatchJobController.getDispatchJobById);
router.put("/:id", auth, dispatchJobController.updateDispatchJobById);
router.delete("/:id", auth, dispatchJobController.deleteDispatchJobById);

module.exports = router;
