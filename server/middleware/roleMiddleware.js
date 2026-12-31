
const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            if (!req.user || !req.user.role) {
                return res.status(401).json({
                    message: "Authentication required."
                });
            }

            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    message: "Access denied. You do not have permission."
                });
            }

            next();

        } catch (error) {
            console.error("Role middleware error:", error.message);

            return res.status(500).json({
                message: "Server error while checking permissions."
            });
        }
    };
};

module.exports = roleMiddleware;
