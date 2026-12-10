const { timingSafeEqual } = require("node:crypto");

function equalSecret(actual, expected) {
    if (typeof actual !== "string" || typeof expected !== "string") return false;
    const actualBuffer = Buffer.from(actual);
    const expectedBuffer = Buffer.from(expected);
    return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

async function login(request, response) {
    const username = request.body?.username;
    const password = request.body?.password;
    if (!process.env.OWNER_USERNAME || !process.env.OWNER_PASSWORD) {
        response.status(503).json({ error: "Owner login is not configured on the server." });
        return;
    }
    if (!request.session) {
        response.status(503).json({ error: "Authentication requires a configured database." });
        return;
    }
    if (!equalSecret(username, process.env.OWNER_USERNAME) || !equalSecret(password, process.env.OWNER_PASSWORD)) {
        response.status(401).json({ error: "Incorrect username or password." });
        return;
    }

    try {
        await new Promise((resolve, reject) => {
            request.session.regenerate((error) => error ? reject(error) : resolve());
        });
        request.session.username = process.env.OWNER_USERNAME;
        response.json({ authenticated: true, username: request.session.username });
    } catch (error) {
        console.error("Owner login failed:", error.message);
        response.status(500).json({ error: "We couldn't sign you in. Please try again." });
    }
}

function me(request, response) {
    response.json({
        authenticated: Boolean(request.session?.username),
        username: request.session?.username || null
    });
}

async function logout(request, response) {
    if (!request.session) {
        response.json({ loggedOut: true });
        return;
    }
    try {
        await new Promise((resolve, reject) => {
            request.session.destroy((error) => error ? reject(error) : resolve());
        });
        response.clearCookie("twoat.sid", {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production"
        });
        response.json({ loggedOut: true });
    } catch (error) {
        console.error("Owner logout failed:", error.message);
        response.status(500).json({ error: "We couldn't sign you out. Please try again." });
    }
}

module.exports = { login, logout, me };
