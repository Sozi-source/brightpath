"""Native DOCX-to-BrightPath compiler for 16.1.0 Diet Therapy I.

Reads directly from `COMBINED DIET THERAPY NOTES..docx` (NOT the flattened PDF!),
preserving EVERY native Word table (rows/columns/cells intact!), fixing typos,
repairing collapsed source Exchange List tables, rewriting stale cross-references,
splitting chunky walls of text into crisp 2-3 sentence paragraphs, enforcing a
uniform 4-level BrightPath hierarchy (L1 Topic Banner -> L2 FULL-CAPS Heading ->
L3 Title-Case Subheading -> L4 Short Prose / Lists / Styled Tables), and adding
verified clinical updates (Krause NCP, Nelms, KFCT 2018, Kenya MoH, PNP, LN Pediatrics)
plus all 10 approved minimal-color, high-clarity BrightPath diagrams.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph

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
SRC_DOCX = ROOT / "LECTURE NOTES" / "Diet Therapy & Clinical Nutrition" / "COMBINED DIET THERAPY NOTES..docx"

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
    ("Damping syndrome", "Dumping syndrome"),
    ("damping syndrome", "dumping syndrome"),
    ("electronical", "electronic"),
    ("general principals of meal planning", "general principles of meal planning"),
    ("principals of meal planning", "principles of meal planning"),
    ("MUSCULOSKELETOL", "MUSCULOSKELETAL"),
    ("SERVERE STRESS", "SEVERE STRESS"),
    ("nutritents", "nutrients"),
    ("nutriets", "nutrients"),
    ("deficieny", "deficiency"),
    ("diagonsis", "diagnosis"),
    ("irritates should be avoided", "irritants should be avoided"),
    ("Jejunostomy :", "Jejunostomy:"),
    ("Sub mucosa :", "Submucosa:"),
    ("Mucosa :", "Mucosa:"),
    ("10 0mls", "100 mL"),
    ("E.G FREQUENT", "E.G. FREQUENT"),
    ("Gastro esophageal", "Gastroesophageal"),
    ("2. CHO-54%", "CHO-54%"),
    ("2. INDIGESTION (dyspepsia)", "2. Indigestion (Dyspepsia)"),
    ("“SOAP format”(S=subjective", "“SOAP format” (S = subjective"),
    ("the preferences of the clients be", "the preferences of the client by"),
    ("dictated somewhat be the", "dictated somewhat by the"),
    ("infusion into blood count prior to digestion", "infusion directly into the bloodstream (bypassing digestion)"),
    ("These are risks associated with underfeeding or overfeeding. |:", "These are risks associated with underfeeding or overfeeding:"),
    ("Problem oriented medical records (POMd this may take the form of t be people familier with form the components of a medical report form).he patient e.g. medicaR)", "Problem-Oriented Medical Records (POMR): Records organized around each patient problem (e.g., medical report form)."),
    ("Catheter related complications which involve", "Catheter-Related Complications:"),
    ("Hepatibiliary", "Hepatobiliary"),
    ("mosm/L", "mOsm/L"),
    ("mosm/l", "mOsm/L"),
    ("mosm/g", "mOsm/g"),
    ("mosm/me", "mOsm/mEq"),
    ("oduor", "odour"),
    ("Other esophagus problem: Esophagitis-This refers to the inflammation of the esophagus usually caused by GERD",
     "Esophagitis: Inflammation of the esophagus, usually caused by GERD."),
    ("Drug – A substance that is used as a medicine or narcotic.",
     "Drug: Any chemical substance that alters physiological or living processes in the body when taken."),
    ("Medicine – Something that treats, prevents or alleviates (provides relief from e.g. pain) the symptom of a disease.",
     "Medicine: A drug formulated and used in a controlled dose to prevent, diagnose, treat, or relieve the symptoms of a disease."),
    ("Narcotic – Drug taken for pleasure, numbness or reduce pain and extensive use can lead to addiction.",
     "Narcotic: A controlled substance (such as an opioid) that relieves severe pain and causes drowsiness or numbness; prolonged or unsupervised use can lead to dependence and addiction."),
    ("Drug abuse – Excessive use of a drug.",
     "Drug abuse: The harmful, non-medical, or excessive use of a drug or medication in a way that endangers health or daily functioning."),
]

DROP_PATTERNS = [
    r"^BY\s+OSONGA.*$",
    r"^Remember:\s*MEDICAL INFORMATION SHOULD NOT BE.*$",
    r"^RECORDED ON THE FOLDER\.?$",
    r"^Figure\s*\d*\s*:\s*(Different route|Administration of parenteral|Simple Basic Meal|Model Plate|Plate Formats|Choice of route|The Zimbabwe Hand Jive).*$",
    r"^Figure\s+\d+\s+(below shows|below illustrates|shows a sample plate|shows plates|illustrates).*$",
    r"^Sample Basic Meal$",
    r"^Planning Guide$",
    r"^Model Plate$",
    r"^Plate Formats Usually Seen$",
    r"^Starch\s*/\s*cereal\s+Protein$",
    r"^Rich in starch/cereals,\s*low in vegetables.*$",
    r"^Diagram$",
    r"^Difference$",
    r"^pg\.\s*\d+$",
    r"^Page\s+\d+\s+of\s+\d+$",
    r"^DIET THERAPY$",
    r"^UNIT III:\s*MEDICAL RECORDS$",
    r"^Source:\s*JPEN\s*\d+.*$",
    r"^_{3,}$",
    r"^-{4,}$",
]

# Promote specific bold/Title-Case headings to FULL-CAPS L2 section headers
FORCE_L2_BY_TOPIC: dict[int, set[str]] = {
    4: {
        "enteral and parenteral nutrition",
        "enteral nutrition",
        "parenteral nutrition",
        "complications of parenteral nutrition",
        "parenteral nutrition formulations",
    },
    6: {
        "the six exchange list",
        "the six exchange lists",
        "procedure for calculating diets using exchange lists",
        "signal system: principle of healthy food choices and cooking methods",
        "hand jive",
    },
    8: {
        "2. esophagus problem/disorders",
        "3. problems of the stomach and duodenum",
        "4. disorders of the small intestine",
        "disorders of the large intestine",
    },
}

# Force un-bolded subsection titles in source DOCX to render as distinct labeled H3 headings
FORCE_H3_LABELS: dict[str, str] = {
    "indications for enteral nutrition": "Indications for Enteral Nutrition",
    "advantages of enteral nutrition": "Advantages of Enteral Nutrition",
    "routes of administration of parenteral nutrition": "Routes of Administration of Parenteral Nutrition",
    "examples of parenteral nutritional formulations": "Examples of Parenteral Nutritional Formulations",
    "peripheral access routes": "a) Peripheral Access Routes",
    "central venous access": "b) Central Venous Access",
    "calculating the nutrient content of intra venous (iv) formulas": "Calculating the Nutrient Content of Intravenous (IV) Formulas",
    "monitoring of parenteral nutrition": "Monitoring of Parenteral Nutrition",
    "wean pn gradually": "Weaning Off Parenteral Nutrition",
}

# Nested mini-headings inside an L3 topic -> softer L4 (bold charcoal, no ▸ marker) for graduated visual weight
H4_NESTED_RE = re.compile(
    r"^(advantages|advantages of .+|disadvantages|disadvantages of .+|"
    r"indications|contraindications|causes|causes of .+|other causes|other non-infectious causes|"
    r"symptoms|symptoms of .+|signs and symptoms|signs|"
    r"management|management of .+|dietary management|medical therapy|nutrition therapy|"
    r"aims|aims of .+|goals|purpose|prevention|treatment|"
    r"nutritional implications|nutrition implications.*|"
    r"definition of terms|lifestyle|lifestyle habits|precautions)$",
    re.I,
)

# Never treat these inline label prefixes as H3 subheadings
NOT_H3_PREFIXES = (
    "gastrostomy:",
    "jejunostomy:",
    "protein source:",
    "cho source:",
    "lipids (fat) source:",
    "example:",
    "source:",
    "nb:",
    "note:",
    "mucosa:",
    "submucosa:",
    "symptoms:",
    "▪",
    "•",
)


def rewrite_stale_refs(s: str) -> str:
    """Clean outdated Table/Figure numbers inherited from the 330-page source doc."""
    s = re.sub(r"Table\s+24\s+below\s+provides", "The table below provides", s, flags=re.I)
    s = re.sub(r"Table\s+32\s+below\s+shows", "The table below shows", s, flags=re.I)
    s = re.sub(
        r"Table\s+37\s+and\s+38\s+provides\s+a\s+summary[^.]*\.",
        "The two tables below summarize gastrointestinal and other medical complications of tube feeding.",
        s,
        flags=re.I,
    )
    s = re.sub(r"Table\s+40\s+below\s+shows", "The table below shows", s, flags=re.I)
    s = re.sub(
        r"Table\s+45\s+shows\s+examples\s+of\s+parenteral\s+formula\s+feeds\.\s*Table\s+46\s+on\s+the\s+other\s+hand,\s*shows",
        "The tables below show examples of adult parenteral formula feeds and",
        s,
        flags=re.I,
    )
    s = re.sub(r"Table\s+47\s+below\s+provides", "The table below provides", s, flags=re.I)
    s = re.sub(r"Table\s+63\s*:", "Table 6.3:", s, flags=re.I)
    s = re.sub(r"\btable\s+63\b", "Table 6.3", s, flags=re.I)
    s = re.sub(
        r"Figure\s+15\s+below\s+shows\s+how\s+a\s+sample\s+basic\s+meal\s+should\s+appear\s+in\s+the\s+plate\s+for\s+a\s+normal\s+healthy\s+individual\.?",
        "",
        s,
        flags=re.I,
    )
    s = re.sub(
        r"The\s+Zimbabwe\s+hand\s+jive\s+shown\s+in\s+figure\s+14\s+below,\s*suggested\s+by\s+Dr\s+K\s+Mawji,\s*illustrates",
        "The Zimbabwe Hand Jive (suggested by Dr K. Mawji) illustrates",
        s,
        flags=re.I,
    )
    return s


def clean_str(s: str) -> str:
    s = (
        s.replace("\xa0", " ")
        .replace("\uf0b7", "• ")
        .replace("\uf0a7", "• ")
        .replace("\uf0fc", "• ")
        .replace("\uf0d8", "• ")
        .replace("\uf071", "• ")
        .replace("\uf097", "• ")
    )
    s = re.sub(r"[\uf000-\uf8ff]", "", s)
    for bad, good in TYPO_FIXES:
        s = s.replace(bad, good)
    s = re.sub(r"\bBY\s+OSONGA\b", "", s, flags=re.I)
    s = re.sub(r"\bCauses\s+Conditions\s+that\s+can\s+cause\s+sinus\s+blockage\s+include\s*:", "Conditions that can cause sinus blockage include:", s, flags=re.I)
    s = re.sub(r"Top\s+of\s+Form|Bottom\s+of\s+Form", "", s, flags=re.I)
    s = re.sub(r"\bPage\s+\d+\s+of\s+\d+\b", "", s, flags=re.I)
    s = re.sub(r"\be\.g\s+", "e.g. ", s)
    s = rewrite_stale_refs(s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def split_chunky_para(text: str, max_words: int = 52) -> list[str]:
    """Split long walls of text (>max_words) cleanly at sentence boundaries into crisp 2-3 sentence paragraphs."""
    words = text.split()
    if len(words) <= max_words:
        return [text]
    sentences = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", text)
    if len(sentences) <= 1:
        return [text]
    out, cur, cur_w = [], [], 0
    for sent in sentences:
        sw = len(sent.split())
        if cur and cur_w + sw > max_words:
            out.append(" ".join(cur))
            cur = [sent]
            cur_w = sw
        else:
            cur.append(sent)
            cur_w += sw
    if cur:
        out.append(" ".join(cur))
    return out


def _ensure_cell_sentence_period(text: str, is_bullet: bool) -> str:
    """Ensure bullet points and sentence-like table entries end cleanly with a full stop."""
    t = text.strip()
    if not t:
        return t
    # Replace trailing comma or semicolon with full stop on bullet/sentence items
    if is_bullet and t.endswith((",", ";")):
        t = t[:-1].rstrip() + "."
        return t
    if t.endswith((".", "!", "?", ":")):
        return t
    # Skip short labels, ratios, units, or concentrations (e.g., "5% (50g AA/L)", "200ml, 500ml bottles")
    words = t.split()
    looks_like_measure = bool(re.match(r"^[\d\s\-–/.,%()<>±+=×]+(g|mg|µg|mcg|kg|ml|mL|L|kcal|cal|mOsm|mmol|IU|AA/L|hrs?|h|days?|wk|mo|%)?$", t, re.I))
    if is_bullet:
        if not looks_like_measure and re.search(r"[A-Za-z]", t):
            return t + "."
        return t
    # Non-bullet prose inside a cell: add full stop when it clearly reads like a sentence (>= 6 words)
    if len(words) >= 6 and not looks_like_measure and not re.search(r"\b(bottles?|bags?|vials?|ampoules?|sachets?|tablets?)$", t, re.I):
        return t.rstrip(",;") + "."
    return t


def extract_clean_table(tbl: Table) -> tuple[list[str], list[list[str]]] | None:
    """Convert a native Word table into deduplicated clean (headers, rows), preserving bullets & line breaks."""
    raw_rows: list[list[str]] = []
    for r_idx, row in enumerate(tbl.rows):
        cells = []
        prev_tc = None
        for cell in row.cells:
            if cell._tc is prev_tc:
                cells.append("")
                continue
            prev_tc = cell._tc
            is_header_row = (r_idx == 0)
            parts: list[str] = []
            for p in cell.paragraphs:
                raw_t = clean_str(p.text)
                if not raw_t:
                    continue
                if is_header_row:
                    parts.append(raw_t)
                    continue
                is_bul = has_list_xml(p) or raw_t.startswith(("• ", "- ", "▪ "))
                if raw_t.startswith(("• ", "- ", "▪ ")):
                    raw_t = raw_t[2:].strip()
                raw_t = _ensure_cell_sentence_period(raw_t, is_bullet=is_bul)
                parts.append(f"▪ {raw_t}" if is_bul else raw_t)
            ct = " ".join(parts) if is_header_row else "\n".join(parts)
            cells.append(ct)
        if any(c for c in cells):
            raw_rows.append(cells)
    if not raw_rows:
        return None
    ncols = max(len(r) for r in raw_rows)
    keep_cols = [j for j in range(ncols) if any(j < len(r) and r[j] for r in raw_rows)]
    if not keep_cols:
        return None
    norm = [[r[j] if j < len(r) else "" for j in keep_cols] for r in raw_rows]
    first_joined = " ".join(norm[0]).upper()
    if "M A R G I N" in first_joined or "TOP MARGIN 1 CM" in first_joined:
        return None
    if len(norm[0]) == 1 and len(norm) == 1:
        return None
    if len(norm) == 1:
        return (norm[0], [])
    return (norm[0], norm[1:])


def compute_col_widths(headers: list[str], rows: list[list[str]], total_mm: float = 166.0) -> list[float]:
    ncols = len(headers)
    if ncols == 1:
        return [total_mm]
    weights = []
    for j in range(ncols):
        max_len = len(headers[j])
        for r in rows[:25]:
            if j < len(r):
                max_len = max(max_len, min(len(r[j]), 90))
        weights.append(max(max_len, 10) ** 0.65)
    s = sum(weights)
    widths = [max(14.0, total_mm * w / s) for w in weights]
    scale = total_mm / sum(widths)
    return [round(w * scale, 1) for w in widths]


def render_clean_kenyan_exchange_table(hb: BrightPathHandbook) -> None:
    """Replace the collapsed source Exchange List table (where 12 '15's were merged in 1 cell)
    with a crisp, properly separated Kenyan Exchange List harmonized to Krause App. 27."""
    hb.add_table_caption("Table 6.1: Kenyan Food Exchange List")
    hb.add_table(
        ["Exchange Group", "Kenyan Portion Size (1 Serving)", "Weight / Vol", "Carbohydrate (g)", "Protein (g)", "Fat (g)", "kcal"],
        [
            ["Starch (Staples)", "1/3 cup ugali, arrowroots, or cassava; 1/2 cup cooked rice, pasta, sweet/Irish potato, cooked banana, or porridge; 1 slice bread; 1/2 chapatti", "~30 g dry / 1/2 cup", "15", "2–3", "0–1", "80"],
            ["Dried Beans (Starch + Lean Meat)*", "1/2 cup cooked dried kidney beans, njahi, or lentils", "~90 g cooked", "15", "7", "0–1", "100"],
            ["Vegetables (Non-starchy)", "1/2 cup cooked sukuma wiki, cabbage, spinach, or terere; 1 cup raw salad vegetables", "100–150 g", "5", "2", "0", "25"],
            ["Fruits", "1 small apple, orange, or mango cheek; 3/4 cup diced fruit; 1/2 cup 100% pure fruit juice", "Varies (~120 g)", "15", "0", "0", "60"],
            ["Milk — Fat-free / Low-fat (1%)", "1 cup fresh skim/low-fat milk or plain yogurt", "240–250 mL", "12", "8", "0–3", "100"],
            ["Milk — Reduced-fat (2%)", "1 cup reduced-fat milk or plain yogurt", "240–250 mL", "12", "8", "5", "120"],
            ["Milk — Whole", "1 cup whole cow's milk or mala", "240–250 mL", "12", "8", "8", "160"],
            ["Meat / Protein — Lean", "Matchbox-size lean beef, fish fillet, skinless chicken, or 1/2 cup omena", "30 g cooked", "0", "7", "3", "55"],
            ["Meat / Protein — Medium Fat", "1 egg, medium-fat beef/goat, or 2 tbsp peanut butter (approx.)", "30 g cooked", "0", "7", "5", "75"],
            ["Meat / Protein — High Fat", "Fatty cuts of meat, sausages, or full-fat cheddar cheese", "30 g cooked", "0", "7", "8", "100"],
            ["Fats / Oils", "1 tsp cooking oil or margarine; 1/8 medium avocado; 10 large peanuts; 1 tbsp salad dressing", "5 g / 1 tsp", "0", "0", "5", "45"],
            ["Sugar (Discretionary)", "1 level tsp table sugar or honey", "5 g", "5", "0", "0", "20"],
        ],
        col_widths_mm=[31, 55, 20, 19, 15, 13, 13],
        font_size=7.4,
    )
    hb.add_para(
        "This table separates dried beans (higher protein: 7 g per serving) from starchy staples and reflects updated standard energy values for milk (100 / 120 / 160 kcal).",
        bold_lead="Note:",
        space_after=4.0,
    )


def render_clean_sample_exchange_plan(hb: BrightPathHandbook) -> None:
    """Replace the source table that had running totals stacked inside cells ('30 64', '60 124', '8 24')."""
    hb.add_table_caption("Table 6.2: Worked Example — Daily Exchange Plan (~1,200 kcal)")
    hb.add_table(
        ["#", "Exchange Group", "No. of Exchanges", "CHO (g)", "PRO (g)", "Fat (g)", "kcal"],
        [
            ["1", "Milk, reduced-fat (2%)", "2 exchanges", "24", "16", "10", "240"],
            ["2", "Vegetables (non-starchy)", "2 exchanges", "10", "4", "0", "50"],
            ["3", "Fruits", "3 exchanges", "45", "0", "0", "180"],
            ["4", "Starch / Bread", "4 exchanges", "60", "8", "0", "320"],
            ["5", "Meat / Protein, lean", "6 exchanges", "0", "42", "18", "330"],
            ["6", "Fat / Oil", "2 exchanges", "0", "0", "10", "90"],
            ["—", "TOTAL (Check)", "—", "139 g", "70 g", "38 g", "1,210 kcal*"],
        ],
        col_widths_mm=[10, 46, 30, 18, 18, 18, 26],
        font_size=7.9,
    )
    hb.add_para(
        "*Calculated using single-serving exchange values (15 g carbohydrate per fruit, 120 kcal per 2% milk, 80 kcal per starch, 55 kcal per lean meat). Check: (139 × 4) + (70 × 4) + (38 × 9) = 556 + 280 + 342 = 1,178 kcal (approximately 1,210 kcal by rounded exchange energy).",
        space_after=4.0,
    )


def get_body_stream(doc: Document) -> list[tuple[str, object]]:
    stream = []
    for child in doc.element.body:
        if child.tag == qn("w:p"):
            stream.append(("p", Paragraph(child, doc)))
        elif child.tag == qn("w:tbl"):
            stream.append(("t", Table(child, doc)))
    return stream


def find_topic_slices(stream: list[tuple[str, object]]) -> dict[str, list[tuple[str, object]]]:
    markers = []
    for i, (kind, obj) in enumerate(stream):
        if kind != "p":
            continue
        txt = clean_str(obj.text)
        if re.match(r"^TOPIC\s*[:\.]", txt, re.I):
            markers.append((i, txt))

    def idx_matching(pat: str) -> int:
        for idx, t in markers:
            if re.search(pat, t, re.I):
                return idx
        raise ValueError(f"Topic marker not found: {pat}")

    i_med = idx_matching(r"MEDICAL RECORDS")
    i_dm = idx_matching(r"DIET MODIFICATION")
    i_dni = idx_matching(r"DRUG.*NUTRIENT")
    i_dp = idx_matching(r"DIET PLANNING")
    i_ns = idx_matching(r"NUTRITION SUPPORT")
    i_iem = idx_matching(r"INBORN ERRORS")
    i_wm = idx_matching(r"WEIGHT MANAGEMENT")
    i_git = idx_matching(r"GASTRO\s*INTESTINAL")
    i_liv = idx_matching(r"LIVER DISEASES")

    return {
        "APP": stream[i_med + 1 : i_dm],
        "T2": stream[i_dm + 1 : i_dni],
        "T5": stream[i_dni + 1 : i_dp],
        "T6": stream[i_dp + 1 : i_ns],
        "T4": stream[i_ns + 1 : i_iem],
        "T9": stream[i_iem + 1 : i_wm],
        "T7": stream[i_wm + 1 : i_git],
        "T8": stream[i_git + 1 : i_liv],
    }


def is_bold_para(p: Paragraph) -> bool:
    runs = [r for r in p.runs if r.text.strip()]
    if not runs:
        return False
    bold_chars = sum(len(r.text.strip()) for r in runs if r.bold)
    total_chars = sum(len(r.text.strip()) for r in runs)
    return total_chars > 0 and (bold_chars / total_chars) >= 0.75


def has_list_xml(p: Paragraph) -> bool:
    pPr = p._p.pPr
    return pPr is not None and pPr.find(qn("w:numPr")) is not None


def render_native_slice(
    hb: BrightPathHandbook,
    items: list[tuple[str, object]],
    topic_num: int | None = None,
) -> tuple[int, int]:
    """Render native Word paragraphs & tables cleanly into BrightPath 4-level hierarchy."""
    wc = 0
    tc = 0
    bullets: list[str] = []
    force_l2 = FORCE_L2_BY_TOPIC.get(topic_num or -1, set())
    prev_was_table = False
    prev_was_l2 = False
    expect_list = False
    cur_bullet_style = "dot"
    seen_l2_keys: set[str] = set()

    def _infer_bullet_style(heading_text: str) -> str:
        ht = heading_text.lower()
        if re.search(r"\b(disadvantages?|contraindications?|complications?|avoid|risks?|risk factors?|limitations?|side effects?)\b", ht):
            return "dash"
        if re.search(r"\b(advantages?|aims?|goals?|prevention|management|diet therapy|nutrition therapy|allowed|include|recommended|benefits?)\b", ht):
            return "check"
        if re.search(r"\b(functions?|characteristics?|principles?|types?|indications?|criteria|sources?|features?|methods?|modes?|routes?|stages?|classes?)\b", ht):
            return "diamond"
        return "dot"

    list_h3_re = re.compile(
        r"^(characteristics of parenteral nutrition|contraindications|indications|"
        r"advantages|advantages of enteral nutrition|disadvantages|"
        r"catheter-related complications|macronutrient complications|"
        r"micronutrient related complications|management|"
        r"symptoms|symptoms of .+|signs and symptoms|signs|causes|causes of .+|"
        r"risk factors|risk factors of .+|clinical symptoms|complications|"
        r"complications associated with .+)$",
        re.I,
    )

    def flush_bullets():
        nonlocal bullets
        if bullets:
            hb.add_bullets(bullets, style=cur_bullet_style)
            bullets = []

    def emit_bullet_or_split(item: str):
        nonlocal wc
        # Split overly chunky bullets (>75 words) cleanly while preserving bullet alignment
        if len(item.split()) > 75:
            flush_bullets()
            chunks = split_chunky_para(item, 60)
            for idx, ch in enumerate(chunks):
                hb.add_bullets([ch], style=cur_bullet_style)
                wc += len(ch.split())
        else:
            bullets.append(item)
            wc += len(item.split())

    for kind, obj in items:
        if kind == "t":
            flush_bullets()
            expect_list = False
            parsed = extract_clean_table(obj)
            if not parsed:
                continue
            headers, rows = parsed
            h_join = " ".join(headers).lower()

            # Topic 6: replace collapsed Kenyan Exchange List (12 foods merged in 1 cell)
            if topic_num == 6 and "portion size per serving" in h_join and "kcal/serving" in h_join:
                render_clean_kenyan_exchange_table(hb)
                tc += 1
                prev_was_table = True
                continue

            # Topic 6: replace stacked-running-total worked example table
            if topic_num == 6 and "calories kcal" in h_join and "measure" in h_join:
                render_clean_sample_exchange_plan(hb)
                tc += 1
                prev_was_table = True
                continue

            # Topic 4: add clear sub-labels if two tables sit back-to-back
            if prev_was_table and topic_num == 4:
                if "composition" in h_join and "100g" in h_join:
                    hb.add_table_caption("Table 4.7b: Adult & Specialty Enteral Feed Formulations")
                elif "lipid emulsions" in h_join:
                    hb.add_table_caption("Table 4.11b: Parenteral Lipid Emulsions")

            # Appendix: label folder layout diagram table cleanly
            if topic_num is None and "number tab" in h_join:
                hb.add_h3("Illustration: Standard Medical Record Folder Layout")

            if not rows:
                txt = "  |  ".join(h for h in headers if h)
                if txt:
                    for ch in split_chunky_para(txt, 52):
                        hb.add_para(ch)
                        wc += len(ch.split())
                prev_was_table = False
                continue

            ncols = len(headers)
            widths = compute_col_widths(headers, rows)
            fs = 7.5 if ncols >= 5 else (7.9 if ncols == 4 else 8.2)
            hb.add_table(headers, rows, col_widths_mm=widths, font_size=fs)
            tc += 1
            wc += sum(len(c.split()) for r in ([headers] + rows) for c in r)
            prev_was_table = True
            continue

        # Paragraph
        p: Paragraph = obj
        txt = clean_str(p.text)
        if not txt:
            continue
        if any(re.match(pat, txt, re.I) for pat in DROP_PATTERNS):
            continue

        prev_was_table = False
        is_xml_num = has_list_xml(p)
        style_name = (p.style.name or "").lower()
        is_style_h = style_name.startswith("heading")
        bold = is_bold_para(p)
        letters = [c for c in txt if c.isalpha()]
        upper_ratio = (sum(1 for c in letters if c.isupper()) / len(letters)) if letters else 0
        txt_lower = txt.lower().rstrip(":")

        # Special split: SOAP format 92w wall in Medical Records Appendix -> crisp intro + 4 bullets
        if txt.startswith("Progress notes/care plan for the treatment of the patients") and "SOAP format" in txt:
            flush_bullets()
            hb.add_para(
                "Progress notes and patient care plans are written in a standardized format known as the SOAP format:"
            )
            hb.add_bullets([
                "S — Subjective: Chief complaint, history of present illness, how the patient feels, and reported symptoms.",
                "O — Objective: Findings from physical examination, laboratory tests, X-ray reports, and other healthcare team reports.",
                "A — Assessment: Clinical diagnosis and interpretation of the patient’s problem.",
                "P — Plan: Treatment or management plan; for nutritional care, specific goals and objectives must be established.",
            ], style="diamond")
            wc += 70
            continue

        # Special split: "Parenteral nutrition in infants Very preterm infants..."
        if txt.startswith("Parenteral nutrition in infants Very preterm infants"):
            flush_bullets()
            hb.add_h3("Parenteral Nutrition in Infants")
            rest = txt.replace("Parenteral nutrition in infants ", "", 1)
            for ch in split_chunky_para(rest, 50):
                hb.add_para(ch)
                wc += len(ch.split())
            continue

        # Special: clean muted citation line ("Source: JPEN 1998")
        if re.match(r"^Source\s*:", txt, re.I):
            flush_bullets()
            hb.add_para(txt, space_after=4.5)
            wc += len(txt.split())
            continue

        # Special: uniformly prefix "Table1:", "Table 2:", etc. as "Table 4.1: ..."
        m_tbl_cap = re.match(r"^Table\s*(\d{1,2})\s*:\s*(.+)$", txt, re.I)
        if m_tbl_cap and topic_num is not None:
            flush_bullets()
            num = m_tbl_cap.group(1)
            title = m_tbl_cap.group(2).strip()
            hb.add_table_caption(f"Table {topic_num}.{num}: {title}")
            wc += len(txt.split())
            continue

        # 0. Explicitly forced L2 FULL-CAPS section headers for uniform hierarchy
        if txt_lower in force_l2 and ((not is_xml_num) or upper_ratio >= 0.85):
            flush_bullets()
            expect_list = False
            l2_key = txt.upper().rstrip(":")
            if l2_key in seen_l2_keys:
                continue
            seen_l2_keys.add(l2_key)
            cur_bullet_style = _infer_bullet_style(txt)
            hb.add_h2(l2_key)
            prev_was_l2 = True
            wc += len(txt.split())
            continue

        # Special split: "Symptoms as in GERD" inside Hiatal Hernia
        if txt_lower == "symptoms as in gerd":
            flush_bullets()
            hb.add_h4("Symptoms")
            emit_bullet_or_split("As in GERD.")
            expect_list = False
            continue

        # Special: Gastrostomy / Jejunostomy surgical access lines -> clean bullets with full stops
        if txt_lower.startswith(("gastrostomy:", "jejunostomy:")):
            emit_bullet_or_split(_ensure_cell_sentence_period(txt, is_bullet=True))
            continue

        # 0b. Explicitly forced H3/H4 labeled subsections (for headings that weren't bold in source DOCX)
        if txt_lower in FORCE_H3_LABELS:
            flush_bullets()
            lbl = FORCE_H3_LABELS[txt_lower]
            if H4_NESTED_RE.match(lbl):
                hb.add_h4(lbl)
            else:
                hb.add_h3(lbl)
            cur_bullet_style = _infer_bullet_style(lbl)
            expect_list = bool(list_h3_re.match(lbl))
            wc += len(txt.split())
            continue

        # 1. Topic 2 numbered diet modification headings (1..8) -> ALL uniform FULL-CAPS L2!
        m_t2_h2 = re.match(r"^(\d+)\.\s+(MODIFICATION\b.+|MODIFY\b.+)$", txt, re.I)
        if topic_num == 2 and m_t2_h2 and len(txt) <= 105:
            flush_bullets()
            expect_list = False
            hb.add_h2(f"{m_t2_h2.group(1)}.  {m_t2_h2.group(2).strip().upper()}")
            wc += len(txt.split())
            continue

        # 1a. General fused-heading splitter (prefix: "3. ALL-CAPS HEADING This refers to...")
        m_pre_fused = re.match(r"^(\d+\.\s*[A-Z][A-Z/\-\s()]{5,70}?)\s+([A-Z][a-z].{15,})$", txt)
        if m_pre_fused and not is_xml_num:
            h_part = m_pre_fused.group(1).strip()
            p_part = m_pre_fused.group(2).strip()
            m_hn = re.match(r"^(\d+)\.\s*(.+)$", h_part)
            if m_hn:
                flush_bullets()
                expect_list = False
                hb.add_h2(f"{m_hn.group(1)}.  {m_hn.group(2).strip().upper()}")
                wc += len(h_part.split())
                for ch in split_chunky_para(p_part, 52):
                    hb.add_para(ch)
                    wc += len(ch.split())
                continue

        # 1a-ii. General fused-heading splitter (suffix: "...not sharing needles 2.LIVER CIRRHOSIS/ SCARRING (FIBROSIS)")
        m_suf_fused = re.match(r"^(.{12,}?[a-z0-9\)\].])\s+(\d+\.\s*[A-Z][A-Z/\-\s()]{5,70})$", txt)
        if m_suf_fused and not is_xml_num:
            p_part = m_suf_fused.group(1).strip()
            h_part = m_suf_fused.group(2).strip()
            if not p_part.endswith((".", "!", "?", ":")):
                p_part += "."
            m_hn = re.match(r"^(\d+)\.\s*(.+)$", h_part)
            if m_hn:
                flush_bullets()
                expect_list = False
                for ch in split_chunky_para(p_part, 52):
                    hb.add_para(ch)
                    wc += len(ch.split())
                hb.add_h2(f"{m_hn.group(1)}.  {m_hn.group(2).strip().upper()}")
                wc += len(h_part.split())
                continue

        # 1b. Explicit numbered ALL-CAPS major section heading
        m_num_h2 = re.match(r"^(\d+)[\.\)]\s+(.+)$", txt)
        if m_num_h2 and upper_ratio >= 0.85 and 4 <= len(txt) <= 105 and not txt.endswith((".", ",", ";")):
            flush_bullets()
            expect_list = False
            hb.add_h2(f"{m_num_h2.group(1)}.  {m_num_h2.group(2).strip().upper()}")
            wc += len(txt.split())
            continue

        # 2. Explicit ALL-CAPS major heading (unnumbered) — never promote math equations (=) or tiny labels!
        if (
            not is_xml_num
            and "=" not in txt
            and upper_ratio >= 0.88
            and 4 <= len(txt) <= 95
            and not txt.endswith((".", ",", ";"))
            and not re.match(r"^(CHO|PRO|FAT|CH0|HBV|GFR)[-\s=]", txt)
            and not txt.startswith("▪")
            and not txt.startswith("•")
        ):
            flush_bullets()
            expect_list = False
            if len(txt) >= 14 or any(
                k in txt
                for k in [
                    "DIET", "DISEASE", "DISORDER", "NUTRITION", "ENTERAL", "PARENTERAL",
                    "MANAGEMENT", "MODIFICATION", "PLANNING", "WEIGHT", "OBESITY",
                    "UNDERWEIGHT", "ALLERG", "INTOLERAN",
                ]
            ):
                l2_key = txt.upper().rstrip(":")
                if l2_key in seen_l2_keys:
                    continue
                seen_l2_keys.add(l2_key)
                hb.add_h2(txt.upper())
            else:
                if topic_num == 6 and txt.upper().rstrip(":") == "HAND JIVE":
                    if "HAND JIVE" in seen_l2_keys:
                        continue
                    seen_l2_keys.add("HAND JIVE")
                hb.add_h3(txt.title())
            wc += len(txt.split())
            continue

        # 3. Bold or Word-Heading subheading (Title Case, concise, NOT inline label/formula/source)
        is_excluded_h3 = txt_lower.startswith(NOT_H3_PREFIXES) or ("=" in txt) or bool(re.match(r"^\d+/\d+\s*[xX×]", txt))
        if (
            not is_xml_num
            and not is_excluded_h3
            and (is_style_h or bold)
            and 3 <= len(txt) <= 90
            and not txt.endswith((".", ",", ";"))
            and not txt.startswith(("•", "a.", "b.", "c.", "d.", "e.", "f."))
        ):
            flush_bullets()
            clean_h = txt.rstrip(":")
            if H4_NESTED_RE.match(clean_h):
                hb.add_h4(clean_h)
            else:
                hb.add_h3(clean_h)
            cur_bullet_style = _infer_bullet_style(clean_h)
            expect_list = bool(list_h3_re.match(clean_h))
            wc += len(txt.split())
            continue

        # 4. Explicit bullet char
        if txt.startswith("• ") or txt.startswith("- "):
            emit_bullet_or_split(_ensure_cell_sentence_period(txt[2:].strip(), is_bullet=True))
            continue

        # Check explicit numeric/alpha prefix (preserve exact original label!)
        m_num = re.match(r"^(\d+|[a-zA-Z]|[ivx]{1,4})[\.\)]\s+(.+)$", txt)
        if m_num and len(m_num.group(1)) <= 3 and m_num.group(1).lower() not in {"eg", "ie", "dr", "mr", "vs"}:
            flush_bullets()
            expect_list = False
            lbl = f"{m_num.group(1)}."
            rest = m_num.group(2).strip()
            parts = split_chunky_para(rest, 52)
            hb.add_numbered_raw(lbl, parts[0])
            for extra in parts[1:]:
                hb.add_para(extra)
            wc += len(rest.split())
            continue

        if is_xml_num:
            # Global Rule A: Split trailing fused mini-heading glued onto end of bullet (e.g. "Drugs and supplements. Complications")
            m_tail_h = re.match(
                r"^(.{4,}?)\.\s+(Complications|Symptoms|Causes|Management|Prevention|Treatment|Diagnosis|Risk factors|Aims|Goals|Types|Nutritional implications)\.?$",
                txt,
                re.I,
            )
            if m_tail_h:
                emit_bullet_or_split(_ensure_cell_sentence_period(m_tail_h.group(1).strip(), is_bullet=True))
                flush_bullets()
                h_txt = m_tail_h.group(2).strip().title()
                hb.add_h4(h_txt)
                expect_list = True
                prev_was_l2 = False
                continue
            # Global Rule B: Real ALL-CAPS section heading accidentally carrying Word bullet XML -> promote to L2!
            if upper_ratio >= 0.88 and len(txt) >= 12 and "=" not in txt and not txt.endswith((",", ";")):
                flush_bullets()
                expect_list = False
                hb.add_h2(txt.upper().rstrip(".:"))
                prev_was_l2 = True
                wc += len(txt.split())
                continue
            # Only unwrap a Word-bulleted prose definition when it sits IMMEDIATELY after an L2/L3 heading
            # (never kick a bullet out of the middle of a sibling bullet list, which causes margin zig-zag!).
            sents_xml = [s for s in re.split(r"(?<=[.!?])\s+(?=[A-Z])", txt) if s.strip()]
            if prev_was_l2 and not bullets and len(sents_xml) >= 2 and len(txt.split()) >= 24:
                flush_bullets()
                prev_was_l2 = False
                for ch in split_chunky_para(txt, 52):
                    hb.add_para(ch)
                    wc += len(ch.split())
                continue
            prev_was_l2 = False
            emit_bullet_or_split(_ensure_cell_sentence_period(txt, is_bullet=True))
            continue

        # 4b. Un-bulleted items following a colon lead-in ("as follows:") or list-type H3 heading!
        if expect_list:
            w_cnt = len(txt.split())
            is_new_leadin = txt.endswith(":") and w_cnt <= 14
            is_single_sent = len([s for s in re.split(r"(?<=[.!?])\s+(?=[A-Z])", txt) if s.strip()]) <= 1
            is_list_item = (
                not is_new_leadin
                and not txt.startswith("Problem-Oriented Medical Records")
                and not txt.startswith("Esophagitis:")
                and is_single_sent
                and (
                    w_cnt <= 22
                    or (not txt.endswith((".", "!", "?")) and w_cnt <= 28)
                )
            )
            if is_new_leadin:
                flush_bullets()
                hb.add_para(txt)
                wc += w_cnt
                expect_list = True
                continue
            if is_list_item:
                emit_bullet_or_split(_ensure_cell_sentence_period(txt, is_bullet=True))
                continue
            expect_list = False

        # 5. Plain body paragraph — auto-split any chunky >52-word wall into crisp 2-3 sentence paragraphs!
        flush_bullets()
        prev_was_l2 = False
        if txt.endswith(":") and re.search(r"(as follows|following|ways|categories|conditions|steps|include|types|are)\s*:$", txt, re.I):
            expect_list = True
        chunks = split_chunky_para(txt, 52)
        for ch in chunks:
            m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)]{2,36})\s*(?::|–|—)\s+(.+)$", ch)
            if m_def and len(m_def.group(1).split()) <= 5:
                hb.add_para(m_def.group(2), bold_lead=m_def.group(1) + ":")
            else:
                hb.add_para(ch)
            wc += len(ch.split())

    flush_bullets()
    return wc, tc


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "16.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    print(f"Loading native DOCX source: {SRC_DOCX.name}...")
    src_doc = Document(str(SRC_DOCX))
    stream = get_body_stream(src_doc)
    slices = find_topic_slices(stream)

    hb = BrightPathHandbook(
        unit_code=unit["syllabus_code"],
        unit_title=unit["title"],
        module_label="Module I",
        subtitle="Complete Digital Lecture Notes  ·  Diploma in Nutrition and Dietetics",
        hours_text=f"{unit['nominal_hours']} Nominal Hours  ({unit['theory_hours']} Theory  ·  {unit['practical_hours']} Practical)",
    )

    add_overview(hb, unit)
    stats = {}

    # Topic 1
    build_topic_1(hb, subs[1])
    stats["T1"] = "Verified module"

    # Topic 2: Diet Modification
    _topic_header(hb, subs[2])
    wc, tc = render_native_slice(hb, slices["T2"], topic_num=2)
    stats["T2"] = f"{wc:,}w, {tc} native tables"
    _practical_box(hb, subs[2], [
        "Modify a standard Kenyan hospital meal (ugali, sukuma wiki, beef stew, ripe banana, tea) into clear liquid, full liquid, soft low-sodium, and high-energy/high-protein versions; identify any nutrient gaps.",
    ])
    hb.add_review_box([
        "Differentiate between qualitative and quantitative diet modification with examples.",
        "List five factors that determine dietary modification for a hospitalized patient.",
        "Why should a clear liquid diet never be used alone for more than 48 hours?",
    ])

    # Topic 3
    build_topic_3(hb, subs[3])
    stats["T3"] = "Verified module"

    # Topic 4: Nutrition Support
    _topic_header(hb, subs[4])
    hb.add_figure(
        ASSETS / "fig3_en_pn_decision.png",
        "Figure 4.1: Decision algorithm for choosing Oral, Enteral (EN), or Parenteral (PN) nutrition support.",
        width_mm=160,
    )
    hb.add_figure(
        ASSETS / "fig4_2_enteral_routes.jpg",
        "Figure 4.2: Anatomical placement of NG, ND, NJ, PEG, and PEJ enteral feeding tubes.",
        width_mm=118,
    )
    wc, tc = render_native_slice(hb, slices["T4"], topic_num=4)
    stats["T4"] = f"{wc:,}w, {tc} native tables"
    hb.add_callout(
        "Key Safety Standards — Enteral & Parenteral Nutrition",
        [
            "• Peripheral PN (PPN) Osmolarity: Maximum 800–900 mOsm/kg [Krause NCP, p. 218 / PDF p. 240].",
            "• EN Formula Hang Time: Open system = 4 hours; Closed system = 24–48 hours per manufacturer [Krause NCP, p. 215 / PDF p. 237]; blenderized ≤2 h [Lecturer Review].",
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

    # Topic 5: Drug–Nutrient Interactions
    _topic_header(hb, subs[5])
    wc, tc = render_native_slice(hb, slices["T5"], topic_num=5)
    stats["T5"] = f"{wc:,}w, {tc} native tables"
    hb.add_h2("High-Yield Clinical Drug–Nutrient & Food–Drug Summary")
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

    # Topic 6: Diet Planning
    _topic_header(hb, subs[6])
    wc, tc = render_native_slice(hb, slices["T6"], topic_num=6)
    stats["T6"] = f"{wc:,}w, {tc} tables (incl. cleaned Exchange List)"
    hb.add_h2("Kenyan Food Composition Reference (per 100 g edible)")
    hb.add_table(
        ["Food Code & Name", "kcal", "Protein (g)", "Fat (g)", "Carbohydrate (g)", "Fibre (g)", "Calcium (mg)", "Iron (mg)", "Zinc (mg)"],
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
        col_widths_mm=[48, 11, 16, 12, 21, 14, 16, 14, 14],
        font_size=7.5,
    )
    hb.add_h2("Standard Food Exchange Macronutrient Summary")
    hb.add_table(
        ["Exchange Group", "Carbohydrate (g)", "Protein (g)", "Fat (g)", "Energy (kcal)"],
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

    # Topic 7: Weight Management
    _topic_header(hb, subs[7])
    hb.add_figure(
        ASSETS / "fig5_who_bmi_chart.png",
        "Figure 7.1: WHO adult BMI classification continuum with clinical risk bands.",
        width_mm=160,
    )
    wc, tc = render_native_slice(hb, slices["T7"], topic_num=7)
    stats["T7"] = f"{wc:,}w, {tc} native tables"
    _practical_box(hb, subs[7], [
        "Calculate BMI, REE (Mifflin–St Jeor or Harris–Benedict), TEE, and safe 500 kcal deficit target for one obese adult and +300–500 kcal surplus plan for one underweight adult.",
    ])
    hb.add_review_box([
        "Outline five theories explaining body-weight regulation.",
        "State the WHO BMI cut-offs and waist-circumference risk thresholds for men and women.",
        "List four dietary strategies to safely support weight gain in an underweight adult.",
    ])

    # Topic 8: GIT Diseases
    _topic_header(hb, subs[8])
    hb.add_figure(
        ASSETS / "fig8_1_git_clinical_sites.jpg",
        "Figure 8.1: Anatomical overview of the gastrointestinal tract highlighting key therapeutic disorder sites.",
        width_mm=134,
    )
    wc, tc = render_native_slice(hb, slices["T8"], topic_num=8)
    stats["T8"] = f"{wc:,}w, {tc} native tables"
    _practical_box(hb, subs[8], [
        "Formulate a 1-day Kenyan menu for (a) acute peptic ulcer disease, (b) celiac disease (wheat, barley, rye strictly excluded [Krause NCP, PDF pp. 90, 157]), and (c) chronic constipation.",
    ])
    hb.add_review_box([
        "Explain dietary management of GERD, peptic ulcer disease, and dumping syndrome.",
        "Name three gluten-containing grains to exclude and five safe Kenyan staples for celiac disease.",
        "Compare the low-fibre diet in an acute IBD flare vs high-fibre diet in remission/constipation.",
    ])

    # Topic 9: IEMs, Allergies & Intolerances
    sub9 = dict(subs[9])
    sub9["competence"] = sub9.get("competence", "").replace("ability to management", "ability to manage")
    _topic_header(hb, sub9)
    hb.add_h2("9.1  INTRODUCTION & KEY DEFINITIONS")
    hb.add_para(
        "Certain patients experience adverse health effects from ordinary foods because of inherited enzyme defects, immune reactions, or digestive limitations. Medical Nutrition Therapy (MNT) is the cornerstone of management for most inborn errors of metabolism and adverse reactions to food [Krause NCP, pp. 480, 890 / PDF pp. 502, 912].",
        space_after=4.0,
    )
    hb.add_para(
        "Most genetic metabolic disorders are inherited as autosomal-recessive traits (on non-sex chromosomes). The primary MNT goals are to maintain biochemical balance, support normal growth and development, and prevent acute metabolic crisis [Krause NCP, p. 890 / PDF p. 912].",
        space_after=5.0,
    )
    hb.add_table_caption("Table 9.1: Key Definitions — Inborn Errors of Metabolism & Adverse Food Reactions")
    hb.add_table(
        ["Term", "Clinical Definition"],
        [
            ["Inborn Error of Metabolism (IEM) / Genetic Metabolic Disorder", "An inherited condition resulting in the absence or reduced activity of a specific enzyme or cofactor needed for normal metabolism, causing substrate buildup or product deficiency [Krause NCP, p. 890 / PDF p. 912]."],
            ["Adverse Reaction to Food (ARF)", "An umbrella term covering both food allergies and food intolerances that produce distressing symptoms or adversely affect health [Krause NCP, Box 26-1, p. 480 / PDF p. 502]."],
            ["Food Allergy", "An immune-mediated adverse reaction to a food (usually a protein, glycoprotein, or hapten) in a sensitized person, triggering inflammatory mediators and clinical symptoms [Krause NCP, Box 26-1, p. 480 / PDF p. 502]."],
            ["Food Intolerance", "A non-immune adverse reaction to a food or additive resulting from inability to digest, absorb, or metabolize a food component (e.g., lactose intolerance) [Krause NCP, p. 481 / PDF p. 503]."],
            ["Food Sensitivity", "A generic umbrella term used when it is unclear whether a reaction is immune-mediated or caused by a biochemical or physiologic defect [Krause NCP, p. 481 / PDF p. 503]."],
            ["Atopy", "A genetic predisposition to produce excessive IgE antibodies against allergens, presenting as asthma, rhinoconjunctivitis, or eczema [Krause NCP, Box 26-1, p. 480 / PDF p. 502]."],
        ],
        col_widths_mm=[50, 116],
        font_size=8.0,
    )
    wc, tc = render_native_slice(hb, slices["T9"], topic_num=9)
    stats["T9"] = f"{wc:,}w, {tc} native tables"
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

    # Topic 10
    build_topic_10(hb, subs[10])
    stats["T10"] = "Verified module"

    # Topic 11
    build_topic_11(hb, subs[11])
    stats["T11"] = "Verified module"

    # Appendix: Medical Records
    hb.new_section("Appendix: Medical Records & Documentation")
    hb.add_topic_banner("APPENDIX", "Appendix: Medical Records & Clinical Documentation", "")
    wc, tc = render_native_slice(hb, slices["APP"], topic_num=None)
    hb.add_callout(
        "Confidentiality Rule — Medical Record Folders",
        ["Do NOT write medical diagnoses or clinical details on the outside of a patient's folder. Display only the patient's name, medical record number, and year of last attendance."],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )
    stats["APP"] = f"{wc:,}w, {tc} native tables"

    build_end_matter(hb)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Diet Therapy I — Master Edition.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
