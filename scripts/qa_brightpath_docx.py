"""Reusable Automated QA Gate for BrightPath Institutional DOCX Handbooks.

Usage:
    python scripts/qa_brightpath_docx.py "materials/POLISHED NOTES/Diet Therapy I — Master Edition v12.docx"

Exits with code 0 when all mandatory gates pass, code 1 when any gate fails.
"""

from __future__ import annotations

import re
import sys
import zipfile
from pathlib import Path

from docx import Document

BANNED_LEAKS = {
    "BY OSONGA": r"BY\s+OSONGA",
    "Page X of 330": r"Page\s+\d+\s+of\s+330",
    "Misplaced Remember: MEDICAL INFO": r"Remember:\s*MEDICAL INFORMATION",
    "MORDIFICATION typo": r"MORDIFICATION",
    "MANAGENT typo": r"MANAGENT",
    "IFANCY typo": r"IFANCY",
    "DISORDRS typo": r"DISORDRS",
    "Hiatel typo": r"Hiatel",
    "dysphasia typo": r"dysphasia",
    "Damping syndrome typo": r"\bdamping syndrome\b",
    "Hepatibiliary typo": r"Hepatibiliary",
    "oduor typo": r"\boduor\b",
    "Inline syllabus code": r"16\.1\.\d+[TP]\d*",
    "BACKBONE SOURCE leak": r"BACKBONE SOURCE",
    "SYLLABUS MAP leak": r"SYLLABUS MAP",
    "Piracy watermark": r"(StuDocu|PDFDrive|z-lib)",
    "Stale Table NN ref": r"\bTable\s+(24|32|37|38|40|45|46|47|63)\b",
    "Stale TableN: spacing": r"\bTable\d+:",
    "Stacked Exchange 15 15 15": r"15\s+15\s+15",
    "Stacked Exchange 30 64": r"\b30\s+64\b",
    "Orphan Plate Formats": r"Plate Formats Usually Seen",
    "Orphan Sample Basic Meal": r"Sample Basic Meal",
    "Old KNEC EXAM PRACTICE label": r"KNEC EXAM PRACTICE",
    "Old TOC label": r"TABLE OF CONTENTS",
    "Web-paste junk": r"(Top of Form|Bottom of Form|Click here|Back to top)",
    "Unit typo mosm/L": r"mosm/[Ll]",
}

HEADING_KW = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|dietary management|"
    r"nutritional implications|nutrition implications|precautions|monitoring|"
    r"prevention|treatment|diagnosis|classification|mechanism|clinical features|"
    r"pathophysiology|procedure|criteria|assessment|intervention|evaluation|"
    r"foods to avoid|foods allowed|foods to include|general guidelines|key points)\b",
    re.I,
)


def run_qa(path: Path) -> int:
    if not path.exists():
        print(f"[FAIL] File not found: {path}")
        return 1

    failures: list[str] = []
    warnings: list[str] = []

    print(f"=== BRIGHTPATH QA GATE: {path.name} ===")

    # 1. ZIP integrity & size cap (BrightPath max 50 MB)
    size_mb = path.stat().st_size / (1024 * 1024)
    with zipfile.ZipFile(path, "r") as z:
        bad_zip = z.testzip()
        media = [n for n in z.namelist() if n.startswith("word/media/")]
    if bad_zip is not None:
        failures.append(f"Corrupt OOXML zip entry: {bad_zip}")
    if size_mb >= 50:
        failures.append(f"File exceeds 50 MB BrightPath upload limit ({size_mb:.1f} MB)")
    print(f"  [OK] Archive valid | {size_mb:.2f} MB | {len(media)} embedded images")

    doc = Document(str(path))
    ps = [p for p in doc.paragraphs if p.text.strip()]

    # Locate Authoritative References boundary (citations allowed only inside References)
    ref_idx = len(doc.paragraphs)
    for i, p in enumerate(doc.paragraphs):
        if "AUTHORITATIVE REFERENCES" in p.text.upper():
            ref_idx = i
            break

    body_paras = "\n".join(p.text for p in doc.paragraphs[:ref_idx])
    table_text = "\n".join(c.text for t in doc.tables for r in t.rows for c in r.cells)
    body_all = body_paras + "\n" + table_text
    full_all = "\n".join(p.text for p in doc.paragraphs) + "\n" + table_text

    # 2. Symmetric A4 margins check (20mm L/R -> 170mm rail)
    s0 = doc.sections[0]
    lm = round(s0.left_margin / 36000, 1)
    rm = round(s0.right_margin / 36000, 1)
    if lm != rm or round(210 - lm - rm, 1) != 170.0:
        failures.append(f"Asymmetric margins: L={lm}mm R={rm}mm (expected 20.0mm / 20.0mm -> 170.0mm rail)")
    else:
        print(f"  [OK] Symmetric A4 grid: L={lm}mm R={rm}mm (170.0mm rail)")

    # 3. Leak & typo scan
    leak_hits = 0
    for label, pat in BANNED_LEAKS.items():
        flags = 0 if "mosm/" in label else re.I
        m = re.findall(pat, full_all, flags)
        if m:
            leak_hits += len(m)
            failures.append(f"Leak '{label}' ({len(m)}x): {m[:2]}")
    if leak_hits == 0:
        print("  [OK] Zero source leaks, stale refs, or banned typos")

    # 4. Inline citations & parenthetical page refs outside References
    cites = re.findall(r"\[[^\]]*(?:Krause|Nelms|KFCT|MoH|PNP|LN\s+Pediatrics|Lecturer\s+Review|PDF\s+p\.|App\.\s*\d+)[^\]]*\]", body_all, re.I)
    parens = re.findall(r"\([^)]*(?:Printed p\.|PDF p\.|p\.\s*\d+|pp\.\s*\d+)[^)]*\)", body_all, re.I)
    if cites:
        failures.append(f"Inline bracketed citations in body ({len(cites)}x): {cites[:3]}")
    if parens:
        failures.append(f"Parenthetical page refs in body ({len(parens)}x): {parens[:3]}")
    if not cites and not parens:
        print("  [OK] Zero inline citations or body page refs")

    # 5. Duplicate X (X) expansions
    dups = re.findall(r"\b([A-Za-z][A-Za-z\s’'-]{4,45}?)\s*\(\s*\1\s*\)", full_all, re.I)
    if dups:
        failures.append(f"Duplicate 'X (X)' expansions ({len(dups)}x): {dups[:3]}")
    else:
        print("  [OK] Zero duplicate 'X (X)' expansions")

    # 6. Banned shorthand leftovers outside References
    shorthand_pats = [
        r"\bVit\b\.?", r"\bMNT\b", r"\bIEM\b", r"\bCMPA\b", r"\bCHO\b",
        r"\bPRO\b", r"\bBBB\b", r"\bRx\b", r"\bEFAD\b", r"\bARF\b",
        r"(?<!\w)K\+(?!\w)", r"(?<!\w)Mg2\+(?!\w)", r"(?<!\w)Na\+(?!\w)", r"(?<!\w)Ca2\+(?!\w)", r"(?<!\w)PO4(?!\w)",
        r"↑", r"↓", r"↔",
    ]
    sh_hits = {}
    for pat in shorthand_pats:
        m = re.findall(pat, body_all)
        if m:
            sh_hits[pat] = len(m)
    if sh_hits:
        warnings.append(f"Remaining shorthand tokens: {sh_hits}")
    else:
        print("  [OK] Zero shorthand/symbol leftovers in student body")

    # 7. Topic bulleted table cells end with full stops
    tbl_bul = 0
    tbl_no_stop = 0
    for t in doc.tables:
        if len(t.rows) <= 1 or len(t.columns) < 2:
            continue
        for r in t.rows[1:]:
            for c in r.cells:
                for p in c.paragraphs:
                    txt = p.text.strip()
                    if txt.startswith(("▪ ", "• ", "✓ ", "◆ ", "– ")):
                        tbl_bul += 1
                        if not txt.endswith((".", "!", "?", ":")):
                            tbl_no_stop += 1
    if tbl_no_stop:
        failures.append(f"{tbl_no_stop} table bullet items missing full stop")
    else:
        print(f"  [OK] Table bullets punctuated ({tbl_bul} items, 0 missing full stops)")

    # 8. Indentation symmetry across all approved bullet glyphs
    bul_indents = set()
    num_indents = set()
    bul_prefixes = ("▪  ", "•  ", "✓  ", "◆  ", "–  ")
    for p in ps:
        txt = p.text.strip()
        if txt.startswith(bul_prefixes):
            bul_indents.add((round((p.paragraph_format.left_indent or 0) / 36000, 1), round((p.paragraph_format.first_line_indent or 0) / 36000, 1)))
        elif re.match(r"^\d+\.\s{2,}", txt) and not txt.isupper():
            num_indents.add((round((p.paragraph_format.left_indent or 0) / 36000, 1), round((p.paragraph_format.first_line_indent or 0) / 36000, 1)))
    if len(bul_indents) > 1:
        failures.append(f"Inconsistent bullet indents: {bul_indents}")
    if len(num_indents) > 1:
        failures.append(f"Inconsistent numbered indents: {num_indents}")
    if len(bul_indents) <= 1 and len(num_indents) <= 1:
        print(f"  [OK] Uniform indents | bullets={bul_indents} | numbered={num_indents}")

    # 9. Chunky paragraphs > 75 words (warning)
    long_ps = [(len(p.text.split()), p.text[:80]) for p in doc.paragraphs[:ref_idx] if len(p.text.split()) > 75]
    if long_ps:
        warnings.append(f"{len(long_ps)} paragraph(s) >75 words (longest: {max(w for w, _ in long_ps)}w)")
    else:
        print("  [OK] Zero paragraphs >75 words")

    # 10. Un-styled keyword headings
    def is_h2(p):
        t = p.text.strip()
        runs = [r for r in p.runs if r.text.strip()]
        return bool(runs) and all(r.bold for r in runs) and t.isupper() and len(t) <= 105 and not t.startswith("▪")

    def is_h3(p):
        return p.text.startswith("▸  ")

    def is_h4(p):
        t = p.text.strip()
        runs = [r for r in p.runs if r.text.strip()]
        return bool(runs) and len(runs) == 1 and bool(runs[0].bold) and not is_h2(p) and not is_h3(p) and not t.endswith((".", "!", "?")) and len(t) <= 70

    kw_hits = []
    for p in ps:
        t = p.text.strip()
        if not (is_h2(p) or is_h3(p) or is_h4(p) or t.startswith(("▪", "•", "✓", "◆", "–", "Table ", "Figure ", "Note:")) or re.match(r"^\d+[\.\)]\s+", t)):
            if 1 <= len(t.split()) <= 9 and not t.endswith((".", "!", "?", ";", ",")) and HEADING_KW.match(t):
                kw_hits.append(t)
    if kw_hits:
        failures.append(f"Un-styled keyword headings ({len(kw_hits)}): {kw_hits[:4]}")
    else:
        print("  [OK] Zero un-styled keyword headings")

    # 11. Duplicate L2 headings inside the same topic & math equations (=) promoted to headings
    cur_topic = "COVER"
    seen_l2: dict[str, set[str]] = {}
    dup_l2: list[str] = []
    eq_heads: list[str] = []
    for p in ps:
        t = p.text.strip()
        if re.match(r"^Topic\s+\d+:", t):
            cur_topic = t.split(":")[0]
            seen_l2.setdefault(cur_topic, set())
            continue
        if is_h2(p):
            if "=" in t:
                eq_heads.append(t)
            key = re.sub(r"^\d+\.\s*", "", t).strip()
            if key in seen_l2.get(cur_topic, set()):
                dup_l2.append(f"{cur_topic}: {t}")
            seen_l2.setdefault(cur_topic, set()).add(key)
        elif is_h3(p) and "=" in t:
            eq_heads.append(t)
    if dup_l2:
        failures.append(f"Duplicate L2 heading(s) within same topic ({len(dup_l2)}): {dup_l2[:4]}")
    if eq_heads:
        failures.append(f"Math equation(s) styled as heading ({len(eq_heads)}): {eq_heads[:4]}")
    if not dup_l2 and not eq_heads:
        print("  [OK] Zero duplicate L2 headings or equation headings")

    # 12. Fused headings glued onto prose sentences (e.g. "...needles 2.LIVER CIRRHOSIS" or "3. ALCOHOLIC LIVER This refers...")
    fused: list[str] = []
    for p in ps:
        t = p.text.strip()
        if not t or t.isupper() or t.startswith(("Table ", "Figure ", "▸")):
            continue
        if re.search(r"([a-z0-9\)\]])\s+(\d+\.\s*[A-Z][A-Z/\-\s()]{5,})$", t):
            fused.append(t[-70:])
        elif re.match(r"^(\d+\.\s*[A-Z][A-Z/\-\s()]{5,70}?)\s+([A-Z][a-z].{15,})$", t):
            fused.append(t[:70])
        elif re.search(r"\s\d+\.[A-Z]{4,}", t):
            fused.append(t[:70])
    if fused:
        failures.append(f"Fused heading(s) glued to prose ({len(fused)}): {fused[:3]}")
    else:
        print("  [OK] Zero fused headings glued to prose")

    # 13. ALL-CAPS bullets (>=12 chars) & trailing fused mini-headings inside bullets
    caps_buls: list[str] = []
    fused_kw_re = re.compile(r"\.\s+(Complications|Symptoms|Causes|Management|Prevention|Treatment|Diagnosis|Risk factors|Aims|Goals|Types|Nutritional implications)\.$", re.I)
    fused_buls: list[str] = []
    for p in ps:
        t = p.text.strip()
        if t.startswith(("▪  ", "•  ", "✓  ", "◆  ", "–  ")):
            inner = t[3:].strip().rstrip(".")
            letters = [c for c in inner if c.isalpha()]
            if letters and len(inner) >= 12 and (sum(1 for c in letters if c.isupper()) / len(letters)) >= 0.88:
                caps_buls.append(inner)
            if fused_kw_re.search(t):
                fused_buls.append(t)
    if caps_buls:
        failures.append(f"ALL-CAPS bullet(s) should be L2 ({len(caps_buls)}): {caps_buls[:3]}")
    if fused_buls:
        failures.append(f"Fused mini-heading(s) inside bullet ({len(fused_buls)}): {fused_buls[:3]}")
    if not caps_buls and not fused_buls:
        print("  [OK] Zero ALL-CAPS bullets or fused mini-headings")

    # Summary
    for w in warnings:
        print(f"  [WARN] {w}")
    for f in failures:
        print(f"  [FAIL] {f}")

    if failures:
        print(f"\nRESULT: FAILED ({len(failures)} failure(s), {len(warnings)} warning(s))")
        return 1
    print(f"\nRESULT: PASSED ({len(warnings)} warning(s))")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python scripts/qa_brightpath_docx.py <path-to-docx>")
        sys.exit(2)
    sys.exit(run_qa(Path(sys.argv[1])))
