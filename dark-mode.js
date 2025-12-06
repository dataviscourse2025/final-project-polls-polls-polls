// Shared Dark Mode functionality for all pages
(function() {
    // Apply dark mode immediately if previously enabled (prevents flash)
    const currentMode = localStorage.getItem('darkMode');
    if (currentMode === 'enabled') {
        document.documentElement.classList.add('dark-mode');
        if (document.body) {
            document.body.classList.add('dark-mode');
        }
    }

    // Setup dark mode toggle when DOM is ready
    function setupDarkMode() {
        const darkModeToggle = document.getElementById('dark-mode-toggle');
        
        if (!darkModeToggle) {
            console.warn('Dark mode toggle button not found on this page');
            return;
        }
        
        // Apply saved preference
        if (currentMode === 'enabled') {
            document.body.classList.add('dark-mode');
        }
        
        // Toggle on click
        darkModeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            
            // Save preference
            if (document.body.classList.contains('dark-mode')) {
                localStorage.setItem('darkMode', 'enabled');
            } else {
                localStorage.setItem('darkMode', 'disabled');
            }
        });
    }

    // Run setup when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupDarkMode);
    } else {
        setupDarkMode();
    }
})();
