
const pool = require("../config/db");

const VALID_SLOTS = [
    "Morning",
    "After breakfast",
    "After lunch",
    "After dinner"
];

// Validate YYYY-MM-DD and ensure it is a real calendar date
const isValidDateString = (dateString) => {
    if (typeof dateString !== "string") {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }

    const [year, month, day] = dateString.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
};

// Get today's date directly from PostgreSQL as YYYY-MM-DD
const getTodayDate = async () => {
    const result = await pool.query(
        `SELECT TO_CHAR(CURRENT_DATE, 'YYYY-MM-DD') AS today`
    );

    return result.rows[0].today;
};

// ADD READING
const addReading = async (req, res) => {
    try {
        const { reading_date, time_slot, value } = req.body;
        const userId = req.user.id;

        if (value === undefined || value === null || value === "") {
            return res.status(400).json({
                message: "Please enter a glucose value."
            });
        }

        if (
            !Number.isInteger(Number(value)) ||
            Number(value) < 40 ||
            Number(value) > 600
        ) {
            return res.status(400).json({
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        if (!reading_date || !time_slot) {
            return res.status(400).json({
                message: "Date and time slot are required."
            });
        }

        if (!VALID_SLOTS.includes(time_slot)) {
            return res.status(400).json({
                message: "Please select a valid time slot."
            });
        }

        // Validate date format and actual calendar date
        if (!isValidDateString(reading_date)) {
            return res.status(400).json({
                message: "Please enter a valid date."
            });
        }

        // Prevent future dates
        const todayDate = await getTodayDate();

        if (reading_date > todayDate) {
            return res.status(400).json({
                message: "Date cannot be in the future."
            });
        }

        // Check duplicate slot
        const existing = await pool.query(
            `SELECT id
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3`,
            [userId, reading_date, time_slot]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({
                message: `You already have a ${time_slot} reading for this date.`
            });
        }

        // Check maximum 4 readings per day
        const countResult = await pool.query(
            `SELECT COUNT(*) AS count
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2`,
            [userId, reading_date]
        );

        if (Number(countResult.rows[0].count) >= 4) {
            return res.status(400).json({
                message: "You can add only 4 readings per day."
            });
        }

        // Insert reading
        const result = await pool.query(
            `INSERT INTO readings
             (user_id, reading_date, time_slot, value)
             VALUES ($1, $2, $3, $4)
             RETURNING
                id,
                user_id,
                TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                time_slot,
                value`,
            [userId, reading_date, time_slot, Number(value)]
        );

        return res.status(201).json({
            message: "Reading added successfully.",
            reading: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: `You already have a ${req.body.time_slot} reading for this date.`
            });
        }

        console.error("Add reading error:", error.message);

        return res.status(500).json({
            message: "Server error while adding reading."
        });
    }
};

// GET READINGS WITH PAGINATION
const getReadings = async (req, res) => {
    try {
        const userId = req.user.id;
        const { date } = req.query;

        // Pagination parameters
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 20, 1),
            100
        );

        const offset = (page - 1) * limit;

        let countQuery;
        let readingsQuery;
        let countParams;
        let readingsParams;

        if (date) {
            // Count readings for selected date
            countQuery = `
                SELECT COUNT(*) AS total
                FROM readings
                WHERE user_id = $1
                AND reading_date = $2
            `;

            countParams = [userId, date];

            // Fetch paginated readings for selected date
            readingsQuery = `
                SELECT
                    id,
                    user_id,
                    TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                    time_slot,
                    value
                FROM readings
                WHERE user_id = $1
                AND reading_date = $2
                ORDER BY reading_date DESC, id ASC
                LIMIT $3 OFFSET $4
            `;

            readingsParams = [userId, date, limit, offset];

        } else {
            // Count all readings of logged-in user
            countQuery = `
                SELECT COUNT(*) AS total
                FROM readings
                WHERE user_id = $1
            `;

            countParams = [userId];

            // Fetch paginated readings
            readingsQuery = `
                SELECT
                    id,
                    user_id,
                    TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                    time_slot,
                    value
                FROM readings
                WHERE user_id = $1
                ORDER BY reading_date DESC, id ASC
                LIMIT $2 OFFSET $3
            `;

            readingsParams = [userId, limit, offset];
        }

        // Get total number of readings
        const countResult = await pool.query(
            countQuery,
            countParams
        );

        const totalCount = Number(countResult.rows[0].total);
        const totalPages = Math.ceil(totalCount / limit);

        // Get current page readings
        const result = await pool.query(
            readingsQuery,
            readingsParams
        );

        return res.status(200).json({
            count: result.rows.length,
            totalCount,
            page,
            limit,
            totalPages,
            readings: result.rows
        });

    } catch (error) {
        console.error("Get readings error:", error.message);

        return res.status(500).json({
            message: "Server error while fetching readings."
        });
    }
};

// UPDATE READING
const updateReading = async (req, res) => {
    try {
        const { id } = req.params;
        const { reading_date, time_slot, value } = req.body;
        const userId = req.user.id;

        if (value === undefined || value === null || value === "") {
            return res.status(400).json({
                message: "Please enter a glucose value."
            });
        }

        if (
            !Number.isInteger(Number(value)) ||
            Number(value) < 40 ||
            Number(value) > 600
        ) {
            return res.status(400).json({
                message: "Value must be between 40 and 600 mg/dl."
            });
        }

        if (!reading_date || !time_slot) {
            return res.status(400).json({
                message: "Date and time slot are required."
            });
        }

        if (!VALID_SLOTS.includes(time_slot)) {
            return res.status(400).json({
                message: "Please select a valid time slot."
            });
        }

        // Validate date format and actual calendar date
        if (!isValidDateString(reading_date)) {
            return res.status(400).json({
                message: "Please enter a valid date."
            });
        }

        // Prevent future dates
        const todayDate = await getTodayDate();

        if (reading_date > todayDate) {
            return res.status(400).json({
                message: "Date cannot be in the future."
            });
        }

        // Ensure reading belongs to logged-in user
        const ownReading = await pool.query(
            `SELECT id
             FROM readings
             WHERE id = $1
             AND user_id = $2`,
            [id, userId]
        );

        if (ownReading.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        // Check duplicate slot excluding current reading
        const duplicate = await pool.query(
            `SELECT id
             FROM readings
             WHERE user_id = $1
             AND reading_date = $2
             AND time_slot = $3
             AND id <> $4`,
            [userId, reading_date, time_slot, id]
        );

        if (duplicate.rows.length > 0) {
            return res.status(409).json({
                message: `You already have a ${time_slot} reading for this date.`
            });
        }

        // Update reading
        const result = await pool.query(
            `UPDATE readings
             SET reading_date = $1,
                 time_slot = $2,
                 value = $3
             WHERE id = $4
             AND user_id = $5
             RETURNING
                id,
                user_id,
                TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                time_slot,
                value`,
            [reading_date, time_slot, Number(value), id, userId]
        );

        return res.status(200).json({
            message: "Reading updated successfully.",
            reading: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "A reading already exists for this time slot and date."
            });
        }

        console.error("Update reading error:", error.message);

        return res.status(500).json({
            message: "Server error while updating reading."
        });
    }
};

// DELETE READING
const deleteReading = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const result = await pool.query(
            `DELETE FROM readings
             WHERE id = $1
             AND user_id = $2
             RETURNING id`,
            [id, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Reading not found."
            });
        }

        return res.status(200).json({
            message: "Reading deleted successfully."
        });

    } catch (error) {
        console.error("Delete reading error:", error.message);

        return res.status(500).json({
            message: "Server error while deleting reading."
        });
    }
};

module.exports = {
    addReading,
    getReadings,
    updateReading,
    deleteReading
};
