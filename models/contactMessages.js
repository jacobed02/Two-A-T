const pool = require("../db/pool");

async function createContactMessage({ name, email, message }) {
    await pool.query(
        `INSERT INTO public.contact_messages (customer_name, email, message)
         VALUES ($1, $2, $3)`,
        [name.trim(), email.trim(), message.trim()]
    );
}

module.exports = { createContactMessage };
