
/* ==========================================
   CAMPUSFIX - AWS + COGNITO AUTHENTICATION
   Backend: AWS Lambda + API Gateway
   Database: Amazon DynamoDB
   Authentication: Amazon Cognito
========================================== */

// AWS API endpoint
const API_URL =
    "https://5vjkm66j3f.execute-api.ap-southeast-2.amazonaws.com/default/CampusFixBackend";

// Cognito configuration
const COGNITO_DOMAIN =
    "https://ap-southeast-2dtes2imwb.auth.ap-southeast-2.amazoncognito.com";

const CLIENT_ID = "5i1tdnhrauuup41lt37df5oack";
const REDIRECT_URI = "https://rajekaruna4-cloud.github.io/CampusFix/";

const COGNITO_SCOPES = "openid email phone";

let complaints = [];
let isLoading = false;


// ==========================================
// AUTHENTICATION HELPERS
// ==========================================

function getAccessToken() {
    const token = sessionStorage.getItem("campusfix_access_token");
    const expiry = Number(sessionStorage.getItem("campusfix_token_expiry"));

    if (!token || !expiry || Date.now() >= expiry) {
        sessionStorage.removeItem("campusfix_access_token");
        sessionStorage.removeItem("campusfix_id_token");
        sessionStorage.removeItem("campusfix_token_expiry");
        return null;
    }

    return token;
}


function decodeJwtPayload(token) {
    try {
        const payload = token.split(".")[1];
        const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(atob(normalized));
    } catch (error) {
        console.error("Unable to decode token:", error);
        return {};
    }
}


// Generate PKCE code verifier and challenge
function randomString(length = 64) {
    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

    const bytes = crypto.getRandomValues(new Uint8Array(length));

    return Array.from(bytes)
        .map(byte => characters[byte % characters.length])
        .join("");
}


async function generateCodeChallenge(verifier) {
    const data = new TextEncoder().encode(verifier);
    const digest = await crypto.subtle.digest("SHA-256", data);

    return btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}


// Start Cognito login
async function startAdminLogin() {
    try {
        const verifier = randomString(64);
        const state = randomString(32);
        const challenge = await generateCodeChallenge(verifier);

        sessionStorage.setItem("campusfix_pkce_verifier", verifier);
        sessionStorage.setItem("campusfix_auth_state", state);

        const loginURL = new URL(COGNITO_DOMAIN + "/oauth2/authorize");

        loginURL.searchParams.set("client_id", CLIENT_ID);
        loginURL.searchParams.set("response_type", "code");
        loginURL.searchParams.set("scope", COGNITO_SCOPES);
        loginURL.searchParams.set("redirect_uri", REDIRECT_URI);
        loginURL.searchParams.set("state", state);
        loginURL.searchParams.set("code_challenge", challenge);
        loginURL.searchParams.set("code_challenge_method", "S256");

        window.location.assign(loginURL.toString());

    } catch (error) {
        console.error("Login error:", error);
        alert("Unable to start admin login. Please try again.");
    }
}


// Handle Cognito callback after login
async function handleCognitoCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const returnedState = params.get("state");
    const authError = params.get("error");

    if (authError) {
        console.error("Cognito authentication error:", authError);
        alert("Cognito login failed. Please try again.");
        window.history.replaceState({}, document.title, REDIRECT_URI);
        return;
    }

    if (!code) {
        return;
    }

    const savedState = sessionStorage.getItem("campusfix_auth_state");
    const verifier = sessionStorage.getItem("campusfix_pkce_verifier");

    if (!savedState || returnedState !== savedState || !verifier) {
        alert("Login verification failed. Please sign in again.");
        sessionStorage.clear();
        window.history.replaceState({}, document.title, REDIRECT_URI);
        return;
    }

    try {
        const response = await fetch(COGNITO_DOMAIN + "/oauth2/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                client_id: CLIENT_ID,
                code: code,
                redirect_uri: REDIRECT_URI,
                code_verifier: verifier
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error_description || "Token exchange failed.");
        }

        if (!data.access_token || !data.id_token) {
            throw new Error("Cognito did not return the required tokens.");
        }

        sessionStorage.setItem("campusfix_access_token", data.access_token);
        sessionStorage.setItem("campusfix_id_token", data.id_token);

        sessionStorage.setItem(
            "campusfix_token_expiry",
            String(Date.now() + (data.expires_in * 1000))
        );

        sessionStorage.removeItem("campusfix_pkce_verifier");
        sessionStorage.removeItem("campusfix_auth_state");

        // Remove authorization code from the browser URL
        window.history.replaceState({}, document.title, REDIRECT_URI);

        showPage("admin");

    } catch (error) {
        console.error("Token exchange error:", error);
        alert("Unable to complete Cognito login: " + error.message);
        window.history.replaceState({}, document.title, REDIRECT_URI);
    }
}


// Display signed-in admin email
function displayAdminEmail() {
    const emailElement = document.getElementById("adminUserEmail");
    const idToken = sessionStorage.getItem("campusfix_id_token");

    if (!emailElement || !idToken || !getAccessToken()) {
        return;
    }

    const profile = decodeJwtPayload(idToken);
    emailElement.textContent = "Signed in as: " + (profile.email || "Admin");
}


// Local application logout
function adminLogout() {
    sessionStorage.removeItem("campusfix_access_token");
    sessionStorage.removeItem("campusfix_id_token");
    sessionStorage.removeItem("campusfix_token_expiry");
    sessionStorage.removeItem("campusfix_pkce_verifier");
    sessionStorage.removeItem("campusfix_auth_state");

    showPage("student");
    alert("You have signed out of the CampusFix dashboard.");
}


// ==========================================
// SAFELY DISPLAY USER-ENTERED TEXT
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// Convert AWS complaint format to frontend format
function formatComplaint(item) {
    return {
        id: item.complaintId,
        name: item.studentName,
        department: item.department,
        category: item.category,
        description: item.description,
        priority: item.priority || "Medium",
        status: item.status || "Pending",
        date: item.date
            ? new Date(item.date).toLocaleString()
            : ""
    };
}


// ==========================================
// LOAD COMPLAINTS FROM DYNAMODB
// ==========================================

async function loadComplaints() {
    try {
        isLoading = true;
        renderData();

    const response = await fetch(API_URL + "?test=1", {
    method: "GET"
});

        if (!response.ok) {
            throw new Error("Unable to load complaints from AWS.");
        }

        const data = await response.json();

        complaints = (data.complaints || []).map(formatComplaint);

        console.log("Complaints loaded from DynamoDB:", complaints);

    } catch (error) {
        console.error("Loading error:", error);
        alert("Unable to connect to CampusFix AWS backend. Please try again.");
    } finally {
        isLoading = false;
        renderData();
    }
}


// ==========================================
// PAGE NAVIGATION
// ==========================================

function showPage(page) {
    if (page === "admin") {
        if (!getAccessToken()) {
            startAdminLogin();
            return;
        }
    }

    document.getElementById("studentPage").classList.toggle(
        "hidden", page !== "student"
    );

    document.getElementById("adminPage").classList.toggle(
        "hidden", page !== "admin"
    );

    const loginPage = document.getElementById("adminLoginPage");

    if (loginPage) {
        loginPage.classList.add("hidden");
    }

    if (page === "admin") {
        displayAdminEmail();
    }

    renderData();
}


// ==========================================
// SUBMIT COMPLAINT TO AWS
// ==========================================

document.getElementById("complaintForm").addEventListener(
    "submit", async function(event) {

        event.preventDefault();

        const name = document.getElementById("studentName").value.trim();
        const department = document.getElementById("department").value.trim();
        const category = document.getElementById("category").value;
        const description = document.getElementById("description").value.trim();
        const priority = document.getElementById("priority").value;

        if (!name || !department || !category || !description) {
            alert("Please fill in all required fields.");
            return;
        }

        const submitButton = this.querySelector('[type="submit"]');

        if (submitButton) {
            submitButton.disabled = true;
        }

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    studentName: name,
                    department: department,
                    category: category,
                    description: description,
                    priority: priority
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Complaint submission failed.");
            }

            this.reset();

            await loadComplaints();

            alert(
                "Complaint submitted successfully!\n" +
                "Your Complaint ID: " + data.complaint.complaintId
            );

        } catch (error) {
            console.error("Submission error:", error);
            alert("Unable to submit complaint: " + error.message);
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    }
);


// ==========================================
// UPDATE STATUS - ADMIN AUTH REQUIRED
// ==========================================

async function updateStatus(id, status) {

    const accessToken = getAccessToken();

    if (!accessToken) {
        alert("Please sign in as an administrator first.");
        startAdminLogin();
        return;
    }

    const validStatuses = ["Pending", "In-Progress", "Resolved"];

    if (!validStatuses.includes(status)) {
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + accessToken
            },
            body: JSON.stringify({
                complaintId: id,
                status: status
            })
        });

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                adminLogout();
                throw new Error("Your admin session is invalid or expired.");
            }

            throw new Error(data.error || "Status update failed.");
        }

        await loadComplaints();

        alert("Complaint status updated successfully!");

    } catch (error) {
        console.error("Status update error:", error);
        alert("Unable to update status: " + error.message);
    }
}


// ==========================================
// GENERATE COMPLAINT CARDS
// ==========================================

function createComplaintCard(complaint, isAdmin = false) {

    const statusOptions = ["Pending", "In-Progress", "Resolved"];

    const adminControls = isAdmin ? `
        <label>Update Status</label>

        <select class="admin-select"
            onchange="updateStatus('${escapeHTML(complaint.id)}', this.value)">

            ${statusOptions.map(status => `
                <option value="${status}"
                    ${complaint.status === status ? "selected" : ""}>
                    ${status === "In-Progress" ? "In Progress" : status}
                </option>
            `).join("")}

        </select>
    ` : "";

    return `
        <div class="complaint">

            <h3>${escapeHTML(complaint.category)}</h3>

            <p><b>Complaint ID:</b>
                ${escapeHTML(complaint.id)}
            </p>

            ${isAdmin ? `
                <p><b>Student:</b>
                    ${escapeHTML(complaint.name)}
                </p>

                <p><b>Department:</b>
                    ${escapeHTML(complaint.department)}
                </p>
            ` : ""}

            <p><b>Description:</b>
                ${escapeHTML(complaint.description)}
            </p>

            <p><b>Priority:</b>
                ${escapeHTML(complaint.priority)}
            </p>

            <p><b>Date:</b>
                ${escapeHTML(complaint.date)}
            </p>

            <span class="status ${escapeHTML(complaint.status)}">
                ${complaint.status === "In-Progress"
                    ? "In Progress"
                    : escapeHTML(complaint.status)}
            </span>

            ${adminControls}

        </div>
    `;
}


// ==========================================
// UPDATE STATISTICS AND COMPLAINT LISTS
// ==========================================

function renderData() {

    const total = complaints.length;

    const pending = complaints.filter(
        c => c.status === "Pending"
    ).length;

    const resolved = complaints.filter(
        c => c.status === "Resolved"
    ).length;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("resolvedCount").textContent = resolved;

    document.getElementById("adminTotal").textContent = total;
    document.getElementById("adminPending").textContent = pending;
    document.getElementById("adminResolved").textContent = resolved;

    const studentList = document.getElementById("studentComplaints");
    const adminList = document.getElementById("adminComplaints");

    if (isLoading) {
        studentList.innerHTML =
            '<p class="empty">Loading complaints from AWS...</p>';

        adminList.innerHTML =
            '<p class="empty">Loading complaints from AWS...</p>';

        return;
    }

    if (total === 0) {
        studentList.innerHTML =
            '<p class="empty">No complaints submitted yet.</p>';

        adminList.innerHTML =
            '<p class="empty">No complaints available.</p>';

        return;
    }

    studentList.innerHTML = complaints.map(
        complaint => createComplaintCard(complaint)
    ).join("");

    adminList.innerHTML = complaints.map(
        complaint => createComplaintCard(complaint, true)
    ).join("");
}


// ==========================================
// APPLICATION INITIALIZATION
// ==========================================

async function initializeCampusFix() {

    // Process Cognito login callback if present
    await handleCognitoCallback();

    // Load public complaint data
    await loadComplaints();

    // Restore admin dashboard only if a valid local session exists
    if (getAccessToken()) {
        showPage("admin");
    } else {
        showPage("student");
    }

    console.log("CampusFix AWS application loaded successfully!");
}

initializeCampusFix();
