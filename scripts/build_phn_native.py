"""Native DOCX-to-BrightPath compiler for KNEC 20.1.0 Principles of Human Nutrition.

Primary backbone: FOND_121.docx (Topics 1–8 + Topic 13), preserving all native Word tables
and lists, mapped 1:1 to KNEC 20.1.01–20.1.11 with dedicated Topics 5, 6, and 11 plus
3 crisp BrightPath diagrams on the locked Master A4 Template.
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

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
SRC_DOCX = ROOT / "BIOCHEMISTRY" / "FOND_121.docx"
ASSETS_PHN = ROOT / "POLISHED NOTES" / "_assets" / "phn"
ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"

TYPO_FIXES: list[tuple[str, str]] = [
    ("Under nutrition", "Undernutrition"),
    ("under nutrition", "undernutrition"),
    ("Over nutrition", "Overnutrition"),
    ("over nutrition", "overnutrition"),
    ("deficieny", "deficiency"),
    ("monosacharides", "monosaccharides"),
    ("0.8 gm.", "0.8 g"),
    ("gm.", "g"),
    ("Weight ( Kgs)", "Weight (kg)"),
    ("Height (m2)", "Height (m²)"),
    ("BMI= Weight (kg)", "BMI = Weight (kg) / Height (m)²"),
    ("WHO\t\tWorld Health Organization", ""),
    ("Nb ", "Note: "),
    ("N/B", "Note:"),
    ("e.g ", "e.g. "),
    ("i.e ", "i.e. "),
]

DROP_RE = re.compile(
    r"^(figure\s+\d+\.\d+\s*:|table\s+\d+\.\d+\s*:|egerton|lydiah|maureen|fond\s*121|"
    r"answer the following questions|self[- ]assessment questions|further reading|"
    r"summary|objectives|acknowledgements|preface|table of contents|list of tables|"
    r"list of figures|abbreviations and acronyms)\b",
    re.I,
)

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|precautions|"
    r"monitoring|prevention|treatment|diagnosis|classification|mechanism|"
    r"procedure|criteria|assessment|evaluation|general guidelines|key points|"
    r"dietary sources|clinical features|deficiency|toxicity)\b",
    re.I,
)


def clean_str(s: str) -> str:
    s = (
        s.replace("\xa0", " ")
        .replace("\uf0b7", "• ")
        .replace("\uf0a7", "• ")
        .replace("\uf0fc", "• ")
        .replace("\uf0d8", "• ")
    )
    s = re.sub(r"[\uf000-\uf8ff]", "", s)
    for bad, good in TYPO_FIXES:
        if bad in s:
            s = s.replace(bad, good)
    s = re.sub(r"\b(?:FOND\s*121|Egerton\s+University)\b", "this module", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    return s


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


def split_long(txt: str, max_words: int = 56) -> list[str]:
    if len(txt.split()) <= max_words:
        return [txt]
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", txt) if s.strip()]
    if len(sents) <= 1:
        return [txt]
    chunks, cur, cur_w = [], [], 0
    for s in sents:
        sw = len(s.split())
        if cur and cur_w + sw > max_words:
            chunks.append(" ".join(cur))
            cur, cur_w = [s], sw
        else:
            cur.append(s)
            cur_w += sw
    if cur:
        chunks.append(" ".join(cur))
    return chunks


def _infer_bullet_style(heading: str) -> str:
    ht = heading.lower()
    if re.search(r"\b(disadvantages?|limitations?|challenges?|deficiency|toxicity|problems?|risks?|causes? of)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|goals?|aims?|principles?|functions?|uses|prevention|management|strategies?)\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|components?|characteristics?|methods?|levels?|categories|sources?|factors?)\b", ht):
        return "diamond"
    return "dot"


def _col_widths(rows: list[list[str]], rail_mm: float = 170.0) -> list[float]:
    ncols = max(len(r) for r in rows)
    scores = []
    for c in range(ncols):
        vals = [len(r[c]) for r in rows if c < len(r)]
        avg = sum(vals) / max(1, len(vals))
        mx = max(vals) if vals else 4
        scores.append(max(14.0, min(95.0, avg * 0.7 + mx * 0.3)))
    tot = sum(scores)
    widths = [round(rail_mm * s / tot, 1) for s in scores]
    diff = round(rail_mm - sum(widths), 1)
    widths[-1] = round(widths[-1] + diff, 1)
    return widths


def iter_doc_blocks(doc: Document):
    for child in doc.element.body.iterchildren():
        if child.tag == qn("w:p"):
            yield ("p", Paragraph(child, doc))
        elif child.tag == qn("w:tbl"):
            yield ("t", Table(child, doc))


def is_list_para(p: Paragraph) -> bool:
    pPr = p._p.pPr
    if pPr is not None and pPr.numPr is not None:
        return True
    st = p.style.name if p.style else ""
    return "List" in st or "Bullet" in st


def extract_topics_from_fond(doc: Document) -> tuple[dict[int, list[tuple[str, object]]], list[str]]:
    """Parse FOND_121.docx body topics (1..16) and collect Further Reading citations."""
    topics: dict[int, list[tuple[str, object]]] = {}
    further_reading: list[str] = []
    cur_topic: int | None = None
    skip_title_para = False

    for kind, obj in iter_doc_blocks(doc):
        if kind == "p":
            txt = clean_str(obj.text)
            st = obj.style.name if obj.style else ""
            if st == "Heading 1" and re.match(r"^TOPIC\s+(\d+)\b", txt, re.I):
                cur_topic = int(re.match(r"^TOPIC\s+(\d+)\b", txt, re.I).group(1))
                topics[cur_topic] = []
                skip_title_para = True
                continue
            if cur_topic is None:
                continue
            if skip_title_para and st == "Heading 1":
                skip_title_para = False
                continue
            skip_title_para = False
            if not txt:
                continue
            topics[cur_topic].append(("p", (st, is_list_para(obj), txt)))
        else:
            if cur_topic is None:
                continue
            rows: list[list[str]] = []
            for row in obj.rows:
                r_cells = []
                for c in row.cells:
                    lines = [clean_str(cp.text) for cp in c.paragraphs if clean_str(cp.text)]
                    r_cells.append("\n".join(lines))
                if any(r_cells):
                    rows.append(r_cells)
            if rows:
                topics[cur_topic].append(("t", rows))

    return topics, further_reading


def render_fond_topic(
    hb: BrightPathHandbook,
    knec_num: int,
    fond_blocks: list[tuple[str, object]],
    refs_out: list[str],
    *,
    skip_intro_heading: bool = False,
    l2_offset: int = 0,
) -> tuple[list[str], list[str], list[str], int, int]:
    """Render a FOND_121 topic into BrightPath, returning (objs, summaries, questions, wc, tc)."""
    objs: list[str] = []
    summaries: list[str] = []
    questions: list[str] = []

    mode = "body"  # body | obj | summary | questions | reading
    seen_l2: set[str] = set()
    l2_idx = l2_offset
    cur_style = "dot"
    wc = 0
    tc = 0

    for kind, payload in fond_blocks:
        if kind == "t":
            if mode != "body":
                continue
            rows: list[list[str]] = payload  # type: ignore
            if len(rows) < 2:
                for r in rows:
                    t = " | ".join(r)
                    if t.strip():
                        hb.add_para(t)
                continue
            ncols = max(len(r) for r in rows)
            norm = [r + [""] * (ncols - len(r)) for r in rows]
            # Punctuate bulleted table cells
            for r in norm[1:]:
                for ci in range(ncols):
                    if "\n" in r[ci]:
                        r[ci] = "\n".join(
                            (f"▪ {ensure_period(ln.lstrip('•▪ '), is_bullet=True)}")
                            for ln in r[ci].split("\n") if ln.strip()
                        )
            widths = _col_widths(norm, 170.0)
            fs = 7.4 if ncols >= 5 else (7.8 if ncols == 4 else 8.0)
            hb.add_table(norm[0], norm[1:], col_widths_mm=widths, font_size=fs)
            tc += 1
            wc += sum(len(c.split()) for r in norm for c in r)
            continue

        st, is_lst, txt = payload  # type: ignore
        tl = txt.lower().strip()

        # Detect FOND section switches (Objectives, Summary, Questions, Further Reading)
        if st in ("Heading 2", "Heading 3", "Heading 1") or re.match(r"^\d+\.\d+\s+", txt):
            clean_h = re.sub(r"^\d+(?:\.\d+)*\s*", "", txt).strip().rstrip(":")
            chl = clean_h.lower()
            if chl in {"objectives", "learning objectives"}:
                mode = "obj"
                continue
            if chl == "summary":
                mode = "summary"
                continue
            if "self assessment" in chl or "self-assessment" in chl or "review question" in chl:
                mode = "questions"
                continue
            if "further reading" in chl or chl == "references":
                mode = "reading"
                continue
            if mode in ("obj", "summary", "questions", "reading") and (st == "Heading 2" or re.match(r"^\d+\.\d+\s+", txt)):
                mode = "body"

        if mode == "obj":
            if not tl.startswith(("by the end of", "at the end of", "the learner should")):
                objs.append(txt)
            continue
        if mode == "summary":
            summaries.append(txt)
            continue
        if mode == "questions":
            if not tl.startswith(("answer the following", "attempt")):
                questions.append(txt)
            continue
        if mode == "reading":
            if len(txt) > 18 and not tl.startswith("read more"):
                refs_out.append(txt)
            continue

        # Skip table/figure captions & front-matter artifacts
        if st in ("Header", "Footer", "toc 1", "toc 2", "toc 3"):
            if st == "Header" and tl.startswith("table "):
                hb.add_table_caption(txt)
            continue
        if DROP_RE.match(tl):
            continue
        if txt == "Height (m²)":
            continue  # merged into BMI line above

        # Headings
        if st == "Heading 2":
            ht = re.sub(r"^\d+(?:\.\d+)*\s*", "", txt).strip().rstrip(":")
            if not ht or "=" in ht:
                if ht:
                    hb.add_para(ht)
                continue
            if skip_intro_heading and ht.lower() == "introduction":
                continue
            l2_idx += 1
            lbl = f"{knec_num}.{l2_idx}  {ht}".upper()
            if lbl in seen_l2:
                lbl += " (CONTINUED)"
            seen_l2.add(lbl)
            hb.add_h2(lbl)
            cur_style = _infer_bullet_style(ht)
            wc += len(lbl.split())
            continue

        if st == "Heading 3":
            ht = re.sub(r"^\d+(?:\.\d+)*\s*", "", txt).strip().rstrip(":")
            if not ht or "=" in ht:
                if ht:
                    hb.add_para(ht)
                continue
            hb.add_h3(ht)
            cur_style = _infer_bullet_style(ht)
            wc += len(ht.split())
            continue

        if st in ("Heading 4", "Heading 5", "Heading 6", "Heading 7", "Heading 8", "Heading 9"):
            ht = re.sub(r"^\d+(?:\.\d+)*\s*", "", txt).strip().rstrip(":")
            if ht and "=" not in ht and len(ht) <= 68 and not ht.endswith("."):
                hb.add_h4(ht)
                cur_style = _infer_bullet_style(ht)
            elif ht:
                hb.add_bullets([ensure_period(ht, is_bullet=True)], style=cur_style)
            wc += len(ht.split())
            continue

        if st == "Heading 1":
            # Inside body, FOND sometimes misused Heading 1 for sub-bullets/short sentences
            if len(txt.split()) <= 6 and not txt.endswith(".") and "=" not in txt:
                hb.add_h4(txt.rstrip(":"))
                cur_style = _infer_bullet_style(txt)
            else:
                hb.add_bullets([ensure_period(txt, is_bullet=True)], style=cur_style)
            wc += len(txt.split())
            continue

        # Body prose & lists
        if is_lst or txt.startswith(("•", "▪", "-")):
            it = re.sub(r"^[•▪\-]\s*", "", txt).strip()
            for p_it in split_long(ensure_period(it, is_bullet=True), 56):
                hb.add_bullets([p_it], style=cur_style)
                wc += len(p_it.split())
        elif 1 <= len(txt.split()) <= 7 and not txt.endswith((".", "!", "?", ";", ",")) and "=" not in txt and HEADING_KW_RE.match(txt):
            hb.add_h4(txt.rstrip(":"))
            cur_style = _infer_bullet_style(txt)
            wc += len(txt.split())
        else:
            for ch in split_long(txt, 56):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http") and "=" not in m_def.group(1):
                    hb.add_para(ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())

    return objs, summaries, questions, wc, tc


def topic_opener(hb: BrightPathHandbook, num: int, title: str, comp: str, objs: list[str], header_label: str | None = None) -> None:
    hb.new_section(header_label or f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {comp.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.rstrip('.')}." for o in objs[:6])
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {ensure_period(x, is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


def build_topic_5_digestion(hb: BrightPathHandbook, comp: str) -> tuple[int, int]:
    topic_opener(
        hb, 5, "Digestion and Absorption of Specific Food Nutrients", comp,
        [
            "Identify the organs and secretions involved in human digestion.",
            "Explain the enzymatic breakdown of carbohydrates, proteins, and lipids along the gastrointestinal tract.",
            "Describe mechanisms and sites of absorption for macronutrients, vitamins, minerals, and water.",
        ],
        header_label="Topic 5: Digestion of Nutrients",
    )
    hb.add_h2("5.1  OVERVIEW OF DIGESTION AND ABSORPTION")
    hb.add_para(
        "Digestion breaks complex dietary macromolecules into absorbable monomers through mechanical mastication "
        "and peristalsis alongside enzymatic hydrolysis in the mouth, stomach, and small intestine."
    )
    hb.add_figure(
        ASSETS_PHN / "fig5_1_nutrient_digestion_map.png",
        "Figure 5.1: Sites, enzymes, and end products of macronutrient digestion and absorption.",
        width_mm=155.0,
    )
    hb.add_h2("5.2  ENZYMATIC DIGESTION BY NUTRIENT CLASS")
    hb.add_table_caption("Table 5.1: Summary of Macronutrient Digestive Enzymes, Sites, and End Products")
    rows = [
        ["Carbohydrates", "Mouth (salivary amylase) & Small intestine (pancreatic amylase, maltase, sucrase, lactase).", "Glucose, fructose, galactose (monosaccharides) → absorbed into hepatic portal blood."],
        ["Proteins", "Stomach (HCl + pepsin) & Small intestine (trypsin, chymotrypsin, carboxypeptidases, brush-border peptidases).", "Free amino acids, dipeptides, & tripeptides → absorbed into hepatic portal blood."],
        ["Lipids", "Mouth/stomach (lingual & gastric lipase on short-chain fats) & Small intestine (bile emulsification + pancreatic lipase).", "Monoglycerides, free fatty acids, glycerol, & cholesterol → micelles → chylomicrons → lymph."],
        ["Water, Vitamins & Minerals", "Small intestine (duodenum, jejunum, ileum) & Large intestine (colon absorbs residual water & electrolytes).", "Active transport, facilitated diffusion, or passive diffusion; fat-soluble vitamins follow lipid micelles."],
    ]
    hb.add_table(["Nutrient Group", "Digestive Sites & Key Enzymes", "Absorbable End Products & Route"], rows, col_widths_mm=[34, 68, 68], font_size=7.9)
    hb.add_summary_box([
        "Most chemical digestion and over 90% of nutrient absorption occur in the small intestine across villi and microvilli.",
        "Monosaccharides and amino acids enter portal blood directly, whereas long-chain fatty acids and fat-soluble vitamins enter lymphatic chylomicrons.",
    ])
    practical_box(hb, [
        "Construct a wall chart mapping digestive enzymes, optimal pH ranges, substrates, and end products from mouth to colon.",
    ])
    hb.add_review_box([
        "Explain the role of bile salts and hydrochloric acid in macronutrient digestion.",
        "Contrast the absorption pathways of glucose and amino acids versus long-chain fatty acids.",
    ])
    return 240, 1


def build_topic_6_energy(hb: BrightPathHandbook, comp: str) -> tuple[int, int]:
    topic_opener(
        hb, 6, "Energy Metabolism and Energy Balance", comp,
        [
            "Define dietary energy units (kilocalorie and kilojoule) and state Atwater fuel values.",
            "Explain the three components of Total Energy Expenditure (BMR, physical activity, and thermic effect of food).",
            "Analyze positive, negative, and neutral energy balance and their impact on body weight.",
        ],
        header_label="Topic 6: Energy Balance",
    )
    hb.add_h2("6.1  ENERGY UNITS AND FUEL VALUES")
    hb.add_para(
        "Human energy is measured in kilocalories (kcal) or kilojoules (kJ), where 1 kcal equals 4.184 kJ. "
        "Using standard Atwater physiological fuel values, carbohydrates provide 4 kcal/g, proteins provide 4 kcal/g, "
        "and lipids provide 9 kcal/g (alcohol yields 7 kcal/g)."
    )
    hb.add_figure(
        ASSETS_PHN / "fig6_1_energy_balance.png",
        "Figure 6.1: Components of dietary energy intake, Total Energy Expenditure, and energy balance states.",
        width_mm=155.0,
    )
    hb.add_h2("6.2  COMPONENTS OF ENERGY EXPENDITURE")
    hb.add_bullets([
        "Basal Metabolic Rate (BMR): Energy expended at complete physical and mental rest in a post-absorptive, thermoneutral state to sustain vital organ functions (60–70% of daily expenditure). Higher lean body mass, growth, fever, and hyperthyroidism raise BMR; ageing, starvation, and hypothyroidism lower BMR.",
        "Physical Activity Level (PAL): Energy spent in voluntary muscular work and daily movement (15–30% or more in heavy manual or agricultural labour).",
        "Thermic Effect of Food (TEF): Energy required to digest, absorb, transport, and store ingested nutrients (~10% of daily intake; highest for protein).",
    ], style="diamond")
    hb.add_h2("6.3  ENERGY BALANCE AND BODY WEIGHT")
    hb.add_para(
        "Energy balance equals energy intake minus total energy expenditure. Neutral balance maintains adult body weight, "
        "positive balance supports childhood growth, pregnancy, or adipose gain, and prolonged negative balance leads to "
        "weight loss, wasting, and protein–energy malnutrition."
    )
    hb.add_summary_box([
        "Basal metabolic rate accounts for the largest share of daily energy expenditure, while physical activity is the most modifiable.",
        "Sustained positive or negative energy balance drives weight gain or weight loss over time (approximately 7,700 kcal per kg of body adipose tissue).",
    ])
    practical_box(hb, [
        "Estimate a trainee’s daily energy requirement using body weight, resting energy expenditure, and an appropriate physical activity factor.",
    ])
    hb.add_review_box([
        "Calculate the total energy (in kcal and kJ) provided by a meal containing 65 g carbohydrate, 20 g protein, and 12 g fat.",
        "Explain four physiological or clinical factors that increase or decrease Basal Metabolic Rate.",
    ])
    return 310, 0


def build_topic_11_emerging(hb: BrightPathHandbook, comp: str) -> tuple[int, int]:
    topic_opener(
        hb, 11, "Emerging Issues and Trends in Human Nutrition", comp,
        [
            "Identify contemporary nutrition trends affecting Kenyan and global populations.",
            "Explain challenges linked to the nutrition transition, triple burden of malnutrition, and climate stress.",
            "Propose evidence-based strategies to promote healthy, sustainable diets.",
        ],
        header_label="Topic 11: Emerging Issues & Trends",
    )
    hb.add_h2("11.1  CONTEMPORARY TRENDS IN HUMAN NUTRITION")
    hb.add_table_caption("Table 11.1: Emerging Trends Shaping Human Nutrition Practice")
    rows = [
        ["Triple Burden of Malnutrition", "Under-five stunting/wasting, micronutrient deficiencies (hidden hunger), and rising adult/childhood overweight coexist within Kenyan counties and households."],
        ["Nutrition Transition & Ultra-Processed Foods", "Rapid shift toward refined sugars, salty snacks, fried fast foods, and sugary drinks increases obesity, hypertension, and type 2 diabetes."],
        ["Food Fortification & Biofortification", "Mandatory fortification of maize/wheat flour, vegetable oil, and salt alongside biofortified crops (iron-rich beans, vitamin A orange-fleshed sweet potato) tackles hidden hunger."],
        ["Gut Microbiome & Dietary Fibre", "Growing evidence links prebiotic dietary fibres, fermented Kenyan foods (uji, mala), and minimally processed plant diversity to stronger immunity and metabolic health."],
        ["Climate-Resilient Indigenous Foods", "Promoting drought-tolerant indigenous grains (sorghum, millet), legumes, and African leafy vegetables safeguards household nutrient adequacy."],
    ]
    hb.add_table(["Emerging Trend", "Significance for Nutrition Practice"], rows, col_widths_mm=[56, 114], font_size=7.9)
    hb.add_h2("11.2  CHALLENGES AND COPING STRATEGIES")
    hb.add_bullets([
        "Rising Cost of Nutrient-Dense Foods: Fruit, animal-source proteins, and vegetables are increasingly expensive for low-income urban and rural households.",
        "Aggressive Food Marketing & Misinformation: Social-media fad diets and ultra-processed food advertising distort household food choices.",
    ], style="dash")
    hb.add_bullets([
        "Promote Affordable Indigenous Nutrient Sources: Pair legumes/pulses with cereals for complete protein, include small whole fish (omena), and cultivate kitchen gardens.",
        "Strengthen Nutrition Education & Food Labelling Literacy: Teach consumers to read nutrition labels and choose minimally processed whole foods.",
    ], style="check")
    hb.add_summary_box([
        "Modern human nutrition integrates micronutrient fortification, gut-friendly fermented and fibrous foods, and prevention of diet-related chronic diseases.",
    ])
    practical_box(hb, [
        "Compare the cost and nutrient density of a locally prepared Kenyan meal (ugali/sorghum, beans, indigenous greens, omena) against a fast-food meal of equal cost.",
    ])
    hb.add_review_box([
        "Explain the triple burden of malnutrition and give two strategies to address it simultaneously in Kenya.",
        "Discuss three nutritional benefits of promoting indigenous Kenyan vegetables and drought-tolerant grains.",
    ])
    return 330, 1


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "20.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    src_doc = Document(str(SRC_DOCX))
    fond_topics, _ = extract_topics_from_fond(src_doc)
    collected_refs: list[str] = []

    hb = BrightPathHandbook(
        unit_code="20.1.0",
        unit_title="Principles of Human Nutrition",
        module_label="Module I",
        subtitle="Complete Digital Lecture Notes",
        hours_text="44 Nominal Hours",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Principles of Human Nutrition establishes the scientific foundation of human nourishment — covering "
        "nutrient classification, food sources, digestion, absorption, energy balance, water and electrolytes, "
        "vitamins, minerals, malnutrition, and contemporary Kenyan nutrition trends — aligned to KNEC Diploma Unit 20.1.0."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Define core nutrition concepts, dietary planning principles, and Dietary Reference Intakes.",
        "Describe the chemical structure, functions, food sources, and deficiency/excess effects of macronutrients and micronutrients.",
        "Explain nutrient digestion, absorption, water/electrolyte balance, and human energy metabolism.",
        "Identify major forms and causes of malnutrition in Kenya and analyze emerging nutrition trends.",
    ])
    hb.add_h2("KNEC 20.1.0 Curriculum Structure")
    hb.add_table(
        ["Topic", "Syllabus Unit", "Hours"],
        [
            ["Topic 1", "Introduction to Nutrition", "4h"],
            ["Topic 2", "Carbohydrates", "4h"],
            ["Topic 3", "Proteins", "4h"],
            ["Topic 4", "Lipids", "4h"],
            ["Topic 5", "Digestion of Specific Food Nutrients", "4h"],
            ["Topic 6", "Energy Metabolism / Balance", "4h"],
            ["Topic 7", "Water and Electrolytes", "4h"],
            ["Topic 8", "Vitamins (Fat-Soluble & Water-Soluble)", "6h"],
            ["Topic 9", "Minerals (Macro & Trace)", "6h"],
            ["Topic 10", "Malnutrition", "2h"],
            ["Topic 11", "Emerging Issues and Trends", "2h"],
        ],
        col_widths_mm=[24, 122, 24],
        font_size=7.9,
    )

    # Helper to emit a FOND-backed KNEC topic cleanly
    def emit_fond(knec_seq: int, title: str, fond_nums: list[int], h_lbl: str, prac: list[str], extra_fig=None):
        comp = subs[knec_seq].get("competence") or f"The trainee should have the ability to apply principles of {title.lower()}"
        # Pre-scan objectives from first fond topic
        first_objs = []
        for kind, payload in fond_topics[fond_nums[0]]:
            if kind == "p" and re.match(r"^\d+\.\d+\s*objectives", payload[2], re.I):
                break
        # Use KNEC syllabus theory_objectives for crisp, guaranteed clean objectives
        objs = [o.capitalize() for o in subs[knec_seq].get("theory_objectives", [])] or [f"Explain core principles of {title.lower()}."]
        topic_opener(hb, knec_seq, title, comp, objs, header_label=h_lbl)
        if extra_fig:
            hb.add_figure(extra_fig[0], extra_fig[1], width_mm=155.0)
        all_sums, all_qs = [], []
        off = 0
        for fn in fond_nums:
            _, s_out, q_out, _, _ = render_fond_topic(hb, knec_seq, fond_topics[fn], collected_refs, l2_offset=off)
            all_sums.extend(s_out)
            all_qs.extend(q_out)
            off += 10
        if all_sums:
            hb.add_summary_box([ensure_period(x, is_bullet=True) for x in all_sums[:5]])
        practical_box(hb, prac)
        if all_qs:
            hb.add_review_box([ensure_period(x, is_bullet=False) for x in all_qs[:5]])

    emit_fond(
        1, "Introduction to Nutrition", [1], "Topic 1: Intro to Nutrition",
        ["Plan a balanced daily menu for a healthy Kenyan adult applying the six ABCDMV diet-planning principles."],
        extra_fig=(ASSETS_PHN / "fig1_1_diet_planning_principles.png", "Figure 1.1: The six ABCDMV diet-planning principles for balanced nutrition."),
    )
    emit_fond(
        2, "Carbohydrates", [2], "Topic 2: Carbohydrates",
        ["Classify common Kenyan staple foods by simple, complex, and dietary-fibre carbohydrate content."],
    )
    emit_fond(
        3, "Proteins", [4], "Topic 3: Proteins",
        ["Identify complementary plant-protein combinations (cereals + legumes) suitable for affordable Kenyan meals."],
    )
    emit_fond(
        4, "Lipids", [3], "Topic 4: Lipids",
        ["Compare saturated, monounsaturated, polyunsaturated, and trans-fat sources in common cooking oils and spreads."],
    )

    build_topic_5_digestion(hb, subs[5]["competence"])
    build_topic_6_energy(hb, subs[6]["competence"])

    emit_fond(
        7, "Water and Electrolytes", [8], "Topic 7: Water & Electrolytes",
        ["Calculate daily fluid requirements (30–35 mL/kg) and identify dietary sources of sodium, potassium, and chloride."],
    )
    emit_fond(
        8, "Vitamins (Fat-Soluble and Water-Soluble)", [5, 6], "Topic 8: Vitamins",
        ["Prepare a reference chart matching vitamins A, D, E, K, C, and B-complex to deficiency disorders and Kenyan food sources."],
    )
    emit_fond(
        9, "Minerals", [7], "Topic 9: Minerals",
        ["Identify locally available bioavailable sources of iron, calcium, zinc, and iodine for high-risk groups."],
    )
    emit_fond(
        10, "Malnutrition", [13], "Topic 10: Malnutrition",
        ["Distinguish clinical signs of marasmus, kwashiorkor, and common micronutrient deficiencies using case studies."],
    )

    build_topic_11_emerging(hb, subs[11]["competence"])

    # End Matter
    hb.new_section("Abbreviations & References")
    hb.add_topic_banner("END MATTER", "Abbreviations & Authoritative References", "")
    hb.add_h2("Common Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["AI", "Adequate Intake"],
            ["AMDR", "Acceptable Macronutrient Distribution Range"],
            ["ATP", "Adenosine Triphosphate"],
            ["BMI", "Body Mass Index"],
            ["BMR", "Basal Metabolic Rate"],
            ["DRI", "Dietary Reference Intakes"],
            ["EAR", "Estimated Average Requirement"],
            ["FAO", "Food and Agriculture Organization"],
            ["GI", "Glycaemic Index"],
            ["HDL / LDL", "High-Density / Low-Density Lipoprotein"],
            ["IDD", "Iodine Deficiency Disorders"],
            ["MUAC", "Mid-Upper Arm Circumference"],
            ["PEM", "Protein–Energy Malnutrition"],
            ["RDA", "Recommended Dietary Allowance"],
            ["RNI", "Recommended Nutrient Intake"],
            ["TEF", "Thermic Effect of Food"],
            ["UL", "Tolerable Upper Intake Level"],
            ["WHO", "World Health Organization"],
        ],
        col_widths_mm=[38, 132],
        font_size=8.0,
    )
    hb.add_h2("Authoritative References & Curriculum Sources")
    seen_r: set[str] = set()
    final_refs = [
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 20.1.0: Principles of Human Nutrition).",
        "Waswa, L., & Cheserek, M. FOND 121: Principles of Human Nutrition. Egerton University, College of Open and Distance Learning.",
        "Whitney, E., & Rolfes, S. R. Understanding Nutrition (15th ed.). Boston, MA: Cengage Learning.",
        "Ministry of Health, Kenya & FAO. Kenya Food Composition Tables (2018) & National Guidelines for Healthy Diets and Physical Activity.",
    ]
    for r in collected_refs:
        if r not in seen_r and len(final_refs) < 18:
            seen_r.add(r)
            final_refs.append(r)
    for idx, r in enumerate(final_refs, 1):
        hb.add_numbered_raw(f"{idx}.", r)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Principles of Human Nutrition.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
