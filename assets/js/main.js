/**
 * main.js - ElectroFix Website
 */

(function () {
    'use strict';

    // ===============================
    // RTL / LTR Toggle
    // ===============================

    function applyDirection(dir) {
        const html = document.documentElement;
        const bootstrap = document.getElementById('bootstrapCSS');

        if (!dir) return;

        if (dir === 'rtl') {
            html.setAttribute('dir', 'rtl');
            html.setAttribute('lang', 'ar');
            if (bootstrap) bootstrap.href = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.rtl.min.css';
            localStorage.setItem('direction', 'rtl');
        } else {
            html.setAttribute('dir', 'ltr');
            html.setAttribute('lang', 'en');
            if (bootstrap) bootstrap.href = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css';
            localStorage.setItem('direction', 'ltr');
        }
    }

    window.toggleRTL = function () {
        const html = document.documentElement;
        const current = html.getAttribute('dir') || 'ltr';
        const next = current === 'rtl' ? 'ltr' : 'rtl';
        applyDirection(next);

        // update UI button if present
        const btn = document.getElementById('rtlToggle');
        if (btn) {
            const iconClass = next === 'rtl' ? 'fas fa-align-right' : 'fas fa-align-left';
            btn.innerHTML = `<i class="${iconClass}"></i><span class="d-none d-sm-inline ms-1">${next === 'rtl' ? 'RTL' : 'LTR'}</span>`;
            // keep outline style for accessibility
            btn.setAttribute('aria-pressed', next === 'rtl' ? 'true' : 'false');
        }
    };

    // ============================================
    // SUPPRESS GOOGLE MAPS API ERRORS
    // (Prevents console errors from ad blockers)
    // ============================================
    const originalConsoleError = console.error;
    console.error = function () {
        const args = Array.from(arguments);
        const message = args.join(' ');
        // Suppress Google Maps API and tracking errors
        if (message && (message.includes('gen_204') ||
            message.includes('googleapis') ||
            message.includes('maps.googleapis'))) {
            return; // Silently suppress
        }
        originalConsoleError.apply(console, arguments);
    };


    // ============================================
    // IMMEDIATE THEME INIT (Prevents Flash)
    // ============================================
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
    }

    // ============================================
    // DOM READY
    // ============================================
    document.addEventListener('DOMContentLoaded', function () {

        // Apply saved direction (RTL/LTR) on load
        try {
            const savedDir = localStorage.getItem('direction');
            if (savedDir) applyDirection(savedDir);
        } catch (e) {
            // ignore storage errors
        }

        // Ensure an RTL toggle exists in the navbar for all pages; inject if missing
        (function ensureRtlToggle() {
            if (document.getElementById('rtlToggle')) return;

            const navList = document.querySelector('.navbar-custom .navbar-nav');
            if (!navList) return;

            const li = document.createElement('li');
            li.className = 'nav-item ms-lg-2';
            const btn = document.createElement('button');
            btn.id = 'rtlToggle';
            btn.className = 'btn btn-outline-primary';
            const currentDir = document.documentElement.getAttribute('dir') || 'ltr';
            const iconClass = currentDir === 'rtl' ? 'fas fa-align-right' : 'fas fa-align-left';
            btn.innerHTML = `<i class="${iconClass}"></i><span class="d-none d-sm-inline ms-1">${currentDir === 'rtl' ? 'RTL' : 'LTR'}</span>`;
            btn.setAttribute('aria-pressed', currentDir === 'rtl' ? 'true' : 'false');
            btn.type = 'button';
            // Mark as already bound so bindExistingRtlButton() below doesn't
            // attach a second click handler to this freshly-injected button
            // (that double-binding was causing the toggle to fire twice per
            // click, which switched direction and immediately switched it
            // back -- making the button look like it "did nothing").
            btn.dataset.rtlBound = '1';
            li.appendChild(btn);

            // Insert before the login button if present, otherwise append
            const loginBtn = navList.querySelector('a.btn, button.btn');
            if (loginBtn && loginBtn.parentElement) {
                navList.insertBefore(li, loginBtn.parentElement);
            } else {
                navList.appendChild(li);
            }

            // Wire up the click
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                window.toggleRTL();
            });
        })();

        // Attach handler to any existing rtlToggle button (for pages that already include it)
        (function bindExistingRtlButton() {
            const existing = document.getElementById('rtlToggle');
            if (!existing) return;
            if (existing.dataset && existing.dataset.rtlBound) return;
            existing.addEventListener('click', function (e) {
                e.preventDefault();
                window.toggleRTL();
            });
            // update its label to match current dir
            const cur = document.documentElement.getAttribute('dir') || 'ltr';
            const existingIcon = cur === 'rtl' ? 'fas fa-align-right' : 'fas fa-align-left';
            existing.innerHTML = `<i class="${existingIcon}"></i><span class="d-none d-sm-inline ms-1">${cur === 'rtl' ? 'RTL' : 'LTR'}</span>`;
            existing.setAttribute('aria-pressed', cur === 'rtl' ? 'true' : 'false');
            existing.dataset.rtlBound = '1';
        })();


        // ============================================
        // THEME TOGGLE
        // ============================================
        const themeToggle = document.querySelector('.theme-toggle');

        function updateToggleUI(theme) {
            if (!themeToggle) return;
            const icon = themeToggle.querySelector('i');
            const text = themeToggle.querySelector('span');

            if (icon) {
                icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';


            }
            if (text) {
                text.textContent = theme === 'dark' ? ' Light' : ' Dark';
            }
        }

        if (themeToggle) {
            // Set initial icon state
            const currentTheme = document.documentElement.getAttribute('data-theme');
            updateToggleUI(currentTheme);

            // Click handler
            themeToggle.addEventListener('click', function (e) {
                e.preventDefault();
                const current = document.documentElement.getAttribute('data-theme');
                const newTheme = current === 'dark' ? 'light' : 'dark';

                document.documentElement.setAttribute('data-theme', newTheme);
                localStorage.setItem('theme', newTheme);
                updateToggleUI(newTheme);


            });
        }

        // ============================================
        // MOBILE NAVBAR ACTIONS
        // Move the Theme toggle + RTL toggle out of the
        // collapsible hamburger menu so they stay visible
        // on the top bar, next to the hamburger icon, on
        // small screens only. On desktop they belong back
        // inside the nav list, right before Login/Register,
        // so the visual order stays: links, Theme, RTL,
        // Login, Register.
        // ============================================
        (function setupNavbarActions() {
            const nav = document.querySelector('.navbar-custom');
            if (!nav) return;

            const toggler = nav.querySelector('.navbar-toggler');
            // Pages without a hamburger (sidebar-based layouts) don't need this.
            if (!toggler) return;

            const container = toggler.parentElement;
            if (!container) return;

            let actions = nav.querySelector('.navbar-actions');
            if (!actions) {
                actions = document.createElement('div');
                actions.className = 'navbar-actions d-flex align-items-center';
                container.insertBefore(actions, toggler);
            }

            const navList = nav.querySelector('.navbar-nav');

            function relocateToMobile() {
                const themeToggleEl = nav.querySelector('.theme-toggle');
                const rtlToggleEl = nav.querySelector('#rtlToggle');

                [themeToggleEl, rtlToggleEl].forEach(function (el) {
                    if (!el) return;
                    const parentLi = el.closest('li.nav-item');
                    actions.appendChild(el);
                    // Clean up the now-empty <li> left behind in the menu
                    if (parentLi && parentLi.children.length === 0) {
                        parentLi.remove();
                    }
                });

                // Hamburger goes last, after the theme/RTL buttons
                actions.appendChild(toggler);
            }

            function restoreToDesktop() {
                if (!navList) return;
                // Put the hamburger back where it was (just before the collapse)
                container.insertBefore(toggler, actions);

                const themeToggleEl = actions.querySelector('.theme-toggle');
                const rtlToggleEl = actions.querySelector('#rtlToggle');
                const loginItem = navList.querySelector('a.btn, button.btn');
                const anchorLi = loginItem ? loginItem.closest('li.nav-item') : null;

                [rtlToggleEl, themeToggleEl].forEach(function (el) {
                    if (!el) return;
                    const li = document.createElement('li');
                    li.className = 'nav-item ms-lg-2';
                    li.appendChild(el);
                    if (anchorLi) {
                        navList.insertBefore(li, anchorLi);
                    } else {
                        navList.appendChild(li);
                    }
                });
            }

            function sync() {
                if (window.innerWidth < 992) {
                    relocateToMobile();
                } else {
                    restoreToDesktop();
                }
            }

            sync();

            let resizeTimer;
            window.addEventListener('resize', function () {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(sync, 150);
            });
        })();

        // ============================================
        // NAVBAR SCROLL
        // ============================================
        const navbar = document.querySelector('.navbar-custom');
        if (navbar) {
            window.addEventListener('scroll', function () {
                navbar.classList.toggle('navbar-scrolled', window.scrollY > 50);
            });
        }

        // ============================================
        // NAVBAR ACTIVE STATE
        // ============================================
        const currentPath = window.location.pathname;
        document.querySelectorAll('.navbar-custom .nav-link').forEach(function (link) {
            const href = link.getAttribute('href');
            if (href) {
                // Handle different path patterns
                const cleanPath = href.replace(/^\.\.\//, '').replace(/^\.\//, '');
                const currentFile = currentPath.split('/').pop() || 'index.html';

                if (cleanPath === currentFile ||
                    (currentPath.endsWith('/') && cleanPath === 'index.html')) {
                    link.classList.add('active');
                }
            }
        });

        // ============================================
        // FORM VALIDATION
        // ============================================
        document.querySelectorAll('.needs-validation').forEach(function (form) {
            form.addEventListener('submit', function (e) {
                if (!form.checkValidity()) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                form.classList.add('was-validated');
            });
        });

        // ============================================
        // PASSWORD STRENGTH
        // ============================================
        const password = document.getElementById('password');
        const strengthBars = document.querySelectorAll('.strength-bar');

        if (password) {
            password.addEventListener('input', function () {
                const val = this.value;
                let strength = 0;
                if (val.length >= 8) strength++;
                if (/[a-z]/.test(val) && /[A-Z]/.test(val)) strength++;
                if (/[0-9]/.test(val)) strength++;
                if (/[^a-zA-Z0-9]/.test(val)) strength++;

                strengthBars.forEach(function (bar, index) {
                    bar.className = 'strength-bar';
                    if (index < strength) {
                        bar.classList.add('active');
                        if (strength <= 2) bar.classList.add('weak');
                        else if (strength === 3) bar.classList.add('medium');
                        else bar.classList.add('strong');
                    }
                });
            });
        }

        // ============================================
        // CONFIRM PASSWORD
        // ============================================
        const confirmPassword = document.getElementById('confirm-password');
        if (confirmPassword && password) {
            function validateConfirmPassword() {
                confirmPassword.setCustomValidity(
                    confirmPassword.value !== password.value ? 'Passwords do not match.' : ''
                );
            }
            confirmPassword.addEventListener('input', validateConfirmPassword);
            // Re-validate if the original password changes after confirm was already typed
            password.addEventListener('input', function () {
                if (confirmPassword.value) validateConfirmPassword();
            });
        }

        // ============================================
        // NEWSLETTER
        // ============================================
        document.querySelectorAll('.newsletter-form, .subscribe-form').forEach(function (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                const email = this.querySelector('input[type="email"]');
                if (email && email.value && email.checkValidity()) {

                    // Reuse an existing success message if the user submits again
                    let success = this.querySelector('.newsletter-success');
                    if (!success) {
                        success = document.createElement('div');
                        success.className = 'newsletter-success alert alert-success mt-2 mb-0 py-2 px-3 small';
                        this.appendChild(success);
                    }
                    success.innerHTML = '<i class="fas fa-check-circle me-1"></i> Thank you for subscribing!';

                    this.reset();
                } else if (email) {
                    email.reportValidity();
                }
            });
        });

        // ============================================
        // SMOOTH SCROLL
        // ============================================
        document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
            anchor.addEventListener('click', function (e) {
                const href = this.getAttribute('href');

                // Ignore placeholder links like href="#"
                if (href === '#') {
                    e.preventDefault();
                    return;
                }

                // Find the target element
                const target = document.querySelector(href);

                // Scroll only if the element exists
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // ============================================
        // CONTACT FORM (Contact page)
        // ============================================
        // ============================================
        // CONTACT FORM
        // ============================================

        const contactForm = document.querySelector(".contact-form-wrapper form");

        if (contactForm) {

            contactForm.addEventListener("submit", function (e) {

                e.preventDefault();

                if (!this.checkValidity()) {

                    this.reportValidity();
                    return;

                }

                const success = document.createElement("div");

                success.className = "alert alert-success mt-3";

                success.innerHTML =
                    `<i class="fas fa-check-circle me-2"></i>
         Message sent successfully! We'll get back to you soon.`;

                const old = contactForm.querySelector(".alert-success");

                if (old) old.remove();

                contactForm.appendChild(success);

                contactForm.reset();

                setTimeout(function () {

                    success.remove();

                }, 3000);

            });

        }

        // ============================================
        // MAP FALLBACK - Show message if map fails to load
        // ============================================
        const mapContainer = document.getElementById('map-container');
        if (mapContainer) {
            const iframe = mapContainer.querySelector('iframe');
            if (iframe) {
                // Try to detect if map loaded successfully
                iframe.addEventListener('error', function () {
                    showMapFallback(mapContainer);
                });

                // If map doesn't load within 8 seconds, show fallback
                setTimeout(function () {
                    // Check if iframe content loaded (by checking if it has any content)
                    try {
                        const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
                        if (!iframeDoc || !iframeDoc.body || iframeDoc.body.innerHTML.trim() === '') {
                            showMapFallback(mapContainer);
                        }
                    } catch (e) {
                        // Cross-origin access, assume it loaded
                    }
                }, 8000);
            }
        }

        function showMapFallback(container) {
            // Only show fallback if not already shown
            if (container.querySelector('.map-fallback')) return;

            container.innerHTML = `
                <div class="map-fallback" style="display:flex;align-items:center;justify-content:center;height:100%;flex-direction:column;background:var(--bg-alt);padding:2rem;text-align:center;border-radius:var(--radius-lg);min-height:300px;">
                    <i class="fas fa-map-marked-alt fa-3x text-clay mb-3"></i>
                    <h5 class="text-dark">Find Us Here</h5>
                    <p class="text-slate small">123 Tech Lane, Silicon Valley, CA 94000</p>
                    <a href="https://maps.google.com/maps?q=Silicon+Valley" target="_blank" rel="noopener" class="btn btn-primary-custom btn-sm mt-2">
                        <i class="fas fa-external-link-alt me-2"></i> Open in Google Maps
                    </a>
                </div>
            `;
        }


    });

})();

document.addEventListener("DOMContentLoaded", function () {

    let user = null;
    try {
        user = JSON.parse(localStorage.getItem("loggedInUser"));
    } catch (e) {
        // Corrupted/invalid stored value - treat as logged out
        localStorage.removeItem("loggedInUser");
    }

    if (!user) return;

    // Navbar Login/Register buttons only
    const loginLi = document.querySelector("nav .nav-item a[href='login.html']")?.parentElement;
    const registerLi = document.querySelector("nav .nav-item a[href='register.html']")?.parentElement;

    if (!loginLi) return;

    if (registerLi) registerLi.remove();

    loginLi.innerHTML = `
        <div class="dropdown">
            <button class="btn btn-primary-custom dropdown-toggle"
                    data-bs-toggle="dropdown">
                <i class="fas fa-user me-1"></i>
                ${user.name}
            </button>

            <ul class="dropdown-menu dropdown-menu-end">
                <li>
                    <a class="dropdown-item"
                       href="${user.role === "admin"
            ? "admin-dashboard.html"
            : "dashboard-home.html"}">
                        Dashboard
                    </a>
                </li>

                <li><hr class="dropdown-divider"></li>

                <li>
                    <a class="dropdown-item text-danger"
                       href="#"
                       id="logoutBtn">
                        Logout
                    </a>
                </li>
            </ul>
        </div>
    `;

    document.getElementById("logoutBtn").onclick = function (e) {
        e.preventDefault();
        localStorage.removeItem("loggedInUser");
        location.reload();
    };

});

// ===============================
// Dashboard Logout
// ===============================

document.addEventListener("DOMContentLoaded", function () {

    document.querySelectorAll("#customerLogout, #adminLogout").forEach(function (link) {

        link.addEventListener("click", function (e) {

            e.preventDefault();

            // Clear login session
            localStorage.removeItem("loggedInUser");

            // Redirect to home page
            window.location.href = "index.html";

        });

    });

});
