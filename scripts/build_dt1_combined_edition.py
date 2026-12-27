"""Build 16.1.0 Diet Therapy I using COMBINED DIET THERAPY NOTES.pdf as the primary backbone,
enriched with verified references (Krause NCP, Nelms, KFCT 2018, Kenya MoH Manual, PNP 2nd Ed.,
LN Pediatrics), aligned strictly to the KNEC Diploma curriculum, and styled in the minimal,
high-clarity BrightPath A4 institutional theme.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook
from dt1_part1 import (
    ASSETS,
    _practical_box,
    _topic_header,
    add_overview,
    build_topic_1,
    build_topic_3,
)
from dt1_part2 import build_end_matter, build_topic_10, build_topic_11

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
COMBINED_PDF = ROOT / "LECTURE NOTES" / "Diet Therapy & Clinical Nutrition" / "COMBINED DIET THERAPY NOTES.pdf"

TYPO_FIXES = [
    ("MORDIFICATION OF DIETS", "MODIFICATION OF DIETS"),
    ("MORDIFICATION", "MODIFICATION"),
    ("WEIGHT MANAGENT", "WEIGHT MANAGEMENT"),
    ("DISORDRS", "DISORDERS"),
    ("IN IFANCY", "IN INFANCY"),
    ("Hiatel", "Hiatal"),
    ("hiatel", "hiatal"),
    ("dysphasia (difficulty in swallowing)", "dysphagia (difficulty in swallowing)"),
    ("Dysphasia (difficulty in swallowing)", "Dysphagia (difficulty in swallowing)"),
    ("electronical", "electronic"),
    ("general principals of meal planning", "general principles of meal planning"),
    ("MUSCULOSKELETOL", "MUSCULOSKELETAL"),
    ("SERVERE STRESS", "SEVERE STRESS"),
    ("DIET THERAY", "DIET THERAPY"),
    ("nutritents", "nutrients"),
    ("nutriets", "nutrients"),
    ("deficieny", "deficiency"),
    ("diagonsis", "diagnosis"),
    ("diarrhoea.", "diarrhoea."),
    ("  ", " "),
]

NOISE_LINE_PATTERNS = [
    r"^pg\.\s*\d+$",
    r"^Page\s+\d+\s+of\s+\d+$",
    r"^\d{1,3}$",
    r"^DIET THERAPY$",
    r"^UNIT III:\s*MEDICAL RECORDS$",
    r"^BY\s+OSONGA.*$",
    r"^M\s+A\s+R$",
    r"^G\s+I\s+N$",
    r"^Remember:\s*MEDICAL INFORMATION SHOULD NOT BE.*$",
    r"^RECORDED ON THE FOLDER\.?$",
    r"^Figure\s*\d*\s*:\s*(Different route|Administration of parenteral|Simple Basic Meal|Model Plate|Plate Formats|Choice of route).*$",
    r"^Figure\s+(7|16)\s+(below illustrates|shows a sample plate).*$",
    r"^.*f\s+l\s+K\s+l.*$",
    r"^B Top margin 1 cm.*$",
    r"^_{3,}$",
    r"^-{4,}$",
]

BULLET_CHARS = ("•", "", "", "▪", "", "", "", "", "❖", "➢", "", "o ")


def extract_combined_raw(start_p: int, end_p: int, start_marker: str | None = None, end_marker: str | None = None) -> str:
    doc = pymupdf.open(str(COMBINED_PDF))
    raw_pages = []
    for pno in range(start_p, end_p + 1):
        txt = doc[pno - 1].get_text("text") or ""
        raw_pages.append(txt)
    doc.close()
    full = "\n".join(raw_pages)
    if start_marker:
        m = re.search(start_marker, full, re.I)
        if m:
            full = full[m.start():]
    if end_marker:
        m = re.search(end_marker, full, re.I)
        if m:
            full = full[:m.start()]
    # Apply typo cleanups & strip inline author stamps / stray footers / orphan captions
    for bad, good in TYPO_FIXES:
        full = full.replace(bad, good)
    full = re.sub(r"\bBY\s+OSONGA\b", "", full, flags=re.I)
    full = re.sub(r"\bPage\s+\d+\s+of\s+\d+\b", "", full, flags=re.I)
    full = re.sub(r"Remember:\s*MEDICAL INFORMATION SHOULD NOT BE\s+RECORDED ON THE FOLDER\.?", "", full, flags=re.I)
    full = re.sub(r"Figure:\s*Choice of route of nutrition administration Adopted from JPEN 1993;\s*17\s*\(4\):\s*1SA\.?", "", full, flags=re.I)
    full = re.sub(r"Figure\s*2\s*:\s*Different route of enteral nutrition administration", "", full, flags=re.I)
    full = re.sub(r"Figure\s*3\s*:\s*Administration of parenteral nutrition through sub\s*clavian vein", "", full, flags=re.I)
    full = re.sub(r"Figure\s*7\s+below illustrates different routes of enteral nutrition administration,?\s*while table\s*\d+\s*shows[^.\n]*\.?", "", full, flags=re.I)
    full = re.sub(r"Figure\s*15\s*:\s*Simple Basic Meal Planning Guide for Healthy individual", "", full, flags=re.I)
    full = re.sub(r"Figure\s*16\s*:\s*Model Plate for a Diabetic Patient", "", full, flags=re.I)
    full = re.sub(r"Figure\s*17\s*:\s*Plate Formats usually seen not in Line with Meal Planning", "", full, flags=re.I)
    full = re.sub(r"Figure\s*16\s+shows a sample plate for a diabetic patient\.[^.\n]*\.?", "", full, flags=re.I)
    full = re.sub(r"32%\s*f\s*l\s*K\s*l\s*", "", full)
    return full


def render_combined_text(hb: BrightPathHandbook, raw_text: str, section_tag: str) -> int:
    """Clean and flow COMBINED PDF backbone text into crisp BrightPath hierarchy:
    - Level 2 (h2, FULL CAPS + hairline rule): numbered or major ALL-CAPS section headings (e.g. 5. MODIFICATION IN FLAVOR)
    - Level 3 (h3, bold Title Case): subheadings under sections (e.g. Bland Diet, Clear Liquid Diet)
    - Preserves original list numbers/letters so lists never falsely reset to 1.
    Returns word count rendered.
    """
    raw_lines = raw_text.splitlines()
    # Filter noise lines
    cleaned = []
    for line in raw_lines:
        s = line.replace("\xa0", " ").replace("\uf0b7", "• ").replace("\uf0a7", "• ").replace("\uf0fc", "• ").replace("\uf0d8", "• ").replace("\uf071", "• ").replace("\uf097", "• ")
        s = re.sub(r"[\uf000-\uf8ff]", "", s).strip()
        if not s:
            cleaned.append("")
            continue
        if any(re.match(pat, s, re.I) for pat in NOISE_LINE_PATTERNS):
            continue
        if re.match(r"^TOPIC\s*[:\.]", s, re.I):
            continue
        s = re.sub(r"\s{2,}", " ", s)
        cleaned.append(s)

    # Merge soft-wrapped lines inside paragraphs/bullets
    blocks: list[tuple[str, str, str]] = []  # (kind, label, text)
    cur_kind = ""
    cur_label = ""
    cur_buf: list[str] = []

    def flush():
        nonlocal cur_kind, cur_label, cur_buf
        if cur_buf:
            txt = " ".join(cur_buf).strip()
            txt = re.sub(r"\s+([,.;:!?])", r"\1", txt)
            if len(txt) >= 2:
                k = "h2" if cur_kind == "h2_open" else cur_kind
                blocks.append((k, cur_label, txt))
        cur_kind = ""
        cur_label = ""
        cur_buf = []

    # Derive topic prefix (e.g., "2" for T2) for clean hierarchical Level-2 numbering
    t_match = re.match(r"^T(\d+)$", section_tag)
    topic_prefix = t_match.group(1) if t_match else None
    h2_count = 0

    for s in cleaned:
        if not s:
            flush()
            continue

        # 1. Numbered ALL-CAPS major section heading (e.g., "5. MODIFICATION IN FLAVOR (FOODS BLAND IN FLAVOR)")
        m_num_h2 = re.match(r"^(\d+)[\.\)]\s+(.+)$", s)
        if m_num_h2:
            rest = m_num_h2.group(2).strip()
            # Only treat as h2 when genuinely uppercase heading, not a sentence
            letters = [c for c in rest if c.isalpha()]
            upper_ratio = (sum(1 for c in letters if c.isupper()) / len(letters)) if letters else 0
            if upper_ratio >= 0.85 and 4 <= len(rest) <= 95 and not rest.endswith((".", ",", ";")) and not re.match(r"^(CHO|PRO|FAT|CH0)[-\s]", rest):
                flush()
                h2_count += 1
                num_lbl = f"{m_num_h2.group(1)}."
                # Check special known wrapped heading ending with AND
                cur_kind = "h2_open"
                cur_label = num_lbl
                cur_buf = [rest.upper()]
                continue

        # Merge wrapped uppercase continuation line into an open h2 ending with AND/OF/IN/FOR/OR
        if cur_kind == "h2_open":
            if cur_buf and re.search(r"\b(AND|OF|IN|FOR|OR|TO|THE)$", cur_buf[-1]) and s.isupper() and len(s) < 55:
                cur_buf.append(s.upper())
                flush()
                continue
            else:
                flush()

        is_bullet = any(s.startswith(b) for b in BULLET_CHARS)
        is_num = bool(re.match(r"^(\d+)[\.\)]\s+\S", s)) and len(s) < 240
        is_alpha = bool(re.match(r"^([a-zA-Z])[\.\)]\s+\S", s)) and len(s) < 240
        is_roman = bool(re.match(r"^(i|ii|iii|iv|v|vi|vii|viii|ix|x)[\.\)]\s+\S", s, re.I)) and len(s) < 240

        is_heading = (
            not is_bullet
            and not is_num
            and not is_alpha
            and not is_roman
            and 4 <= len(s) <= 84
            and not s.endswith((".", ",", ";"))
            and (
                (s.isupper() and any(c.isalpha() for c in s) and not re.match(r"^(CHO|PRO|FAT|CH0)[-\s]", s))
                or re.match(r"^(Definition|Introduction|Causes|Signs|Symptoms|Types|Classification|Principles|Objectives|Indication|Contraindication|Complication|Advantage|Disadvantage|Dietary [Mm]anagement|Nutrition [Tt]herapy|Medical [Tt]herapy|Management|Formula|Methods|Procedure|Factors|Importance|Purpose|Goal|Prevention|Treatment|Summary|Examples|Sources|Functions|Assessment|Monitoring|Evaluation|Note:|Remember:)", s)
            )
        )

        if is_heading:
            flush()
            if s.isupper() and len(s) > 4:
                # Major ALL-CAPS unnumbered heading -> h2 (FULL CAPS) or h3 if short sub-label
                if len(s) >= 14 or any(k in s for k in ["DIET ", "DISEASE", "DISORDER", "NUTRITION", "MANAGEMENT", "MODIFICATION", "ENTERAL", "PARENTERAL", "PLANNING", "WEIGHT", "OBESITY", "UNDERWEIGHT", "ALLERG", "INTOLERAN"]):
                    blocks.append(("h2", "", s.upper()))
                else:
                    blocks.append(("h3", "", s.title()))
            else:
                blocks.append(("h3", "", s.rstrip(":")))
            continue

        if is_bullet:
            flush()
            txt = s
            for b in BULLET_CHARS:
                if txt.startswith(b):
                    txt = txt[len(b):].strip()
                    break
            cur_kind = "bullet"
            cur_label = ""
            cur_buf = [txt]
            continue

        if is_num:
            flush()
            m = re.match(r"^(\d+)[\.\)]\s+(.*)$", s)
            cur_kind = "num"
            cur_label = f"{m.group(1)}."
            cur_buf = [m.group(2).strip()]
            continue

        if is_alpha or is_roman:
            flush()
            m = re.match(r"^([a-zA-Z]{1,4})[\.\)]\s+(.*)$", s)
            cur_kind = "num"
            cur_label = f"{m.group(1)}."
            cur_buf = [m.group(2).strip()]
            continue

        # Continuation line
        if cur_kind in {"bullet", "num"}:
            if cur_buf and cur_buf[-1].endswith(".") and len(s) > 65 and not s[0].islower():
                flush()
                cur_kind = "para"
                cur_label = ""
                cur_buf = [s]
            else:
                cur_buf.append(s)
        else:
            if cur_kind != "para":
                flush()
                cur_kind = "para"
                cur_label = ""
            cur_buf.append(s)
    flush()

    # Render blocks cleanly preserving exact numbering & full-caps Level-2 hierarchy
    wc = 0
    bullet_batch: list[str] = []

    def flush_bullets():
        nonlocal bullet_batch
        if bullet_batch:
            hb.add_bullets(bullet_batch)
            bullet_batch = []

    for kind, label, txt in blocks:
        wc += len(txt.split())
        if kind == "h2":
            flush_bullets()
            full_h = f"{label}  {txt}" if label else txt
            hb.add_h2(full_h.upper())
        elif kind == "h3":
            flush_bullets()
            hb.add_h3(txt)
        elif kind == "bullet":
            bullet_batch.append(txt)
        elif kind == "num":
            flush_bullets()
            hb.add_numbered_raw(label, txt)
        else:
            flush_bullets()
            hb.add_para(txt)
    flush_bullets()
    return wc


def add_source_badge(hb: BrightPathHandbook, note: str, sub: dict | None = None) -> None:
    """Removed per editorial direction: keep student notes clean without internal provenance boxes."""
    return


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "16.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    hb = BrightPathHandbook(
        unit_code=unit["syllabus_code"],
        unit_title=unit["title"],
        module_label="Module I",
        subtitle="Combined Lecture Notes Backbone  ·  Verified with Krause NCP, Kenya MoH & KFCT 2018",
        hours_text=f"{unit['nominal_hours']} Nominal Hours  ({unit['theory_hours']} Theory  ·  {unit['practical_hours']} Practical)",
    )

    add_overview(hb, unit)

    stats = {}

    # TOPIC 1: Not in COMBINED — build from our KNEC-aligned verified module
    build_topic_1(hb, subs[1])
    stats["T1"] = "KNEC/MoH/NCP"

    # TOPIC 2: Diet Modification (COMBINED pp. 8–25)
    _topic_header(hb, subs[2])
    add_source_badge(
        hb,
        "Core text adapted directly from COMBINED Diet Therapy Notes (pp. 8–25) for clear, direct student understanding. "
        "Aligned to KNEC 16.1.02; enhanced with verified Krause NCP / Kenya MoH clinical notes.",
        subs[2],
    )
    raw_t2 = extract_combined_raw(8, 25, r"TOPIC\s*:\s*DIET MODIFICATION", r"TOPIC\s*:\s*DRUG")
    wc = render_combined_text(hb, raw_t2, "T2")
    stats["T2"] = f"COMBINED ({wc:,}w)"
    hb.add_h2("Quick Summary — Therapeutic Diet Modifications")
    hb.add_table(
        ["Diet Type", "Core Change", "Key Caution / Verification"],
        [
            ["Clear Liquid", "Transparent liquids, minimal residue", "Nutritionally inadequate — ≤24–48 h only [Kenya MoH Manual, Table 23, p. 73]."],
            ["Full Liquid", "All liquids pourable at room temperature", "Check iron/fibre/lactose if prolonged."],
            ["Soft / Semi-Solid", "Tender, low-connective-tissue, easy to chew", "Adequate when varied across food groups."],
            ["Low-Fibre / Low-Residue", "Reduced coarse fibre & residue (acute flare/stricture)", "Short-term; advance as inflammation resolves."],
            ["High-Fibre", "Whole grains, legumes, fruits, vegetables + fluids", "Introduce gradually with ≥2 L fluid/day."],
            ["High-Energy / High-Protein", "↑ kcal & protein for catabolic illness/TB/HIV/burns", "Monitor renal/liver function."],
            ["Energy-Restricted", "500–1,000 kcal/d deficit; never <1,200 kcal unsupervised", "[Krause NCP, PDF p. 396]."],
            ["Low-Sodium / Fat-Modified", "No added salt / reduced fried & fatty foods", "Individualize to BP, oedema, or malabsorption."],
        ],
        col_widths_mm=[38, 62, 66],
        font_size=8.0,
    )
    _practical_box(hb, subs[2], [
        "Modify a standard Kenyan hospital meal (ugali, sukuma wiki, beef stew, ripe banana, tea) into clear liquid, full liquid, soft low-sodium, and high-energy/high-protein versions; identify any nutrient gaps.",
    ])
    hb.add_review_box([
        "Differentiate between qualitative and quantitative diet modification with examples.",
        "List five factors that determine dietary modification for a hospitalized patient.",
        "Why should a clear liquid diet never be used alone for more than 48 hours?",
    ])

    # TOPIC 3: Supplements, Functional Foods & Nutraceuticals (missing in COMBINED → verified module)
    build_topic_3(hb, subs[3])
    stats["T3"] = "Krause/MoH verified"

    # TOPIC 4: Nutrition Support (COMBINED pp. 43–80)
    _topic_header(hb, subs[4])
    add_source_badge(
        hb,
        "Core text adapted directly from COMBINED Diet Therapy Notes (pp. 43–80). "
        "Verified clinical updates: PPN ≤800–900 mOsm/kg [Krause NCP, PDF p. 240]; open-system EN hang time 4 h / closed 24–48 h [Krause NCP, PDF p. 237]; "
        "refeeding initial PN dextrose 25–50% of goal + thiamin [Krause NCP, PDF p. 245].",
        subs[4],
    )
    hb.add_figure(
        ASSETS / "fig3_en_pn_decision.png",
        "Figure 4.1: Decision algorithm for choosing Oral, Enteral (EN), or Parenteral (PN) nutrition support.",
        width_mm=160,
    )
    hb.add_figure(
        ASSETS / "fig4_2_enteral_routes.png",
        "Figure 4.2: Anatomical placement of NG, ND, NJ, PEG, and PEJ enteral feeding tubes.",
        width_mm=118,
    )
    raw_t4 = extract_combined_raw(43, 81, r"TOPIC\s*:\s*NUTRITION SUPPORT", r"TOPIC[\.\:]\s*INBORN")
    wc = render_combined_text(hb, raw_t4, "T4")
    stats["T4"] = f"COMBINED ({wc:,}w)"
    hb.add_callout(
        "Verified Safety Updates — Enteral & Parenteral Nutrition [Krause NCP]",
        [
            "• Peripheral PN (PPN) Osmolarity: Maximum 800–900 mOsm/kg [Krause NCP, p. 218 / PDF p. 240].",
            "• EN Formula Hang Time: Open system = 4 hours; Closed system = 24–48 hours per manufacturer [Krause NCP, p. 215 / PDF p. 237]; kitchen blenderized ≤2 h [Lecturer Review].",
            "• Refeeding Syndrome Prevention: Start malnourished patients at 25–50% of goal dextrose, supplement thiamin, and monitor K+, PO4, and Mg2+ closely [Krause NCP, PDF pp. 238, 245].",
        ],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )
    _practical_box(hb, subs[4], [
        "Prepare a hygienic 500 mL blenderized kitchen tube feed using locally available Kenyan foods; compute kcal/mL and safe hang-time.",
        "Demonstrate safe NG tube feeding setup, head-of-bed elevation (30–45°), flushing, and charting on a simulation checklist.",
    ])
    hb.add_review_box([
        "State the clinical indications and contraindications for enteral vs parenteral nutrition.",
        "Compare bolus, intermittent, and continuous tube-feeding methods.",
        "Explain four steps used to prevent refeeding syndrome in a severely malnourished patient.",
    ])

    # TOPIC 5: Drug-Nutrient Interactions (COMBINED pp. 25–27 + verified Krause/Nelms table)
    _topic_header(hb, subs[5])
    add_source_badge(
        hb,
        "Core text adapted directly from COMBINED Diet Therapy Notes (pp. 25–27), enriched with verified "
        "drug–nutrient & food–drug clinical examples from Krause NCP (PDF pp. 148–159, 279, 289–290, 590) and Nelms (PDF pp. 337, 731, 993).",
        subs[5],
    )
    raw_t5 = extract_combined_raw(25, 28, r"TOPIC\s*:\s*DRUG", r"TOPIC\s*:\s*DIET PLANNING")
    wc = render_combined_text(hb, raw_t5, "T5")
    stats["T5"] = f"COMBINED ({wc:,}w)"
    hb.add_h2("Verified High-Yield Drug–Nutrient & Food–Drug Table")
    hb.add_table(
        ["Drug / Food Pair", "Clinical Interaction & Mechanism", "Patient Counselling"],
        [
            ["Isoniazid (TB) ↔ Vit B6", "↑ urinary excretion & inactivation of pyridoxine [Krause NCP, PDF p. 148].", "Give prophylactic B6 + B6-rich foods."],
            ["Metformin ↔ Vit B12", "Long-term use lowers serum B12 [Krause NCP, PDF pp. 279, 289].", "Monitor B12; supplement if depleted."],
            ["PPIs (Omeprazole) ↔ B12, Fe, C", "↓ bioavailability of B12, Vit C & non-haeme Fe [Krause NCP, PDF p. 290].", "Monitor long-term; Ca citrate preferred."],
            ["Furosemide ↔ K+, Mg2+, Ca2+", "↑ renal loss of K+, Mg2+, Na+, Cl−, Ca2+ [Krause NCP, PDF pp. 152, 590].", "Eat K+-rich foods; monitor electrolytes."],
            ["Spironolactone ↔ K+", "Potassium-sparing; risk of hyperkalaemia [Krause NCP, PDF pp. 152, 590].", "Avoid K+ supplements & salt substitutes."],
            ["Corticosteroids ↔ Ca / Vit D", "↓ Ca absorption, ↑ urinary Ca loss → osteoporosis [Krause NCP, PDF p. 152].", "Adequate Ca + Vit D + protein."],
            ["Warfarin ↔ Vitamin K greens", "Competitive Vit K antagonism [Krause NCP, p. 153; Nelms, p. 337].", "Keep Vit K intake CONSISTENT daily."],
            ["Grapefruit ↔ CYP3A4 drugs", "Inhibits CYP3A4 → elevated drug toxicity [Krause, PDF pp. 150, 159; Nelms, p. 993].", "Avoid grapefruit juice/segments."],
            ["Tetracycline/Cipro ↔ Dairy/Fe/Zn", "Chelation reduces drug absorption [Krause NCP, PDF pp. 149–150].", "Separate from milk/minerals."],
            ["Levodopa ↔ High-protein meals", "Amino acids compete at gut & BBB carriers [Nelms, p. 731].", "Distribute protein carefully."],
            ["MAOIs ↔ Tyramine foods", "Pressor surge → hypertensive crisis [Krause NCP, PDF pp. 148, 152].", "Avoid aged/cured/fermented foods."],
            ["Metronidazole ↔ Alcohol", "Disulfiram-like reaction [Krause NCP, PDF pp. 153–154].", "Strict alcohol abstinence."],
            ["G6PD deficiency ↔ Fava beans", "Acute haemolysis / favism [Krause NCP, PDF p. 148].", "Avoid fava beans & trigger drugs."],
            ["Cisplatin ↔ Magnesium", "Acute renal Mg2+ wasting [Krause NCP, PDF p. 152].", "Monitor & aggressively replete Mg2+."],
        ],
        col_widths_mm=[44, 68, 54],
        font_size=7.6,
    )
    _practical_box(hb, subs[5], [
        "Review three sample prescriptions (TB regimen, hypertension/warfarin, HIV/ART) and prepare a simple patient meal-to-medicine timing chart.",
    ])
    hb.add_review_box([
        "Explain three ways drugs affect food intake and nutritional status.",
        "Why should a patient on warfarin keep their sukuma wiki intake consistent rather than stopping it completely?",
        "Give four examples of food–drug interactions and explain how to counsel the patient.",
    ])

    # TOPIC 6: Diet Planning (COMBINED pp. 28–42 + KFCT 2018 + Krause App. 27)
    _topic_header(hb, subs[6])
    add_source_badge(
        hb,
        "Core text adapted directly from COMBINED Diet Therapy Notes (pp. 28–42), paired with real "
        "Kenya Food Composition Tables (2018) data and verified Krause NCP Appendix 27 exchange macros (PDF p. 1040).",
        subs[6],
    )
    raw_t6 = extract_combined_raw(28, 43, r"TOPIC\s*:\s*DIET PLANNING", r"TOPIC\s*:\s*NUTRITION SUPPORT")
    wc = render_combined_text(hb, raw_t6, "T6")
    stats["T6"] = f"COMBINED ({wc:,}w)"
    hb.add_h2("Verified Kenyan Food Data — KFCT 2018 (per 100 g edible)")
    hb.add_table(
        ["KFCT Code & Food (Printed p.)", "kcal", "Protein (g)", "Fat (g)", "CHO (g)", "Fibre (g)", "Ca (mg)", "Fe (mg)", "Zn (mg)"],
        [
            ["01034 Rice, white, raw (p. 39)", "353", "7.6", "1.0", "78.1", "0.7", "21", "0.9", "1.32"],
            ["03004 Beans, kidney, dry, raw (p. 51)", "305", "20.5", "2.0", "40.6", "21.2", "106", "6.4", "2.78"],
            ["03029 Beans, kidney, boiled* (p. 51)", "117", "7.9", "0.8", "15.5", "8.1", "36", "2.1", "0.96"],
            ["04020 Kale (sukuma wiki), raw (p. 72)", "29", "3.0", "0.3", "1.2", "4.7", "402", "2.8", "0.50"],
            ["04074 Kale, boiled, drained* (p. 72)", "28", "2.9", "0.3", "1.2", "4.4", "364", "2.0", "0.34"],
            ["06022 Milk, cow, whole, raw (p. 99)", "70", "3.3", "3.5", "6.1", "0", "119", "0.1", "0.63"],
            ["06029 Milk, cow, whole, boiled (p. 102)", "82", "3.9", "4.2", "7.2", "0", "140", "0.1", "0.74"],
            ["08002 Dagaa (omena), dried, raw (p. 117)", "333", "59.5", "10.6", "0", "0", "2,790", "6.9", "16.0"],
            ["08018 Dagaa (omena), stewed* (p. 117)", "152", "27.0", "4.8", "0", "0", "1,270", "3.1", "7.39"],
        ],
        col_widths_mm=[58, 12, 16, 12, 15, 14, 15, 12, 12],
        font_size=7.5,
    )
    hb.add_h2("Verified Exchange List Macros (Krause NCP, App. 27, PDF p. 1040)")
    hb.add_table(
        ["Exchange Group", "CHO (g)", "Protein (g)", "Fat (g)", "Energy (kcal)"],
        [
            ["Starch (breads, grains, starchy veg, beans)", "15", "0–3", "0–1", "80"],
            ["Fruit", "15", "0", "0", "60"],
            ["Milk — Fat-free / Low-fat (1%)", "12", "8", "0–3", "100"],
            ["Milk — Reduced-fat (2%)", "12", "8", "5", "120"],
            ["Milk — Whole", "12", "8", "8", "160"],
            ["Vegetables (Non-starchy)", "5", "2", "0", "25"],
            ["Meat / Protein (Lean / Med / High)", "0", "7", "3 / 5 / 8", "55 / 75 / 100"],
            ["Fat / Oil", "0", "0", "5", "45"],
        ],
        col_widths_mm=[78, 22, 22, 22, 22],
        font_size=8.0,
    )
    hb.add_figure(
        ASSETS / "fig4_food_plate_pyramid.png",
        "Figure 6.1: Kenyan Healthy Eating Plate compared with the classic Food Guide Pyramid.",
        width_mm=160,
    )
    _practical_box(hb, subs[6], [
        "Using KFCT 2018 values above, compute energy, protein, calcium, and iron for 200 g boiled kidney beans + 150 g boiled kale + 100 g stewed omena.",
        "Build a 1,800 kcal Kenyan diabetes-friendly exchange plan using the verified App. 27 macros.",
        "Design a 1-day family menu mapped visually to the Food Guide Pyramid / Healthy Eating Plate.",
    ])
    hb.add_review_box([
        "State six uses and five limitations of dietary standards (RDAs/DRIs).",
        "Differentiate between a food composition table and a food exchange list.",
        "Compute the grams of CHO, protein, and fat in a 2,000 kcal diet (55% CHO, 15% protein, 30% fat).",
    ])

    # TOPIC 7: Weight Management (COMBINED pp. 86–92)
    _topic_header(hb, subs[7])
    add_source_badge(
        hb,
        "Core text adapted directly from COMBINED Diet Therapy Notes (pp. 86–92) — preserving the 5 theories of weight regulation "
        "and clear underweight/obesity sections — with verified WC risk & deficit limits [Krause NCP, PDF pp. 136, 396].",
        subs[7],
    )
    hb.add_figure(
        ASSETS / "fig5_who_bmi_chart.png",
        "Figure 7.1: WHO adult BMI classification continuum with clinical risk bands.",
        width_mm=160,
    )
    raw_t7 = extract_combined_raw(86, 93, r"TOPIC\s*:\s*WEIGHT MANAGEMENT", r"TOPIC\s*:\s*GASTRO")
    wc = render_combined_text(hb, raw_t7, "T7")
    stats["T7"] = f"COMBINED ({wc:,}w)"
    _practical_box(hb, subs[7], [
        "Calculate BMI, REE (Mifflin–St Jeor or Harris–Benedict), TEE, and safe 500 kcal deficit target for one obese adult and +300–500 kcal surplus plan for one underweight adult.",
    ])
    hb.add_review_box([
        "Outline five theories explaining body-weight regulation.",
        "State the WHO BMI cut-offs and waist-circumference risk thresholds for men and women.",
        "List four dietary strategies to safely support weight gain in an underweight adult.",
    ])

    # TOPIC 8: GIT Diseases (COMBINED pp. 93–113)
    _topic_header(hb, subs[8])
    add_source_badge(
        hb,
        "Core text adapted directly from COMBINED Diet Therapy Notes (pp. 93–113) — covering mouth, oesophagus, stomach/duodenum, "
        "small intestine, and large intestine. Typographical fixes applied (dysphasia→dysphagia, Hiatel→Hiatal).",
        subs[8],
    )
    hb.add_figure(
        ASSETS / "fig8_1_git_clinical_sites.png",
        "Figure 8.1: Anatomical overview of the gastrointestinal tract highlighting key therapeutic disorder sites.",
        width_mm=134,
    )
    raw_t8 = extract_combined_raw(93, 114, r"TOPIC\s*:\s*GASTRO INTESTINAL", r"TOPIC\s*:\s*LIVER DISEASES")
    wc = render_combined_text(hb, raw_t8, "T8")
    stats["T8"] = f"COMBINED ({wc:,}w)"
    _practical_box(hb, subs[8], [
        "Formulate a 1-day Kenyan menu for (a) acute peptic ulcer disease, (b) celiac disease (wheat, barley, rye strictly excluded [Krause NCP, PDF pp. 90, 157]), and (c) chronic constipation.",
    ])
    hb.add_review_box([
        "Explain dietary management of GERD, peptic ulcer disease, and dumping syndrome.",
        "Name three gluten-containing grains to exclude and five safe Kenyan staples for celiac disease.",
        "Compare the low-fibre diet in an acute IBD flare vs high-fibre diet in remission/constipation.",
    ])

    # TOPIC 9: Inborn Errors of Metabolism, Allergies & Intolerances (COMBINED pp. 81–85 + Krause)
    _topic_header(hb, subs[9])
    add_source_badge(
        hb,
        "Core IEM text adapted directly from COMBINED Diet Therapy Notes (pp. 81–85: MSUD, PKU, Galactosaemia, Fructosuria), "
        "enriched with verified Krause NCP IEM principles (PDF p. 912), UCD protein limits (PDF p. 926), "
        "and lactose tolerance guidance (6–12 g/day, PDF pp. 553, 562).",
        subs[9],
    )
    raw_t9 = extract_combined_raw(81, 86, r"TOPIC[\.\:]\s*INBORN ERRORS", r"TOPIC\s*:\s*WEIGHT MANAGEMENT")
    wc = render_combined_text(hb, raw_t9, "T9")
    stats["T9"] = f"COMBINED ({wc:,}w)"
    hb.add_h2("Food Allergies vs Food Intolerances")
    hb.add_figure(
        ASSETS / "fig6_allergy_vs_intolerance.png",
        "Figure 9.1: Key differences between immune-mediated food allergy and non-immune food intolerance.",
        width_mm=160,
    )
    hb.add_bullets([
        "Core IEM MNT Principles [Krause NCP, PDF p. 912]: (1) restrict toxic substrate precursor, (2) supplement deficient downstream product, (3) supplement enzymatic cofactor, (4) use an emergency sick-day regimen during illness [PNP 2nd Ed., PDF p. 242].",
        "Urea Cycle Disorders: Restrict dietary protein to 1–2 g/kg/day per tolerance + L-arginine (except arginase deficiency) + nitrogen-scavenging drugs [Krause NCP, PDF p. 926].",
        "Lactose Intolerance: Most lactose maldigesters tolerate 6–12 g/day with meals or as fermented dairy (mala, yogurt) and cheese [Krause NCP, PDF pp. 553, 562]; replace Ca/Vit D using omena and dark green leafy vegetables.",
        "Cow's Milk Protein Allergy (CMPA): Immune reaction to milk protein; breastfed infants continue breast milk while mother avoids dairy; formula-fed infants switch to extensively hydrolyzed or amino-acid formula.",
    ])
    _practical_box(hb, subs[9], [
        "Design a safe dietary substitution sheet for a child with (a) PKU, (b) galactosaemia, (c) CMPA, and (d) lactose intolerance using local Kenyan foods/formulas.",
    ])
    hb.add_review_box([
        "State four core MNT principles for managing inborn errors of metabolism.",
        "Differentiate between a true food allergy and a food intolerance with two examples of each.",
        "Explain why lactose-intolerant adults can often consume fermented milk or yogurt safely.",
    ])

    # TOPIC 10: Infancy & Childhood (verified Krause/PNP/LN_Pediatrics + COMBINED LBW reference)
    build_topic_10(hb, subs[10])
    stats["T10"] = "PNP/Krause/LN_Ped"

    # TOPIC 11: Emerging Issues & Trends
    build_topic_11(hb, subs[11])
    stats["T11"] = "KNEC/Kenya context"

    # APPENDIX: Medical Records (COMBINED pp. 1–8)
    hb.new_section("Appendix: Medical Records & Documentation")
    hb.add_topic_banner(
        "APPENDIX",
        "Medical Records & Clinical Documentation",
        "FROM COMBINED DIET THERAPY NOTES (pp. 1–8)",
    )
    add_source_badge(
        hb,
        "Preserved verbatim (cleaned) from COMBINED Diet Therapy Notes (pp. 1–8) — essential for hospital ward rounds, "
        "privacy compliance, and documenting ADIME/NCP nutrition notes in Kenya's hybrid paper/electronic record systems.",
    )
    raw_app = extract_combined_raw(1, 8, r"TOPIC\s*:\s*MEDICAL RECORDS", r"TOPIC\s*:\s*DIET MODIFICATION")
    wc = render_combined_text(hb, raw_app, "APP")
    hb.add_callout(
        "Confidentiality Rule — Medical Record Folders",
        ["Do NOT write medical diagnoses or clinical details on the outside of a patient's folder. Display only the patient's name, medical record number, and year of last attendance."],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )
    stats["APP"] = f"COMBINED ({wc:,}w)"

    # End Matter: Glossary & References
    build_end_matter(hb)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Diet Therapy I — Combined Edition.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    print("Section provenance:")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
