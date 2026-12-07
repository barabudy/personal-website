/* Progressive enhancements only — the site is fully usable without this file. */
(function () {
    "use strict";

    // Keep the footer year current (the HTML already contains a valid static year).
    var yearElement = document.getElementById("current-year");
    if (yearElement) {
        yearElement.textContent = String(new Date().getFullYear());
    }

    // Close the mobile menu after choosing a destination (desktop menu is not affected).
    var toggle = document.getElementById("nav-toggle");
    var menu = document.querySelector(".nav-menu");
    if (toggle && menu) {
        menu.addEventListener("click", function (event) {
            var link = event.target.closest("a");
            if (link && link.hash) {
                toggle.checked = false;
            }
        });
    }

    // Show the CV download buttons only when the PDF actually exists,
    // so visitors never see a broken link.
    fetch("cv/Bar-Abudi-CV.pdf", { method: "HEAD" })
        .then(function (response) {
            if (response.ok) {
                document.documentElement.classList.add("cv-available");
            }
        })
        .catch(function () {
            /* File missing or fetch unavailable: buttons stay hidden. */
        });
})();
