import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const SOURCE_DIR =
  process.env.CAREER_IMAGES_DIR || path.resolve(REPO_ROOT, "..", "Career images");
const TARGET_DIR = path.join(REPO_ROOT, "client", "public", "career-images");
const MANIFEST_PATH = path.join(REPO_ROOT, "client", "src", "generated", "careerImagesManifest.json");

const ROLE_KEYWORDS = {
  doctor: ["doctor"],
  nurse: ["nurse", "physiotherapist"],
  dentist: ["dentist"],
  pharmacist: ["pharmacist"],
  software_engineer: [
    "software engineer",
    "software developer",
    "programmer",
    "developer",
    "game developer",
    "cybersecurity",
    "ai",
    "ml engineer",
    "machine learning"
  ],
  data_scientist: ["data scientist"],
  civil_engineer: ["civil engineer"],
  electrical_engineer: ["electrical engineer", "electric engineer", "mechanical engineer"],
  ux_designer: ["ux designer", "ui designer", "uiux"],
  graphic_designer: ["graphic designer", "animator"],
  fashion_designer: ["fashion designer"],
  architect: ["architect"],
  mechanic: ["mechanic"],
  carpenter: ["carpenter", "plumber"],
  electrician: ["electrician"],
  welder: ["welder"],
  scientist: ["scientist", "lab researcher", "psychologist", "environmental scientist"],
  biologist: ["biologist"],
  chemist: ["chemist"],
  physicist: ["physicist"],
  farmer: ["farmer"],
  agri_processor: ["agri", "agro", "food processing"],
  veterinary_assistant: ["veterinary", "veterinarian", "vet"],
  content_creator: ["content creator", "youtuber", "influencer", "youtube", "instagram", "teacher"],
  video_editor: ["video editor"],
  digital_marketer: ["digital marketer", "marketing", "marketing manager"],
  entrepreneur: ["entrepreneur", "business owner", "investment banker", "banker"],
  business_analyst: ["business analyst"]
};

/** Same order as PHASE1_IMAGE_POOL in CareerPhase1Images.jsx */
const PHASE1_ROLE_ORDER = [
  "doctor",
  "nurse",
  "dentist",
  "pharmacist",
  "software_engineer",
  "data_scientist",
  "civil_engineer",
  "electrical_engineer",
  "ux_designer",
  "graphic_designer",
  "fashion_designer",
  "architect",
  "mechanic",
  "carpenter",
  "electrician",
  "welder",
  "scientist",
  "biologist",
  "chemist",
  "physicist",
  "farmer",
  "agri_processor",
  "veterinary_assistant",
  "content_creator",
  "video_editor",
  "digital_marketer",
  "entrepreneur",
  "business_analyst"
];

/** Lowercase source filename -> role; applied before keyword matching */
const FILENAME_TO_ROLE = {
  "cybersecurity anaylst.jpg": "data_scientist",
  "game developer.jpg": "welder",
  "psychologist.jpg": "biologist",
  "animator.jpg": "architect",
  "environmental scientist.jpg": "chemist",
  "scientist (lab researcher).jpg": "scientist",
  "physiotherapist.jpg": "physicist"
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function normalizeName(n) {
  return String(n || "").toLowerCase();
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Phrase keywords: substring match. Single-word keywords: word-boundary match so
 * "mechanic" does not match inside "mechanical".
 */
function keywordMatchesFilename(loweredFilename, kw) {
  const k = normalizeName(kw);
  if (!k) return false;
  if (k.includes(" ")) return loweredFilename.includes(k);
  const re = new RegExp(`\\b${escapeRegex(k)}\\b`, "i");
  return re.test(loweredFilename);
}

function isImageFile(name) {
  return /\.(png|jpg|jpeg|webp|gif)$/i.test(name);
}

function safeCopy(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function buildManifest() {
  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`Source folder not found: ${SOURCE_DIR}`);
  }
  ensureDir(TARGET_DIR);
  ensureDir(path.dirname(MANIFEST_PATH));

  const files = fs.readdirSync(SOURCE_DIR).filter((f) => isImageFile(f));
  const manifest = {};
  const usedFiles = new Set();
  const roleEntries = Object.entries(ROLE_KEYWORDS);

  function assignFileToRole(file, role) {
    if (manifest[role]) return false;
    const ext = path.extname(file);
    const safeName = `${role}${ext.toLowerCase()}`;
    safeCopy(path.join(SOURCE_DIR, file), path.join(TARGET_DIR, safeName));
    manifest[role] = safeName;
    usedFiles.add(file);
    return true;
  }

  for (const file of files) {
    const key = normalizeName(file);
    const exact = FILENAME_TO_ROLE[key] || null;
    if (exact && PHASE1_ROLE_ORDER.includes(exact)) {
      assignFileToRole(file, exact);
    }
  }

  for (const file of files) {
    if (usedFiles.has(file)) continue;
    const lowered = normalizeName(file);
    for (const [role, keywords] of roleEntries) {
      if (manifest[role]) continue;
      if (keywords.some((kw) => keywordMatchesFilename(lowered, kw))) {
        assignFileToRole(file, role);
        break;
      }
    }
  }

  /** When no source photo matches a role, copy a related image (same file may be reused). */
  const ROLE_FALLBACK_SOURCE_LOWER = {
    dentist: "doctor.jpg",
    farmer: "environmental scientist.jpg",
    agri_processor: "civil engineer.jpg",
    veterinary_assistant: "nurse.jpg"
  };

  function findFileByLowerName(lower) {
    return files.find((f) => normalizeName(f) === lower) || null;
  }

  function copySourceToRole(role, sourceLowerName) {
    if (manifest[role]) return;
    const srcFile = findFileByLowerName(sourceLowerName);
    if (!srcFile) return;
    const ext = path.extname(srcFile);
    const safeName = `${role}${ext.toLowerCase()}`;
    safeCopy(path.join(SOURCE_DIR, srcFile), path.join(TARGET_DIR, safeName));
    manifest[role] = safeName;
  }

  for (const role of PHASE1_ROLE_ORDER) {
    const fallback = ROLE_FALLBACK_SOURCE_LOWER[role];
    if (fallback) copySourceToRole(role, fallback);
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");
  // eslint-disable-next-line no-console
  console.log(`[sync-career-images] source=${SOURCE_DIR}`);
  // eslint-disable-next-line no-console
  console.log(`[sync-career-images] mapped ${Object.keys(manifest).length} roles`);
}

buildManifest();
