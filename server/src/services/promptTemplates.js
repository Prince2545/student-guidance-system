function stringifySafe(value) {
  try {
    return JSON.stringify(value ?? {}, null, 2);
  } catch {
    return "{}";
  }
}

function pickVariant(variants = []) {
  if (!Array.isArray(variants) || variants.length === 0) return "";
  const idx = Math.floor(Math.random() * variants.length);
  return variants[idx];
}

function strictJsonBlock(schemaHint) {
  return [
    "Return ONLY valid JSON.",
    "Do not include markdown, code fences, comments, or explanations.",
    "Use double-quoted JSON keys and values where needed.",
    `Output must match this structure: ${schemaHint}`
  ].join(" ");
}

export function buildGenerateQuestionsPrompt({ career = "", user_data = {}, progress_data = {} }) {
  const schemaHint =
    '{"questions":[{"id":"q1","question":"...","options":[{"id":"a","text":"...","traitMap":{"analysis":2}}],"difficulty":"beginner"}]}';
  const variants = [
    "Generate 5-10 high-quality aptitude questions tailored to the target career.",
    "Create adaptive psychometric questions that assess interests and traits for the selected career.",
    "Produce non-generic career-fit multiple-choice questions grounded in practical student context."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- Exactly 5 to 10 questions.
- Each question must have exactly 4 options.
- Each option must include a traitMap with numeric values.
- Questions must be clear, practical, and non-repetitive.
- Avoid ambiguous or generic wording.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
progress_data=${stringifySafe(progress_data)}`;
}

export function buildGenerateScenariosPrompt({ career = "", user_data = {}, progress_data = {} }) {
  const schemaHint =
    '{"scenarios":[{"id":"s1","scenario":"...","choices":[{"id":"a","text":"...","traitMap":{"leadership":2}}],"focus":"problem-solving"}]}';
  const variants = [
    "Create realistic scenario-based questions that test personality and decision-making.",
    "Generate situational judgment items based on student life and career context.",
    "Produce scenario prompts with practical dilemmas and measurable trait signals."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- Return 4 to 6 scenarios.
- Each scenario must have exactly 4 choices.
- Each choice must include a traitMap with numeric values.
- Scenarios must be realistic and non-generic.
- Include varied focus areas: teamwork, planning, ethics, and execution.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
progress_data=${stringifySafe(progress_data)}`;
}

export function buildAnalyzeTestPrompt({ career = "", user_data = {}, task_data = {}, progress_data = {} }) {
  const schemaHint =
    '{"recommended_careers":[],"strengths":[],"weaknesses":[],"personality_type":"","confidence_score":"","reasoning":""}';
  const variants = [
    "Analyze the supplied 3-phase test responses and infer career fit with evidence.",
    "Perform strict response-grounded analysis and avoid generic recommendations.",
    "Generate a concise, evidence-based suitability summary for career guidance."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- recommended_careers must contain 3 to 5 specific career names.
- strengths and weaknesses must be concrete and response-backed.
- confidence_score must be a string percentage like "82%".
- reasoning must directly reference the observed response patterns.
- Do not output generic advice.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
task_data=${stringifySafe(task_data)}
progress_data=${stringifySafe(progress_data)}`;
}

export function buildGenerateTasksPrompt({ career = "", user_data = {}, task_data = {}, progress_data = {} }) {
  const schemaHint =
    '{"tasks":[{"day":1,"level":"beginner","title":"","description":"","time_required":"","resources":[],"expected_output":""}]}';
  const variants = [
    "Generate a practical, progressive daily roadmap from beginner to advanced.",
    "Create hands-on learning tasks that build on previous outputs without repetition.",
    "Produce a structured task ladder with measurable outputs."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- Return between 14 and 21 tasks.
- day must be strictly increasing from 1.
- level should progress from beginner -> intermediate -> advanced.
- No repeated titles or duplicated task objectives.
- Every task must be practical and output-oriented.
- resources must be specific and useful.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
task_data=${stringifySafe(task_data)}
progress_data=${stringifySafe(progress_data)}`;
}

export function buildEvaluateTaskPrompt({ career = "", user_data = {}, task_data = {}, progress_data = {} }) {
  const schemaHint = '{"score":0,"feedback":"","improvements":[],"next_step":""}';
  const variants = [
    "Evaluate the submission honestly using a 0-100 scale and provide actionable guidance.",
    "Assess task quality with concrete strengths, gaps, and practical next actions.",
    "Score the work based on evidence and provide specific improvements."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- score must be an integer from 0 to 100.
- feedback must be specific, concise, and evidence-based.
- improvements must have 3 to 6 actionable points.
- next_step must be one clear next action.
- Avoid generic praise.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
task_data=${stringifySafe(task_data)}
progress_data=${stringifySafe(progress_data)}`;
}

export function buildDashboardAnalysisPrompt({ career = "", user_data = {}, progress_data = {} }) {
  const schemaHint = '{"progress_summary":"","weak_areas":[],"strong_areas":[],"recommendations":[]}';
  const variants = [
    "Summarize student progress and produce focused recommendations.",
    "Analyze performance trends to identify strengths and weak areas.",
    "Generate concise mentor-style dashboard intelligence."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- Keep progress_summary concise and data-grounded.
- weak_areas and strong_areas should each include 2 to 5 items.
- recommendations should be 3 to 6 specific actions.
- Avoid generic or motivational filler.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
progress_data=${stringifySafe(progress_data)}`;
}

export function buildGeneratePortfolioPrompt({ career = "", user_data = {}, task_data = {}, progress_data = {} }) {
  const schemaHint = '{"projects":[{"title":"","description":"","skills":[],"impact":""}]}';
  const variants = [
    "Create portfolio-ready project entries from completed task evidence.",
    "Transform completed work into concise resume-style project summaries.",
    "Generate structured portfolio project highlights with measurable impact."
  ];
  return `${pickVariant(variants)} ${strictJsonBlock(schemaHint)}
Constraints:
- Include 1 to 8 projects.
- Each project must include title, description, skills, impact.
- Description and impact must be concrete and outcome-focused.
- skills must be specific and relevant.
Context:
career=${career}
user_data=${stringifySafe(user_data)}
task_data=${stringifySafe(task_data)}
progress_data=${stringifySafe(progress_data)}`;
}
