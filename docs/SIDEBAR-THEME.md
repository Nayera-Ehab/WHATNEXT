# Sidebar, theme and auth layout
- assets/js/ui.js: theme button and collapsible sidebar. Choices are saved in localStorage (whatnext:theme, whatnext:sidebar).
- assets/css/theme.css: dark tokens, collapsed sidebar, mobile backdrop, reversed signup layout.
- First visit follows the system theme. Run with Live Server.

Tested (headless Chromium, 1366 and 390px): no page errors or horizontal overflow on any page, theme and sidebar persist across pages, mobile drawer closes with Escape, signup form is on the left.
Viewed in dark mode: Home, Discover, Profile. Other pages were not reviewed by eye.
