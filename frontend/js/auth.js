// Authentication Page Actions - auth.js
document.addEventListener("DOMContentLoaded", () => {
    // Guards
    const currentPage = window.location.pathname;
    if (currentPage.includes("login.html") || currentPage.includes("register.html")) {
        requireAnonymous();
    }

    // Set up Query Parameter alert notices
    const params = new URLSearchParams(window.location.search);
    const alertContainer = document.getElementById("alertContainer");
    const alertMessage = document.getElementById("alertMessage");

    if (alertContainer && alertMessage) {
        if (params.get("expired")) {
            alertContainer.classList.remove("d-none");
            alertContainer.classList.replace("alert-danger", "alert-warning");
            alertMessage.innerText = "Your session has expired. Please log in again.";
        } else if (params.get("unauthorized")) {
            alertContainer.classList.remove("d-none");
            alertContainer.classList.replace("alert-danger", "alert-warning");
            alertMessage.innerText = "Please log in to access this page.";
        }
    }

    // Password view toggle
    const togglePasswordBtn = document.getElementById("togglePasswordBtn");
    const passwordInput = document.getElementById("password");
    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener("click", () => {
            if (passwordInput.type === "password") {
                passwordInput.type = "text";
                togglePasswordBtn.classList.replace("fa-eye", "fa-eye-slash");
            } else {
                passwordInput.type = "password";
                togglePasswordBtn.classList.replace("fa-eye-slash", "fa-eye");
            }
        });
    }

    // Form Submissions
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            
            const identifierInput = document.getElementById("username") || document.getElementById("name") || document.getElementById("email");
            const username = identifierInput ? identifierInput.value.trim() : "";
            const password = document.getElementById("password").value;
            const submitBtn = document.getElementById("submitBtn");
            const loadingSpinner = document.getElementById("loadingSpinner");

            if (!username || !password) {
                showError("Please enter both username and password.");
                return;
            }

            // Show loading state
            submitBtn.disabled = true;
            loadingSpinner.classList.remove("d-none");
            hideError();

            try {
                const response = await apiFetch("/auth/login", {
                    method: "POST",
                    body: JSON.stringify({ username, password })
                });

                if (response.ok) {
                    const data = await response.json();
                    saveToken(data.access_token);
                    
                    // Direct to onboarding check
                    await checkOnboardingStatusAndRedirect();
                } else {
                    const errData = await response.json();
                    showError(errData.detail || "Invalid login credentials. Please try again.");
                }
            } catch (err) {
                console.error("Login failure:", err);
                showError("Failed to connect to authentication server. Please verify your connection.");
            } finally {
                submitBtn.disabled = false;
                loadingSpinner.classList.add("d-none");
            }
        });
    }

    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
        registerForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const name = document.getElementById("name").value.trim();
            const password = document.getElementById("password").value;
            const confirmPassword = document.getElementById("confirmPassword").value;
            const currency = document.getElementById("currency").value;
            const submitBtn = document.getElementById("submitBtn");
            const loadingSpinner = document.getElementById("loadingSpinner");

            if (!name || !password || !confirmPassword || !currency) {
                showError("All fields are required.");
                return;
            }

            if (password.length < 6) {
                showError("Password must be at least 6 characters long.");
                return;
            }

            if (password !== confirmPassword) {
                showError("Passwords do not match.");
                return;
            }

            // Show loading state
            submitBtn.disabled = true;
            loadingSpinner.classList.remove("d-none");
            hideError();

            try {
                // 1. Register User (No email required - 100% on-device privacy)
                const regResponse = await apiFetch("/auth/register", {
                    method: "POST",
                    body: JSON.stringify({ name, password, currency })
                });

                if (regResponse.ok) {
                    // 2. Auto-login immediately on success
                    const loginResponse = await apiFetch("/auth/login", {
                        method: "POST",
                        body: JSON.stringify({ username: name, password })
                    });

                    if (loginResponse.ok) {
                        const data = await loginResponse.json();
                        saveToken(data.access_token);
                        window.location.href = "/static/onboarding.html";
                    } else {
                        // If auto-login fails, redirect to login page with alert
                        window.location.href = "/static/login.html?registered=true";
                    }
                } else {
                    const errData = await regResponse.json();
                    showError(errData.detail || "Registration failed. A profile with this name may already exist.");
                }
            } catch (err) {
                console.error("Registration error:", err);
                showError("An error occurred. Check your network and try again.");
            } finally {
                submitBtn.disabled = false;
                loadingSpinner.classList.add("d-none");
            }
        });
    }

    // Helper functions
    function showError(msg) {
        if (alertContainer && alertMessage) {
            alertContainer.classList.remove("d-none");
            alertMessage.innerText = msg;
        }
    }

    function hideError() {
        if (alertContainer) {
            alertContainer.classList.add("d-none");
        }
    }
});
