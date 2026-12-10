const pool = require("../db/pool");

const bookingFields = `
    id,
    customer_name AS name,
    email,
    phone,
    service_address AS address,
    service,
    to_char(starts_at AT TIME ZONE 'America/New_York', 'YYYY-MM-DD') AS date,
    to_char(starts_at AT TIME ZONE 'America/New_York', 'HH24:MI') AS time,
    starts_at,
    ends_at,
    created_at`;

async function getAvailability(date) {
    const result = await pool.query(
        `WITH candidate_slots AS (
            SELECT ($1::date + make_time(slot_hour, 0, 0))
                AT TIME ZONE 'America/New_York' AS starts_at
            FROM generate_series(8, 17) AS hours(slot_hour)
        )
        SELECT to_char(candidate.starts_at AT TIME ZONE 'America/New_York', 'HH24:MI') AS start_time
        FROM candidate_slots AS candidate
        WHERE $1::date >= (now() AT TIME ZONE 'America/New_York')::date
          AND candidate.starts_at > now()
          AND NOT EXISTS (
              SELECT 1
              FROM public.bookings AS booking
              WHERE tstzrange(booking.starts_at, booking.ends_at, '[)')
                && tstzrange(candidate.starts_at, candidate.starts_at + interval '4 hours', '[)')
          )
        ORDER BY candidate.starts_at`,
        [date]
    );
    return result.rows.map((row) => row.start_time);
}

async function createBooking(booking) {
    const result = await pool.query(
        `INSERT INTO public.bookings (
            customer_name, email, phone, service_address, service, starts_at, ends_at
        )
        SELECT $1, $2, $3, $4, $5,
            appointment.start_at,
            appointment.start_at + interval '4 hours'
        FROM (
            SELECT ($6::date + $7::time) AT TIME ZONE 'America/New_York' AS start_at
        ) AS appointment
        WHERE appointment.start_at > now()
        RETURNING id`,
        [booking.name.trim(), booking.email.trim(), booking.phone.trim(), booking.address.trim(), booking.service, booking.date, booking.time]
    );
    return result.rows[0]?.id || null;
}

async function listBookings() {
    const result = await pool.query(
        `SELECT ${bookingFields}
         FROM public.bookings
         ORDER BY starts_at DESC`
    );
    return result.rows;
}

async function getBooking(id) {
    const result = await pool.query(
        `SELECT ${bookingFields}
         FROM public.bookings
         WHERE id = $1`,
        [id]
    );
    return result.rows[0] || null;
}

async function updateBooking(id, booking) {
    const result = await pool.query(
        `UPDATE public.bookings AS saved
         SET customer_name = $1,
             email = $2,
             phone = $3,
             service_address = $4,
             service = $5,
             starts_at = appointment.start_at,
             ends_at = appointment.start_at + interval '4 hours'
         FROM (
             SELECT ($6::date + $7::time) AT TIME ZONE 'America/New_York' AS start_at
         ) AS appointment
         WHERE saved.id = $8
           AND appointment.start_at > now()
         RETURNING saved.id`,
        [booking.name.trim(), booking.email.trim(), booking.phone.trim(), booking.address.trim(), booking.service, booking.date, booking.time, id]
    );
    return result.rows[0]?.id || null;
}

async function deleteBooking(id) {
    const result = await pool.query(
        "DELETE FROM public.bookings WHERE id = $1 RETURNING id",
        [id]
    );
    return result.rows[0]?.id || null;
}

module.exports = { createBooking, deleteBooking, getAvailability, getBooking, listBookings, updateBooking };
