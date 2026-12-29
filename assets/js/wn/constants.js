// Central place for every predefined value used across WHATNEXT.

export const APP_NAME = "WHATNEXT";
export const APP_TAGLINE = "Your Next Move Starts Here.";

export const OPPORTUNITY_TYPES = [
  "Job",
  "Internship",
  "Scholarship",
  "Training Program",
  "Course",
  "Competition",
  "Fellowship",
];

export const CAREER_FIELDS = [
  "Software Development",
  "Data & Analytics",
  "Artificial Intelligence",
  "Cybersecurity",
  "Business",
  "Design",
  "Engineering",
  "Research",
];

export const EXPERIENCE_LEVELS = ["Student", "Entry level", "Junior", "Mid level"];

export const EDUCATION_LEVELS = [
  "Undergraduate",
  "Fresh graduate",
  "Graduate",
  "Postgraduate",
];

export const STUDENT_STATUSES = [
  "Currently studying",
  "Graduated",
  "Between studies",
  "Working",
];

export const GOAL_CATEGORIES = [
  "Career",
  "Education",
  "Technical Skills",
  "Personal Development",
  "Certifications",
  "Job Preparation",
];

export const GOAL_STATUSES = ["Not started", "In progress", "Completed", "Paused"];
export const PRIORITIES = ["Low", "Medium", "High"];
export const TASK_STATUSES = ["To Do", "In Progress", "Completed"];

export const APPLICATION_STATUSES = [
  "Interested",
  "Preparing",
  "Applied",
  "Under Review",
  "Interview",
  "Accepted",
  "Rejected",
  "Withdrawn",
];

export const DIFFICULTY_LEVELS = ["Beginner", "Intermediate", "Advanced"];

// Weights used by the transparent rule-based match score (they add up to 100).
export const MATCH_WEIGHTS = {
  skills: 40,
  interests: 20,
  education: 15,
  field: 10,
  type: 5,
  location: 10,
};

export const ACHIEVEMENTS = [
  { type: "first_goal", label: "First Goal Created", description: "You turned an intention into a goal.", icon: "Target" },
  { type: "first_task", label: "First Task Completed", description: "Momentum starts with one finished task.", icon: "CheckCircle2" },
  { type: "five_tasks", label: "Five Tasks Completed", description: "Five tasks done — a real habit forming.", icon: "ListChecks" },
  { type: "first_roadmap", label: "First Roadmap Created", description: "You mapped the path, not just the destination.", icon: "Route" },
  { type: "first_application", label: "First Application Logged", description: "You put yourself in the running.", icon: "Send" },
  { type: "first_assessment", label: "First Assessment Completed", description: "You now know where you stand.", icon: "ClipboardCheck" },
  { type: "seven_focus", label: "Seven Focus Sessions", description: "Seven deep-work sessions completed.", icon: "Timer" },
  { type: "goal_completed", label: "Goal Completed", description: "You finished what you set out to do.", icon: "Trophy" },
  { type: "profile_complete", label: "Profile Complete", description: "Your profile is ready for accurate matching.", icon: "UserCheck" },
  { type: "first_favorite", label: "First Opportunity Saved", description: "You started building a shortlist.", icon: "Bookmark" },
];

export const STORAGE_KEYS = {
  users: "users",
  session: "session",
  remember: "remember",
  dataPrefix: "data:",
};

export const DEMO_EMAIL = "demo@whatnext.app";
export const DEMO_PASSWORD_HINT = "Any password with 6 or more characters";