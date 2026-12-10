const connectPgSimple = require("connect-pg-simple");
const session = require("express-session");
const pool = require("../db/pool");

function createSessionMiddleware() {
    if (!pool) return null;

    const PgStore = connectPgSimple(session);
    return session({
        name: "twoat.sid",
        secret: process.env.SESSION_SECRET || require("node:crypto").randomBytes(32).toString("hex"),
        resave: false,
        saveUninitialized: false,
        store: new PgStore({
            pool,
            tableName: "user_sessions",
            createTableIfMissing: true,
            pruneSessionInterval: 15 * 60
        }),
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 8 * 60 * 60 * 1000
        }
    });
}

module.exports = createSessionMiddleware;
