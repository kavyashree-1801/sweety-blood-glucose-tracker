
const jwt = require("jsonwebtoken");

const authMiddleware = require("../authMiddleware");
const roleMiddleware = require("../roleMiddleware");

describe("Authentication Middleware", () => {
    const secret = "test_secret_for_jest_only";

    let req;
    let res;
    let next;

    beforeEach(() => {
        process.env.JWT_SECRET = secret;

        req = {
            headers: {}
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };

        next = jest.fn();
    });

    test("should return 401 when Authorization header is missing", () => {
        authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            message: "Access denied. Please login."
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should return 401 when Authorization header is not Bearer token", () => {
        req.headers.authorization = "Basic sometoken";

        authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(next).not.toHaveBeenCalled();
    });

    test("should accept a valid JWT token", () => {
        const payload = {
            id: 7,
            role: "patient"
        };

        const token = jwt.sign(payload, secret);

        req.headers.authorization = `Bearer ${token}`;

        authMiddleware(req, res, next);

        expect(req.user.id).toBe(7);
        expect(req.user.role).toBe("patient");

        expect(next).toHaveBeenCalledTimes(1);
    });

    test("should return 401 for an invalid token", () => {
        req.headers.authorization = "Bearer invalid.token.value";

        authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid or expired token."
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should return 401 for an expired token", () => {
        const token = jwt.sign(
            {
                id: 7,
                role: "patient"
            },
            secret,
            {
                expiresIn: "-1s"
            }
        );

        req.headers.authorization = `Bearer ${token}`;

        authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            message: "Invalid or expired token."
        });

        expect(next).not.toHaveBeenCalled();
    });
});

describe("Role Middleware", () => {
    let req;
    let res;
    let next;

    beforeEach(() => {
        req = {};

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };

        next = jest.fn();
    });

    test("should return 401 when user role is missing", () => {
        req.user = {
            id: 7
        };

        roleMiddleware("doctor")(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);

        expect(res.json).toHaveBeenCalledWith({
            message: "Authentication required."
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should return 403 when role is not permitted", () => {
        req.user = {
            id: 7,
            role: "patient"
        };

        roleMiddleware("doctor")(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);

        expect(res.json).toHaveBeenCalledWith({
            message: "Access denied. You do not have permission."
        });

        expect(next).not.toHaveBeenCalled();
    });

    test("should allow a doctor role", () => {
        req.user = {
            id: 8,
            role: "doctor"
        };

        roleMiddleware("doctor")(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);

        expect(res.status).not.toHaveBeenCalled();
    });

    test("should allow a patient role", () => {
        req.user = {
            id: 7,
            role: "patient"
        };

        roleMiddleware("patient")(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
    });

    test("should allow multiple permitted roles", () => {
        req.user = {
            id: 7,
            role: "patient"
        };

        roleMiddleware("doctor", "patient")(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
    });
});
