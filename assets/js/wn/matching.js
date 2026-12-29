// Transparent, rule-based matching. No AI, no black box: every factor has a
// published weight and the result always returns the full breakdown.

import { MATCH_WEIGHTS } from "./constants.js";
import { normalise } from "./helpers.js";

export const WEIGHT_LABELS = {
  skills: "Skills overlap",
  interests: "Career interests",
  education: "Education level",
  field: "Field alignment",
  type: "Opportunity type",
  location: "Location preference",
};

function ratioLabel(ratio) {
  if (ratio >= 0.999) return "full match";
  if (ratio <= 0) return "no match";
  return `${Math.round(ratio * 100)}% match`;
}

export function computeMatch(profile, opportunity) {
  const p = profile || {};
  const opp = opportunity || {};
  const required = Array.isArray(opp.requiredSkills) ? opp.requiredSkills : [];
  const userSkills = (p.skills || []).map(normalise);
  const matched = required.filter((s) => userSkills.includes(normalise(s)));
  const missing = required.filter((s) => !userSkills.includes(normalise(s)));

  const breakdown = [];

  // 1. Skills
  const skillsRatio = required.length ? matched.length / required.length : 0.5;
  breakdown.push({
    key: "skills",
    weight: MATCH_WEIGHTS.skills,
    ratio: skillsRatio,
    points: skillsRatio * MATCH_WEIGHTS.skills,
    note: required.length
      ? `${matched.length} of ${required.length} required skills present`
      : "This listing does not publish required skills",
    incomplete: required.length > 0 && (p.skills || []).length === 0,
  });

  // 2. Career interests
  const interests = [...(p.interests || []), ...(p.careerFields || [])].map(normalise);
  const interestHit = interests.includes(normalise(opp.field));
  const interestsRatio = interests.length === 0 ? 0 : interestHit ? 1 : 0;
  breakdown.push({
    key: "interests",
    weight: MATCH_WEIGHTS.interests,
    ratio: interestsRatio,
    points: interestsRatio * MATCH_WEIGHTS.interests,
    note: interests.length === 0 ? "No interests or career fields saved yet" : interestHit ? `Matches your interest in ${opp.field}` : `Outside your stated interests (${opp.field})`,
    incomplete: interests.length === 0,
  });

  // 3. Education level
  const levels = opp.eligibility?.educationLevels || [];
  const hasLevel = Boolean(p.educationLevel);
  const eduRatio = !levels.length ? 0.75 : !hasLevel ? 0 : levels.includes(p.educationLevel) ? 1 : 0.25;
  breakdown.push({
    key: "education",
    weight: MATCH_WEIGHTS.education,
    ratio: eduRatio,
    points: eduRatio * MATCH_WEIGHTS.education,
    note: !levels.length
      ? "No education requirement published"
      : !hasLevel
        ? "Add your education level for an accurate score"
        : levels.includes(p.educationLevel)
          ? `${p.educationLevel} is accepted`
          : `${p.educationLevel} is outside the listed levels`,
    incomplete: levels.length > 0 && !hasLevel,
  });

  // 4. Field alignment with major
  const majors = opp.eligibility?.majors || [];
  const majorHit = Boolean(p.major) && majors.some((m) => normalise(m) === normalise(p.major));
  const fieldRatio = majors.length === 0 ? 0.75 : !p.major ? 0 : majorHit ? 1 : 0.3;
  breakdown.push({
    key: "field",
    weight: MATCH_WEIGHTS.field,
    ratio: fieldRatio,
    points: fieldRatio * MATCH_WEIGHTS.field,
    note: !majors.length
      ? "Open to any academic background"
      : !p.major
        ? "Add your major to improve this factor"
        : majorHit
          ? `${p.major} is a listed background`
          : `${p.major} is not in the preferred backgrounds`,
    incomplete: majors.length > 0 && !p.major,
  });

  // 5. Opportunity type preference
  const preferred = p.preferredTypes || [];
  const typeRatio = preferred.length === 0 ? 0 : preferred.includes(opp.type) ? 1 : 0;
  breakdown.push({
    key: "type",
    weight: MATCH_WEIGHTS.type,
    ratio: typeRatio,
    points: typeRatio * MATCH_WEIGHTS.type,
    note: preferred.length === 0 ? "No preferred opportunity types selected" : preferred.includes(opp.type) ? `${opp.type} is one of your preferred types` : `${opp.type} is not among your preferred types`,
    incomplete: preferred.length === 0,
  });

  // 6. Location
  const locations = opp.eligibility?.locations || [];
  const remote = opp.workMode === "Remote" || opp.workMode === "Online";
  const locRatio = remote || locations.includes("Any") ? 1 : !p.location ? 0 : locations.some((l) => normalise(l).includes(normalise(p.location)) || normalise(p.location).includes(normalise(l))) ? 1 : 0.35;
  breakdown.push({
    key: "location",
    weight: MATCH_WEIGHTS.location,
    ratio: locRatio,
    points: locRatio * MATCH_WEIGHTS.location,
    note: remote ? "Remote or online — location does not restrict you" : !p.location ? "Add your location for an accurate score" : locRatio === 1 ? `${p.location} fits the listed location` : "Outside the listed location",
    incomplete: !remote && !locations.includes("Any") && !p.location,
  });

  const score = Math.round(breakdown.reduce((sum, item) => sum + item.points, 0));
  const incomplete = breakdown.some((item) => item.incomplete);

  const suggestions = missing.slice(0, 4).map((skill) => `Learn ${skill} to strengthen this match.`);
  if (incomplete) suggestions.push("Complete the missing profile fields above for a more accurate score.");

  return {
    score: Math.max(0, Math.min(100, score)),
    matched,
    missing,
    breakdown,
    incomplete,
    reasons: breakdown.filter((b) => b.ratio >= 0.75).map((b) => `${WEIGHT_LABELS[b.key]}: ${b.note}`),
    suggestions,
  };
}

export function matchTone(score) {
  if (score >= 75) return "teal";
  if (score >= 50) return "brand";
  if (score >= 30) return "amber";
  return "slate";
}

export function matchLabel(score) {
  if (score >= 75) return "Strong match";
  if (score >= 50) return "Good match";
  if (score >= 30) return "Partial match";
  return "Weak match";
}