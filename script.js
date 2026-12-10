const EASTERN_TIME_ZONE = "America/New_York";
const bookingForm = document.getElementById("booking-form");
const bookingDate = document.getElementById("booking-date");
const bookingTime = document.getElementById("booking-time");
const bookingSubmit = document.getElementById("booking-submit");
const bookingStatus = document.getElementById("booking-status");
const contactForm = document.getElementById("contact-form");
const contactStatus = document.getElementById("contact-status");
const weatherStatus = document.getElementById("weather-status");
let availabilityRequest = 0;

function easternDateString(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: EASTERN_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
}

function showStatus(element, message, isError = false) {
    element.textContent = message;
    element.dataset.error = String(isError);
}

function formatTime(time) {
    const [hour, minute] = time.split(":").map(Number);
    const suffix = hour < 12 ? "AM" : "PM";
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function setTimeOptions(times, emptyLabel = "Choose a date first") {
    bookingTime.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = times.length ? "Select a start time" : emptyLabel;
    bookingTime.append(placeholder);

    for (const time of times) {
        const option = document.createElement("option");
        option.value = time;
        option.textContent = formatTime(time);
        bookingTime.append(option);
    }

    bookingTime.disabled = times.length === 0;
    bookingSubmit.disabled = true;
}

async function apiRequest(path, body) {
    const response = await fetch(path, {
        method: body ? "POST" : "GET",
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(result?.error || "Something went wrong. Please try again.");
    }
    return result;
}

bookingDate.min = easternDateString();

bookingDate.addEventListener("change", async () => {
    const requestNumber = ++availabilityRequest;
    const selectedDate = bookingDate.value;
    setTimeOptions([]);
    if (!selectedDate) {
        showStatus(bookingStatus, "");
        weatherStatus.textContent = "Choose a date to see the local forecast.";
        return;
    }

    bookingDate.min = easternDateString();
    if (selectedDate < bookingDate.min) {
        showStatus(bookingStatus, "Choose today or a future date in Eastern Time.", true);
        return;
    }

    bookingTime.disabled = true;
    showStatus(bookingStatus, "Checking available times...");
    weatherStatus.textContent = "Checking the local forecast...";
    apiRequest(`/api/weather?date=${encodeURIComponent(selectedDate)}`)
        .then((forecast) => {
            if (requestNumber !== availabilityRequest || bookingDate.value !== selectedDate) return;
            const rain = forecast.precipitationChance === null
                ? ""
                : `, ${forecast.precipitationChance}% chance of rain`;
            weatherStatus.textContent = `${forecast.location}: ${forecast.summary}, high ${forecast.high}°F, low ${forecast.low}°F${rain}.`;
        })
        .catch(() => {
            if (requestNumber === availabilityRequest) {
                weatherStatus.textContent = "The local forecast is unavailable right now.";
            }
        });
    try {
        const result = await apiRequest(`/api/bookings/availability?date=${encodeURIComponent(selectedDate)}`);
        if (requestNumber !== availabilityRequest || bookingDate.value !== selectedDate) {
            return;
        }
        setTimeOptions(result.times, "No times available");
        showStatus(bookingStatus, result.times.length ? "Select an available start time." : "There are no available times on this date.");
    } catch (error) {
        if (requestNumber === availabilityRequest) {
            showStatus(bookingStatus, error.message, true);
        }
    }
});

bookingTime.addEventListener("change", () => {
    bookingSubmit.disabled = !bookingTime.value;
});

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    bookingSubmit.disabled = true;
    showStatus(bookingStatus, "Submitting your appointment...");

    const formData = new FormData(bookingForm);
    try {
        await apiRequest("/api/bookings", {
            name: formData.get("name"),
            email: formData.get("email"),
            phone: formData.get("phone"),
            address: formData.get("address"),
            service: formData.get("service"),
            date: formData.get("date"),
            time: formData.get("time")
        });
        bookingForm.reset();
        availabilityRequest++;
        bookingDate.min = easternDateString();
        setTimeOptions([]);
        showStatus(bookingStatus, "Your appointment is booked. Thank you! The business will contact you to confirm.");
    } catch (error) {
        showStatus(bookingStatus, error.message, true);
        if (error.message.includes("just booked")) {
            bookingDate.dispatchEvent(new Event("change"));
        }
        bookingSubmit.disabled = !bookingTime.value;
    }
});

contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = document.getElementById("contact-submit");
    submitButton.disabled = true;
    showStatus(contactStatus, "Sending your message...");

    const formData = new FormData(contactForm);
    try {
        await apiRequest("/api/contact", {
            name: formData.get("name"),
            email: formData.get("email"),
            message: formData.get("message")
        });
        contactForm.reset();
        showStatus(contactStatus, "Thanks for reaching out. Your message has been received.");
    } catch (error) {
        showStatus(contactStatus, error.message, true);
    } finally {
        submitButton.disabled = false;
    }
});

const menuToggle = document.getElementById("menu-toggle");
const mainNav = document.getElementById("main-nav");
menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
    mainNav.classList.toggle("is-open", !isOpen);
});

mainNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open menu");
        mainNav.classList.remove("is-open");
    }
});

document.getElementById("current-year").textContent = new Date().getFullYear();
