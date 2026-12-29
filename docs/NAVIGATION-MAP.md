# WHATNEXT Internal Navigation Map

| From | Primary destinations |
|---|---|
| `index.html` | Home, Login |
| Home | About, How It Works, Signup, Login, Discover, Journey |
| About | Home, How It Works, Signup |
| How It Works | Home, Signup |
| Login | Home, Signup, Forgot Password |
| Signup | Home, Login, Onboarding |
| Forgot Password | Login |
| Reset Password | Login |
| Onboarding | Home (save/exit), Dashboard (planned post-submit destination) |
| Dashboard | Discover, Opportunity Details, Goals, Journey, Tasks, Assessments, Applications, Progress, Notifications, Profile, Settings, Focus Center |
| Discover | Opportunity Details, Dashboard |
| Opportunity Details | Discover, Applications (planned action) |
| Goals | Journey, Applications |
| Journey | Tasks, Learning, Goals, Progress |
| Tasks | Focus Center, Journey |
| Assessments | Assessment Details |
| Assessment Details | Assessments |
| Focus Center | Tasks, Dashboard |
| Applications | Tasks |
| Learning | Journey, Progress |
| Progress | Goals, Focus Center |
| Notifications | Dashboard |
| Profile | Settings |
| Settings | Profile, Forgot Password, Home (log out destination) |

All page-to-page navigation uses standard HTML anchors and relative paths. Controls that would require JavaScript are represented as semantic buttons or form controls and are explicitly not functional in this HTML-only stage.


Update: "Home" is now `index.html`. All app pages link to Saved; Saved and Discover link to Opportunity Details with `?id=`.
