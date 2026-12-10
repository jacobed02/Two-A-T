const appointmentTimes = new Set([
    "08:00", "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00", "17:00"
]);

function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function validText(value, min, max) {
    return typeof value === "string" && value.trim().length >= min && value.trim().length <= max;
}

function validEmail(value) {
    return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validBooking(booking) {
    return validText(booking.name, 1, 120) &&
        validEmail(booking.email) &&
        validText(booking.phone, 7, 30) &&
        validText(booking.address, 5, 500) &&
        ["Residential Cleaning", "Commercial Cleaning"].includes(booking.service) &&
        validDate(booking.date) &&
        appointmentTimes.has(booking.time);
}

function validId(value) {
    return typeof value === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

module.exports = { validBooking, validDate, validEmail, validId, validText };
