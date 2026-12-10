const { validDate } = require("../utils/validation");

const weatherDescriptions = new Map([
    [0, "Clear sky"],
    [1, "Mostly clear"],
    [2, "Partly cloudy"],
    [3, "Overcast"],
    [45, "Fog"],
    [48, "Rime fog"],
    [51, "Light drizzle"],
    [53, "Drizzle"],
    [55, "Heavy drizzle"],
    [61, "Light rain"],
    [63, "Rain"],
    [65, "Heavy rain"],
    [71, "Light snow"],
    [73, "Snow"],
    [75, "Heavy snow"],
    [80, "Rain showers"],
    [81, "Rain showers"],
    [82, "Heavy rain showers"],
    [95, "Thunderstorms"],
    [96, "Thunderstorms with hail"],
    [99, "Thunderstorms with hail"]
]);

function easternDateString() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
}

async function getForecast(request, response) {
    const date = request.query.date;
    if (!validDate(date)) {
        response.status(400).json({ error: "Choose a valid forecast date." });
        return;
    }

    const today = new Date(`${easternDateString()}T00:00:00.000Z`);
    const forecastDate = new Date(`${date}T00:00:00.000Z`);
    const daysAhead = (forecastDate.valueOf() - today.valueOf()) / 86400000;
    if (daysAhead < 0 || daysAhead > 16) {
        response.status(422).json({ error: "The local forecast is available for the next 16 days." });
        return;
    }

    const latitude = Number(process.env.WEATHER_LATITUDE || 36.0726);
    const longitude = Number(process.env.WEATHER_LONGITUDE || -79.7920);
    const location = process.env.WEATHER_LOCATION || "Greensboro, NC";
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        response.status(500).json({ error: "The local forecast location is not configured correctly." });
        return;
    }

    const query = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        temperature_unit: "fahrenheit",
        timezone: "America/New_York",
        start_date: date,
        end_date: date
    });

    try {
        const upstream = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, {
            signal: AbortSignal.timeout(7000)
        });
        if (!upstream.ok) {
            response.status(502).json({ error: "The forecast service is temporarily unavailable." });
            return;
        }
        const result = await upstream.json();
        const daily = result.daily;
        if (!Array.isArray(daily?.time) || daily.time[0] !== date) {
            response.status(502).json({ error: "The forecast service returned incomplete data." });
            return;
        }

        const code = daily.weather_code[0];
        response.set("Cache-Control", "public, max-age=900");
        response.json({
            date,
            location,
            summary: weatherDescriptions.get(code) || "Conditions available",
            high: daily.temperature_2m_max[0],
            low: daily.temperature_2m_min[0],
            precipitationChance: daily.precipitation_probability_max?.[0] ?? null
        });
    } catch (error) {
        console.error("Weather lookup failed:", error.message);
        response.status(502).json({ error: "The forecast service is temporarily unavailable." });
    }
}

module.exports = { getForecast };
