const path = require("node:path");
const express = require("express");
const pool = require("./db/pool");
const createSessionMiddleware = require("./models/sessions");
const authRoutes = require("./routes/auth");
const bookingRoutes = require("./routes/bookings");
const contactRoutes = require("./routes/contacts");
const weatherRoutes = require("./routes/weather");

const app = express();
const port = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");
if (isProduction) app.set("trust proxy", 1);
app.use(express.json({ limit: "16kb" }));

const sessionMiddleware = createSessionMiddleware();
if (sessionMiddleware) app.use(sessionMiddleware);

app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/weather", weatherRoutes);

app.get("/", (request, response) => {
    response.sendFile(path.join(__dirname, "index.html"));
});

app.get("/admin", (request, response) => {
    response.sendFile(path.join(__dirname, "admin.html"));
});

app.get("/styles.css", (request, response) => {
    response.sendFile(path.join(__dirname, "styles.css"));
});

app.get("/script.js", (request, response) => {
    response.sendFile(path.join(__dirname, "script.js"));
});

app.get("/admin.css", (request, response) => {
    response.sendFile(path.join(__dirname, "admin.css"));
});

app.get("/admin.js", (request, response) => {
    response.sendFile(path.join(__dirname, "admin.js"));
});

app.use("/images", express.static(path.join(__dirname, "images"), { dotfiles: "deny" }));

app.use((error, request, response, next) => {
    if (response.headersSent) {
        next(error);
        return;
    }
    if (error.type === "entity.parse.failed") {
        response.status(400).json({ error: "Request body must be valid JSON." });
        return;
    }
    if (error.type === "entity.too.large") {
        response.status(413).json({ error: "Request body is too large." });
        return;
    }
    console.error("Request failed:", error.message);
    response.status(500).json({ error: "Something went wrong. Please try again." });
});

const server = app.listen(port, () => {
    console.log(`Two A T Cleaning Services is running on port ${port}.`);
    if (!pool) {
        console.warn("DATABASE_URL is not set. Booking, contact, and authentication APIs are unavailable.");
    }
    if (pool && (!process.env.OWNER_USERNAME || !process.env.OWNER_PASSWORD)) {
        console.warn("Set OWNER_USERNAME and OWNER_PASSWORD to enable the owner dashboard.");
    }
    if (pool && !process.env.SESSION_SECRET) {
        console.warn("SESSION_SECRET is unset. Login sessions will not survive a server restart.");
    }
});

async function shutdown() {
    server.close();
    if (pool) await pool.end();
    process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
