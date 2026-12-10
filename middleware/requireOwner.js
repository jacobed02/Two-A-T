function requireOwner(request, response, next) {
    if (!request.session?.username) {
        response.status(401).json({ error: "Please sign in to manage appointments." });
        return;
    }
    next();
}

module.exports = requireOwner;
