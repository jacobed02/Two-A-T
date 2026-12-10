const bookings = require("../models/bookings");
const { validBooking, validDate, validId } = require("../utils/validation");

async function availability(request, response) {
    if (!validDate(request.query.date)) {
        response.status(400).json({ error: "Choose a valid date." });
        return;
    }
    try {
        const times = await bookings.getAvailability(request.query.date);
        response.json({ times });
    } catch (error) {
        console.error("Availability lookup failed:", error.message);
        response.status(500).json({ error: "We couldn't check availability. Please try again." });
    }
}

async function create(request, response) {
    const booking = request.body || {};
    if (!validBooking(booking)) {
        response.status(400).json({ error: "Please check your details and choose a valid appointment time." });
        return;
    }

    try {
        const id = await bookings.createBooking(booking);
        if (!id) {
            response.status(400).json({ error: "Choose a future appointment time." });
            return;
        }
        response.status(201).json({ id });
    } catch (error) {
        if (error.code === "23P01") {
            response.status(409).json({ error: "That time was just booked by someone else. Please choose another available time." });
            return;
        }
        console.error("Appointment booking failed:", error.message);
        response.status(500).json({ error: "We couldn't book your appointment. Please try again." });
    }
}

async function list(request, response) {
    try {
        response.json({ bookings: await bookings.listBookings() });
    } catch (error) {
        console.error("Booking list failed:", error.message);
        response.status(500).json({ error: "We couldn't load appointments. Please try again." });
    }
}

async function get(request, response) {
    if (!validId(request.params.id)) {
        response.status(400).json({ error: "Invalid appointment id." });
        return;
    }
    try {
        const booking = await bookings.getBooking(request.params.id);
        if (!booking) {
            response.status(404).json({ error: "Appointment not found." });
            return;
        }
        response.json({ booking });
    } catch (error) {
        console.error("Booking lookup failed:", error.message);
        response.status(500).json({ error: "We couldn't load that appointment. Please try again." });
    }
}

async function update(request, response) {
    const booking = request.body || {};
    if (!validId(request.params.id)) {
        response.status(400).json({ error: "Invalid appointment id." });
        return;
    }
    if (!validBooking(booking)) {
        response.status(400).json({ error: "Please check the appointment details." });
        return;
    }

    try {
        const id = await bookings.updateBooking(request.params.id, booking);
        if (!id) {
            response.status(404).json({ error: "Appointment not found or its new time is no longer in the future." });
            return;
        }
        response.json({ id });
    } catch (error) {
        if (error.code === "23P01") {
            response.status(409).json({ error: "That time is already booked. Choose another available time." });
            return;
        }
        console.error("Appointment update failed:", error.message);
        response.status(500).json({ error: "We couldn't update that appointment. Please try again." });
    }
}

async function remove(request, response) {
    if (!validId(request.params.id)) {
        response.status(400).json({ error: "Invalid appointment id." });
        return;
    }
    try {
        const id = await bookings.deleteBooking(request.params.id);
        if (!id) {
            response.status(404).json({ error: "Appointment not found." });
            return;
        }
        response.status(204).end();
    } catch (error) {
        console.error("Appointment cancellation failed:", error.message);
        response.status(500).json({ error: "We couldn't cancel that appointment. Please try again." });
    }
}

module.exports = { availability, create, get, list, remove, update };
