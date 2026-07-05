/**
 * dashboard.js
 * Shared, page-agnostic dashboard behavior.
 *
 * NOTE: Step/tab navigation (Submit Repair), invoice modal population
 * (Repair History) and other page-specific interactions are handled by
 * inline scripts on their respective pages. They are intentionally NOT
 * duplicated here -- having two separate handlers bind to the same
 * buttons (one here, one on the page) was creating duplicate
 * bootstrap.Modal instances. That left a stray `.modal-backdrop`
 * element behind whenever a modal was closed, which silently blocked
 * clicks on the rest of the page (this was the "Repair History page
 * stops working after closing the invoice" bug). Keep this file limited
 * to behavior that is truly shared and not already implemented per-page.
 */

document.addEventListener('DOMContentLoaded', () => {
    // Skeleton Loader Logic
    const skeletons = document.querySelectorAll('.skeleton');
    if (skeletons.length > 0) {
        setTimeout(() => {
            skeletons.forEach(el => {
                el.classList.remove('skeleton');
                // If it's a card or table, show the actual content
                const content = el.querySelector('.skeleton-content');
                if (content) content.style.display = 'block';
            });
        }, 1500); // Simulate loading delay
    }
});
