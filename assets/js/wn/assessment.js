// Scoring for the multiple-choice assessments. Two modes: per-skill and per-field.

export function scoreAssessment(assessment, answers) {
  const questions = assessment.questions || [];
  const mode = assessment.scoring || "skills";

  if (mode === "fields") {
    const counts = {};
    questions.forEach((question) => {
      const index = answers[question.id];
      if (index === undefined || index === null) return;
      const option = question.options[index];
      if (!option?.field) return;
      counts[option.field] = (counts[option.field] || 0) + 1;
    });
    const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const topCount = ranked[0]?.[1] || 0;
    const categoryScores = {};
    Object.keys(counts).forEach((field) => {
      categoryScores[field] = { score: counts[field], max: questions.length };
    });
    return {
      score: topCount,
      maxScore: questions.length,
      percentage: questions.length ? Math.round((topCount / questions.length) * 100) : 0,
      categoryScores,
      strengths: ranked.slice(0, 2).map(([field]) => field),
      improvements: ranked.filter(([, count]) => count === 0).map(([field]) => field),
      topField: ranked[0]?.[0] || null,
    };
  }

  const perSkill = {};
  let score = 0;
  let maxScore = 0;

  questions.forEach((question) => {
    const questionMax = Math.max(...question.options.map((o) => o.score));
    maxScore += questionMax;
    const index = answers[question.id];
    if (index === undefined || index === null) return;
    const option = question.options[index];
    if (!option) return;
    score += option.score;
    const key = option.skill || "General";
    if (!perSkill[key]) perSkill[key] = { score: 0, max: 0 };
    perSkill[key].score += option.score;
    perSkill[key].max += questionMax;
  });

  const entries = Object.entries(perSkill).map(([skill, value]) => [skill, value, value.max ? value.score / value.max : 0]);
  const strengths = entries.filter(([, , ratio]) => ratio >= 0.7).map(([skill]) => skill);
  const improvements = entries.filter(([, , ratio]) => ratio <= 0.4).map(([skill]) => skill);

  return {
    score,
    maxScore,
    percentage: maxScore ? Math.round((score / maxScore) * 100) : 0,
    categoryScores: perSkill,
    strengths,
    improvements,
    topField: null,
  };
}