const express = require("express");
const { getMenu } = require("../controllers/menuController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getMenu);

module.exports = router;
