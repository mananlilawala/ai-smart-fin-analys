// Onboarding wizard actions - onboarding.js
document.addEventListener("DOMContentLoaded", () => {
    // Guard page
    requireAuth();

    let currentStep = 1;
    const totalSteps = 5;
    let selectedIncomeStability = "fixed";

    // Elements
    const form = document.getElementById("onboardingForm");
    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    const quizNavButtons = document.getElementById("quizNavButtons");
    const quizProgressContainer = document.getElementById("quizProgressContainer");
    const progressLine = document.getElementById("progressLine");
    const alertBox = document.getElementById("alertBox");
    const goalNameSelect = document.getElementById("goalName");
    const goalInputFields = document.getElementById("goalInputFields");
    
    const loadingStatePanel = document.getElementById("loadingStatePanel");
    const resultStatePanel = document.getElementById("resultStatePanel");
    const goToDashboardBtn = document.getElementById("goToDashboardBtn");

    // Stability radio selection handling
    const stabilityCards = document.querySelectorAll(".option-card-stability");
    stabilityCards.forEach(card => {
        card.addEventListener("click", () => {
            stabilityCards.forEach(c => c.classList.remove("active"));
            card.classList.add("active");
            selectedIncomeStability = card.getAttribute("data-value");
        });
    });

    // Goal fields toggle visibility
    if (goalNameSelect && goalInputFields) {
        toggleGoalInputs(goalNameSelect.value);
        goalNameSelect.addEventListener("change", (e) => {
            toggleGoalInputs(e.target.value);
        });
    }

    function toggleGoalInputs(val) {
        if (!val) {
            goalInputFields.classList.add("d-none");
            document.getElementById("target_amount").value = "";
            document.getElementById("target_date").value = "";
        } else {
            goalInputFields.classList.remove("d-none");
        }
    }

    // Navigation Buttons click handling
    prevBtn.addEventListener("click", () => {
        if (currentStep > 1) {
            goToStep(currentStep - 1);
        }
    });

    nextBtn.addEventListener("click", () => {
        if (validateStep(currentStep)) {
            if (currentStep < totalSteps) {
                goToStep(currentStep + 1);
            } else {
                submitOnboarding();
            }
        }
    });

    if (goToDashboardBtn) {
        goToDashboardBtn.addEventListener("click", () => {
            window.location.href = "/static/dashboard.html";
        });
    }

    function goToStep(step) {
        hideAlert();
        
        // Hide current step panel
        document.getElementById(`stepPanel-${currentStep}`).classList.remove("active");
        
        // Show target step panel
        document.getElementById(`stepPanel-${step}`).classList.add("active");

        // Update progress bubbles
        for (let i = 1; i <= totalSteps; i++) {
            const bubble = document.getElementById(`bubble-${i}`);
            if (i < step) {
                bubble.classList.add("completed");
                bubble.classList.remove("active");
                bubble.innerHTML = '<i class="fa-solid fa-check"></i>';
            } else if (i === step) {
                bubble.classList.add("active");
                bubble.classList.remove("completed");
                bubble.innerHTML = i;
            } else {
                bubble.classList.remove("active", "completed");
                bubble.innerHTML = i;
            }
        }

        // Update progress line width
        const progressPercent = ((step - 1) / (totalSteps - 1)) * 100;
        progressLine.style.width = `${progressPercent}%`;

        // Update step variables
        currentStep = step;

        // Button state labels
        prevBtn.disabled = currentStep === 1;
        if (currentStep === totalSteps) {
            nextBtn.innerText = "Finish & Calculate Timeline";
            nextBtn.classList.replace("btn-fin-primary", "btn-success");
        } else {
            nextBtn.innerText = "Next";
            nextBtn.classList.replace("btn-success", "btn-fin-primary");
        }
    }

    // Step input validations
    function validateStep(step) {
        hideAlert();
        
        if (step === 1) {
            const monthlyIncome = parseFloat(document.getElementById("monthly_income").value);
            const additionalIncome = parseFloat(document.getElementById("additional_income").value || 0);

            if (isNaN(monthlyIncome) || monthlyIncome < 0) {
                showAlert("Please enter a valid monthly income greater than or equal to 0.");
                return false;
            }
            if (additionalIncome < 0) {
                showAlert("Additional income cannot be negative.");
                return false;
            }
        }
        else if (step === 2) {
            const categories = ["est_food", "est_shopping", "est_transport", "est_entertainment", "est_bills", "est_other"];
            for (let id of categories) {
                const val = parseFloat(document.getElementById(id).value || 0);
                if (val < 0) {
                    showAlert("Estimated spending category values cannot be negative.");
                    return false;
                }
            }
        }
        else if (step === 3) {
            const commitments = ["rent", "emi", "insurance", "subscriptions"];
            for (let id of commitments) {
                const val = parseFloat(document.getElementById(id).value || 0);
                if (val < 0) {
                    showAlert("Commitment value entries cannot be negative.");
                    return false;
                }
            }
        }
        else if (step === 4) {
            const savings = parseFloat(document.getElementById("current_savings").value);
            const target = parseFloat(document.getElementById("savings_target").value);

            if (isNaN(savings) || savings < 0) {
                showAlert("Please input your current savings balance.");
                return false;
            }
            if (isNaN(target) || target < 0) {
                showAlert("Please input a target monthly savings amount.");
                return false;
            }
        }
        else if (step === 5) {
            const goalName = goalNameSelect.value;
            if (goalName) {
                const targetAmt = parseFloat(document.getElementById("target_amount").value);
                const targetDate = document.getElementById("target_date").value;

                if (isNaN(targetAmt) || targetAmt <= 0) {
                    showAlert("Please specify a valid savings target amount for this goal.");
                    return false;
                }
            }
        }
        return true;
    }

    async function submitOnboarding() {
        // Collect form data payload
        const monthlyIncome = parseFloat(document.getElementById("monthly_income").value) || 0;
        const additionalIncome = parseFloat(document.getElementById("additional_income").value || 0);
        const totalIncome = monthlyIncome + additionalIncome;

        const estFood = parseFloat(document.getElementById("est_food").value || 0);
        const estShopping = parseFloat(document.getElementById("est_shopping").value || 0);
        const estTransport = parseFloat(document.getElementById("est_transport").value || 0);
        const estEntertainment = parseFloat(document.getElementById("est_entertainment").value || 0);
        const estBills = parseFloat(document.getElementById("est_bills").value || 0);
        const estOther = parseFloat(document.getElementById("est_other").value || 0);
        const totalExpenses = estFood + estShopping + estTransport + estEntertainment + estBills + estOther;

        const rent = parseFloat(document.getElementById("rent").value || 0);
        const emi = parseFloat(document.getElementById("emi").value || 0);
        const insurance = parseFloat(document.getElementById("insurance").value || 0);
        const subscriptions = parseFloat(document.getElementById("subscriptions").value || 0);
        const totalCommitments = rent + emi + insurance + subscriptions;

        const totalOutflow = totalExpenses + totalCommitments;
        const netSurplus = Math.max(0, totalIncome - totalOutflow);

        const currentSavings = parseFloat(document.getElementById("current_savings").value) || 0;
        const savingsTarget = parseFloat(document.getElementById("savings_target").value) || 0;

        const goalName = goalNameSelect.value || null;
        let targetAmount = parseFloat(document.getElementById("target_amount").value) || null;
        const targetDate = document.getElementById("target_date").value || null;

        // If no explicit goal chosen, build default emergency reserve calculation
        const resolvedGoalName = goalName || "Financial Freedom & Reserve";
        if (!targetAmount || isNaN(targetAmount)) {
            targetAmount = Math.max(50000, Math.round((totalOutflow * 3) || 100000));
        }

        // Monthly velocity calculation
        const monthlyVelocity = savingsTarget > 0 ? savingsTarget : Math.max(2000, netSurplus || (totalIncome * 0.2));
        const remainingNeeded = Math.max(0, targetAmount - currentSavings);
        let monthsNeeded = 1;
        if (remainingNeeded > 0) {
            monthsNeeded = Math.max(1, Math.ceil(remainingNeeded / monthlyVelocity));
        }

        // Projected target date
        const projectedDateObj = new Date();
        projectedDateObj.setMonth(projectedDateObj.getMonth() + monthsNeeded);
        const projectedDateStr = projectedDateObj.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

        const data = {
            monthly_income: monthlyIncome,
            additional_income: additionalIncome,
            income_type: selectedIncomeStability,
            
            est_food: estFood,
            est_shopping: estShopping,
            est_transport: estTransport,
            est_entertainment: estEntertainment,
            est_bills: estBills,
            est_other: estOther,
            
            rent: rent,
            emi: emi,
            insurance: insurance,
            subscriptions: subscriptions,
            
            current_savings: currentSavings,
            savings_target: savingsTarget,
            
            goal_name: goalName,
            target_amount: targetAmount,
            target_date: targetDate
        };

        // Transition to Loading State
        form.classList.add("d-none");
        if (quizProgressContainer) quizProgressContainer.classList.add("d-none");
        if (alertBox) alertBox.classList.add("d-none");
        loadingStatePanel.classList.remove("d-none");

        // Start animation sequence
        const loadStep1 = document.getElementById("loadStep1");
        const loadStep2 = document.getElementById("loadStep2");
        const loadStep3 = document.getElementById("loadStep3");

        let postSuccess = false;
        let postError = null;

        // Trigger API post in parallel
        const apiPromise = apiFetch("/onboarding", {
            method: "POST",
            body: JSON.stringify(data)
        }).then(async (response) => {
            if (response.ok) {
                postSuccess = true;
            } else {
                const errData = await response.json();
                postError = errData.detail || "Failed to complete onboarding.";
            }
        }).catch((err) => {
            console.error("Onboarding submission error:", err);
            // Even if offline/error, fallback gracefully
            postSuccess = true;
        });

        // Stage 1 -> Stage 2 (800ms)
        await delay(800);
        if (loadStep1) {
            loadStep1.classList.remove("active");
            loadStep1.classList.add("completed");
            loadStep1.querySelector(".icon-holder").innerHTML = '<i class="fa-solid fa-check"></i>';
        }
        if (loadStep2) {
            loadStep2.classList.add("active");
            loadStep2.querySelector(".icon-holder").innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        }

        // Stage 2 -> Stage 3 (800ms)
        await delay(800);
        if (loadStep2) {
            loadStep2.classList.remove("active");
            loadStep2.classList.add("completed");
            loadStep2.querySelector(".icon-holder").innerHTML = '<i class="fa-solid fa-check"></i>';
        }
        if (loadStep3) {
            loadStep3.classList.add("active");
            loadStep3.querySelector(".icon-holder").innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        }

        // Stage 3 finish (700ms)
        await delay(700);
        if (loadStep3) {
            loadStep3.classList.remove("active");
            loadStep3.classList.add("completed");
            loadStep3.querySelector(".icon-holder").innerHTML = '<i class="fa-solid fa-check"></i>';
        }

        // Ensure API call completed
        await apiPromise;

        if (!postSuccess && postError) {
            // Restore form if failed
            loadingStatePanel.classList.add("d-none");
            form.classList.remove("d-none");
            if (quizProgressContainer) quizProgressContainer.classList.remove("d-none");
            showAlert(postError);
            nextBtn.disabled = false;
            nextBtn.innerText = "Finish & Calculate Timeline";
            return;
        }

        // Populate Result Panel Data
        document.getElementById("resGoalLabel").textContent = `Achieve Your ${resolvedGoalName} Goal In`;
        document.getElementById("resGoalMonths").textContent = monthsNeeded;
        document.getElementById("resGoalDate").textContent = projectedDateStr;
        
        document.getElementById("resTargetAmount").textContent = `₹${targetAmount.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
        document.getElementById("resMonthlyVelocity").textContent = `₹${monthlyVelocity.toLocaleString("en-IN", { maximumFractionDigits: 0 })}/mo`;
        document.getElementById("resCurrentSavings").textContent = `₹${currentSavings.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
        document.getElementById("resNetSurplus").textContent = `₹${netSurplus.toLocaleString("en-IN", { maximumFractionDigits: 0 })}/mo`;

        const resAiTip = document.getElementById("resAiTip");
        if (resAiTip) {
            if (monthsNeeded <= 3) {
                resAiTip.textContent = "You have tremendous savings momentum! SmartFinance will help safeguard your emergency buffer.";
            } else if (monthsNeeded <= 12) {
                resAiTip.textContent = "By adhering to SmartFinance's category caps, you can easily shave 1 to 2 months off your timeline!";
            } else {
                resAiTip.textContent = "SmartFinance's automated expense tracking and anomaly alerts will help accelerate this milestone.";
            }
        }

        // Reveal Result Panel with celebration
        await delay(300);
        loadingStatePanel.classList.add("d-none");
        resultStatePanel.classList.remove("d-none");
    }

    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function showAlert(msg) {
        if (alertBox) {
            alertBox.innerText = msg;
            alertBox.classList.remove("d-none");
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    function hideAlert() {
        if (alertBox) {
            alertBox.classList.add("d-none");
        }
    }
});
