const express = require("express");
const controller = require("../controllers/bookingsController");
const requireDatabase = require("../middleware/requireDatabase");
const requireOwner = require("../middleware/requireOwner");

const router = express.Router();

router.get("/availability", requireDatabase, controller.availability);
router.get("/", requireDatabase, requireOwner, controller.list);
router.get("/:id", requireDatabase, requireOwner, controller.get);
router.post("/", requireDatabase, controller.create);
router.put("/:id", requireDatabase, requireOwner, controller.update);
router.delete("/:id", requireDatabase, requireOwner, controller.remove);

module.exports = router;
