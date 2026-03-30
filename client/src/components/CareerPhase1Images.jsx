import imageManifest from "../generated/careerImagesManifest.json";

/** careerId maps to server careerLibrary ids (see server/src/data/phase1RoleMetadata.js). */
export const PHASE1_IMAGE_POOL = [
  { tag: "doctor", label: "Doctor", scoringTag: "healthcare", careerId: "doctor", interestTags: ["people", "science", "service"] },
  { tag: "nurse", label: "Nurse", scoringTag: "healthcare", careerId: "nurse", interestTags: ["people", "service", "science"] },
  { tag: "dentist", label: "Dentist", scoringTag: "healthcare", careerId: "dentist", interestTags: ["people", "science", "hands-on"] },
  { tag: "pharmacist", label: "Pharmacist", scoringTag: "healthcare", careerId: "pharmacist", interestTags: ["science", "analysis", "service"] },
  { tag: "software_engineer", label: "Software Engineer", scoringTag: "engineering", careerId: "software_engineer", interestTags: ["tech", "analysis"] },
  { tag: "data_scientist", label: "Data Scientist", scoringTag: "engineering", careerId: "data_scientist", interestTags: ["tech", "analysis", "science"] },
  { tag: "civil_engineer", label: "Civil Engineer", scoringTag: "engineering", careerId: "civil_engineer", interestTags: ["tech", "hands-on", "analysis"] },
  { tag: "electrical_engineer", label: "Electrical Engineer", scoringTag: "engineering", careerId: "electrical_engineer", interestTags: ["tech", "hands-on"] },
  { tag: "ux_designer", label: "UX Designer", scoringTag: "design", careerId: "ux_designer", interestTags: ["creative", "tech", "people"] },
  { tag: "graphic_designer", label: "Graphic Designer", scoringTag: "design", careerId: "graphic_designer", interestTags: ["creative", "tech"] },
  { tag: "fashion_designer", label: "Fashion Designer", scoringTag: "design", careerId: "fashion_designer", interestTags: ["creative", "business"] },
  { tag: "architect", label: "Architect", scoringTag: "design", careerId: "architect", interestTags: ["creative", "analysis", "hands-on"] },
  { tag: "mechanic", label: "Mechanic", scoringTag: "construction", careerId: "mechanical_engineer", interestTags: ["hands-on", "tech"] },
  { tag: "carpenter", label: "Carpenter", scoringTag: "construction", careerId: "carpenter", interestTags: ["hands-on", "creative"] },
  { tag: "electrician", label: "Electrician", scoringTag: "construction", careerId: "electrical_engineer", interestTags: ["hands-on", "tech"] },
  { tag: "welder", label: "Welder", scoringTag: "construction", careerId: "mechanical_engineer", interestTags: ["hands-on", "tech"] },
  { tag: "scientist", label: "Scientist", scoringTag: "research", careerId: "scientist", interestTags: ["science", "analysis"] },
  { tag: "biologist", label: "Biologist", scoringTag: "research", careerId: "environmental_scientist", interestTags: ["science", "outdoors", "analysis"] },
  { tag: "chemist", label: "Chemist", scoringTag: "research", careerId: "environmental_chemist", interestTags: ["science", "analysis", "experiments"] },
  { tag: "physicist", label: "Physicist", scoringTag: "research", careerId: "scientist", interestTags: ["science", "analysis", "tech"] },
  { tag: "farmer", label: "Farmer", scoringTag: "agriculture", careerId: "agricultural_scientist", interestTags: ["outdoors", "science", "hands-on"] },
  { tag: "agri_processor", label: "Agri Processor", scoringTag: "agriculture", careerId: "agro_processor", interestTags: ["science", "hands-on", "analysis"] },
  { tag: "veterinary_assistant", label: "Veterinary Assistant", scoringTag: "agriculture", careerId: "veterinarian", interestTags: ["people", "science", "service"] },
  { tag: "content_creator", label: "Content Creator", scoringTag: "media", careerId: "content_creator", interestTags: ["creative", "media", "people"] },
  { tag: "video_editor", label: "Video Editor", scoringTag: "media", careerId: "video_editor", interestTags: ["creative", "media", "tech"] },
  { tag: "digital_marketer", label: "Digital Marketer", scoringTag: "media", careerId: "marketing_strategist", interestTags: ["business", "creative", "media"] },
  { tag: "entrepreneur", label: "Entrepreneur", scoringTag: "business", careerId: "entrepreneur", interestTags: ["business", "leadership", "people"] },
  { tag: "business_analyst", label: "Business Analyst", scoringTag: "business", careerId: "business_analyst", interestTags: ["business", "analysis", "tech"] }
];

const FALLBACK_BY_SCORING_TAG = {
  healthcare: "healthcare.svg",
  engineering: "engineering.svg",
  design: "design.svg",
  agriculture: "agriculture.svg",
  construction: "construction.svg",
  research: "research.svg",
  business: "business.svg",
  media: "media.svg",
  general: "general.svg"
};

function imagePathForRole(item) {
  const mapped = imageManifest?.[item?.tag];
  if (mapped) return `/career-images/${mapped}`;
  const fallback = FALLBACK_BY_SCORING_TAG[item?.scoringTag] || "general.svg";
  return `/career-images/${fallback}`;
}

export default function CareerPhase1Images({ options = [], selectedTag = null, onSelect }) {
  return (
    <div className="phase1TilesRow">
      <div className="careerGrid phase1Grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
        {options.map((item, idx) => {
          const active = selectedTag === item.tag;
          const src = imagePathForRole(item);
          const safeFallback =
            `/career-images/${FALLBACK_BY_SCORING_TAG[item?.scoringTag] || FALLBACK_BY_SCORING_TAG.general}`;
          const finalFallback = `/career-images/${FALLBACK_BY_SCORING_TAG.general}`;
          return (
            <button
              key={`${item.tag}_${idx}`}
              type="button"
              className={`careerTile ${active ? "active" : ""} phase1TileBtn`}
              onClick={() => onSelect?.(item.tag)}
              aria-pressed={active}
              style={{ position: "relative" }}
            >
              <img
                src={src}
                alt=""
                className="phase1TileImg"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img) return;
                  const failedSrc = img.src;
                  console.warn("[career-images] missing/failed image", { tag: item?.tag, scoringTag: item?.scoringTag, src: failedSrc });
                  if (img.dataset.fallbackApplied === "1") {
                    img.src = finalFallback;
                    return;
                  }
                  img.dataset.fallbackApplied = "1";
                  img.src = safeFallback;
                }}
              />
              {/* No visible labels, but keep accessible name for screen readers. */}
              <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0, 0, 0, 0)" }}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

