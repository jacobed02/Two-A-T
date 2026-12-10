const loginPanel = document.getElementById("login-panel");
const loginForm = document.getElementById("login-form");
const loginStatus = document.getElementById("login-status");
const dashboard = document.getElementById("dashboard");
const dashboardStatus = document.getElementById("dashboard-status");
const bookingRows = document.getElementById("booking-rows");
const emptyState = document.getElementById("empty-state");
const editDialog = document.getElementById("edit-dialog");
const editForm = document.getElementById("edit-form");
const editStatus = document.getElementById("edit-status");

function showStatus(element, message, isError = false) {
    element.textContent = message;
    element.dataset.error = String(isError);
}

async function apiRequest(path, { method = "GET", body } = {}) {
    const response = await fetch(path, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined
    });
    if (response.status === 204) return null;
    const result = await response.json().catch(() => null);
    if (!response.ok) throw new Error(result?.error || "Something went wrong. Please try again.");
    return result;
}

function formatTime(time) {
    const [hour, minute] = time.split(":").map(Number);
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

function formatDate(date) {
    const value = new Date(`${date}T12:00:00`);
    return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(value);
}

function addCell(row, content, secondary = "") {
    const cell = document.createElement("td");
    const main = document.createElement("strong");
    main.textContent = content;
    cell.append(main);
    if (secondary) {
        const detail = document.createElement("small");
        detail.textContent = secondary;
        cell.append(detail);
    }
    row.append(cell);
    return cell;
}

function createBookingRow(booking) {
    const row = document.createElement("tr");
    row.dataset.id = booking.id;

    addCell(row, formatDate(booking.date), formatTime(booking.time));
    addCell(row, booking.name, booking.phone);
    addCell(row, booking.service === "Residential Cleaning" ? "Residential" : "Commercial");
    addCell(row, booking.email);
    addCell(row, booking.address);

    const actions = document.createElement("td");
    const buttonGroup = document.createElement("div");
    buttonGroup.className = "row-actions";
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => openEditor(booking));
    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => removeBooking(booking));
    buttonGroup.append(editButton, deleteButton);
    actions.append(buttonGroup);
    row.append(actions);
    return row;
}

async function loadBookings() {
    showStatus(dashboardStatus, "Loading appointments...");
    try {
        const result = await apiRequest("/api/bookings");
        bookingRows.replaceChildren(...result.bookings.map(createBookingRow));
        emptyState.hidden = result.bookings.length > 0;
        const now = new Date();
        const upcoming = result.bookings.filter((booking) => new Date(booking.starts_at) > now).length;
        document.getElementById("booking-count").textContent = String(result.bookings.length);
        document.getElementById("upcoming-count").textContent = String(upcoming);
        showStatus(dashboardStatus, "");
    } catch (error) {
        if (error.message.includes("sign in")) {
            showDashboard(false);
            showStatus(loginStatus, "Your session expired. Please sign in again.", true);
            return;
        }
        showStatus(dashboardStatus, error.message, true);
    }
}

function showDashboard(isAuthenticated) {
    loginPanel.hidden = isAuthenticated;
    dashboard.hidden = !isAuthenticated;
}

function openEditor(booking) {
    editForm.elements.id.value = booking.id;
    editForm.elements.name.value = booking.name;
    editForm.elements.email.value = booking.email;
    editForm.elements.phone.value = booking.phone;
    editForm.elements.address.value = booking.address;
    editForm.elements.service.value = booking.service;
    editForm.elements.date.value = booking.date;
    editForm.elements.time.value = booking.time;
    showStatus(editStatus, "");
    editDialog.showModal();
}

async function removeBooking(booking) {
    if (!window.confirm(`Delete the ${booking.service.toLowerCase()} appointment for ${booking.name}? This cannot be undone.`)) return;
    try {
        await apiRequest(`/api/bookings/${encodeURIComponent(booking.id)}`, { method: "DELETE" });
        showStatus(dashboardStatus, "Appointment deleted.");
        await loadBookings();
    } catch (error) {
        showStatus(dashboardStatus, error.message, true);
    }
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = document.getElementById("login-submit");
    submitButton.disabled = true;
    showStatus(loginStatus, "Signing in...");
    const formData = new FormData(loginForm);
    try {
        await apiRequest("/api/auth/login", {
            method: "POST",
            body: { username: formData.get("username"), password: formData.get("password") }
        });
        loginForm.reset();
        showDashboard(true);
        await loadBookings();
    } catch (error) {
        showStatus(loginStatus, error.message, true);
    } finally {
        submitButton.disabled = false;
    }
});

document.getElementById("logout-button").addEventListener("click", async () => {
    try {
        await apiRequest("/api/auth/logout", { method: "POST" });
        showDashboard(false);
        showStatus(loginStatus, "You have signed out.");
    } catch (error) {
        showStatus(dashboardStatus, error.message, true);
    }
});

document.getElementById("refresh-button").addEventListener("click", loadBookings);
document.getElementById("close-dialog").addEventListener("click", () => editDialog.close());
document.getElementById("cancel-edit").addEventListener("click", () => editDialog.close());

const editTime = document.getElementById("edit-time");
for (let hour = 8; hour <= 17; hour++) {
    const time = `${String(hour).padStart(2, "0")}:00`;
    const option = document.createElement("option");
    option.value = time;
    option.textContent = formatTime(time);
    editTime.append(option);
}

editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const saveButton = document.getElementById("save-edit");
    saveButton.disabled = true;
    showStatus(editStatus, "Saving changes...");
    const formData = new FormData(editForm);
    const id = formData.get("id");
    try {
        await apiRequest(`/api/bookings/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: {
                name: formData.get("name"),
                email: formData.get("email"),
                phone: formData.get("phone"),
                address: formData.get("address"),
                service: formData.get("service"),
                date: formData.get("date"),
                time: formData.get("time")
            }
        });
        editDialog.close();
        showStatus(dashboardStatus, "Appointment updated.");
        await loadBookings();
    } catch (error) {
        showStatus(editStatus, error.message, true);
    } finally {
        saveButton.disabled = false;
    }
});

apiRequest("/api/auth/me")
    .then(({ authenticated }) => {
        showDashboard(authenticated);
        if (authenticated) return loadBookings();
    })
    .catch((error) => showStatus(loginStatus, error.message, true));
