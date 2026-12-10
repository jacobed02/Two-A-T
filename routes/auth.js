const express = require("express");
const rateLimit = require("express-rate-limit");
const controller = require("../controllers/authController");
const requireDatabase = require("../middleware/requireDatabase");

const router = express.Router();
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Please wait 15 minutes and try again." }
});

router.get("/me", controller.me);
router.post("/login", loginLimiter, requireDatabase, controller.login);
router.post("/logout", controller.logout);

module.exports = router;
