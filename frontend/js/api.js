// Shared API Handler - api.js
const API_BASE_URL = window.location.origin;

// Token helpers
function saveToken(token) {
    localStorage.setItem("authToken", token);
}

function getToken() {
    return localStorage.getItem("authToken");
}

function removeToken() {
    localStorage.removeItem("authToken");
}

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

function isTokenExpired(token) {
    const payload = parseJwt(token);
    if (!payload || !payload.exp) return true;
    const now = Math.floor(Date.now() / 1000);
    return payload.exp < now;
}

function isAuthenticated() {
    const token = getToken();
    if (!token) return false;
    if (isTokenExpired(token)) {
        removeToken();
        return false;
    }
    return true;
}

// Global fetch wrapper with automatic JWT Authorization header
async function apiFetch(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        if (isTokenExpired(token)) {
            removeToken();
            window.location.href = "/static/login.html?expired=true";
            throw new Error("Session expired. Please log in again.");
        }
        headers["Authorization"] = `Bearer ${token}`;
    }

    const config = {
        ...options,
        headers
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    // If unauthorized, redirect to login
    if (response.status === 401 && !endpoint.includes("/auth/login")) {
        removeToken();
        window.location.href = "/static/login.html?unauthorized=true";
        throw new Error("Unauthorized");
    }

    return response;
}

// Onboarding and Navigation checks
async function checkOnboardingStatusAndRedirect() {
    try {
        const response = await apiFetch("/onboarding/status");
        if (response.ok) {
            const data = await response.json();
            if (data.completed) {
                window.location.href = "/static/dashboard.html";
            } else {
                window.location.href = "/static/onboarding.html";
            }
        } else {
            window.location.href = "/static/onboarding.html";
        }
    } catch (err) {
        console.error("Error checking onboarding status:", err);
        // Default to onboarding form if check fails but we are authenticated
        window.location.href = "/static/onboarding.html";
    }
}

// Guard protected pages
function requireAuth() {
    if (!isAuthenticated()) {
        removeToken();
        window.location.href = "/static/login.html";
    }
}

// Guard anonymous pages (like login/register)
function requireAnonymous() {
    if (isAuthenticated()) {
        checkOnboardingStatusAndRedirect();
    }
}

// Automatically populate sidebar user info if present
document.addEventListener("DOMContentLoaded", () => {
    const sidebarUserName = document.getElementById("sidebarUserName");
    const sidebarUserInitials = document.getElementById("sidebarUserInitials");
    if ((sidebarUserName || sidebarUserInitials) && isAuthenticated()) {
        apiFetch("/auth/me")
            .then(res => res.json())
            .then(user => {
                if (user && user.name) {
                    if (sidebarUserName) sidebarUserName.innerText = user.name;
                    if (sidebarUserInitials) sidebarUserInitials.innerText = user.name.charAt(0).toUpperCase();
                }
            })
            .catch(() => {});
    }
});
