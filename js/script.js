/* ==========================================================================
   VTU Web Technology Laboratory - Assignment 1 (Q2: Student Portfolio)
   Student: VM Moulya | USN: 4GW24CS112 | CSE - 5th Semester
   File: js/script.js
   Description: Beginner-friendly vanilla JavaScript features:
                1. Light / Dark theme toggle (saved in localStorage)
                2. Responsive mobile navigation menu toggle
                3. Time-based greeting message on the Home page
                4. Contact form validation + live character counter
                5. Copy email button, resume placeholder toast, back-to-top
   ========================================================================== */

// Apply saved theme immediately to avoid flash of wrong theme on page load
(function () {
    const savedTheme = localStorage.getItem("portfolio-theme");
    if (savedTheme === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
    } else {
        document.documentElement.setAttribute("data-theme", "light");
    }
})();

document.addEventListener("DOMContentLoaded", function () {
    initThemeToggle();
    initMobileMenu();
    initDynamicGreeting();
    initCurrentYear();
    initBackToTop();
    initCopyEmail();
    initResumePlaceholder();
    initContactForm();
});

/* --------------------------------------------------------------------------
   Helper: Show a short toast notification message
   -------------------------------------------------------------------------- */
function showToast(message) {
    let toast = document.getElementById("toast-notification");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast-notification";
        toast.className = "toast";
        toast.setAttribute("role", "status");
        toast.setAttribute("aria-live", "polite");
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toast.hideTimer);
    toast.hideTimer = setTimeout(function () {
        toast.classList.remove("show");
    }, 3000);
}

/* --------------------------------------------------------------------------
   Feature 1: Light / Dark Theme Toggle (persisted via localStorage)
   -------------------------------------------------------------------------- */
function initThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle");
    if (!toggleBtn) return;

    function updateButtonUI(theme) {
        const iconSpan = toggleBtn.querySelector(".theme-icon");
        const labelSpan = toggleBtn.querySelector(".theme-label");

        if (theme === "dark") {
            if (iconSpan) iconSpan.textContent = "☀";
            if (labelSpan) labelSpan.textContent = "Light";
            toggleBtn.setAttribute("aria-label", "Switch to light theme");
            toggleBtn.setAttribute("aria-pressed", "true");
        } else {
            if (iconSpan) iconSpan.textContent = "☾";
            if (labelSpan) labelSpan.textContent = "Dark";
            toggleBtn.setAttribute("aria-label", "Switch to dark theme");
            toggleBtn.setAttribute("aria-pressed", "false");
        }
    }

    const initialTheme = document.documentElement.getAttribute("data-theme") || "light";
    updateButtonUI(initialTheme);

    toggleBtn.addEventListener("click", function () {
        const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
        const nextTheme = currentTheme === "dark" ? "light" : "dark";

        document.documentElement.setAttribute("data-theme", nextTheme);
        localStorage.setItem("portfolio-theme", nextTheme);
        updateButtonUI(nextTheme);
    });
}

/* --------------------------------------------------------------------------
   Feature 2: Responsive Mobile Navigation Toggle
   -------------------------------------------------------------------------- */
function initMobileMenu() {
    const menuBtn = document.getElementById("menu-toggle");
    const navMenu = document.getElementById("nav-menu");
    if (!menuBtn || !navMenu) return;

    menuBtn.addEventListener("click", function () {
        const isOpen = navMenu.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(isOpen));
        menuBtn.textContent = isOpen ? "✕" : "☰";
    });

    // Close menu when a navigation link is clicked on mobile
    const navLinks = navMenu.querySelectorAll(".nav-link");
    navLinks.forEach(function (link) {
        link.addEventListener("click", function () {
            navMenu.classList.remove("open");
            menuBtn.setAttribute("aria-expanded", "false");
            menuBtn.textContent = "☰";
        });
    });

    // Close menu when pressing Escape key
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && navMenu.classList.contains("open")) {
            navMenu.classList.remove("open");
            menuBtn.setAttribute("aria-expanded", "false");
            menuBtn.textContent = "☰";
            menuBtn.focus();
        }
    });
}

/* --------------------------------------------------------------------------
   Feature 3: Time-Based Greeting on the Home Page
   -------------------------------------------------------------------------- */
function initDynamicGreeting() {
    const greetingEl = document.getElementById("greeting-text");
    if (!greetingEl) return;

    const hour = new Date().getHours();
    let greeting = "Welcome to my portfolio";

    if (hour >= 5 && hour < 12) {
        greeting = "Good morning — welcome to my portfolio";
    } else if (hour >= 12 && hour < 17) {
        greeting = "Good afternoon — welcome to my portfolio";
    } else {
        greeting = "Good evening — welcome to my portfolio";
    }

    greetingEl.textContent = greeting;
}

/* --------------------------------------------------------------------------
   Feature 4: Dynamic Footer Year
   -------------------------------------------------------------------------- */
function initCurrentYear() {
    const yearEls = document.querySelectorAll(".current-year");
    const year = new Date().getFullYear();

    yearEls.forEach(function (el) {
        el.textContent = String(year);
    });
}

/* --------------------------------------------------------------------------
   Feature 5: Back-to-Top Button
   -------------------------------------------------------------------------- */
function initBackToTop() {
    const backBtn = document.getElementById("back-to-top");
    if (!backBtn) return;

    window.addEventListener("scroll", function () {
        if (window.scrollY > 280) {
            backBtn.classList.add("visible");
        } else {
            backBtn.classList.remove("visible");
        }
    });

    backBtn.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

/* --------------------------------------------------------------------------
   Feature 6: Copy Placeholder Email Button (Contact Page)
   -------------------------------------------------------------------------- */
function initCopyEmail() {
    const copyBtn = document.getElementById("copy-email-btn");
    const emailEl = document.getElementById("contact-email-text");
    if (!copyBtn || !emailEl) return;

    copyBtn.addEventListener("click", function () {
        const emailText = emailEl.textContent.trim();

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(emailText).then(function () {
                showToast("Placeholder email copied: " + emailText);
            }).catch(function () {
                showToast("Email: " + emailText);
            });
        } else {
            showToast("Email: " + emailText);
        }
    });
}

/* --------------------------------------------------------------------------
   Feature 7: Resume Download Placeholder Notice (About Page)
   -------------------------------------------------------------------------- */
function initResumePlaceholder() {
    const resumeBtn = document.getElementById("resume-btn");
    if (!resumeBtn) return;

    resumeBtn.addEventListener("click", function () {
        showToast("Placeholder: link your actual resume PDF inside about.html.");
    });
}

/* --------------------------------------------------------------------------
   Feature 8: Contact Form Validation & Live Character Counter
   -------------------------------------------------------------------------- */
function initContactForm() {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const subjectInput = document.getElementById("subject");
    const messageInput = document.getElementById("message");
    const charCount = document.getElementById("char-count");
    const successBox = document.getElementById("form-success");
    const maxLen = Number(messageInput.getAttribute("maxlength")) || 500;

    function updateCounter() {
        const length = messageInput.value.length;
        charCount.textContent = length + " / " + maxLen + " characters";
    }

    function setError(input, errorId, message) {
        const errorEl = document.getElementById(errorId);
        if (message) {
            input.classList.add("invalid");
            if (errorEl) errorEl.textContent = message;
            return false;
        } else {
            input.classList.remove("invalid");
            if (errorEl) errorEl.textContent = "";
            return true;
        }
    }

    function validateEmail(value) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailPattern.test(value);
    }

    messageInput.addEventListener("input", updateCounter);
    updateCounter();

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        successBox.style.display = "none";

        const nameVal = nameInput.value.trim();
        const emailVal = emailInput.value.trim();
        const subjectVal = subjectInput.value.trim();
        const messageVal = messageInput.value.trim();

        const isNameValid = setError(
            nameInput,
            "name-error",
            nameVal.length < 2 ? "Please enter your full name (at least 2 characters)." : ""
        );

        const isEmailValid = setError(
            emailInput,
            "email-error",
            !validateEmail(emailVal) ? "Please enter a valid email address." : ""
        );

        const isSubjectValid = setError(
            subjectInput,
            "subject-error",
            subjectVal === "" ? "Please choose a subject." : ""
        );

        const isMessageValid = setError(
            messageInput,
            "message-error",
            messageVal.length < 10 ? "Please write a message of at least 10 characters." : ""
        );

        if (isNameValid && isEmailValid && isSubjectValid && isMessageValid) {
            successBox.textContent =
                "Thank you, " + nameVal + "! Your message regarding \"" + subjectVal +
                "\" has passed client-side validation. (Demo mode: no backend server is connected yet.)";
            successBox.style.display = "block";
            form.reset();
            updateCounter();
            showToast("Form validated successfully!");
        } else {
            showToast("Please fix the highlighted fields.");
        }
    });

    form.addEventListener("reset", function () {
        setTimeout(function () {
            setError(nameInput, "name-error", "");
            setError(emailInput, "email-error", "");
            setError(subjectInput, "subject-error", "");
            setError(messageInput, "message-error", "");
            successBox.style.display = "none";
            updateCounter();
        }, 0);
    });
}
