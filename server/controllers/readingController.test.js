
const pool = require("../config/db");

jest.mock("../config/db", () => ({
    query: jest.fn()
}));

const {
    addReading,
    getReadings,
    updateReading,
    deleteReading
} = require("./readingController");

describe("Reading Controller Tests", () => {
    let req;
    let res;

    beforeEach(() => {
        jest.clearAllMocks();

        req = {
            user: { id: 1 },
            body: {},
            params: {},
            query: {}
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
    });

    // ---------------- ADD READING ----------------

    describe("addReading", () => {
        const validReading = {
            reading_date: "2026-12-30",
            time_slot: "Morning",
            value: 120
        };

        const mockToday = () => ({
            rows: [{ today: "2026-12-31" }]
        });

        test("should reject missing glucose value", async () => {
            req.body = {
                reading_date: validReading.reading_date,
                time_slot: validReading.time_slot
            };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: "Please enter a glucose value."
            });
        });

        test("should reject glucose value below 40", async () => {
            req.body = { ...validReading, value: 39 };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject glucose value above 600", async () => {
            req.body = { ...validReading, value: 601 };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject decimal glucose value", async () => {
            req.body = { ...validReading, value: 120.5 };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject missing date or time slot", async () => {
            req.body = { value: 120 };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: "Date and time slot are required."
            });
        });

        test("should reject invalid time slot", async () => {
            req.body = {
                ...validReading,
                time_slot: "Night"
            };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject invalid date format", async () => {
            req.body = {
                ...validReading,
                reading_date: "30-12-2026"
            };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject invalid calendar date", async () => {
            req.body = {
                ...validReading,
                reading_date: "2026-02-30"
            };

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject future date", async () => {
            req.body = {
                ...validReading,
                reading_date: "2027-01-01"
            };

            pool.query.mockResolvedValueOnce({
                rows: [{ today: "2026-12-31" }]
            });

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: "Date cannot be in the future."
            });
        });

        test("should reject duplicate time slot", async () => {
            req.body = validReading;

            pool.query
                .mockResolvedValueOnce(mockToday())
                .mockResolvedValueOnce({
                    rows: [{ id: 10 }]
                });

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(409);
        });

        test("should reject more than four readings per day", async () => {
            req.body = validReading;

            pool.query
                .mockResolvedValueOnce(mockToday())
                .mockResolvedValueOnce({ rows: [] })
                .mockResolvedValueOnce({
                    rows: [{ count: "4" }]
                });

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: "You can add only 4 readings per day."
            });
        });

        test("should successfully add a reading", async () => {
            req.body = validReading;

            const insertedReading = {
                id: 1,
                user_id: 1,
                reading_date: "2026-12-30",
                time_slot: "Morning",
                value: 120
            };

            pool.query
                .mockResolvedValueOnce(mockToday())
                .mockResolvedValueOnce({ rows: [] })
                .mockResolvedValueOnce({
                    rows: [{ count: "2" }]
                })
                .mockResolvedValueOnce({
                    rows: [insertedReading]
                });

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith({
                message: "Reading added successfully.",
                reading: insertedReading
            });
        });

        test("should return 500 when database fails", async () => {
            req.body = validReading;

            pool.query.mockRejectedValueOnce(
                new Error("Database error")
            );

            const consoleSpy = jest
                .spyOn(console, "error")
                .mockImplementation(() => {});

            await addReading(req, res);

            expect(res.status).toHaveBeenCalledWith(500);

            consoleSpy.mockRestore();
        });
    });

    // ---------------- GET READINGS ----------------

    describe("getReadings", () => {
        test("should fetch readings with pagination", async () => {
            pool.query
                .mockResolvedValueOnce({
                    rows: [{ total: "2" }]
                })
                .mockResolvedValueOnce({
                    rows: [
                        { id: 1, value: 120 },
                        { id: 2, value: 140 }
                    ]
                });

            await getReadings(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                count: 2,
                totalCount: 2,
                page: 1,
                limit: 20,
                totalPages: 1,
                readings: [
                    { id: 1, value: 120 },
                    { id: 2, value: 140 }
                ]
            });
        });

        test("should fetch readings for a specific date", async () => {
            req.query.date = "2026-12-30";

            pool.query
                .mockResolvedValueOnce({
                    rows: [{ total: "1" }]
                })
                .mockResolvedValueOnce({
                    rows: [{ id: 1, value: 120 }]
                });

            await getReadings(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json.mock.calls[0][0].totalCount).toBe(1);
        });

        test("should return 500 when database fails", async () => {
            pool.query.mockRejectedValueOnce(
                new Error("Database error")
            );

            const consoleSpy = jest
                .spyOn(console, "error")
                .mockImplementation(() => {});

            await getReadings(req, res);

            expect(res.status).toHaveBeenCalledWith(500);

            consoleSpy.mockRestore();
        });
    });

    // ---------------- UPDATE READING ----------------

    describe("updateReading", () => {
        const validUpdate = {
            reading_date: "2026-12-30",
            time_slot: "Morning",
            value: 130
        };

        beforeEach(() => {
            req.params.id = 1;
        });

        test("should reject missing glucose value", async () => {
            req.body = {
                reading_date: validUpdate.reading_date,
                time_slot: validUpdate.time_slot
            };

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject invalid glucose value", async () => {
            req.body = { ...validUpdate, value: 700 };

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should reject invalid time slot", async () => {
            req.body = {
                ...validUpdate,
                time_slot: "Night"
            };

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(400);
        });

        test("should return 404 if reading does not belong to user", async () => {
            req.body = validUpdate;

            pool.query
                .mockResolvedValueOnce({
                    rows: [{ today: "2026-12-31" }]
                })
                .mockResolvedValueOnce({
                    rows: []
                });

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
        });

        test("should reject duplicate time slot", async () => {
            req.body = validUpdate;

            pool.query
                .mockResolvedValueOnce({
                    rows: [{ today: "2026-12-31" }]
                })
                .mockResolvedValueOnce({
                    rows: [{ id: 1 }]
                })
                .mockResolvedValueOnce({
                    rows: [{ id: 2 }]
                });

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(409);
        });

        test("should successfully update reading", async () => {
            req.body = validUpdate;

            const updatedReading = {
                id: 1,
                user_id: 1,
                reading_date: "2026-12-30",
                time_slot: "Morning",
                value: 130
            };

            pool.query
                .mockResolvedValueOnce({
                    rows: [{ today: "2026-12-31" }]
                })
                .mockResolvedValueOnce({
                    rows: [{ id: 1 }]
                })
                .mockResolvedValueOnce({
                    rows: []
                })
                .mockResolvedValueOnce({
                    rows: [updatedReading]
                });

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                message: "Reading updated successfully.",
                reading: updatedReading
            });
        });

        test("should return 500 when database fails", async () => {
            req.body = validUpdate;

            pool.query.mockRejectedValueOnce(
                new Error("Database error")
            );

            const consoleSpy = jest
                .spyOn(console, "error")
                .mockImplementation(() => {});

            await updateReading(req, res);

            expect(res.status).toHaveBeenCalledWith(500);

            consoleSpy.mockRestore();
        });
    });

    // ---------------- DELETE READING ----------------

    describe("deleteReading", () => {
        beforeEach(() => {
            req.params.id = 1;
        });

        test("should return 404 if reading is not found", async () => {
            pool.query.mockResolvedValueOnce({
                rows: []
            });

            await deleteReading(req, res);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({
                message: "Reading not found."
            });
        });

        test("should successfully delete reading", async () => {
            pool.query.mockResolvedValueOnce({
                rows: [{ id: 1 }]
            });

            await deleteReading(req, res);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                message: "Reading deleted successfully."
            });
        });

        test("should return 500 when database fails", async () => {
            pool.query.mockRejectedValueOnce(
                new Error("Database error")
            );

            const consoleSpy = jest
                .spyOn(console, "error")
                .mockImplementation(() => {});

            await deleteReading(req, res);

            expect(res.status).toHaveBeenCalledWith(500);

            consoleSpy.mockRestore();
        });
    });
});
