
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    addReading,
    getReadings,
    updateReading,
    deleteReading
} = require("../controllers/readingController");

// All reading routes require login
router.use(authMiddleware);

// Patients can view their own readings
router.get("/", roleMiddleware("patient"), getReadings);

// Only patients can add readings
router.post("/", roleMiddleware("patient"), addReading);

// Only patients can update their own readings
router.put("/:id", roleMiddleware("patient"), updateReading);

// Only patients can delete their own readings
router.delete("/:id", roleMiddleware("patient"), deleteReading);

module.exports = router;
