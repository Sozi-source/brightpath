import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const VALID_MATERIAL_TYPES = new Set([
  "lecture_notes",
  "past_paper",
  "study_guide",
  "reference_book",
  "business_plan",
  "technical_project",
  "research_project",
  "other",
]);
const VALID_STATUSES = new Set(["published", "draft", "pending_review"]);
const ALLOWED_DOC_EXTS = new Set(["pdf", "docx", "pptx"]);
const ALLOWED_COVER_EXTS = new Set(["jpg", "jpeg", "png", "webp"]);
const MAX_MATERIAL_BYTES = 50 * 1024 * 1024;
const MAX_PREVIEW_BYTES = 15 * 1024 * 1024;
const MAX_COVER_BYTES = 5 * 1024 * 1024;

const MIME_BY_EXT = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const LOWERCASE_WORDS = new Set([
  "a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with",
]);
const ACRONYMS = new Set(["HIV", "AIDS", "WHO", "KDHS", "IYCF", "KNEC", "TVET", "KES", "WASH", "UNICEF", "MOH", "KNBS", "BMI"]);

function loadEnvFileIfNeeded() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  for (const envName of [".env.local", ".env.production"]) {
    const full = path.resolve(envName);
    if (!fs.existsSync(full)) continue;
    const lines = fs.readFileSync(full, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx <= 0) continue;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  }
}

function parseArgs(argv) {
  const opts = {
    dir: "materials",
    manifest: null,
    type: "lecture_notes",
    category: "Nutrition & Dietetics",
    price: 0,
    status: "published",
    trainerEmail: null,
    dryRun: true,
    commit: false,
    generateManifest: false,
    includeExisting: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => argv[++i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--commit") {
      opts.commit = true;
      opts.dryRun = false;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
      opts.commit = false;
    } else if (arg === "--generate-manifest") opts.generateManifest = true;
    else if (arg === "--include-existing") opts.includeExisting = true;
    else if (arg === "--dir") opts.dir = next() || opts.dir;
    else if (arg === "--manifest") opts.manifest = next() || null;
    else if (arg === "--type") opts.type = next() || opts.type;
    else if (arg === "--category") opts.category = next() || opts.category;
    else if (arg === "--price") opts.price = Number(next() ?? 0);
    else if (arg === "--status") opts.status = next() || opts.status;
    else if (arg === "--trainer-email") opts.trainerEmail = next() || null;
    else {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`BrightPath Bulk Materials Uploader

Usage:
  node scripts/upload-materials.mjs [options]

Options:
  --dir <path>             Materials folder (default: ./materials)
  --manifest <path>        Manifest JSON path (default: <dir>/manifest.json)
  --generate-manifest      Scan <dir> and write/update starter manifest.json
  --dry-run                Validate and preview without uploading (default)
  --commit                 Upload files to project-files and insert projects rows
  --type <material_type>   Default type (default: lecture_notes)
                           Options: ${Array.from(VALID_MATERIAL_TYPES).join(", ")}
  --category <name>        Default category (default: Nutrition & Dietetics)
  --price <kes>            Default price in KES (default: 0)
  --status <status>        published | draft | pending_review (default: published)
  --trainer-email <email>  Admin/owner email (defaults to first admin profile)
  --include-existing       Do not skip entries matching existing title + type
  -h, --help               Show this help

Examples:
  npm run materials:manifest
  npm run materials:check
  npm run materials:upload`);
}

function getExt(filePath) {
  const parts = filePath.trim().toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() || "" : "";
}

function cleanTitleFromFilename(fileName) {
  const stem = path
    .basename(fileName, path.extname(fileName))
    .replace(/[_]+/g, " ")
    .replace(/\s*-\s*/g, " — ")
    .replace(/\s{2,}/g, " ")
    .trim();
  const words = stem.split(/\s+/).filter(Boolean);
  return words
    .map((word, idx) => {
      const bare = word.replace(/[^A-Za-z]/g, "").toUpperCase();
      if (ACRONYMS.has(bare)) return word.toUpperCase();
      if (idx > 0 && idx < words.length - 1 && LOWERCASE_WORDS.has(word.toLowerCase())) {
        return word.toLowerCase();
      }
      if (/^[A-Z0-9]+$/.test(word) && word.length > 3) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ")
    .slice(0, 200);
}

function normalizeKey(title, materialType) {
  return `${materialType}::${String(title || "").trim().toLowerCase().replace(/\s+/g, " ")}`;
}

function walkMaterialFiles(rootDir, baseDir = rootDir) {
  const found = [];
  if (!fs.existsSync(rootDir)) return found;
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "previews" || entry.name === "covers") continue;
      found.push(...walkMaterialFiles(full, baseDir));
    } else if (entry.isFile()) {
      const ext = getExt(entry.name);
      if (ALLOWED_DOC_EXTS.has(ext)) {
        found.push(path.relative(baseDir, full).replace(/\\/g, "/"));
      }
    }
  }
  return found.sort((a, b) => a.localeCompare(b));
}

function validateEntry(raw, dirPath, defaults) {
  const errors = [];
  const file = String(raw.file || "").trim();
  const fullPath = file ? path.resolve(dirPath, file) : "";
  const fileExt = getExt(file);

  if (!file) errors.push("missing file");
  else if (!ALLOWED_DOC_EXTS.has(fileExt)) errors.push(`unsupported format .${fileExt}`);
  else if (!fs.existsSync(fullPath)) errors.push(`file not found: ${file}`);

  const sizeBytes = file && fs.existsSync(fullPath) ? fs.statSync(fullPath).size : 0;
  if (fs.existsSync(fullPath) && (sizeBytes <= 0 || sizeBytes > MAX_MATERIAL_BYTES)) {
    errors.push(`invalid size (${(sizeBytes / 1048576).toFixed(1)} MB; limit 50 MB)`);
  }

  const materialType = String(raw.materialType || defaults.type).trim();
  if (!VALID_MATERIAL_TYPES.has(materialType)) errors.push(`invalid materialType: ${materialType}`);

  const status = String(raw.status || defaults.status).trim();
  if (!VALID_STATUSES.has(status)) errors.push(`invalid status: ${status}`);

  const title = String(raw.title || cleanTitleFromFilename(file)).trim().replace(/\s+/g, " ");
  if (title.length < 3 || title.length > 200) errors.push("title must be 3-200 chars");

  const category = String(raw.category || defaults.category).trim().slice(0, 100) || "General";
  const description = raw.description ? String(raw.description).trim().slice(0, 5000) : null;

  const priceKes = raw.priceKes != null ? Number(raw.priceKes) : defaults.price;
  if (!Number.isFinite(priceKes) || priceKes < 0 || priceKes > 1_000_000) {
    errors.push(`invalid priceKes: ${raw.priceKes}`);
  }

  let originalPriceKes = null;
  if (raw.originalPriceKes != null && raw.originalPriceKes !== "") {
    const parsed = Number(raw.originalPriceKes);
    if (Number.isFinite(parsed) && parsed > priceKes && parsed <= 1_000_000) {
      originalPriceKes = Math.round(parsed);
    }
  }

  let previewFullPath = null;
  if (raw.previewFile) {
    previewFullPath = path.resolve(dirPath, String(raw.previewFile));
    if (getExt(previewFullPath) !== "pdf") errors.push("previewFile must be a .pdf");
    else if (!fs.existsSync(previewFullPath)) errors.push(`preview not found: ${raw.previewFile}`);
    else {
      const pSize = fs.statSync(previewFullPath).size;
      if (pSize <= 0 || pSize > MAX_PREVIEW_BYTES) errors.push("preview exceeds 15 MB limit");
    }
  }

  let coverFullPath = null;
  let coverExt = null;
  if (raw.coverFile) {
    coverFullPath = path.resolve(dirPath, String(raw.coverFile));
    coverExt = getExt(coverFullPath);
    if (!ALLOWED_COVER_EXTS.has(coverExt)) errors.push("coverFile must be jpg/png/webp");
    else if (!fs.existsSync(coverFullPath)) errors.push(`cover not found: ${raw.coverFile}`);
    else {
      const cSize = fs.statSync(coverFullPath).size;
      if (cSize <= 0 || cSize > MAX_COVER_BYTES) errors.push("cover exceeds 5 MB limit");
    }
  }

  return {
    file,
    fullPath,
    fileExt,
    sizeBytes,
    title,
    description,
    category,
    materialType,
    priceKes: Math.round(priceKes),
    originalPriceKes,
    status,
    previewFullPath,
    coverFullPath,
    coverExt,
    errors,
  };
}

async function resolveOwnerId(admin, trainerEmail) {
  if (trainerEmail) {
    const { data: usersData, error } = await admin.auth.admin.listUsers();
    if (error) throw new Error(`Could not list users: ${error.message}`);
    const match = usersData.users.find((u) => u.email?.toLowerCase() === trainerEmail.toLowerCase());
    if (!match) throw new Error(`No user found for --trainer-email ${trainerEmail}`);
    return match.id;
  }
  const { data: adminProfile, error } = await admin
    .from("profiles")
    .select("id, full_name")
    .eq("role", "admin")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error || !adminProfile?.id) {
    throw new Error("Could not find an admin profile for trainer_id. Pass --trainer-email.");
  }
  return adminProfile.id;
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  printHelp();
  process.exit(0);
}

const dirPath = path.resolve(opts.dir);
if (!fs.existsSync(dirPath)) {
  fs.mkdirSync(dirPath, { recursive: true });
  console.log(`Created materials folder: ${dirPath}`);
  console.log("Place polished PDF/DOCX/PPTX files inside (optional: previews/ and covers/) and re-run.");
  process.exit(0);
}

const manifestPath = opts.manifest ? path.resolve(opts.manifest) : path.join(dirPath, "manifest.json");

if (opts.generateManifest) {
  const discovered = walkMaterialFiles(dirPath);
  let existingItems = [];
  if (fs.existsSync(manifestPath)) {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    if (Array.isArray(parsed)) existingItems = parsed;
  }
  const existingByFile = new Map(existingItems.map((item) => [String(item.file || "").replace(/\\/g, "/"), item]));
  const merged = discovered.map((relFile) => {
    const existing = existingByFile.get(relFile);
    if (existing) return existing;
    return {
      file: relFile,
      title: cleanTitleFromFilename(relFile),
      category: opts.category,
      materialType: opts.type,
      priceKes: opts.price,
      status: opts.status,
      description: "",
      previewFile: "",
      coverFile: "",
    };
  });
  fs.writeFileSync(manifestPath, `${JSON.stringify(merged, null, 2)}\n`, "utf8");
  console.log(`Wrote ${merged.length} item(s) to ${manifestPath}`);
  console.log("Edit titles, descriptions, categories, or prices, then run: npm run materials:check");
  process.exit(0);
}

let rawEntries = [];
if (fs.existsSync(manifestPath)) {
  const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (!Array.isArray(parsed)) {
    console.error(`Manifest must be a JSON array: ${manifestPath}`);
    process.exit(1);
  }
  rawEntries = parsed;
  console.log(`Loaded ${rawEntries.length} item(s) from ${manifestPath}`);
} else {
  const discovered = walkMaterialFiles(dirPath);
  rawEntries = discovered.map((file) => ({ file }));
  console.log(`No manifest found; auto-discovered ${rawEntries.length} file(s) in ${dirPath}`);
}

if (rawEntries.length === 0) {
  console.log("No PDF/DOCX/PPTX files found to process.");
  process.exit(0);
}

const validated = rawEntries.map((raw) => validateEntry(raw, dirPath, opts));
const invalid = validated.filter((item) => item.errors.length > 0);

console.log(`\nMode: ${opts.commit ? "COMMIT (LIVE UPLOAD)" : "DRY RUN (NO CHANGES)"}`);
console.log("-".repeat(78));
for (const [idx, item] of validated.entries()) {
  const sizeMb = `${(item.sizeBytes / 1048576).toFixed(1)} MB`;
  const priceLabel = item.priceKes > 0 ? `KES ${item.priceKes}` : "Free";
  const extras = [item.previewFullPath ? "preview" : null, item.coverFullPath ? "cover" : null]
    .filter(Boolean)
    .join(", ");
  const flag = item.errors.length > 0 ? "INVALID" : "READY";
  console.log(
    `${String(idx + 1).padStart(2, " ")}. [${flag}] ${item.title} (${item.materialType} · ${item.category} · ${priceLabel} · ${sizeMb}${extras ? ` · ${extras}` : ""})`
  );
  if (item.errors.length > 0) {
    console.log(`    Errors: ${item.errors.join("; ")}`);
  }
}
console.log("-".repeat(78));

if (invalid.length > 0) {
  console.error(`\n${invalid.length} item(s) failed validation. Fix them before uploading.`);
  process.exit(1);
}

loadEnvFileIfNeeded();
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  if (opts.dryRun) {
    console.log(`\nDry run complete: ${validated.length} valid item(s). (Set Supabase env vars to check duplicates.)`);
    process.exit(0);
  }
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
const { data: existingRows, error: existingErr } = await admin
  .from("projects")
  .select("id, title, material_type");
if (existingErr) {
  console.error(`Could not check existing projects: ${existingErr.message}`);
  process.exit(1);
}

const main = async () => {
  const existingKeys = new Set((existingRows || []).map((row) => normalizeKey(row.title, row.material_type)));
  const toUpload = validated.filter((item) => {
    const dup = existingKeys.has(normalizeKey(item.title, item.materialType));
    if (dup && !opts.includeExisting) {
      console.log(`Skip (already exists): ${item.title}`);
      return false;
    }
    return true;
  });

  if (opts.dryRun) {
    console.log(`\nDry run complete: ${toUpload.length} to upload, ${validated.length - toUpload.length} skipped as existing.`);
    console.log("Run `npm run materials:upload` (or pass --commit) to upload.");
    return;
  }

  if (toUpload.length === 0) {
    console.log("\nNothing new to upload.");
    return;
  }

  const ownerId = await resolveOwnerId(admin, opts.trainerEmail);
  const bucket = admin.storage.from("project-files");
  const report = [];
  let succeeded = 0;
  let failed = 0;

  for (const [idx, item] of toUpload.entries()) {
    const materialId = crypto.randomUUID();
    const filePath = `marketplace/materials/${materialId}/${materialId}.${item.fileExt}`;
    const previewPath = item.previewFullPath ? `marketplace/previews/${materialId}/sample.pdf` : null;
    const coverPath = item.coverFullPath ? `marketplace/covers/${materialId}/cover.${item.coverExt}` : null;
    const uploadedPaths = [];

    process.stdout.write(`[${idx + 1}/${toUpload.length}] Uploading "${item.title}"... `);

    try {
      const fileBuf = fs.readFileSync(item.fullPath);
      const { error: fileErr } = await bucket.upload(filePath, fileBuf, {
        contentType: MIME_BY_EXT[item.fileExt] || "application/octet-stream",
        upsert: false,
      });
      if (fileErr) throw new Error(`Document upload failed: ${fileErr.message}`);
      uploadedPaths.push(filePath);

      if (item.previewFullPath && previewPath) {
        const prevBuf = fs.readFileSync(item.previewFullPath);
        const { error: prevErr } = await bucket.upload(previewPath, prevBuf, {
          contentType: "application/pdf",
          upsert: false,
        });
        if (prevErr) throw new Error(`Preview upload failed: ${prevErr.message}`);
        uploadedPaths.push(previewPath);
      }

      if (item.coverFullPath && coverPath) {
        const covBuf = fs.readFileSync(item.coverFullPath);
        const { error: covErr } = await bucket.upload(coverPath, covBuf, {
          contentType: MIME_BY_EXT[item.coverExt] || "image/jpeg",
          upsert: false,
        });
        if (covErr) throw new Error(`Cover upload failed: ${covErr.message}`);
        uploadedPaths.push(coverPath);
      }

      const { error: insertErr } = await admin.from("projects").insert({
        id: materialId,
        trainer_id: ownerId,
        title: item.title,
        description: item.description,
        category: item.category,
        material_type: item.materialType,
        price_kes: item.priceKes,
        original_price_kes: item.originalPriceKes,
        file_path: filePath,
        preview_path: previewPath,
        cover_path: coverPath,
        status: item.status,
      });
      if (insertErr) throw new Error(`DB insert failed: ${insertErr.message}`);

      succeeded += 1;
      report.push({ file: item.file, projectId: materialId, title: item.title, status: "uploaded" });
      console.log(`OK (${materialId})`);
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await bucket.remove(uploadedPaths).catch(() => {});
      }
      failed += 1;
      const message = err instanceof Error ? err.message : String(err);
      report.push({ file: item.file, title: item.title, status: "failed", error: message });
      console.log(`FAILED: ${message}`);
    }
  }

  const reportPath = path.join(dirPath, ".upload-report.json");
  fs.writeFileSync(reportPath, `${JSON.stringify({ ranAt: new Date().toISOString(), succeeded, failed, report }, null, 2)}\n`, "utf8");
  console.log(`\nDone: ${succeeded} uploaded, ${failed} failed. Report saved to ${reportPath}`);
  if (failed > 0) process.exitCode = 1;
};

await main();
