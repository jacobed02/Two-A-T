const contactMessages = require("../models/contactMessages");
const { validEmail, validText } = require("../utils/validation");

async function create(request, response) {
    const { name, email, message } = request.body || {};
    if (!validText(name, 1, 120) || !validEmail(email) || !validText(message, 1, 2000)) {
        response.status(400).json({ error: "Please check your name, email, and message." });
        return;
    }

    try {
        await contactMessages.createContactMessage({ name, email, message });
        response.status(201).json({ received: true });
    } catch (error) {
        console.error("Contact message save failed:", error.message);
        response.status(500).json({ error: "We couldn't send your message. Please try again." });
    }
}

module.exports = { create };
