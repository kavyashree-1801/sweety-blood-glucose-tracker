
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    getAssignedPatients,
    getPatientReadings
} = require("../controllers/doctorController");

// All doctor routes require authentication and doctor role
router.use(authMiddleware);
router.use(roleMiddleware("doctor"));

// GET assigned patients
router.get("/patients", getAssignedPatients);

// GET readings of a specific assigned patient
router.get("/patients/:patientId/readings", getPatientReadings);

module.exports = router;
