const express = require("express");
const controller = require("../controllers/contactController");
const requireDatabase = require("../middleware/requireDatabase");

const router = express.Router();

router.post("/", requireDatabase, controller.create);

module.exports = router;
