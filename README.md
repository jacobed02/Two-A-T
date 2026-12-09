# Two-A-T
a website for my cousins cleaning busniess to use for my term project in CSC372 and practice for real world applications.

## Online appointment booking

Bookings use Supabase so availability is shared between customers and overlapping appointments are rejected by the database.

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy the project's API URL and public anon key into `url` and `anonKey` in [`supabase-config.js`](./supabase-config.js). The anon key is intended for browser use; never put a service-role key in this file.
4. Publish the site using a static web host.
5. To review appointments, open the `owner_appointments` view in Supabase Table Editor and sort by `starts_at_eastern`. It includes the date/time, service, customer contact details, and service address.

Both listed services are configured as four-hour appointments. Customers can book any day of the week, on the hour from 8:00 AM through 5:00 PM Eastern Time; each appointment ends no later than 9:00 PM. The database uses `America/New_York`, so displayed and stored appointment times follow Eastern daylight-saving changes.
