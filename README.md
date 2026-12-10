# Two A T Cleaning Services

Responsive cleaning-services website with online booking, a Neon PostgreSQL database, an owner dashboard, and a live local weather forecast.

## Application and architecture

- **Frontend:** Semantic HTML, responsive CSS, and vanilla JavaScript with accessible form labels, status announcements, and keyboard-operable controls.
- **Backend:** Node.js and Express, separated into `routes/`, `controllers/`, and `models/`.
- **Database:** Neon PostgreSQL stores appointments and contact messages. Booking time overlaps are rejected by a database exclusion constraint.
- **Authentication:** Owner login uses server-side sessions stored in Neon. Session cookies are HTTP-only and same-site; login attempts are rate-limited.
- **External API:** Open-Meteo provides a forecast for the service area when a customer chooses a date. Only configured coordinates and the date are sent; customer details and addresses are not shared. The default forecast location is Greensboro, NC.

## Local setup

1. Run [`db/schema.sql`](./db/schema.sql) in the Neon SQL Editor.
2. Keep the existing private `.env` file and add the owner login values below. The application reads `supabase/.env` or a root `.env`; a root `.env` takes precedence. `.env` files are ignored by Git.
3. Install and start the application:

   ```sh
   npm install
   npm start
   ```

4. Open `http://localhost:3000`. The customer site is at `/`; the owner portal is at `/admin`.
5. Run checks with `npm test` and `npm run check`.

Add these values to the private `.env` file, retaining your existing Neon `DATABASE_URL`:

```env
OWNER_USERNAME=choose-a-private-username
OWNER_PASSWORD=choose-a-strong-private-password
SESSION_SECRET=generate-a-long-random-secret
WEATHER_LOCATION=Greensboro, NC
WEATHER_LATITUDE=36.0726
WEATHER_LONGITUDE=-79.7920
```

Set a long, random `SESSION_SECRET` and unique owner credentials. Never commit `.env` or place database/login secrets in browser code.

Generate a session secret locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and place its output only in `.env`.

## API routes

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/bookings/availability?date=YYYY-MM-DD` | Public | Return open four-hour appointment start times |
| POST | `/api/bookings` | Public | Create an appointment |
| GET | `/api/bookings` | Owner | List appointments |
| GET | `/api/bookings/:id` | Owner | Read one appointment |
| PUT | `/api/bookings/:id` | Owner | Update appointment details or time |
| DELETE | `/api/bookings/:id` | Owner | Delete an appointment |
| POST | `/api/auth/login` | Public, rate-limited | Sign in as the owner |
| GET | `/api/auth/me` | Public | Check the current login session |
| POST | `/api/auth/logout` | Public | End the current login session |
| POST | `/api/contact` | Public | Save a contact message |
| GET | `/api/weather?date=YYYY-MM-DD` | Public | Fetch the selected day's service-area forecast |

To demonstrate CRUD: submit a booking on the customer site, sign in at `/admin`, view it, edit it, and delete it. Successful creation and deletion return HTTP 201 and 204 respectively; invalid, missing, conflicting, or unauthenticated requests receive appropriate error status codes. The owner session table is created automatically in Neon on startup.

## Deployment

The project includes a [Render Blueprint](./render.yaml). Push the repository to GitHub, create a Blueprint in Render from that repository, and provide `DATABASE_URL`, `OWNER_USERNAME`, and `OWNER_PASSWORD` when prompted. Render generates `SESSION_SECRET`; the weather service-area values have Greensboro defaults. Run `db/schema.sql` against Neon before deploying, then use the Render service's HTTPS URL.

**Live app URL:** Pending deployment. Add the generated Render URL here after the Blueprint deploys.

**GitHub repository:** [jacobed02/Two-A-T](https://github.com/jacobed02/Two-A-T)

## Design choices

The existing project was already a static HTML/CSS/JavaScript cleaning-services site with Neon booking needs, so keeping vanilla JavaScript avoids a framework migration and keeps the customer flow lightweight. Express keeps the API and static site in one deployable service. Separating routes, controllers, and models makes HTTP handling, validation, and SQL responsibilities easier to follow. PostgreSQL's exclusion constraint protects against simultaneous overlapping bookings, while stored server-side sessions keep owner access separate from public booking access. Open-Meteo adds a useful date-specific forecast without collecting or forwarding a customer's address.

## Challenges

The first backend design called the database directly from the browser, which is not appropriate for a Neon connection string. Moving database access to the Express API kept credentials server-side. Appointment times also needed consistent Eastern Time handling and protection against simultaneous bookings, addressed with timezone-aware PostgreSQL timestamps and an exclusion constraint. The weather feature uses configured service-area coordinates instead of a customer's address to avoid sending personal information to a third party.

## Learning outcomes

This project demonstrates the full request path from accessible forms to Express routes, controllers, parameterized SQL models, and persistent PostgreSQL data. It also brings together session authentication, CRUD operations, third-party API handling, input validation, status codes, and environment-based configuration for deployment.

## Future work

Possible next steps include email confirmations and owner notifications, a richer customer-facing booking history, more service-area controls, and automated browser-level tests. The free Render plan may sleep when idle, so a paid always-on plan could improve presentation-day responsiveness.

## Presentation reflection draft

I chose to build on the cleaning-services website so the full-stack requirements would solve a practical problem: letting customers request a cleaning and giving the owner a way to manage appointments. A key challenge was keeping the Neon credentials out of the browser while still making booking work; the Express API now handles database access, and PostgreSQL prevents overlapping appointments. I also learned how server-side sessions protect owner routes and how an external forecast can add context without sharing customer addresses. With more time, I would add email notifications and test the deployed application with real users. Personalize this draft with your own experience before presenting.

## Five-minute presentation outline

1. Introduce Two A T, the intended customers, and the cleaning services.
2. Walk through the responsive customer page, appointment availability, and weather forecast.
3. Sign in at `/admin`; show the protected booking list, then edit and delete a test appointment.
4. Explain the Express route/controller/model structure, Neon tables, session login/logout, and Open-Meteo integration.
5. Open the deployed URL after deployment and close with the reflection and next steps.
