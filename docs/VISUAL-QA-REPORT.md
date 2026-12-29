# Visual QA (headless Chromium: 1366x768, 820x1000, 390x844)
## Passed by script, on all 24 screens
Login, Signup, Forgot, Reset: no page or form scroll at any tested size. All other pages: no horizontal overflow. No broken images, failed requests or page errors.
## Looked at by eye
Screenshots in docs/screenshots: desktop (first screen of each page) and mobile (top of each page). Full length only for Home and How It Works. Numbering follows the list below.
index, applications, assessment-details, assessments, dashboard, discover, focus-center, goals, journey, learning, notifications, opportunity-details | profile, progress, saved, settings, tasks, forgot, login, reset, signup, onboarding, about, how-it-works.
The last small spacing fixes were rechecked by script.
## Not tested
Safari, Firefox, real devices, screen readers, contrast measurement, lower parts of long app pages by eye.
## Known limits
Opportunity pictures 01-17 are small and look soft on the details page. Buttons and filters without JavaScript do nothing yet. The logo is a simple drawn SVG.
