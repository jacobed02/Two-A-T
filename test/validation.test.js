const test = require("node:test");
const assert = require("node:assert/strict");
const { validBooking, validDate, validEmail, validId } = require("../utils/validation");

const booking = {
    name: "Jordan Example",
    email: "jordan@example.com",
    phone: "336-555-0123",
    address: "100 Main Street, Greensboro, NC",
    service: "Residential Cleaning",
    date: "2027-01-15",
    time: "09:00"
};

test("validates real calendar dates, including leap days", () => {
    assert.equal(validDate("2028-02-29"), true);
    assert.equal(validDate("2027-02-29"), false);
    assert.equal(validDate("2027-2-09"), false);
});

test("accepts only well-formed email addresses", () => {
    assert.equal(validEmail("jordan@example.com"), true);
    assert.equal(validEmail("not-an-email"), false);
});

test("validates complete bookings and only supported appointment hours", () => {
    assert.equal(validBooking(booking), true);
    assert.equal(validBooking({ ...booking, time: "09:30" }), false);
    assert.equal(validBooking({ ...booking, service: "Window Washing" }), false);
});

test("accepts standard UUID identifiers only", () => {
    assert.equal(validId("f47ac10b-58cc-4372-a567-0e02b2c3d479"), true);
    assert.equal(validId("../bookings"), false);
});
