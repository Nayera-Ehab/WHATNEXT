# Access
Public: index, home, about, how-it-works, login, signup, forgot-password, reset-password.
Login required: onboarding and every page in pages/app (app pages also require finished onboarding).

# Flow
Signup -> Login -> (onboarding not finished ? Onboarding : requested page or Dashboard). Logout -> Login.

# Tests (headless Chromium, 1366px)
| ID | Scenario | Result |
|---|---|---|
| T01 | Signup goes to login with no session | Pass |
| T04 | Protected page asks to log in | Pass |
| T03 | Wrong password stays on login with error | Pass |
| T01b | First login opens onboarding | Pass |
| T11 | Unfinished onboarding is resumed | Pass |
| T05 | Choices and Other are saved | Pass |
| T09 | Refresh keeps session and page | Pass |
| T10 | Logout leaves the app | Pass |
| T10b | Back button does not reopen the app | Pass |
| T02/04 | Returning user reaches requested page | Pass |
| T13 | Logged-in user skips signup | Pass |
| T12 | Damaged data shows warning, not overwritten | Pass |

# Not tested here
Opportunity, skills and application journeys (scenarios 6-8), logout across two tabs, mobile.
Accounts live in this browser only; this is not secure authentication.
