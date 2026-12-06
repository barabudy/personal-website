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
})();
