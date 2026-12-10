const pool = require("../db/pool");

function requireDatabase(request, response, next) {
    if (!pool) {
        response.status(503).json({ error: "Online services are not configured. Please call (336) 870-6641." });
        return;
    }
    next();
}

module.exports = requireDatabase;
