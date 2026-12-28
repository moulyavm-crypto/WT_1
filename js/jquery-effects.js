/* ==========================================================================
   VTU Web Technology Laboratory - Assignment 1 (Q2: Student Portfolio)
   Student: VM Moulya | USN: 4GW24CS112 | CSE - 5th Semester
   File: js/jquery-effects.js
   Description: jQuery effects and interactive features:
                1. Smooth project category filtering (.fadeOut / .fadeIn)
                2. Expandable project details panel (.slideToggle)
                3. Animated skill progress bars (.animate) + Replay button
                4. Expandable FAQ / guide accordion (.slideToggle)
                5. Gentle hero/content reveal effect (.fadeIn)
   ========================================================================== */

if (typeof window.jQuery !== "undefined") {
    $(document).ready(function () {
        initPageFadeIn();
        initSkillBarAnimation();
        initProjectFiltering();
        initProjectDetailsToggle();
        initAccordion();
    });
} else {
    // Graceful offline fallback if the jQuery CDN cannot be reached
    document.addEventListener("DOMContentLoaded", function () {
        var bars = document.querySelectorAll(".skill-fill");
        bars.forEach(function (bar) {
            bar.style.width = (bar.getAttribute("data-level") || "0") + "%";
        });
    });
}

/* --------------------------------------------------------------------------
   jQuery Effect 1: Gentle fade-in reveal on main hero / page header
   -------------------------------------------------------------------------- */
function initPageFadeIn() {
    $(".hero-content, .page-header .container").hide().fadeIn(550);
}

/* --------------------------------------------------------------------------
   jQuery Effect 2: Animated Skill Progress Bars
   -------------------------------------------------------------------------- */
function initSkillBarAnimation() {
    var $skillBars = $(".skill-fill");
    if ($skillBars.length === 0) return;

    function animateBars() {
        $skillBars.each(function () {
            var $bar = $(this);
            var targetWidth = $bar.attr("data-level") || "0";

            $bar.stop(true, true).css("width", "0%").animate(
                { width: targetWidth + "%" },
                {
                    duration: 950,
                    easing: "swing"
                }
            );
        });
    }

    // Animate on initial page load
    animateBars();

    // Replay button for easy lab demonstration
    $("#replay-skills-btn").on("click", function () {
        animateBars();
    });
}

/* --------------------------------------------------------------------------
   jQuery Feature 1: Project Filtering by Category (with fadeOut / fadeIn)
   -------------------------------------------------------------------------- */
function initProjectFiltering() {
    var $filterButtons = $(".filter-btn");
    var $projectCards = $(".project-card");
    var $countLabel = $("#project-count");
    var $emptyState = $("#projects-empty");

    if ($filterButtons.length === 0 || $projectCards.length === 0) return;

    function updateCount(visibleCount, categoryLabel) {
        if ($countLabel.length === 0) return;
        var word = visibleCount === 1 ? "project" : "projects";
        $countLabel.text("Showing " + visibleCount + " " + word + " (" + categoryLabel + ")");
    }

    // Initial count
    updateCount($projectCards.length, "All");

    $filterButtons.on("click", function () {
        var $btn = $(this);
        var filterValue = $btn.attr("data-filter");
        var filterLabel = $btn.text().trim();

        // Update active button state
        $filterButtons.removeClass("active").attr("aria-pressed", "false");
        $btn.addClass("active").attr("aria-pressed", "true");

        var visibleCount = 0;

        $projectCards.each(function () {
            var $card = $(this);
            var categories = ($card.attr("data-category") || "").split(" ");
            var matches = filterValue === "all" || $.inArray(filterValue, categories) !== -1;

            if (matches) {
                visibleCount++;
                $card.stop(true, true).css({ display: "flex", opacity: 0 }).animate({ opacity: 1 }, 260);
            } else {
                $card.stop(true, true).fadeOut(200);
            }
        });

        // Show empty message if no projects match the selected filter
        if (visibleCount === 0) {
            $emptyState.stop(true, true).fadeIn(250);
        } else {
            $emptyState.stop(true, true).fadeOut(150);
        }

        updateCount(visibleCount, filterLabel);
    });
}

/* --------------------------------------------------------------------------
   jQuery Effect 3: SlideToggle Project Details Drawer Inside Each Card
   -------------------------------------------------------------------------- */
function initProjectDetailsToggle() {
    $(".toggle-details-btn").on("click", function () {
        var $btn = $(this);
        var $card = $btn.closest(".project-card");
        var $details = $card.find(".project-details");

        $details.stop(true, true).slideToggle(260, function () {
            var isVisible = $details.is(":visible");
            $btn.text(isVisible ? "Hide Details" : "View Details");
            $btn.attr("aria-expanded", String(isVisible));
        });
    });
}

/* --------------------------------------------------------------------------
   jQuery Effect 4: Smooth SlideToggle Accordion (Certificates & Contact)
   -------------------------------------------------------------------------- */
function initAccordion() {
    $(".accordion-trigger").on("click", function () {
        var $trigger = $(this);
        var $item = $trigger.closest(".accordion-item");
        var $panel = $item.find(".accordion-panel");
        var $icon = $trigger.find(".accordion-icon");
        var isOpening = !$panel.is(":visible");

        // Close other open panels in the same accordion
        $item.siblings(".accordion-item").find(".accordion-panel").slideUp(220);
        $item.siblings(".accordion-item").find(".accordion-icon").text("+");
        $item.siblings(".accordion-item").find(".accordion-trigger").attr("aria-expanded", "false");

        // Toggle the clicked panel
        $panel.stop(true, true).slideToggle(240);
        $icon.text(isOpening ? "−" : "+");
        $trigger.attr("aria-expanded", String(isOpening));
    });
}
