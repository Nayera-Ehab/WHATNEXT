// Eligibility is deliberately separate from matching: it only checks the hard
// requirements a listing publishes, and never treats missing data as a pass.

import { normalise } from "./helpers.js";

export const ELIGIBILITY_LABELS = {
  eligible: "Eligible",
  "not-eligible": "Not eligible",
  "needs-info": "Needs more information",
};

export function checkEligibility(profile, opportunity) {
  const p = profile || {};
  const rules = opportunity?.eligibility || {};
  const checks = [];
  let failed = false;
  let unknown = false;

  // Education level
  if (Array.isArray(rules.educationLevels) && rules.educationLevels.length) {
    if (!p.educationLevel) {
      unknown = true;
      checks.push({ label: "Education level", state: "unknown", detail: `Requires: ${rules.educationLevels.join(", ")}. Add your education level to check.` });
    } else if (rules.educationLevels.includes(p.educationLevel)) {
      checks.push({ label: "Education level", state: "pass", detail: `${p.educationLevel} meets the requirement.` });
    } else {
      failed = true;
      checks.push({ label: "Education level", state: "fail", detail: `Open to ${rules.educationLevels.join(", ")} — you are ${p.educationLevel}.` });
    }
  }

  // Graduation year
  if (rules.graduationYearMin) {
    const year = Number(p.graduationYear);
    if (!p.graduationYear) {
      unknown = true;
      checks.push({ label: "Graduation year", state: "unknown", detail: `Must graduate in ${rules.graduationYearMin} or later. Add your graduation year.` });
    } else if (year >= Number(rules.graduationYearMin)) {
      checks.push({ label: "Graduation year", state: "pass", detail: `${year} is within the accepted range.` });
    } else {
      failed = true;
      checks.push({ label: "Graduation year", state: "fail", detail: `Requires graduation in ${rules.graduationYearMin} or later — you graduate in ${year}.` });
    }
  }

  // Major
  if (Array.isArray(rules.majors) && rules.majors.length) {
    if (!p.major) {
      unknown = true;
      checks.push({ label: "Academic background", state: "unknown", detail: `Preferred backgrounds: ${rules.majors.join(", ")}. Add your major.` });
    } else if (rules.majors.some((m) => normalise(m) === normalise(p.major))) {
      checks.push({ label: "Academic background", state: "pass", detail: `${p.major} is an accepted background.` });
    } else {
      failed = true;
      checks.push({ label: "Academic background", state: "fail", detail: `Open to ${rules.majors.join(", ")} — you study ${p.major}.` });
    }
  }

  // Location restriction
  const locations = rules.locations || [];
  const openLocation = locations.includes("Any") || opportunity?.workMode === "Remote" || opportunity?.workMode === "Online";
  if (locations.length && !openLocation) {
    if (!p.location) {
      unknown = true;
      checks.push({ label: "Location", state: "unknown", detail: `Restricted to ${locations.join(", ")}. Add your location.` });
    } else if (locations.some((l) => normalise(l).includes(normalise(p.location)) || normalise(p.location).includes(normalise(l)))) {
      checks.push({ label: "Location", state: "pass", detail: `${p.location} is within the listed location.` });
    } else {
      failed = true;
      checks.push({ label: "Location", state: "fail", detail: `Restricted to ${locations.join(", ")} — you are in ${p.location}.` });
    }
  } else if (locations.length) {
    checks.push({ label: "Location", state: "pass", detail: "Remote or open to any location." });
  }

  // Experience
  if (typeof rules.minExperienceYears === "number") {
    const years = Number(p.experienceYears);
    if (p.experienceYears === undefined || p.experienceYears === null || p.experienceYears === "") {
      if (rules.minExperienceYears > 0) {
        unknown = true;
        checks.push({ label: "Experience", state: "unknown", detail: `Requires ${rules.minExperienceYears}+ year(s) of experience. Add your experience to check.` });
      } else {
        checks.push({ label: "Experience", state: "pass", detail: "No prior experience required." });
      }
    } else if (years >= rules.minExperienceYears) {
      checks.push({ label: "Experience", state: "pass", detail: `${years} year(s) meets the ${rules.minExperienceYears} year minimum.` });
    } else {
      failed = true;
      checks.push({ label: "Experience", state: "fail", detail: `Requires ${rules.minExperienceYears}+ year(s) — you have ${years}.` });
    }
  }

  if (!checks.length) {
    return {
      status: "eligible",
      checks: [{ label: "Requirements", state: "pass", detail: "This listing publishes no restrictive eligibility criteria." }],
      summary: "No blocking requirements were published for this listing.",
    };
  }

  const status = failed ? "not-eligible" : unknown ? "needs-info" : "eligible";
  const summary =
    status === "eligible"
      ? "You meet every published requirement for this listing."
      : status === "not-eligible"
        ? "At least one published requirement is not met — read the details below before applying."
        : "Some requirements cannot be checked yet because your profile is missing information.";

  return { status, checks, summary };
}