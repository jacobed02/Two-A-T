const EASTERN_TIME_ZONE = "America/New_York";
const bookingForm = document.getElementById("booking-form");
const bookingDate = document.getElementById("booking-date");
const bookingTime = document.getElementById("booking-time");
const bookingSubmit = document.getElementById("booking-submit");
const bookingStatus = document.getElementById("booking-status");
const supabaseConfig = window.SUPABASE_CONFIG;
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

function showStatus(message, isError = false) {
    bookingStatus.textContent = message;
    bookingStatus.dataset.error = String(isError);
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
    bookingSubmit.disabled = times.length === 0;
}

async function supabaseRequest(functionName, body) {
    const { url, anonKey } = supabaseConfig || {};
    if (!url || !anonKey) {
        throw new Error("Online booking is not configured yet. Please contact the business to schedule.");
    }

    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${functionName}`, {
        method: "POST",
        headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    const result = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(result?.message || "The booking service could not complete that request.");
        error.code = result?.code;
        throw error;
    }
    return result;
}

bookingDate.min = easternDateString();

bookingDate.addEventListener("change", async () => {
    const requestNumber = ++availabilityRequest;
    const selectedDate = bookingDate.value;
    setTimeOptions([]);
    if (!selectedDate) {
        showStatus("");
        return;
    }

    bookingDate.min = easternDateString();
    if (selectedDate < bookingDate.min) {
        showStatus("Choose today or a future date in Eastern Time.", true);
        return;
    }

    bookingTime.disabled = true;
    showStatus("Checking available times...");
    try {
        const times = await supabaseRequest("get_available_times", {
            p_date: selectedDate
        });
        if (requestNumber !== availabilityRequest || bookingDate.value !== selectedDate) {
            return;
        }
        setTimeOptions(times.map(({ start_time }) => start_time), "No times available");
        showStatus(times.length ? "Select an available start time." : "There are no available times on this date.");
    } catch (error) {
        if (requestNumber === availabilityRequest) {
            showStatus(error.message, true);
        }
    }
});

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    bookingSubmit.disabled = true;
    showStatus("Submitting your appointment...");

    const formData = new FormData(bookingForm);
    try {
        await supabaseRequest("book_appointment", {
            p_name: formData.get("name"),
            p_email: formData.get("email"),
            p_phone: formData.get("phone"),
            p_address: formData.get("address"),
            p_service: formData.get("service"),
            p_date: formData.get("date"),
            p_start_time: formData.get("time")
        });
        bookingForm.reset();
        availabilityRequest++;
        bookingDate.min = easternDateString();
        setTimeOptions([]);
        showStatus("Your appointment is booked. Thank you! The business will contact you to confirm.");
    } catch (error) {
        if (error.code === "23P01") {
            showStatus("That time was just booked by someone else. Please choose another available time.", true);
            bookingDate.dispatchEvent(new Event("change"));
        } else {
            showStatus(error.message, true);
        }
    } finally {
        bookingSubmit.disabled = !bookingTime.value;
    }
});