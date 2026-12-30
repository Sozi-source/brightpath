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

    # 8. Indentation symmetry across all approved bullet & sub-bullet glyphs
    bul_indents = set()
    num_indents = set()
    bul_prefixes = ("▪  ", "•  ", "✓  ", "◆  ", "–  ", "◦  ")
    for p in ps:
        txt = p.text.strip()
        if txt.startswith(bul_prefixes):
            bul_indents.add((round((p.paragraph_format.left_indent or 0) / 36000, 1), round((p.paragraph_format.first_line_indent or 0) / 36000, 1)))
        elif re.match(r"^\d+\.\s{2,}", txt) and not txt.isupper():
            num_indents.add((round((p.paragraph_format.left_indent or 0) / 36000, 1), round((p.paragraph_format.first_line_indent or 0) / 36000, 1)))
    hier_set = {(6.5, -4.5), (11.0, -4.5), (15.0, -4.5), (11.5, -4.5), (16.0, -4.5), (19.5, -4.5)}
    flat_set = {(3.8, -3.8), (8.8, -4.5)}
    valid_bul = (len(bul_indents) <= 1) or bul_indents.issubset(hier_set) or bul_indents.issubset(flat_set)
    valid_num = (len(num_indents) <= 1) or num_indents.issubset(hier_set)
    if not valid_bul:
        failures.append(f"Inconsistent bullet indents: {bul_indents}")
    if not valid_num:
        failures.append(f"Inconsistent numbered indents: {num_indents}")
    if valid_bul and valid_num:
        print(f"  [OK] Uniform indents | bullets={sorted(bul_indents)} | numbered={sorted(num_indents)}")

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
        t = p.text.strip()
        return p.text.startswith("▸  ") or bool(re.match(r"^\d+\.\d+\.\d+\s{2,}\S", t))

    def is_h4(p):
        t = p.text.strip()
        if re.match(r"^\([a-z]{1,2}\)\s{2,}\S", t):
            return True
        if t.startswith(("Table ", "Figure ", "Note:")):
            return False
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

    # 14. Parent/child bullet integrity (prevents flattened parent-heading bullets, colon-parent siblings, question-prompt siblings, split sibling levels, and ;: typos)
    head_bullet_re = re.compile(
        r"^(?:Advantages|Disadvantages|Limitations|Classification of [^:]+|Difference between [^:]+|"
        r"Examples of [^:]+|Example of [^:]+|Question ascertaining [^:]+|Likely responses|Biochemical indicators|"
        r"Demographic|Age|Race and ethnicity|Parity|Household size|Education|Occupation|Income|Marasmus)$",
        re.I,
    )
    q_prompt_re = re.compile(
        r"^(?:What information|Which factors|How are clusters|When to use|When are)\b.*\?$",
        re.I,
    )
    parent_bul_bugs: list[str] = []
    flat_colon_bugs: list[str] = []
    split_sibling_bugs: list[str] = []
    sandwiched_bugs: list[str] = []
    for idx, p in enumerate(ps):
        t = p.text.strip()
        if t.startswith(bul_prefixes):
            inner = t[3:].strip()
            inner_no_dot = inner.rstrip(".:")
            if ";:" in inner:
                parent_bul_bugs.append(f"Double ';:' typo: {inner[:45]}")
            if head_bullet_re.match(inner_no_dot):
                parent_bul_bugs.append(inner)
            is_q_prompt = bool(q_prompt_re.match(inner) and len(inner.split()) <= 12)
            if (inner.endswith(":") or is_q_prompt) and idx + 1 < len(ps):
                nxt = ps[idx + 1]
                nxt_t = nxt.text.strip()
                if nxt_t.startswith(bul_prefixes):
                    cur_li = round((p.paragraph_format.left_indent or 0) / 36000, 1)
                    nxt_li = round((nxt.paragraph_format.left_indent or 0) / 36000, 1)
                    if nxt_li <= cur_li:
                        flat_colon_bugs.append(f"{inner[:45]} -> {nxt_t[:40]}")
            if t.startswith("◦  ") and idx > 0:
                prev_t = ps[idx - 1].text.strip()
                if prev_t.startswith("•  "):
                    prev_in = prev_t[3:].strip()
                    if not prev_in.endswith(":") and not re.match(r"^[a-z]\s*=\s*Z", prev_in, re.I):
                        split_sibling_bugs.append(f"{prev_in[:35]} -> {inner[:35]}")
        elif re.search(r"characterized by:\s+(?:severe weight loss|prominent ribs|limbs emaciated)", t, re.I):
            parent_bul_bugs.append("Collapsed lowercase list after 'characterized by:'")
        elif (
            t
            and idx > 0
            and idx + 1 < len(ps)
            and ps[idx - 1].text.strip().startswith(bul_prefixes)
            and ps[idx + 1].text.strip().startswith(bul_prefixes)
            and not (is_h2(p) or is_h3(p) or is_h4(p))
            and not t.endswith((":", ";"))
            and not t.startswith(("Table ", "Figure ", "Note:", "For example", "("))
            and not re.match(r"^\d+\.\s+", t)
        ):
            sandwiched_bugs.append(t[:65])
    # Also detect 2-3 consecutive unbulleted items dropped in the middle of a single bullet list
    for idx in range(1, len(ps) - 3):
        if ps[idx - 1].text.strip().startswith(bul_prefixes):
            run_items = []
            k = idx
            while k < min(len(ps), idx + 4):
                pk = ps[k]
                kt = pk.text.strip()
                if not kt or kt.startswith(bul_prefixes) or is_h2(pk) or is_h3(pk) or is_h4(pk) or kt.endswith((":", ";")) or kt.startswith(("Table ", "Figure ", "Note:", "For example", "(")) or re.match(r"^\d+\.\s+", kt):
                    break
                run_items.append(kt)
                k += 1
            if 2 <= len(run_items) <= 3 and k < len(ps) and ps[k].text.strip().startswith(bul_prefixes):
                sandwiched_bugs.append(f"{run_items[0][:45]} (+{len(run_items)-1} more)")
    if sandwiched_bugs:
        parent_bul_bugs.extend([f"Dropped bullet sandwiched in list: {x}" for x in sandwiched_bugs])
    if parent_bul_bugs:
        failures.append(f"Parent/heading bullet(s) or collapsed children ({len(parent_bul_bugs)}): {parent_bul_bugs[:4]}")
    if flat_colon_bugs:
        failures.append(f"Colon-ending parent bullet(s) sharing same indent as child bullets ({len(flat_colon_bugs)}): {flat_colon_bugs[:4]}")
    if split_sibling_bugs:
        failures.append(f"Sibling list split across • and ◦ ({len(split_sibling_bugs)}): {split_sibling_bugs[:4]}")
    if not parent_bul_bugs and not flat_colon_bugs and not split_sibling_bugs:
        print("  [OK] Parent/child bullet hierarchy crisp (zero flattened headings, colon-parents, or split siblings)")

    # 15. List-count claim integrity (prevents swallowed list items when prose declares "three forms", "five steps", etc.)
    w2n = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11}
    count_mismatches: list[str] = []
    count_claim_re = re.compile(
        r"\b(?:there are|namely|the following|include)\s+(two|three|four|five|six|seven|eight|nine|ten|eleven)\s+"
        r"(?:[a-z\-]+\s+){0,3}(?:forms|types|methods|ways|reasons|steps|factors|components|categories|sources|criteria|groups|elements|indicators)\b"
        r"(?:[^.]*?(?:namely|follow(?:s|ing)?|are|include)\s*[:;]|[^.]*[:;])\s*$",
        re.I,
    )
    for idx, p in enumerate(ps):
        t = p.text.strip()
        mc = count_claim_re.search(t)
        if not mc:
            continue
        exp = w2n.get(mc.group(1).lower())
        if not exp:
            continue
        j = idx + 1
        lvl0_cnt = 0
        while j < len(ps):
            nt = ps[j].text.strip()
            if nt.startswith("◦  "):
                j += 1
                continue
            if nt.startswith(bul_prefixes) or re.match(r"^\d+\.\s{2,}", nt):
                lvl0_cnt += 1
                j += 1
                continue
            break
        if 0 < lvl0_cnt < exp:
            count_mismatches.append(f"Expected {exp}, got {lvl0_cnt}: {t[:65]}")
    if count_mismatches:
        failures.append(f"Truncated list(s) shorter than declared count ({len(count_mismatches)}): {count_mismatches[:4]}")
    else:
        print("  [OK] List-count integrity verified (declared item counts match emitted lists)")

    # 16. Structural hierarchy guardrails (body-order walk across paragraphs AND tables):
    #     - Zero empty H2/H3/H4 headings (next non-empty block is same/higher heading or topic break)
    #     - Zero duplicate H3 headings within the same topic
    #     - Zero H4-before-H3 inversions inside the same H2 section
    p_map = {p._p: p for p in doc.paragraphs}
    body_blocks: list[tuple[str, str]] = []
    started = False
    for child in doc.element.body:
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "p":
            p = p_map.get(child)
            if p is None:
                continue
            t = p.text.strip()
            if not t:
                continue
            if re.match(r"^(?:Topic\s+\d+:|Course Overview$|Abbreviations,\s+Glossary)", t):
                started = True
                body_blocks.append(("TOPIC", t))
                continue
            if not started:
                continue
            if re.match(r"^(?:TOPIC\s+\d+\s+·|COURSE OVERVIEW$|END MATTER$)", t):
                continue
            if is_h2(p):
                body_blocks.append(("H2", t))
            elif is_h3(p):
                body_blocks.append(("H3", t))
            elif is_h4(p):
                body_blocks.append(("H4", t))
            else:
                body_blocks.append(("CONTENT", t))
        elif tag == "tbl" and started:
            body_blocks.append(("TABLE", "[table]"))

    empty_heads: list[str] = []
    dup_h3: list[str] = []
    h4_before_h3: list[str] = []
    cur_t = "OVERVIEW"
    cur_h2_lbl = ""
    seen_h3: set[str] = set()
    has_h3_in_h2 = False
    has_direct_h4_in_h2 = False

    for idx, (kind, txt) in enumerate(body_blocks):
        if kind == "TOPIC":
            cur_t = txt.split(":")[0]
            cur_h2_lbl = ""
            seen_h3 = set()
            has_h3_in_h2 = False
            has_direct_h4_in_h2 = False
            continue
        if kind in ("H2", "H3", "H4") and idx + 1 < len(body_blocks):
            nxt_kind = body_blocks[idx + 1][0]
            if (
                (kind == "H2" and nxt_kind in ("H2", "TOPIC"))
                or (kind == "H3" and nxt_kind in ("H3", "H2", "TOPIC"))
                or (kind == "H4" and nxt_kind in ("H4", "H3", "H2", "TOPIC"))
            ):
                empty_heads.append(f"{cur_t} {kind}: {txt[:55]}")
        if kind == "H2":
            cur_h2_lbl = txt
            has_h3_in_h2 = False
            has_direct_h4_in_h2 = False
        elif kind == "H3":
            if has_direct_h4_in_h2 and not has_h3_in_h2:
                h4_before_h3.append(f"{cur_t} ({cur_h2_lbl[:35]}): H4 before '{txt[:40]}'")
            has_h3_in_h2 = True
            h3_key = re.sub(r"^(?:▸\s+|\d+\.\d+\.\d+\s+)", "", txt).strip().lower()
            if h3_key in seen_h3:
                dup_h3.append(f"{cur_t}: {txt[:55]}")
            seen_h3.add(h3_key)
        elif kind == "H4":
            if not has_h3_in_h2:
                has_direct_h4_in_h2 = True

    if empty_heads:
        failures.append(f"Empty heading(s) with no body content ({len(empty_heads)}): {empty_heads[:4]}")
    if dup_h3:
        failures.append(f"Duplicate H3 heading(s) within same topic ({len(dup_h3)}): {dup_h3[:4]}")
    if h4_before_h3:
        failures.append(f"H4 sub-heading(s) appearing before H3 under same H2 ({len(h4_before_h3)}): {h4_before_h3[:4]}")
    if not empty_heads and not dup_h3 and not h4_before_h3:
        print("  [OK] Structural hierarchy verified (zero empty headings, duplicate H3s, or H4-before-H3 inversions)")

    # 17. Topic word-count balance guardrail (prevents raw PDF dump bloat)
    topic_wc: dict[str, int] = {}
    wc_cur = None
    for p in doc.paragraphs[:ref_idx]:
        t = p.text.strip()
        if not t:
            continue
        if re.match(r"^Topic\s+\d+:", t):
            wc_cur = t.split(":")[0]
            topic_wc[wc_cur] = 0
            continue
        if wc_cur:
            topic_wc[wc_cur] += len(t.split())
    bloated = [(k, v) for k, v in topic_wc.items() if v > 3200]
    if bloated:
        warnings.append(f"Bulky topic(s) >3,200 words: {bloated}")
    elif topic_wc:
        print(f"  [OK] Topic length balanced (max {max(topic_wc.values())}w across {len(topic_wc)} topics)")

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
