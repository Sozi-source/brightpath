import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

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

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);
const bucket = admin.storage.from("project-files");
const notesDir = path.resolve("materials/POLISHED NOTES");
const assetsDir = path.join(notesDir, "_assets/marketplace");

const TARGETS = [
  { slug: "dt1", id: "772de53c-0d15-4958-8176-49d15ac8ad5f", file: "Diet Therapy I.docx" },
  { slug: "dt2", id: "d32418fb-5a16-430b-a4bd-7645befbc55d", file: "Diet Therapy II.docx" },
  { slug: "dt3", id: "582eaeba-28e3-401f-86a7-e2eeb706caba", file: "Diet Therapy III.docx" },
];

for (const t of TARGETS) {
  const docPath = `marketplace/materials/${t.id}/${t.id}.docx`;
  const prevPath = `marketplace/previews/${t.id}/sample.pdf`;
  const covPath = `marketplace/covers/${t.id}/cover.png`;

  const r1 = await bucket.upload(docPath, fs.readFileSync(path.join(notesDir, t.file)), {
    contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    upsert: true,
  });
  if (r1.error) throw new Error(`${t.file} docx upload: ${r1.error.message}`);

  const r2 = await bucket.upload(prevPath, fs.readFileSync(path.join(assetsDir, `${t.slug}_sample.pdf`)), {
    contentType: "application/pdf",
    upsert: true,
  });
  if (r2.error) throw new Error(`${t.file} preview upload: ${r2.error.message}`);

  const r3 = await bucket.upload(covPath, fs.readFileSync(path.join(assetsDir, `${t.slug}_cover.png`)), {
    contentType: "image/png",
    upsert: true,
  });
  if (r3.error) throw new Error(`${t.file} cover upload: ${r3.error.message}`);

  console.log(`REFRESHED LIVE: ${t.file} (docx + sample.pdf + cover.png)`);
}
