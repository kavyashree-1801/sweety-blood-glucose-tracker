
const pool = require("../config/db");

// GET PATIENTS ASSIGNED TO THE LOGGED-IN DOCTOR
const getAssignedPatients = async (req, res) => {
    try {
        const doctorId = req.user.id;

        const result = await pool.query(
            `SELECT
                u.id,
                u.name,
                u.email,
                dpa.assigned_at
             FROM doctor_patient_assignments dpa
             JOIN users u ON u.id = dpa.patient_id
             WHERE dpa.doctor_id = $1
             AND u.role = 'patient'
             ORDER BY u.name ASC`,
            [doctorId]
        );

        return res.status(200).json({
            count: result.rows.length,
            patients: result.rows
        });

    } catch (error) {
        console.error("Get assigned patients error:", error.message);

        return res.status(500).json({
            message: "Failed to fetch assigned patients."
        });
    }
};

// GET READINGS OF AN ASSIGNED PATIENT
const getPatientReadings = async (req, res) => {
    try {
        const doctorId = req.user.id;
        const patientId = parseInt(req.params.patientId, 10);

        if (!Number.isInteger(patientId) || patientId <= 0) {
            return res.status(400).json({
                message: "Invalid patient ID."
            });
        }

        // Verify that this patient is assigned to this doctor
        const assignment = await pool.query(
            `SELECT id
             FROM doctor_patient_assignments
             WHERE doctor_id = $1
             AND patient_id = $2`,
            [doctorId, patientId]
        );

        if (assignment.rows.length === 0) {
            return res.status(403).json({
                message: "Access denied. This patient is not assigned to you."
            });
        }

        // Fetch only this assigned patient's readings
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 20, 1),
            100
        );

        const offset = (page - 1) * limit;

        const countResult = await pool.query(
            `SELECT COUNT(*) AS total
             FROM readings
             WHERE user_id = $1`,
            [patientId]
        );

        const result = await pool.query(
            `SELECT
                id,
                user_id,
                TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                time_slot,
                value
             FROM readings
             WHERE user_id = $1
             ORDER BY reading_date DESC, id ASC
             LIMIT $2 OFFSET $3`,
            [patientId, limit, offset]
        );

        const totalCount = Number(countResult.rows[0].total);

        return res.status(200).json({
            patientId,
            count: result.rows.length,
            totalCount,
            page,
            limit,
            totalPages: Math.ceil(totalCount / limit),
            readings: result.rows
        });

    } catch (error) {
        console.error("Get patient readings error:", error.message);

        return res.status(500).json({
            message: "Failed to fetch patient readings."
        });
    }
};

module.exports = {
    getAssignedPatients,
    getPatientReadings
};
