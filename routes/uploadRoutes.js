const express = require("express");
const router = express.Router();
const { upload, single, multiple } = require("../utils/upload");

router.post("/single", upload.single("file"), single);
router.post("/multiple", upload.array("files", 10), multiple);

module.exports = router;
