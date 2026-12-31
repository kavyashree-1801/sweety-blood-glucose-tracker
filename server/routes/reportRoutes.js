
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    getDailyReport,
    getMonthToDateReport,
    getPreviousMonthReport,
} = require("../controllers/reportController");

// Patient-only report access
router.get(
    "/daily",
    authMiddleware,
    roleMiddleware("patient"),
    getDailyReport
);

router.get(
    "/month-to-date",
    authMiddleware,
    roleMiddleware("patient"),
    getMonthToDateReport
);

router.get(
    "/previous-month",
    authMiddleware,
    roleMiddleware("patient"),
    getPreviousMonthReport
);

module.exports = router;
