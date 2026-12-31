
const pool = require("../config/db");

const DEMO_EMAIL = "sweety@example.com";

const seed = async () => {
  try {
    // Find the existing demo user
    const userResult = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [DEMO_EMAIL]
    );

    if (userResult.rows.length === 0) {
      console.error(`Demo user ${DEMO_EMAIL} not found.`);
      process.exitCode = 1;
      return;
    }

    const userId = userResult.rows[0].id;

    // Insert sample readings without duplicating existing entries
    const result = await pool.query(
      `
      WITH samples(days_ago, time_slot, value) AS (
        VALUES
          (0, 'Morning', 132),
          (0, 'After breakfast', 158),
          (0, 'After lunch', 146),
          (0, 'After dinner', 171),

          (1, 'Morning', 125),
          (1, 'After breakfast', 149),
          (1, 'After lunch', 138),
          (1, 'After dinner', 164),

          (2, 'Morning', 118),
          (2, 'After breakfast', 142),
          (2, 'After lunch', 155),
          (2, 'After dinner', 160),

          (3, 'Morning', 128),
          (3, 'After breakfast', 151),
          (3, 'After lunch', 143),
          (3, 'After dinner', 169),

          (4, 'Morning', 121),
          (4, 'After breakfast', 145),
          (4, 'After lunch', 150),
          (4, 'After dinner', 162)
      )
      INSERT INTO readings (user_id, reading_date, time_slot, value)
      SELECT
        $1,
        CURRENT_DATE - samples.days_ago,
        samples.time_slot,
        samples.value
      FROM samples
      WHERE NOT EXISTS (
        SELECT 1
        FROM readings r
        WHERE r.user_id = $1
          AND r.reading_date = CURRENT_DATE - samples.days_ago
          AND r.time_slot = samples.time_slot
      )
      RETURNING id;
      `,
      [userId]
    );

    console.log(
      `Seed completed. ${result.rowCount} new readings inserted for ${DEMO_EMAIL}.`
    );
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

seed();
