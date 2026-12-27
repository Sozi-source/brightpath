"""Build KNEC 42.3.0 Nutrition Assessment and Surveillance in the locked BrightPath master A4 theme."""

from __future__ import annotations

import re
import sys
from pathlib import Path
from docx import Document
from docx.oxml.ns import qn

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath")
SRC_MOD1 = ROOT / "materials/UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Nutrition Assessment & Surveillance/Assessment module 1 FINAL.docx"
SRC_SURV = ROOT / "materials/UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Nutrition Assessment & Surveillance/Nutrition Assessment & Surveillance Lecture Notes.docx"
ASSETS = ROOT / "materials/POLISHED NOTES/_assets/nas"
OUT = ROOT / "materials/POLISHED NOTES/Nutrition Assessment and Surveillance.docx"


def clean(txt: str) -> str:
    txt = " ".join((txt or "").replace("\u00a0", " ").split())
    repls = [
        ("ANTROPOMETRIC", "ANTHROPOMETRIC"),
        ("ANTROPOMETRICAL", "ANTHROPOMETRIC"),
        ("ANTHROPOMETRICAL", "ANTHROPOMETRIC"),
        ("Anthropometrical", "Anthropometric"),
        ("anthropometrical", "anthropometric"),
        ("CIRCUMFLUENCE", "CIRCUMFERENCE"),
        ("circumfluence", "circumference"),
        ("STARNDAS", "STANDARDS"),
        ("DEFICIENY", "DEFICIENCY"),
        ("ration measurements", "ratio measurements"),
        ("Radom Blood sugar (RBC)", "Random Blood Sugar (RBS)"),
        ("1= dairy", "1 = daily"),
        ("Plasma foliate", "Plasma folate"),
        ("alkaline phosphates", "alkaline phosphatase"),
        ("alkaline phosphate", "alkaline phosphatase"),
        ("mg/100nl", "mg/100 mL"),
        ("NB;", "Note:"),
        ("NB/", "Note:"),
        ("NB:", "Note:"),
        ("DEFINITION OF TERM/ CONCEPTS", "Definition of Concepts"),
        ("CHALLENGES /PROBLEMS", "Challenges and Problems"),
    ]
    for a, b in repls:
        txt = txt.replace(a, b)
    txt = re.sub(r"\s+([,;:.?])", r"\1", txt)
    return polish_student_text(txt)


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


def split_long(text: str, max_words: int = 52) -> list[str]:
    words = text.split()
    if len(words) <= max_words:
        return [text]
    sents = re.split(r"(?<=[.!?])\s+", text)
    out, cur, cw = [], [], 0
    for s in sents:
        sw = len(s.split())
        if cur and cw + sw > max_words:
            out.append(" ".join(cur))
            cur, cw = [s], sw
        else:
            cur.append(s)
            cw += sw
    if cur:
        out.append(" ".join(cur))
    final = []
    for chunk in out:
        wds = chunk.split()
        if len(wds) <= max_words:
            final.append(chunk)
        else:
            for k in range(0, len(wds), max_words):
                final.append(" ".join(wds[k : k + max_words]))
    return final


def emit_para(hb: BrightPathHandbook, text: str) -> None:
    text = clean(text)
    if not text:
        return
    if 1 <= len(text.split()) <= 9 and not text.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(text):
        hb.add_h4(text.rstrip(":"))
        return
    if 1 <= len(text.split()) <= 10 and text.endswith(":") and HEADING_KW_RE.match(text):
        hb.add_h4(text.rstrip(":"))
        return
    for chunk in split_long(text, 48):
        hb.add_para(chunk)


def emit_bullets(hb: BrightPathHandbook, items: list[str], style: str = "dot") -> None:
    cleaned: list[str] = []
    for x in items:
        cx = clean(x)
        if not cx:
            continue
        if len(cx.split()) > 60:
            cleaned.extend(split_long(cx, 48))
        else:
            cleaned.append(cx)
    if cleaned:
        hb.add_bullets(cleaned, strip_citations=True, style=style)


def is_list_para(p) -> bool:
    st = p.style.name if p.style else ""
    if "List" in st:
        return True
    pPr = p._p.pPr
    if pPr is not None and pPr.find(qn("w:numPr")) is not None:
        return True
    return False


def heading_title_clean(raw: str) -> str:
    t = clean(raw)
    t = re.sub(r"^\d+(?:\.\d+)*\s*", "", t).strip(" :-.")
    t = re.sub(r"^[a-zA-Z]\)\s*", "", t).strip()
    if t.isupper() or (len(t) > 4 and sum(1 for c in t if c.isupper()) > sum(1 for c in t if c.islower())):
        t = t.title()
        for acr in ["Muac", "Bmi", "Dds", "Dhis2", "Smart", "Who", "Unicef", "Fao", "Hiv", "Aids", "Hb", "Rbc", "Rbs", "Gmp", "Otp", "Sfp", "Iycf", "Sam", "Mam", "Gam"]:
            t = re.sub(rf"\b{acr}\b", acr.upper(), t)
        t = t.replace("WHO", "WHO").replace("UNICEF", "UNICEF")
    t = t.replace("=", " - ")
    return t


def parse_doc1_slice(doc1: Document, p_start: int, p_end: int) -> tuple[list[tuple[str, str]], list[str]]:
    """Extract clean instructional stream from Assessment module 1 FINAL.docx between p_start and p_end."""
    # Walk elements in body order; filter boilerplate subsections.
    p_map = {p._element: i for i, p in enumerate(doc1.paragraphs)}
    t_map = {t._element: i for i, t in enumerate(doc1.tables)}

    skip_prefixes = (
        "LECTURE OUTLINE", "ACTIVITY", "ACTIVITIES", "SELF TEST QUESTIONS",
        "GLOSSARY", "ANSWER TO", "SUGGESTIONS FOR FURTHER READING",
        "SUGGESTION FOR FURTHER READING", "SUMMARY",
    )
    skip_mode = False
    in_outline = False
    items: list[tuple[str, str]] = []
    questions: list[str] = []
    capture_q = False

    started = False
    for el in doc1.element.body:
        if el.tag == qn("w:p"):
            pi = p_map.get(el)
            if pi is None or pi < p_start:
                continue
            if pi >= p_end:
                break
            started = True
            p = doc1.paragraphs[pi]
            raw = " ".join(p.text.split())
            if not raw:
                continue
            upper = raw.upper()

            if upper == "LECTURE OUTLINE":
                in_outline = True
                skip_mode = False
                capture_q = False
                continue
            if in_outline:
                # Exit outline when the actual section 1.1 / 2.1 / 3.1 / 4.1 / 5.1 / 6.1 / 7.1 / 10.1 INTRODUCTION starts
                if re.match(r"^(?:\.?\d+\.\d+)\s+INTRODUCTION\b", upper):
                    in_outline = False
                else:
                    continue

            # Detect boilerplate transitions like "1.8 ACTIVITIES", "2.6 SELF TEST QUESTIONS", etc.
            sec_strip = re.sub(r"^\d+(?:\.\d+)*\s*", "", upper).strip()
            if any(sec_strip.startswith(sp) for sp in skip_prefixes):
                skip_mode = True
                capture_q = "SELF TEST QUESTION" in sec_strip
                continue
            if re.match(r"^\d+\.\d+\s+INTRODUCTION\b", upper) or re.match(r"^\.1\s+INTRODUCTION\b", upper):
                skip_mode = False
                capture_q = False
            elif re.match(r"^\d+\.\d+\s+LECTURE OBJECTIVES\b", upper):
                skip_mode = False
                capture_q = False
                items.append(("H2", "Learning Objectives"))
                continue

            if capture_q:
                q_clean = re.sub(r"^\d+[.)]\s*", "", clean(raw))
                if len(q_clean.split()) >= 4 and "?" in q_clean or len(q_clean.split()) >= 6:
                    if len(questions) < 5:
                        questions.append(q_clean if q_clean.endswith(("?", ".")) else q_clean + "?")
                continue

            if skip_mode:
                continue

            # Headings detection
            if re.match(r"^(\.?\d+\.\d+)\s+", raw) and len(raw) < 110:
                if "INTRODUCTION" in upper:
                    items.append(("H2", "Overview and Context"))
                    continue
                lvl = "H3" if re.match(r"^\d+\.\d+\.\d+\s+", raw) else "H2"
                items.append((lvl, heading_title_clean(raw)))
            elif (raw.isupper() or (len(raw) < 70 and sum(1 for c in raw if c.isalpha() and c.isupper()) >= 0.85 * max(1, sum(1 for c in raw if c.isalpha())))) and len(raw.split()) >= 2:
                items.append(("H3", heading_title_clean(raw)))
            elif is_list_para(p) or re.match(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", raw, re.I):
                btxt = re.sub(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", "", raw, flags=re.I)
                items.append(("BULLET", btxt))
            else:
                if re.match(r"^Table\s+\d+(\.\d+)?", raw, re.I) or raw.startswith("Reference chart for z-score"):
                    continue
                items.append(("PARA", raw))
        elif el.tag == qn("w:tbl") and started:
            ti = t_map.get(el)
            if ti is not None and not skip_mode:
                items.append(("TABLE", str(ti)))

    return items, questions


def parse_doc2_slice(doc2: Document, p_start: int, p_end: int) -> list[tuple[str, str]]:
    """Extract clean paragraphs, bullets, and mini-headings from Surveillance doc."""
    items: list[tuple[str, str]] = []
    for pi in range(p_start, min(p_end, len(doc2.paragraphs))):
        p = doc2.paragraphs[pi]
        raw = " ".join(p.text.split())
        if not raw:
            continue
        upper = raw.upper()
        if "STUDENT’S ASSIGNMENT" in upper or "STUDENT'S ASSIGNMENT" in upper:
            continue
        if is_list_para(p):
            items.append(("BULLET", raw))
        elif len(raw) < 75 and not raw.endswith((".", "?", ";")) and (
            raw.istitle() or raw.isupper() or re.match(r"^\d+\.|^[a-z]\)|^[ivx]+\)", raw, re.I)
        ):
            items.append(("H2" if raw.isupper() or re.match(r"^\d+\.|^[a-z]\)", raw, re.I) else "H3", heading_title_clean(raw)))
        else:
            items.append(("PARA", raw))
    return items


def emit_stream(
    hb: BrightPathHandbook,
    stream: list[tuple[str, str]],
    doc1: Document | None = None,
    skip_tables: set[int] | None = None,
    seen_h2: set[str] | None = None,
) -> None:
    skip_tables = skip_tables or set()
    bul_buf: list[str] = []
    if seen_h2 is None:
        seen_h2 = set()

    def flush_bullets():
        nonlocal bul_buf
        if bul_buf:
            emit_bullets(hb, bul_buf)
            bul_buf = []

    for kind, val in stream:
        if kind == "BULLET":
            bul_buf.append(val)
            continue
        flush_bullets()
        if kind == "H2":
            k = re.sub(r"^\d+\.\s*", "", val).strip().upper()
            if k in seen_h2:
                hb.add_h3(val)
            else:
                seen_h2.add(k)
                hb.add_h2(val)
        elif kind == "H3":
            hb.add_h3(val)
        elif kind == "PARA":
            emit_para(hb, val)
        elif kind == "TABLE" and doc1 is not None:
            ti = int(val)
            if ti in skip_tables:
                continue
            render_doc1_table(hb, doc1, ti)
    flush_bullets()


def render_doc1_table(hb: BrightPathHandbook, doc1: Document, ti: int) -> None:
    if ti == 0:
        hb.add_table_caption("Adult Body Mass Index (BMI) Classification and Nutrition Action")
        hb.add_table(
            ["BMI (kg/m²)", "Classification", "Recommended Nutrition Intervention"],
            [
                ["< 16.0", "Severe thinness / SAM", "Rehabilitate with therapeutic feeds, medical screening, and close nutrition counselling."],
                ["16.0 - 18.4", "Moderate to mild underweight", "Provide supplementary feeding if eligible and structured nutrition counselling."],
                ["18.5 - 24.9", "Normal weight", "Maintain balanced diverse diet and regular physical activity."],
                ["25.0 - 29.9", "Overweight", "Counselling to moderate energy density, increase dietary fibre, and boost activity."],
                [">= 30.0", "Obesity", "Structured lifestyle modification, medical screening for NCDs, and calorie deficit plan."],
            ],
            col_widths_mm=[34, 48, 88],
        )
    elif ti == 1:
        hb.add_table_caption("Adult MUAC Screening Cut-Off Points and Interventions")
        hb.add_table(
            ["Adult MUAC Threshold", "Nutrition Status & Action"],
            [
                [">= 23.0 cm", "Nutritionally normal; continue preventive nutrition education."],
                ["21.0 - 22.9 cm", "Mild acute malnutrition (or pregnancy vulnerability); provide nutrition counselling."],
                ["18.5 - 20.9 cm", "Moderate acute malnutrition; admit to Supplementary Feeding Programme and counsel."],
                ["< 18.5 cm (or < 16.0 cm severe)", "Severe acute malnutrition; refer immediately for therapeutic rehabilitation irrespective of clinical oedema."],
            ],
            col_widths_mm=[58, 112],
        )
    elif ti == 2:
        hb.add_table_caption("Child MUAC Screening Thresholds (6-59 Months, WHO / Kenya IMAM)")
        hb.add_table(
            ["MUAC Cut-Off (6-59 Months)", "Colour Code & Classification", "Clinical Management"],
            [
                [">= 12.5 cm (or >= 13.5 cm well)", "Green - Normal", "Continue routine growth monitoring, IYCF counselling, and immunization."],
                ["11.5 - 12.4 cm", "Yellow - Moderate Acute Malnutrition (MAM)", "Admit to Targeted Supplementary Feeding Programme (TSFP) and caregiver counselling."],
                ["< 11.5 cm", "Red - Severe Acute Malnutrition (SAM)", "Urgent admission to Outpatient Therapeutic Programme (OTP) or Inpatient Stabilization Centre."],
            ],
            col_widths_mm=[52, 48, 70],
        )
    elif ti == 3:
        t = doc1.tables[3]
        rows = [[clean(c.text) for c in r.cells[:2]] for r in t.rows[1:]]
        hb.add_table_caption("Sample Reference Median Weight-for-Height Values (78.5-83.5 cm)")
        hb.add_table(["Length / Height (cm)", "Reference Median Weight (kg)"], rows, col_widths_mm=[85, 85])
    elif ti == 4:
        hb.add_table_caption("WHO Child Growth Z-Score Classification Cut-Offs (SD)")
        hb.add_table(
            ["Nutritional Status", "Z-Score Cut-Off Range"],
            [
                ["Normal", "-2.0 SD to +2.0 SD (inclusive)"],
                ["Moderate malnutrition (MAM / moderate stunting)", "< -2.0 SD to -3.0 SD"],
                ["Severe malnutrition (SAM / severe stunting)", "< -3.0 SD (or bilateral pitting oedema for acute malnutrition)"],
                ["Overweight / Obese", "> +2.0 SD (overweight); > +3.0 SD (obese)"],
            ],
            col_widths_mm=[76, 94],
        )
    elif ti == 6:
        hb.add_table_caption("Interactive 24-Hour Dietary Recall Recording Template")
        hb.add_table(
            ["Meal / Time", "Dish & Ingredients", "Household Measure", "Weight Cooked (g)", "Amount Consumed (g)"],
            [
                ["Breakfast", "Record tea, porridge, bread, milk, or fruit.", "Cup / spoon / piece.", "Record pot weight.", "Calculate net intake."],
                ["Mid-morning snack", "Record fruit, tea, or roasted groundnuts.", "Piece / handful.", "Optional if single item.", "Estimate gram equivalent."],
                ["Lunch", "Record staple, relish, vegetables, and oil.", "Ladle / plate size.", "Weigh total cooked.", "Subtract plate leftovers."],
                ["Afternoon snack", "Record fermented milk or baked items.", "Glass / piece.", "Optional.", "Record net gram weight."],
                ["Evening meal", "Record ugali, rice, legumes, meat, greens.", "Ladle / serving bowl.", "Weigh cooked yield.", "Record net intake consumed."],
            ],
            col_widths_mm=[30, 44, 32, 32, 32],
            font_size=8.2,
        )
    elif ti == 8:
        hb.add_table_caption("Illustrative Kenyan Food Frequency Questionnaire (FFQ) Checklist")
        hb.add_table(
            ["Food Group", "Example Local Kenyan Foods", "Frequency Code (Per Week)", "Primary Food Source"],
            [
                ["Vegetables", "Sukuma wiki, cabbage, carrots, amaranth, managu, cowpea leaves.", "1 Daily | 2 (>4/wk) | 3 (2-4/wk) | 4 (Once/wk) | 5 (Rare)", "1 Purchase | 2 Own farm | 3 Gift."],
                ["Fruits", "Ripe banana, pawpaw, mango, orange, avocado.", "Record exact intake score (1-5).", "Record source code (1-3)."],
                ["Cereals & Roots", "Maize, sorghum, rice, wheat, finger millet, yams, arrowroot.", "Record exact intake score (1-5).", "Record source code (1-3)."],
                ["Legumes & Meats", "Beans, green grams, lentils, pigeon peas, chicken, beef, fish.", "Record exact intake score (1-5).", "Record source code (1-3)."],
                ["Fats, Oils & Sugars", "Cooking oil, solid cooking fat, sugar, honey.", "Record exact intake score (1-5).", "Record source code (1-3)."],
            ],
            col_widths_mm=[34, 58, 44, 34],
            font_size=8.3,
        )
    elif ti == 10:
        hb.add_table_caption("Priority Nutrient Deficiencies and Biochemical Tests")
        hb.add_table(
            ["Nutrient Deficiency", "Primary Biochemical Indicator(s)"],
            [
                ["Protein", "Serum albumin, prealbumin (transthyretin), urinary urea nitrogen."],
                ["Vitamin A", "Plasma or serum retinol; retinol-binding protein (RBP)."],
                ["Folic acid (Vitamin B9)", "Serum folate and red blood cell (RBC) folate."],
                ["Vitamin C", "Serum or leukocyte ascorbic acid."],
                ["Iron", "Haemoglobin, serum ferritin, serum iron, and transferrin saturation."],
                ["Calcium & Vitamin D", "Serum calcium, serum 25-hydroxyvitamin D, serum alkaline phosphatase."],
                ["Iodine", "Urinary iodine concentration (median UIE) and thyroid hormones (TSH / thyroxine)."],
            ],
            col_widths_mm=[54, 116],
        )
    elif ti == 11:
        hb.add_table_caption("Haemoglobin (g/dL) Clinical Severity Cut-Offs")
        hb.add_table(
            ["Haemoglobin Level (g/dL)", "Interpretation"],
            [
                [">= 12.0 g/dL (non-pregnant female) / >= 13.0 g/dL (adult male)", "Normal haemoglobin concentration."],
                ["10.0 - 11.9 g/dL", "Mild anaemia (Grade 1)."],
                ["7.0 - 9.9 g/dL", "Moderate anaemia."],
                ["< 7.0 g/dL", "Severe anaemia (urgent medical evaluation)."],
            ],
            col_widths_mm=[96, 74],
        )
    elif ti == 12:
        hb.add_table_caption("Reference Serum Zinc, Retinol, Albumin and Random Blood Glucose Cut-Offs")
        hb.add_table(
            ["Biochemical Parameter", "Deficient / Low", "Marginal / Borderline", "Normal / Acceptable"],
            [
                ["Serum Zinc (umol/L)", "< 9.9 umol/L (severe)", "9.9 - 10.5 umol/L (moderate)", ">= 10.6 umol/L"],
                ["Serum Retinol (ug/dL)", "< 10.0 ug/dL (severe VAD)", "10.0 - 19.9 ug/dL (moderate)", ">= 20.0 ug/dL"],
                ["Serum Albumin (g/dL)", "< 3.5 g/dL (hypoalbuminaemia)", "3.5 g/dL threshold", "3.5 - 5.0 g/dL"],
                ["Random Blood Glucose (mmol/L)", "< 3.5 mmol/L (hypoglycaemia)", "3.9 - 7.8 mmol/L fasting/casual", "> 11.1 mmol/L flags diabetes"],
            ],
            col_widths_mm=[46, 42, 42, 40],
            font_size=8.3,
        )
    elif ti == 15:
        hb.add_table_caption("Normal Adult Liver Function and 24-Hour Urinary Reference Values")
        hb.add_table(
            ["Assay Category", "Analyte", "Reference Value (Adults)"],
            [
                ["Liver Function Test", "Total serum bilirubin", "5 - 17 umol/L"],
                ["Liver Function Test", "Conjugated (direct) bilirubin", "< 6 umol/L"],
                ["Liver Function Test", "Serum albumin", "35 - 50 g/L"],
                ["Liver Function Test", "Serum alkaline phosphatase (ALP)", "30 - 110 IU/L"],
                ["Liver Function Test", "Serum ALT and AST", "5 - 40 IU/L"],
                ["24-Hour Urine", "Total urinary protein", "< 0.15 g/24 hours"],
                ["24-Hour Urine", "Urinary microalbumin", "< 30 mg/24 hours"],
                ["24-Hour Urine", "Urinary calcium", "2.5 - 7.5 mmol/24 hours"],
            ],
            col_widths_mm=[44, 64, 62],
        )
    elif ti == 17:
        hb.add_table_caption("Additional Routine Blood Chemistry Reference Ranges (SI Units)")
        hb.add_table(
            ["Component", "Population", "Reference Range"],
            [
                ["Haemoglobin", "Adult Male / Adult Female", "13.0 - 18.0 g/dL (M) | 11.5 - 16.5 g/dL (F)"],
                ["Sodium (Na+)", "Adult Male and Female", "135 - 145 mmol/L"],
                ["Potassium (K+)", "Adult Male and Female", "3.5 - 5.0 mmol/L"],
                ["Chloride (Cl-)", "Adult Male and Female", "96 - 106 mmol/L"],
                ["Blood Urea", "Adult Male and Female", "2.5 - 7.0 mmol/L"],
                ["Serum Creatinine", "Adult Male and Female", "60 - 130 umol/L"],
                ["Total Serum Calcium", "Adult Male and Female", "2.12 - 2.62 mmol/L"],
                ["Fasting Blood Glucose", "Adult Male and Female", "3.3 - 5.9 mmol/L (60 - 108 mg/dL)"],
                ["Serum Phosphate", "Adult Male and Female", "0.8 - 1.4 mmol/L"],
            ],
            col_widths_mm=[48, 52, 70],
        )


def main() -> None:
    doc1 = Document(str(SRC_MOD1))
    doc2 = Document(str(SRC_SURV))

    hb = BrightPathHandbook(
        unit_code="42.3.0",
        unit_title="Nutrition Assessment and Surveillance",
        module_label="Module III",
        subtitle="Complete Digital Lecture Notes",
        hours_text="66 Nominal Hours (26 Theory / 40 Practical)",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Nutrition Assessment and Surveillance equips the learner with practical competencies to evaluate individual "
        "and community nutritional status using ABCD assessment methods and to operate nutrition surveillance systems, "
        "SMART surveys, and programme monitoring and evaluation aligned to KNEC Diploma Unit 42.3.0."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Apply the ABCD methods of nutritional assessment (anthropometry, biochemical, clinical, and dietary) at individual and community levels.",
        "Classify acute and chronic malnutrition using WHO Child Growth Standards, Z-scores, MUAC cut-offs, and adult BMI thresholds.",
        "Design, execute, and interpret community nutrition surveillance systems, SMART surveys, and programme monitoring and evaluation frameworks.",
        "Link surveillance data and early warning indicators to timely health, agricultural, and humanitarian nutrition interventions.",
    ])
    hb.add_h2("KNEC 42.3.0 Curriculum Structure")
    hb.add_table_caption("KNEC Syllabus Topic Allocation for Unit 42.3.0 (66 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [
            ["42.3.01", "Introduction to Nutrition Assessment", "4h (2T / 2P)"],
            ["42.3.02", "Nutrition Assessment Techniques", "4h (2T / 2P)"],
            ["42.3.03", "Anthropometric Assessment", "8h (3T / 5P)"],
            ["42.3.04", "Biochemical Assessment", "6h (2T / 4P)"],
            ["42.3.05", "Clinical Examination", "8h (2T / 6P)"],
            ["42.3.06", "Dietary Surveys", "10h (4T / 6P)"],
            ["42.3.07", "Introduction to Nutrition Surveillance", "6h (2T / 4P)"],
            ["42.3.08", "Methods of Nutrition Surveillance", "4h (2T / 2P)"],
            ["42.3.09", "Surveillance Information", "4h (2T / 2P)"],
            ["42.3.10", "Types of Nutrition Survey", "4h (2T / 2P)"],
            ["42.3.11", "Program Monitoring and Evaluation", "6h (2T / 4P)"],
            ["42.3.12", "Emerging Issues and Trends", "2h (1T / 1P)"],
        ],
        col_widths_mm=[26, 108, 36],
        font_size=8.4,
    )

    # TOPIC 1: 42.3.01 Introduction to Nutrition Assessment (Mod1 P14..P285)
    hb.new_section("Topic 1: Intro to Nutrition Assessment")
    hb.add_topic_banner("TOPIC 1 · 42.3.01", "Topic 1: Introduction to Nutrition Assessment", "Concepts, Burden and Causes of Malnutrition")
    seen1: set[str] = set()
    s1_a, q1 = parse_doc1_slice(doc1, 15, 180)
    emit_stream(hb, s1_a, doc1, seen_h2=seen1)
    hb.add_h2("Causes of Malnutrition (UNICEF Conceptual Framework)")
    seen1.add("CAUSES OF MALNUTRITION")
    s1_b, q2 = parse_doc1_slice(doc1, 182, 287)
    emit_stream(hb, s1_b, doc1, seen_h2=seen1)
    hb.add_figure(ASSETS / "fig1_1_unicef_malnutrition.png",
                  "Figure 1.1: UNICEF conceptual framework linking basic and underlying determinants to immediate causes of malnutrition.")
    hb.add_summary_box([
        "Nutritional assessment interprets anthropometric, biochemical, clinical, and dietary data to diagnose nutritional status.",
        "Kenya faces the triple burden of malnutrition: undernutrition (stunting, wasting, underweight), micronutrient deficiencies, and rising overweight.",
        "Malnutrition stems from immediate causes (poor intake and infection), underlying causes (food security, care, WASH), and basic societal factors.",
    ])
    hb.add_review_box(q1[:2] + q2[:2] if (q1 or q2) else [
        "Define nutritional assessment and explain four primary objectives of conducting nutrition assessments in Kenya.",
        "Using the UNICEF framework, distinguish between immediate, underlying, and basic causes of childhood undernutrition.",
        "Identify four population groups most vulnerable to malnutrition in a Kenyan community and explain their physiological risk.",
    ])

    # TOPIC 2: 42.3.02 Nutrition Assessment Techniques (ABCD + Indirect Vital/Demographic P982..1113)
    hb.new_section("Topic 2: Assessment Techniques")
    hb.add_topic_banner("TOPIC 2 · 42.3.02", "Topic 2: Nutrition Assessment Techniques", "Direct ABCD and Indirect Community Methods")
    hb.add_h2("Overview of Direct and Indirect Assessment Methods")
    hb.add_para("Nutritional assessment combines direct measurements on individuals (summarized by the ABCD mnemonic) with indirect community-level indicators that reflect underlying determinants of nutrition.")
    hb.add_table_caption("Comparison of Direct (ABCD) and Indirect Ecological Assessment Methods")
    hb.add_table(
        ["Assessment Domain", "What It Measures", "Stage of Deficiency Detected", "Common Kenyan Field Example"],
        [
            ["Anthropometry (A)", "Body dimensions, weight, height, MUAC, waist-hip ratio.", "Moderate to severe body composition shifts.", "WHO WHZ Z-scores and MUAC tape screening."],
            ["Biochemical (B)", "Blood, urine, or tissue nutrient levels and metabolites.", "Subclinical early depletion before physical signs.", "Haemoglobin (g/dL), serum retinol, urinary iodine."],
            ["Clinical (C)", "Physical examination for signs on hair, eyes, skin, oedema.", "Manifest advanced deficiency or excess.", "Bilateral pitting oedema (+ to +++), Bitot spots."],
            ["Dietary (D)", "Recent or habitual food and nutrient intakes.", "Early risk of inadequate or imbalanced intake.", "24-hour dietary recall, FFQ, Minimum Dietary Diversity."],
            ["Indirect / Ecological", "Vital statistics, morbidity rates, food balance, income.", "Population-level vulnerability and determinants.", "Under-5 mortality rate, crop yields, DHIS2 caseloads."],
        ],
        col_widths_mm=[34, 48, 44, 44],
        font_size=8.3,
    )
    s2, q_s2 = parse_doc1_slice(doc1, 983, 1113)
    emit_stream(hb, s2, doc1)
    hb.add_summary_box([
        "Direct assessment evaluates body measurements, laboratory biomarkers, clinical signs, and dietary intake directly from individuals.",
        "Indirect methods use vital statistics (IMR, under-5 mortality), demographic profiles, and socio-economic indices to identify at-risk areas.",
        "No single technique provides a complete diagnosis; combining direct and indirect indicators strengthens decision-making.",
    ])
    hb.add_review_box(q_s2[:3] if q_s2 else [
        "Explain the ABCD classification of direct nutritional assessment and the sequence in which nutrient depletion becomes detectable.",
        "List four indirect demographic and vital statistics indicators used to infer community nutrition risk.",
        "Why must socio-economic data be collected alongside anthropometric measurements during household nutrition surveys?",
    ])

    # TOPIC 3: 42.3.03 Anthropometric Assessment (Mod1 P288..564)
    hb.new_section("Topic 3: Anthropometric Assessment")
    hb.add_topic_banner("TOPIC 3 · 42.3.03", "Topic 3: Anthropometric Assessment", "Body Measurements and WHO Reference Standards")
    seen3: set[str] = set()
    s3_meas, q3a = parse_doc1_slice(doc1, 289, 480)
    emit_stream(hb, s3_meas, doc1, seen_h2=seen3)
    hb.add_h2("Interpretation of Anthropometric Measurements and Reference Cut-Offs")
    s3_interp, q3b = parse_doc1_slice(doc1, 482, 564)
    emit_stream(hb, s3_interp, doc1, skip_tables={5}, seen_h2=seen3)
    hb.add_figure(ASSETS / "fig3_1_anthro_cutoffs.png",
                  "Figure 3.1: WHO 2006 child growth Z-score boundaries alongside field MUAC traffic-light thresholds (6-59 months).")
    hb.add_summary_box([
        "Standardized positioning (two measurers for infant length, horizontal Frankfurt plane for standing height) eliminates systematic measurement error.",
        "Weight-for-height identifies acute wasting; height-for-age reflects chronic stunting; weight-for-age is a composite index of underweight.",
        "Z-scores express measurements in standard deviation units relative to the WHO 2006 median, enabling valid global comparisons.",
    ])
    hb.add_review_box((q3a + q3b)[:4] if (q3a or q3b) else [
        "Distinguish between recumbent length (< 24 months) and standing height (>= 24 months) measurement procedures.",
        "State the WHO Z-score and MUAC cut-offs that classify moderate acute malnutrition (MAM) and severe acute malnutrition (SAM).",
        "Explain three advantages and three limitations of anthropometric assessment in community surveys.",
    ])

    # TOPIC 4: 42.3.04 Biochemical Assessment (Mod1 P871..981)
    hb.new_section("Topic 4: Biochemical Assessment")
    hb.add_topic_banner("TOPIC 4 · 42.3.04", "Topic 4: Biochemical Assessment", "Laboratory Biomarkers and Reference Values")
    s4, q4 = parse_doc1_slice(doc1, 872, 981)
    emit_stream(hb, s4, doc1, skip_tables={13, 14, 16})
    hb.add_summary_box([
        "Biochemical tests detect subclinical nutrient depletion well before overt clinical lesions or growth faltering appear.",
        "Specimens include whole blood, serum or plasma, 24-hour urine collections, and functional enzyme assays.",
        "Non-nutritional confounders such as acute infection or inflammation (elevated CRP) can alter ferritin and serum retinol.",
    ])
    hb.add_review_box(q4[:4] if q4 else [
        "Explain why biochemical assessment detects nutritional deficiencies earlier than clinical examination.",
        "List two laboratory tests each for evaluating protein status, iron status, vitamin A status, and iodine adequacy.",
        "Describe two practical limitations of biochemical assessment in rural Kenyan outreach settings.",
    ])

    # TOPIC 5: 42.3.05 Clinical Examination (Mod1 P785..870)
    hb.new_section("Topic 5: Clinical Examination")
    hb.add_topic_banner("TOPIC 5 · 42.3.05", "Topic 5: Clinical Examination", "Physical Signs and Nutritional Oedema")
    s5, q5 = parse_doc1_slice(doc1, 786, 870)
    emit_stream(hb, s5, doc1, skip_tables={9})
    hb.add_table_caption("Key Clinical Signs Used in Nutrition Assessment and Associated Deficiencies")
    hb.add_table(
        ["Anatomical Site", "Observable Clinical Sign", "Probable Nutritional Implication"],
        [
            ["Hair", "Lack of lustre, thin, sparse, easy pluckability, flag sign.", "Protein-energy malnutrition (kwashiorkor), zinc deficiency."],
            ["Face & Neck", "Moon face, nasolabial dyssebacea, symmetrical thyroid enlargement (goitre).", "Kwashiorkor, riboflavin (B2) deficiency, iodine deficiency."],
            ["Eyes", "Conjunctival xerosis, Bitot spots, corneal ulceration, pale conjunctiva.", "Vitamin A deficiency (xerophthalmia), iron/folate anaemia."],
            ["Lips & Mouth", "Angular stomatitis, cheilosis, magenta tongue, bleeding spongy gums.", "Riboflavin, niacin, pyridoxine, iron, vitamin C (scurvy)."],
            ["Skin & Nails", "Flaky paint dermatosis, follicular hyperkeratosis, spoon-shaped nails (koilonychia).", "Kwashiorkor, essential fatty acids, vitamin A, chronic iron deficiency."],
            ["Musculoskeletal & Lower Limbs", "Bilateral pitting oedema (+, ++, +++), bow legs, beading of ribs (rachitic rosary).", "Severe acute malnutrition (kwashiorkor), vitamin D / calcium deficiency."],
        ],
        col_widths_mm=[34, 68, 68],
        font_size=8.4,
    )
    hb.add_summary_box([
        "Clinical assessment rapidly inspects hair, eyes, oral mucosa, skin, nails, thyroid, and extremities for deficiency signs.",
        "Bilateral pitting oedema (+ feet, ++ lower legs/hands, +++ generalized) immediately classifies a child as having severe acute malnutrition.",
        "Many clinical signs lack specificity (for example, angular stomatitis can have infectious or mixed micronutrient causes) and require confirmation.",
    ])
    hb.add_review_box(q5[:4] if q5 else [
        "Explain the procedure and clinical grading (+, ++, +++) for testing bilateral pitting oedema in children.",
        "Match four ocular or oral clinical signs to their corresponding micronutrient deficiencies.",
        "State two advantages and two limitations of clinical nutrition examination during rapid community screening.",
    ])

    # TOPIC 6: 42.3.06 Dietary Surveys (Mod1 P565..784)
    hb.new_section("Topic 6: Dietary Surveys")
    hb.add_topic_banner("TOPIC 6 · 42.3.06", "Topic 6: Dietary Surveys", "Recall, Records, Diet History, FFQ and DDS")
    s6, q6 = parse_doc1_slice(doc1, 566, 784)
    emit_stream(hb, s6, doc1, skip_tables={7})
    hb.add_summary_box([
        "The 24-hour dietary recall captures all foods and beverages consumed over the preceding day using standardized household measures.",
        "Weighed food records provide high quantitative precision for individual recipes, whereas Food Frequency Questionnaires capture habitual patterns.",
        "Dietary Diversity Scores (HDDS for households; MDD-W and MDD for infants/children) serve as rapid proxies for micronutrient adequacy.",
    ])
    hb.add_review_box(q6[:4] if q6 else [
        "Outline the four multiple-pass stages of administering an interactive 24-hour dietary recall.",
        "Compare weighed food records and Food Frequency Questionnaires in terms of respondent burden and accuracy.",
        "Explain how Household Dietary Diversity Score (HDDS) differs from Women's Minimum Dietary Diversity (MDD-W).",
    ])

    # TOPIC 7: 42.3.07 Introduction to Nutrition Surveillance (Doc2 P529..587)
    hb.new_section("Topic 7: Intro to Surveillance")
    hb.add_topic_banner("TOPIC 7 · 42.3.07", "Topic 7: Introduction to Nutrition Surveillance", "Objectives, Principles and Early Warning")
    s7 = parse_doc2_slice(doc2, 530, 588)
    emit_stream(hb, s7)
    hb.add_figure(ASSETS / "fig7_1_surveillance_cycle.png",
                  "Figure 7.1: The continuous five-stage nutrition surveillance information-to-action cycle.")
    hb.add_summary_box([
        "Nutrition surveillance systematically monitors trends in population nutritional status at regular intervals to guide policy and early action.",
        "An effective surveillance system combines standard case definitions, laboratory/field validity, fast feedback, and political commitment to act.",
        "Screening rapidly separates apparently healthy individuals who may need referral from those requiring diagnostic confirmation.",
    ])
    hb.add_review_box([
        "Distinguish between one-off nutrition assessment, growth monitoring, and ongoing nutrition surveillance.",
        "List five characteristics of an effective national or county nutrition surveillance system.",
        "Describe how community screening links to diagnostic confirmation and nutrition rehabilitation.",
    ])

    # TOPIC 8: 42.3.08 Methods of Nutrition Surveillance (Doc2 P588..645)
    hb.new_section("Topic 8: Surveillance Methods")
    hb.add_topic_banner("TOPIC 8 · 42.3.08", "Topic 8: Methods of Nutrition Surveillance", "National Surveys, Sentinel Sites and Clinics")
    s8 = parse_doc2_slice(doc2, 589, 646)
    emit_stream(hb, s8)
    hb.add_table_caption("Comparison of Major Nutrition Surveillance Data Collection Methods")
    hb.add_table(
        ["Method", "Typical Frequency", "Strengths", "Key Limitations"],
        [
            ["Large-Scale National Surveys (KDHS / MICS)", "Every 3 - 5 years.", "Nationally representative prevalence of stunting, wasting, anaemia.", "Too slow and costly for rapid emergency response."],
            ["Repeated Small-Scale Surveys (SMART)", "Seasonal / crisis triggers.", "Precise GAM/SAM and mortality estimates at county or sub-county level.", "Requires cluster sampling expertise and funding."],
            ["Clinic-Based Growth Monitoring (DHIS2)", "Continuous monthly reporting.", "Low cost using routine MCH clinic attendance.", "Selection bias toward families who attend clinics."],
            ["Sentinel Site Surveillance", "Monthly / quarterly.", "Early detection of deteriorating food security and child MUAC in hotspots.", "Not statistically representative of an entire region."],
            ["School Census Data", "Annual.", "High population coverage for height-for-age stunting trends.", "Excludes pre-schoolers (< 5y) and out-of-school children."],
        ],
        col_widths_mm=[44, 32, 48, 46],
        font_size=8.2,
    )
    hb.add_summary_box([
        "Kenya combines periodic national surveys (KDHS), continuous DHIS2 clinic data, and ASAL sentinel site early warning (NDMA).",
        "No single method fits all needs; multi-source triangulation balances representativeness with speed of response.",
    ])
    hb.add_review_box([
        "Compare sentinel site surveillance with large-scale Demographic and Health Surveys (KDHS) for drought early warning.",
        "Identify three routine indicators tracked in selective feeding centre statistics to judge programme quality.",
    ])

    # TOPIC 9: 42.3.09 Surveillance Information (Doc2 P646..719)
    hb.new_section("Topic 9: Surveillance Information")
    hb.add_topic_banner("TOPIC 9 · 42.3.09", "Topic 9: Surveillance Information", "Primary Sources, Secondary Data and Users")
    s9 = parse_doc2_slice(doc2, 647, 720)
    emit_stream(hb, s9)
    hb.add_summary_box([
        "Surveillance outputs pair nutrition outcomes (wasting, stunting) with context indicators such as water quality, crop yields, and food prices.",
        "Data originate from primary household surveys and secondary administrative records across Health, Agriculture, Education, and Statistics.",
        "Principal information users span Ministries of Health, Agricultural planners, Social Welfare programmes, and humanitarian clusters.",
    ])
    hb.add_review_box([
        "Distinguish between primary and secondary sources of nutrition surveillance data with three Kenyan examples each.",
        "Explain how Ministry of Agriculture and Ministry of Health planners use nutrition surveillance outputs differently.",
    ])

    # TOPIC 10: 42.3.10 Types of Nutrition Survey (Doc2 P720..850)
    hb.new_section("Topic 10: Nutrition Surveys")
    hb.add_topic_banner("TOPIC 10 · 42.3.10", "Topic 10: Types of Nutrition Survey", "Rapid Appraisal, SMART, Baseline and Follow-Up")
    s10 = parse_doc2_slice(doc2, 721, 851)
    emit_stream(hb, s10)
    hb.add_callout("SMART Survey Standard Design Notes", [
        "SMART (Standardized Monitoring and Assessment of Relief and Transitions) uses two-stage cluster sampling for representative GAM, SAM, and crude/under-5 mortality rates.",
        "Every SMART survey runs Emergency Nutrition Assessment (ENA) plausibility checks on age heaping, digit preference, Z-score standard deviation (0.8 - 1.2), and flagged outliers.",
    ], accent_hex="092B68", fill_hex="EFF6FF")
    hb.add_summary_box([
        "Rapid appraisals and rapid MUAC assessments generate fast preliminary snapshots to trigger emergency response and funding appeals.",
        "Baseline and follow-up surveys establish pre-intervention benchmarks and measure population-level impact after implementation.",
        "Survey data inform targeted pregnancy monitoring, optimal breastfeeding promotion, and complementary feeding counselling.",
    ])
    hb.add_review_box([
        "Differentiate between a rapid nutrition assessment and a representative baseline SMART survey.",
        "Why is Weight-for-Height recommended alongside bilateral oedema for assessing acute malnutrition during rapid surveys?",
    ])

    # TOPIC 11: 42.3.11 Program Monitoring and Evaluation (Doc2 P851..911)
    hb.new_section("Topic 11: Program M and E")
    hb.add_topic_banner("TOPIC 11 · 42.3.11", "Topic 11: Program Monitoring and Evaluation", "Results Chain and Indicator Criteria")
    s11 = parse_doc2_slice(doc2, 852, 912)
    emit_stream(hb, s11)
    hb.add_table_caption("Nutrition Programme Results Chain (Inputs to Long-Term Impact)")
    hb.add_table(
        ["Stage", "Definition", "Practical Nutrition Programme Example"],
        [
            ["Inputs", "Human, financial, physical, and commodity resources mobilized.", "Trained nutritionists, therapeutic RUTF stock, MUAC tapes, clinic space."],
            ["Processes", "Activities converting inputs into services and training.", "Caregiver IYCF counselling, CMAM defaulter tracing, data audits."],
            ["Outputs", "Immediate countable products or service reach achieved.", "Children screened per month, health workers trained, mothers reached."],
            ["Outcomes", "Short- and medium-term behaviour or clinical improvements.", "Exclusive breastfeeding rate, minimum dietary diversity, OTP cure rate > 75%."],
            ["Impact", "Long-term population health and mortality reduction.", "Sustained reduction in county stunting (< 5y) and under-five mortality."],
        ],
        col_widths_mm=[30, 62, 78],
        font_size=8.4,
    )
    hb.add_summary_box([
        "Monitoring tracks routine inputs, processes, and outputs continuously, whereas evaluation judges outcome and impact against targets.",
        "Good M&E indicators must be valid, sensitive to change, reliable across observers, operational, objective, and comparable.",
    ])
    hb.add_review_box([
        "Give one nutrition indicator for each of the following levels: Input, Process, Output, and Immediate Outcome.",
        "Explain five selection criteria used to validate a nutrition monitoring indicator.",
    ])

    # TOPIC 12: 42.3.12 Emerging Issues and Trends (Doc2 P912..935 + Kenyan updates)
    hb.new_section("Topic 12: Emerging Issues")
    hb.add_topic_banner("TOPIC 12 · 42.3.12", "Topic 12: Emerging Issues and Trends", "Digital DHIS2, Sustainability and Action")
    s12 = parse_doc2_slice(doc2, 913, len(doc2.paragraphs))
    emit_stream(hb, s12)
    hb.add_h2("Contemporary Innovations in Kenya Nutrition Surveillance")
    hb.add_bullets([
        "Digital DHIS2 and mHealth Data Capture: Mobile tablets (ODK, KoboToolbox, and KHIS/DHIS2 trackers) cut reporting lag and run instant range validation in field surveys.",
        "Integrated Phase Classification (IPC) Acute Malnutrition: Harmonizes SMART anthropometry, food security, and health drivers to grade county severity phases.",
        "Family MUAC (Mother-Led Screening): Caregivers trained to screen children weekly with colour-coded MUAC tapes detect wasting earlier and reduce clinic late-presentations.",
        "Biomarker and Double-Burden Integration: National surveys increasingly integrate micronutrient biomarkers, inflammation markers (CRP/AGP), and NCD cardiometabolic screening.",
    ])
    hb.add_summary_box([
        "Surveillance systems fail when sustainable financing, trained personnel, or institutional linkage to rapid action are absent.",
        "Modern digital workflows (KHIS/DHIS2, KoboToolbox, Family MUAC, and IPC) turn surveillance data into faster preventive responses.",
    ])
    hb.add_review_box([
        "Discuss three institutional or sustainability barriers that weaken county nutrition surveillance systems in Kenya.",
        "Explain how Family MUAC and mobile DHIS2 tools strengthen early detection and accountability.",
    ])

    hb.save(OUT)


if __name__ == "__main__":
    main()
