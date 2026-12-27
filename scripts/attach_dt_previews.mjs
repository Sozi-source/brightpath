import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  for (const envName of [".env.local", ".env.production"]) {
    const full = path.resolve(envName);
    if (!fs.existsSync(full)) continue;
    for (const line of fs.readFileSync(full, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const i = t.indexOf("=");
      if (i <= 0) continue;
      const k = t.slice(0, i).trim();
      const v = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

loadEnv();
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);
const bucket = admin.storage.from("project-files");
const assetsDir = path.resolve("materials/POLISHED NOTES/_assets/marketplace");

const TARGETS = [
  { slug: "dt1", id: "772de53c-0d15-4958-8176-49d15ac8ad5f", title: "Diet Therapy I" },
  { slug: "dt2", id: "d32418fb-5a16-430b-a4bd-7645befbc55d", title: "Diet Therapy II" },
  { slug: "dt3", id: "582eaeba-28e3-401f-86a7-e2eeb706caba", title: "Diet Therapy III" },
];

for (const t of TARGETS) {
  const pdfLocal = path.join(assetsDir, `${t.slug}_sample.pdf`);
  const covLocal = path.join(assetsDir, `${t.slug}_cover.png`);
  if (!fs.existsSync(pdfLocal)) throw new Error(`Missing ${pdfLocal}`);
  if (!fs.existsSync(covLocal)) throw new Error(`Missing ${covLocal}`);

  const previewPath = `marketplace/previews/${t.id}/sample.pdf`;
  const coverPath = `marketplace/covers/${t.id}/cover.png`;

  const { error: pdfErr } = await bucket.upload(previewPath, fs.readFileSync(pdfLocal), {
    contentType: "application/pdf",
    upsert: true,
  });
  if (pdfErr) throw new Error(`${t.title} preview upload failed: ${pdfErr.message}`);

  const { error: covErr } = await bucket.upload(coverPath, fs.readFileSync(covLocal), {
    contentType: "image/png",
    upsert: true,
  });
  if (covErr) throw new Error(`${t.title} cover upload failed: ${covErr.message}`);

  const { error: updErr } = await admin
    .from("projects")
    .update({ preview_path: previewPath, cover_path: coverPath })
    .eq("id", t.id);
  if (updErr) throw new Error(`${t.title} DB update failed: ${updErr.message}`);

  console.log(`ATTACHED: ${t.title} | preview=${previewPath} | cover=${coverPath}`);
}
