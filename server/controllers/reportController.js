
const pool = require("../config/db");

// Daily glucose report
const getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    const userId = req.user.id;

    if (!date) {
      return res.status(400).json({
        message: "Please provide a date. Example: ?date=2026-12-30",
      });
    }

    const result = await pool.query(
      `SELECT
          time_slot,
          value,
          reading_date
       FROM readings
       WHERE user_id = $1
       AND reading_date = $2
       ORDER BY
         CASE time_slot
           WHEN 'Morning' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
         END`,
      [userId, date]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        message: "No glucose readings found for this date.",
        date,
        readings: [],
        summary: {
          maximum: null,
          minimum: null,
          average: null,
          count: 0,
        },
      });
    }

    const values = result.rows.map((reading) => Number(reading.value));

    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const average = Number(
      (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
    );

    return res.status(200).json({
      date,
      readings: result.rows,
      summary: {
        maximum,
        minimum,
        average,
        count: values.length,
      },
    });
  } catch (error) {
    console.error("Daily report error:", error);
    return res.status(500).json({
      message: "Failed to generate daily report.",
    });
  }
};

// Month-to-date glucose report
const getMonthToDateReport = async (req, res) => {
  try {
    const { date } = req.query;
    const userId = req.user.id;

    if (!date) {
      return res.status(400).json({
        message: "Please provide a date. Example: ?date=2026-12-30",
      });
    }

    const startDate = `${date.substring(0, 7)}-01`;

    const result = await pool.query(
      `SELECT
          reading_date,
          time_slot,
          value
       FROM readings
       WHERE user_id = $1
       AND reading_date BETWEEN $2 AND $3
       ORDER BY reading_date ASC,
         CASE time_slot
           WHEN 'Morning' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
         END`,
      [userId, startDate, date]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        message: "No glucose readings found for this period.",
        startDate,
        endDate: date,
        readings: [],
        summary: {
          maximum: null,
          minimum: null,
          average: null,
          count: 0,
        },
      });
    }

    const values = result.rows.map((reading) => Number(reading.value));

    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const average = Number(
      (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
    );

    return res.status(200).json({
      startDate,
      endDate: date,
      readings: result.rows,
      summary: {
        maximum,
        minimum,
        average,
        count: values.length,
      },
    });
  } catch (error) {
    console.error("Month-to-date report error:", error);
    return res.status(500).json({
      message: "Failed to generate month-to-date report.",
    });
  }
};


const getPreviousMonthReport = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT
          reading_date,
          time_slot,
          value
       FROM readings
       WHERE user_id = $1
       AND reading_date >=
           date_trunc('month', CURRENT_DATE) - INTERVAL '1 month'
       AND reading_date <
           date_trunc('month', CURRENT_DATE)
       ORDER BY reading_date ASC,
         CASE time_slot
           WHEN 'Morning' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
         END`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        message: "No glucose readings found for the previous month.",
        readings: [],
        summary: {
          maximum: null,
          minimum: null,
          average: null,
          count: 0,
        },
      });
    }

    const values = result.rows.map((reading) => Number(reading.value));

    const maximum = Math.max(...values);
    const minimum = Math.min(...values);
    const average = Number(
      (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)
    );

    return res.status(200).json({
      readings: result.rows,
      summary: {
        maximum,
        minimum,
        average,
        count: values.length,
      },
    });
  } catch (error) {
    console.error("Previous month report error:", error);
    return res.status(500).json({
      message: "Failed to generate previous month report.",
    });
  }
};

module.exports = {
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthReport,
};
