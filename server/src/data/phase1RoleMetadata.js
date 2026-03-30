/**
 * Maps Phase 1 UI `roleTag` → library career id + scoring stream + interest vocabulary.
 * Keep in sync with client PHASE1_IMAGE_POOL (CareerPhase1Images.jsx).
 */
export const PHASE1_BY_ROLE_TAG = {
  doctor: { careerId: "doctor", scoringTag: "healthcare", interestTags: ["people", "science", "service"] },
  nurse: { careerId: "nurse", scoringTag: "healthcare", interestTags: ["people", "service", "science"] },
  dentist: { careerId: "dentist", scoringTag: "healthcare", interestTags: ["people", "science", "hands-on"] },
  pharmacist: { careerId: "pharmacist", scoringTag: "healthcare", interestTags: ["science", "analysis", "service"] },
  software_engineer: { careerId: "software_engineer", scoringTag: "engineering", interestTags: ["tech", "analysis"] },
  data_scientist: { careerId: "data_scientist", scoringTag: "engineering", interestTags: ["tech", "analysis", "science"] },
  civil_engineer: { careerId: "civil_engineer", scoringTag: "engineering", interestTags: ["tech", "hands-on", "analysis"] },
  electrical_engineer: { careerId: "electrical_engineer", scoringTag: "engineering", interestTags: ["tech", "hands-on"] },
  ux_designer: { careerId: "ux_designer", scoringTag: "design", interestTags: ["creative", "tech", "people"] },
  graphic_designer: { careerId: "graphic_designer", scoringTag: "design", interestTags: ["creative", "tech"] },
  fashion_designer: { careerId: "fashion_designer", scoringTag: "design", interestTags: ["creative", "business"] },
  architect: { careerId: "architect", scoringTag: "design", interestTags: ["creative", "analysis", "hands-on"] },
  mechanic: { careerId: "mechanical_engineer", scoringTag: "construction", interestTags: ["hands-on", "tech"] },
  carpenter: { careerId: "carpenter", scoringTag: "construction", interestTags: ["hands-on", "creative"] },
  electrician: { careerId: "electrical_engineer", scoringTag: "construction", interestTags: ["hands-on", "tech"] },
  welder: { careerId: "mechanical_engineer", scoringTag: "construction", interestTags: ["hands-on", "tech"] },
  scientist: { careerId: "scientist", scoringTag: "research", interestTags: ["science", "analysis"] },
  biologist: { careerId: "environmental_scientist", scoringTag: "research", interestTags: ["science", "outdoors", "analysis"] },
  chemist: { careerId: "environmental_chemist", scoringTag: "research", interestTags: ["science", "analysis", "experiments"] },
  physicist: { careerId: "scientist", scoringTag: "research", interestTags: ["science", "analysis", "tech"] },
  farmer: { careerId: "agricultural_scientist", scoringTag: "agriculture", interestTags: ["outdoors", "science", "hands-on"] },
  agri_processor: { careerId: "agro_processor", scoringTag: "agriculture", interestTags: ["science", "hands-on", "analysis"] },
  veterinary_assistant: { careerId: "veterinarian", scoringTag: "agriculture", interestTags: ["people", "science", "service"] },
  content_creator: { careerId: "content_creator", scoringTag: "media", interestTags: ["creative", "media", "people"] },
  video_editor: { careerId: "video_editor", scoringTag: "media", interestTags: ["creative", "media", "tech"] },
  digital_marketer: { careerId: "marketing_strategist", scoringTag: "media", interestTags: ["business", "creative", "media"] },
  entrepreneur: { careerId: "entrepreneur", scoringTag: "business", interestTags: ["business", "leadership", "people"] },
  business_analyst: { careerId: "business_analyst", scoringTag: "business", interestTags: ["business", "analysis", "tech"] }
};

export function enrichPhase1Selection(sel) {
  const roleTag = sel?.roleTag ? String(sel.roleTag) : null;
  const meta = roleTag ? PHASE1_BY_ROLE_TAG[roleTag] : null;
  const scoringTag = (sel?.scoringTag || meta?.scoringTag || "general").toLowerCase();
  const careerId = sel?.careerId ? String(sel.careerId) : meta?.careerId || null;
  const interestTags = Array.isArray(sel?.interestTags) && sel.interestTags.length
    ? sel.interestTags.map((t) => String(t).toLowerCase())
    : meta?.interestTags
      ? [...meta.interestTags]
      : [];
  return { roleTag, careerId, scoringTag, interestTags };
}
