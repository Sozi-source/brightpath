"""
Build ICMHS Business Plan — THIKA MAIN CAMPUS EDITION (January–December 2027)
Phase 1: Thika Main Campus Only (Future campus expansion deferred to a later phase)

Authentic Kenyan Institutional Board Standard (purged of generic AI styles):
  - Official ICMHS Crest (from public/branding/icmhs-logo.webp) + 60/40 Navy & Gold Institutional Accent Stripe
  - Classic Corporate & Academic Typography (Georgia / Times New Roman in DOCX; Times-Roman + tabular Helvetica in PDF)
  - Executive KPI Strip & Accounting-Grade Financial Tables (right-aligned numbers, double-rule totals, semantic surplus/deficit ink)
  - 1-Year Scope (January–December 2027, Phase 1: Thika Main Campus)
  - 6 Core Programmes (MS-L5, MS-L6, OTM-L5, OTM-L6, OPT-L6, AIDS-L6)
  - Clear Cost & Expenditure Breakdown (CAPEX, Tracked OPEX, and Pending Finance Items)
  - Term-by-Term Cashflow Projections (Pre-Launch, Term 1 Jan–Apr, Term 2 May–Aug, Term 3 Sep–Dec)

Outputs:
  1. artifacts/ICMHS_Thika_Business_Plan_2027_Final.docx
  2. artifacts/ICMHS_Thika_Business_Plan_2027_Final.pdf
  3. artifacts/ICMHS_Data_Collection_Workbook_v3_Updated.xlsx
"""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from typing import Any

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from PIL import Image as PILImage

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Image as RLImage,
    PageBreak,
    Paragraph as RP,
    SimpleDocTemplate,
    Spacer,
    Table as RT,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS = ROOT / "artifacts"
LOGO_WEBP = ROOT / "public" / "branding" / "icmhs-logo.webp"
DOCX_FINAL = ARTIFACTS / "ICMHS_Thika_Business_Plan_2027_Final.docx"
PDF_FINAL = ARTIFACTS / "ICMHS_Thika_Business_Plan_2027_Final.pdf"
XLSX_OUT = ARTIFACTS / "ICMHS_Data_Collection_Workbook_v3_Updated.xlsx"

# Official ICMHS Institutional Palette (Navy, Shield Blue, Laurel Gold, Ribbon Crimson)
NAVY_HEX = "0F3554"         # Primary institutional authority & table headers
ROYAL_HEX = "1D4ED8"        # ICMHS shield accent (60% bar)
GOLD_HEX = "C59B27"         # ICMHS laurel gold accent (40% bar)
CRIMSON_HEX = "991B1B"      # ICMHS ribbon crimson (deficits / high-risk callouts)
EMERALD_HEX = "065F46"      # Deep institutional green (positive operating surplus)
TEXT_HEX = "1A202C"         # High-contrast dark ink
MUTED_HEX = "52606D"        # Neutral warm gray subtitles & footers
TINT_HEX = "F4F7FA"         # Subtle warm-ice zebra tint
TOTAL_BG_HEX = "E8EFF7"     # Clean institutional total-row highlight
RULE_HEX = "CBD2D9"         # Fine hairline border

# ==============================================================================
# ABBREVIATIONS & BRIEF DEFINITION OF TERMS
# ==============================================================================

ABBREVIATIONS_AND_TERMS: list[tuple[str, str]] = [
    ("ICMHS", "Imperial College of Medical and Health Sciences — the private TVETA-regulated institution implementing Phase 1 of this course expansion at Thika Main Campus."),
    ("TVETA", "Technical and Vocational Education and Training Authority — Kenya's statutory authority for TVET institutional licensing and programme accreditation."),
    ("CDACC", "Curriculum Development, Assessment and Certification Council — national body overseeing CBET curricula, competency assessments, and certification."),
    ("KHPOA", "Kenya Health Professions Oversight Authority — statutory regulatory oversight body for health-professions training and clinical practice."),
    ("KMLTTB", "Kenya Medical Laboratory Technicians and Technologists Board — statutory professional board licensing medical laboratory trainers and practitioners."),
    ("KCSE", "Kenya Certificate of Secondary Education — national secondary qualification used to verify minimum programme admission grades and subject clusters."),
    ("KMTC", "Kenya Medical Training College — public medical training institution included in the competitor tuition benchmark."),
    ("CBET", "Competency-Based Education and Training — modular, practical-skills training model mandated under TVETA and CDACC."),
    ("CAPEX", "Capital Expenditure — upfront multi-year capital investment in laboratory, diagnostic, and ICT equipment at Thika Main Campus."),
    ("OPEX", "Operating Expenditure — recurring 2027 annual operating outlays, including trainer payroll, regulatory accreditation, consumables, and clinical supervision."),
    ("MoU", "Memorandum of Understanding — formal clinical attachment agreement between ICMHS Thika Main Campus and partner hospitals (including Thika Level 5 Hospital)."),
    ("NSSF / SHIF / AHL / NITA", "Mandatory Kenyan statutory employer payroll contributions (National Social Security Fund, Social Health Insurance Fund, Affordable Housing Levy, and National Industrial Training Authority)."),
    ("KES", "Kenyan Shilling — the reporting currency for all tuition fees, capital budgets, operating expenditures, and cashflow projections."),
    ("Student-Term", "One admitted student enrolled for one academic term; used to calculate 2027 tuition across staggered intakes (Jan/Mar = 3 terms, May = 2 terms, Sep = 1 term)."),
    ("Conversion Rate (60%)", "Proportion of estimated registrations projected to convert into fee-paying admissions; financial and cashflow projections use Admissions only, not Registrations."),
    ("Operating Surplus (Pre-CAPEX)", "2027 gross cash inflows less 2027 tracked recurring OPEX and accreditation, excluding upfront multi-year capital equipment."),
    ("Programme Codes", "MS-L5 / MS-L6 (Mortuary Science Cert./Dip.), OTM-L5 / OTM-L6 (Orthopaedic & Trauma Cert./Dip.), OPT-L6 (Optometry Dip.), and AIDS-L6 (AI & Data Science Dip.)."),
]

# ==============================================================================
# VERIFIED 1-YEAR (JAN–DEC 2027) SIX-COURSE DATA MODEL — THIKA MAIN CAMPUS
# ==============================================================================

COURSES: list[dict[str, Any]] = [
    {
        "code": "MS-L5",
        "name": "Mortuary Science",
        "level": "Level 5 (Certificate)",
        "short": "Mortuary Science (L5 Cert)",
        "terms": 5,
        "dept": "School of Health & Social Sciences (1 HoD, 1 Coord.)",
        "regulator": "TVETA / KHPOA",
        "exam_body": "CDACC",
        "tveta_status": "Inspected — Awaiting Approval",
        "kcse_grade": "D Plain",
        "clusters": "None",
        "accr_fee": 45_000,
        "fee_per_term": 28_000,
        "thika_reg": (20, 15, 35),
        "conv": 0.60,
        "equip_capex": 0.0,
        "equip_note": "Shared with MS-L6 lab (44 workbook items incl. 16% VAT)",
        "equip_status": "Workbook-verified (shared)",
        "trainers_thika": 1,
        "trainer_salary": 50_000,
        "trainer_qual": "BSc Medical Laboratory Sciences, registered with KMLTTB",
    },
    {
        "code": "MS-L6",
        "name": "Mortuary Science",
        "level": "Level 6 (Diploma)",
        "short": "Mortuary Science (L6 Dip)",
        "terms": 8,
        "dept": "School of Health & Social Sciences (1 HoD, 1 Coord.)",
        "regulator": "TVETA / KHPOA",
        "exam_body": "CDACC",
        "tveta_status": "Inspected — Awaiting Approval",
        "kcse_grade": "C Minus",
        "clusters": "None",
        "accr_fee": 45_000,
        "fee_per_term": 34_000,
        "thika_reg": (20, 15, 35),
        "conv": 0.60,
        "equip_capex": 6_534_181.40,
        "equip_note": "44 workbook items incl. 16% VAT (biosafety cabinet, autopsy tables, embalming machines, PPE) — shared with MS-L5",
        "equip_status": "Workbook-verified (quotes pending)",
        "trainers_thika": 1,
        "trainer_salary": 50_000,
        "trainer_qual": "BSc Medical Laboratory Sciences, registered with KMLTTB",
    },
    {
        "code": "OTM-L5",
        "name": "Orthopaedic & Trauma Medicine",
        "level": "Level 5 (Certificate)",
        "short": "Orthopaedic & Trauma (L5 Cert)",
        "terms": 5,
        "dept": "School of Applied Sciences (1 HoD, 2 Coords.)",
        "regulator": "TVETA / KHPOA",
        "exam_body": "CDACC",
        "tveta_status": "Inspected — Awaiting Approval",
        "kcse_grade": "C Minus",
        "clusters": "Eng/Kisw C-; Bio C-; Math/Phy/Chem D+",
        "accr_fee": 45_000,
        "fee_per_term": 30_000,
        "thika_reg": (25, 15, 30),
        "conv": 0.60,
        "equip_capex": 6_534_181.40,
        "equip_note": "Operations estimate (shared with OTM-L6; 3 vendor quotations required)",
        "equip_status": "Operations estimate (unquoted)",
        "trainers_thika": 1,
        "trainer_salary": 50_000,
        "trainer_qual": "BSc Clinical Medicine & Surgery / Higher National Diploma in Orthopaedics & Trauma Medicine",
    },
    {
        "code": "OTM-L6",
        "name": "Orthopaedic & Trauma Medicine",
        "level": "Level 6 (Diploma)",
        "short": "Orthopaedic & Trauma (L6 Dip)",
        "terms": 8,
        "dept": "School of Applied Sciences (1 HoD, 2 Coords.)",
        "regulator": "TVETA / KHPOA",
        "exam_body": "CDACC",
        "tveta_status": "Inspected — Awaiting Approval",
        "kcse_grade": "C Plain",
        "clusters": "Eng/Kisw C; Bio C; Math/Phy/Chem C-",
        "accr_fee": 45_000,
        "fee_per_term": 33_000,
        "thika_reg": (30, 15, 35),
        "conv": 0.60,
        "equip_capex": 0.0,
        "equip_note": "Shared with OTM-L5 lab estimate",
        "equip_status": "Operations estimate (shared)",
        "trainers_thika": 1,
        "trainer_salary": 50_000,
        "trainer_qual": "BSc Clinical Medicine & Surgery / Higher National Diploma in Orthopaedics & Trauma Medicine",
    },
    {
        "code": "OPT-L6",
        "name": "Optometry",
        "level": "Level 6 (Diploma)",
        "short": "Optometry (L6 Dip)",
        "terms": 8,
        "dept": "School of Applied Sciences (1 HoD, 2 Coords.)",
        "regulator": "TVETA / KHPOA",
        "exam_body": "KHPOA / CDACC",
        "tveta_status": "Inspected — Awaiting Approval",
        "kcse_grade": "C Minus",
        "clusters": "None",
        "accr_fee": 45_000,
        "fee_per_term": 34_000,
        "thika_reg": (25, 15, 30),
        "conv": 0.60,
        "equip_capex": 7_614_634.40,
        "equip_note": "21 workbook instruments (phoropters, retinoscopes, slit lamps, keratometers, tonometers, lensmeters)",
        "equip_status": "Workbook-verified (quotes pending)",
        "trainers_thika": 1,
        "trainer_salary": 50_000,
        "trainer_qual": "BSc Nursing / BSc Optometry",
    },
    {
        "code": "AIDS-L6",
        "name": "AI & Data Science (Health Apps)",
        "level": "Level 6 (Diploma)",
        "short": "AI & Data Science (L6 Dip)",
        "terms": 6,
        "dept": "School of Health Records & IT (1 HoD, 1 Coord.)",
        "regulator": "TVETA",
        "exam_body": "CDACC",
        "tveta_status": "Inspected — Awaiting Approval",
        "kcse_grade": "C Minus",
        "clusters": "None",
        "accr_fee": 5_000,
        "fee_per_term": 30_000,
        "thika_reg": (0, 0, 0),
        "conv": 0.60,
        "equip_capex": 2_000_000.00,
        "equip_note": "Operations estimate (KES 2.0M computer & AI lab; 3 vendor quotations required)",
        "equip_status": "Operations estimate (unquoted)",
        "trainers_thika": 1,
        "trainer_salary": 50_000,
        "trainer_qual": "BSc Computer Science / Information Communication Technology",
    },
]

COMPETITOR_BENCHMARKS = [
    {"course": "Cert. Orthopaedic & Trauma (L5)", "icmhs": "30,000", "kmtc": "15,000", "goshen": "21,000", "jodan": "28,000", "jfc_munene": "28,000", "tricent": "33,000", "nairobi_womens": "45,000", "northcoast": "38,400", "dept": "Applied Sciences", "exam_body": "CDACC"},
    {"course": "Dip. Orthopaedic & Trauma (L6)", "icmhs": "33,000", "kmtc": "15,000", "goshen": "26,000", "jodan": "30,000", "jfc_munene": "34,000", "tricent": "35,000", "nairobi_womens": "45,000", "northcoast": "58,400", "dept": "Applied Sciences", "exam_body": "CDACC"},
    {"course": "Cert. Mortuary Science (L5)", "icmhs": "28,000", "kmtc": "15,000", "goshen": "25,000", "jodan": "N/A", "jfc_munene": "24,000", "tricent": "30,000", "nairobi_womens": "N/A", "northcoast": "N/A", "dept": "Health & Social Sci.", "exam_body": "CDACC"},
    {"course": "Dip. Mortuary Science (L6)", "icmhs": "34,000", "kmtc": "15,000", "goshen": "27,000", "jodan": "N/A", "jfc_munene": "34,000", "tricent": "35,000", "nairobi_womens": "N/A", "northcoast": "N/A", "dept": "Health & Social Sci.", "exam_body": "CDACC"},
    {"course": "Dip. Optometry (L6)", "icmhs": "34,000", "kmtc": "15,000", "goshen": "N/A", "jodan": "N/A", "jfc_munene": "32,000", "tricent": "35,000", "nairobi_womens": "N/A", "northcoast": "N/A", "dept": "Applied Sciences", "exam_body": "CDACC / KHPOA"},
    {"course": "AI & Data Science (Level 6 Dip)", "icmhs": "30,000", "kmtc": "N/A", "goshen": "N/A", "jodan": "N/A", "jfc_munene": "N/A", "tricent": "N/A", "nairobi_womens": "N/A", "northcoast": "N/A", "dept": "Health Records & IT", "exam_body": "CDACC"},
]


def fmt_kes(val: float, decimals: int = 0) -> str:
    if decimals == 0:
        return f"{round(val):,}"
    return f"{val:,.{decimals}f}"


def _logo_png_bytes() -> BytesIO | None:
    if not LOGO_WEBP.exists():
        return None
    im = PILImage.open(LOGO_WEBP).convert("RGBA")
    bg = PILImage.new("RGBA", im.size, (255, 255, 255, 255))
    bg.paste(im, (0, 0), im)
    buf = BytesIO()
    bg.convert("RGB").save(buf, format="PNG")
    buf.seek(0)
    return buf


def compute_1yr_model() -> dict[str, Any]:
    rows = []
    for c in COURSES:
        j_r, m_r, s_r = c["thika_reg"]
        conv = c["conv"]

        j_a, m_a, s_a = round(j_r * conv), round(m_r * conv), round(s_r * conv)
        reg_tot = j_r + m_r + s_r
        adm_tot = j_a + m_a + s_a
        student_terms = (3 * j_a) + (2 * m_a) + (1 * s_a)

        t1_tuition = j_a * c["fee_per_term"]
        t2_tuition = (j_a + m_a) * c["fee_per_term"]
        t3_tuition = (j_a + m_a + s_a) * c["fee_per_term"]
        tuition_2027 = student_terms * c["fee_per_term"]

        t1_att = j_a * 5_000
        t2_att = m_a * 5_000
        t3_att = s_a * 5_000
        att_levy_2027 = adm_tot * 5_000

        t1_inflow = t1_tuition + t1_att
        t2_inflow = t2_tuition + t2_att
        t3_inflow = t3_tuition + t3_att
        inflow_2027 = tuition_2027 + att_levy_2027

        accr_2027 = c["accr_fee"]
        sal_monthly = c["trainers_thika"] * c["trainer_salary"]
        sal_2027 = sal_monthly * 12
        opex_2027 = accr_2027 + sal_2027
        capex_2027 = c["equip_capex"]
        total_outflow_2027 = capex_2027 + opex_2027

        op_surplus_2027 = inflow_2027 - opex_2027
        net_after_capex_2027 = inflow_2027 - total_outflow_2027

        rows.append(
            {
                **c,
                "j_r": j_r, "m_r": m_r, "s_r": s_r,
                "j_a": j_a, "m_a": m_a, "s_a": s_a,
                "reg_tot": reg_tot, "adm_tot": adm_tot,
                "student_terms_2027": student_terms,
                "t1_tuition": t1_tuition, "t2_tuition": t2_tuition, "t3_tuition": t3_tuition,
                "tuition_2027": tuition_2027,
                "t1_att": t1_att, "t2_att": t2_att, "t3_att": t3_att,
                "att_levy_2027": att_levy_2027,
                "t1_inflow": t1_inflow, "t2_inflow": t2_inflow, "t3_inflow": t3_inflow,
                "inflow_2027": inflow_2027,
                "accr_2027": accr_2027,
                "sal_monthly": sal_monthly,
                "sal_2027": sal_2027,
                "opex_2027": opex_2027,
                "capex_2027": capex_2027,
                "total_outflow_2027": total_outflow_2027,
                "op_surplus_2027": op_surplus_2027,
                "net_after_capex_2027": net_after_capex_2027,
            }
        )

    keys = [
        "j_r", "m_r", "s_r", "j_a", "m_a", "s_a",
        "reg_tot", "adm_tot", "student_terms_2027",
        "t1_tuition", "t2_tuition", "t3_tuition", "tuition_2027",
        "t1_att", "t2_att", "t3_att", "att_levy_2027",
        "t1_inflow", "t2_inflow", "t3_inflow", "inflow_2027",
        "accr_2027", "sal_monthly", "sal_2027", "opex_2027",
        "capex_2027", "total_outflow_2027", "op_surplus_2027", "net_after_capex_2027",
        "trainers_thika",
    ]
    tot = {k: sum(r[k] for r in rows) for k in keys}

    sal_per_term = tot["sal_monthly"] * 4
    cashflow = {
        "pre_inflow": 0,
        "pre_accr": tot["accr_2027"],
        "pre_sal": 0,
        "pre_opex": tot["accr_2027"],
        "pre_op_net": -tot["accr_2027"],
        "pre_capex": tot["capex_2027"],
        "pre_net": -tot["accr_2027"] - tot["capex_2027"],

        "t1_new_adm": tot["j_a"],
        "t1_active": tot["j_a"],
        "t1_tuition": tot["t1_tuition"],
        "t1_att": tot["t1_att"],
        "t1_inflow": tot["t1_inflow"],
        "t1_opex": sal_per_term,
        "t1_op_net": tot["t1_inflow"] - sal_per_term,

        "t2_new_adm": tot["m_a"],
        "t2_active": tot["j_a"] + tot["m_a"],
        "t2_tuition": tot["t2_tuition"],
        "t2_att": tot["t2_att"],
        "t2_inflow": tot["t2_inflow"],
        "t2_opex": sal_per_term,
        "t2_op_net": tot["t2_inflow"] - sal_per_term,

        "t3_new_adm": tot["s_a"],
        "t3_active": tot["j_a"] + tot["m_a"] + tot["s_a"],
        "t3_tuition": tot["t3_tuition"],
        "t3_att": tot["t3_att"],
        "t3_inflow": tot["t3_inflow"],
        "t3_opex": sal_per_term,
        "t3_op_net": tot["t3_inflow"] - sal_per_term,
    }
    cashflow["cum_op_pre"] = cashflow["pre_op_net"]
    cashflow["cum_op_t1"] = cashflow["cum_op_pre"] + cashflow["t1_op_net"]
    cashflow["cum_op_t2"] = cashflow["cum_op_t1"] + cashflow["t2_op_net"]
    cashflow["cum_op_t3"] = cashflow["cum_op_t2"] + cashflow["t3_op_net"]

    cashflow["cum_net_pre"] = cashflow["pre_net"]
    cashflow["cum_net_t1"] = cashflow["cum_net_pre"] + cashflow["t1_op_net"]
    cashflow["cum_net_t2"] = cashflow["cum_net_t1"] + cashflow["t2_op_net"]
    cashflow["cum_net_t3"] = cashflow["cum_net_t2"] + cashflow["t3_op_net"]

    health_rows = [r for r in rows if r["code"] != "AIDS-L6"]
    health_only = {
        "capex": sum(r["capex_2027"] for r in health_rows),
        "opex": sum(r["opex_2027"] for r in health_rows),
        "inflow": sum(r["inflow_2027"] for r in health_rows),
        "op_surplus": sum(r["op_surplus_2027"] for r in health_rows),
        "net_post_capex": sum(r["net_after_capex_2027"] for r in health_rows),
        "trainers": sum(r["trainers_thika"] for r in health_rows),
    }

    return {"rows": rows, "totals": tot, "cashflow": cashflow, "health_only": health_only}


# ==============================================================================
# DOCX HELPERS — INSTITUTIONAL BOARD DESIGN (GEORGIA / TIMES NEW ROMAN)
# ==============================================================================

def _rgb(hex_str: str) -> RGBColor:
    return RGBColor(int(hex_str[0:2], 16), int(hex_str[2:4], 16), int(hex_str[4:6], 16))


def set_cell_shading(cell, fill_hex: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill_hex)
    tc_pr.append(shd)


def set_cell_margins(cell, top=60, bottom=60, left=80, right=80) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = OxmlElement("w:tcMar")
    for m, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{m}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tc_mar.append(node)
    tc_pr.append(tc_mar)


def set_cell_borders(cell, top=None, bottom=None, left=None, right=None) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_borders = OxmlElement("w:tcBorders")
    for edge, spec in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        if spec is None:
            continue
        val, sz, col = spec
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), val)
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), col)
        tc_borders.append(el)
    tc_pr.append(tc_borders)


def set_institutional_table_borders(table) -> None:
    """Crisp corporate financial borders: institutional navy top/bottom, fine horizontal rules, zero heavy vertical grid clutter."""
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    spec = {
        "top": ("single", "12", NAVY_HEX),
        "bottom": ("single", "12", NAVY_HEX),
        "insideH": ("single", "4", RULE_HEX),
        "left": ("none", "0", "FFFFFF"),
        "right": ("none", "0", "FFFFFF"),
        "insideV": ("none", "0", "FFFFFF"),
    }
    for edge, (val, sz, col) in spec.items():
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), val)
        el.set(qn("w:sz"), sz)
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), col)
        borders.append(el)
    tbl_pr.append(borders)


def add_page_number_to_run(run) -> None:
    fldChar1 = OxmlElement("w:fldChar")
    fldChar1.set(qn("w:fldCharType"), "begin")
    instrText = OxmlElement("w:instrText")
    instrText.set(qn("xml:space"), "preserve")
    instrText.text = "PAGE"
    fldChar2 = OxmlElement("w:fldChar")
    fldChar2.set(qn("w:fldCharType"), "separate")
    fldChar3 = OxmlElement("w:fldChar")
    fldChar3.set(qn("w:fldCharType"), "end")
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)
    run._r.append(fldChar3)


def add_accent_ribbon_docx(doc: Document) -> None:
    """Two-tone institutional accent bar (60% Navy/Royal Blue + 40% Kenyan Gold)."""
    tbl = doc.add_table(rows=1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_pr = tbl._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "bottom", "left", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "none")
        borders.append(el)
    tbl_pr.append(borders)
    trPr = tbl.rows[0]._tr.get_or_add_trPr()
    trH = OxmlElement("w:trHeight")
    trH.set(qn("w:val"), "75")
    trH.set(qn("w:hRule"), "exact")
    trPr.append(trH)
    widths = [4.26, 2.84]
    fills = [NAVY_HEX, GOLD_HEX]
    for i in range(2):
        c = tbl.rows[0].cells[i]
        c.width = Inches(widths[i])
        set_cell_shading(c, fills[i])
        set_cell_margins(c, top=0, bottom=0, left=0, right=0)
        p = c.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0


def add_kpi_strip_docx(doc: Document, cards: list[tuple[str, str, str, str]]) -> None:
    """Clean 4-column executive KPI bar with colored top accent borders."""
    tbl = doc.add_table(rows=1, cols=len(cards))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_pr = tbl._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "bottom", "left", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "none")
        borders.append(el)
    tbl_pr.append(borders)

    w = 7.1 / len(cards)
    for i, (label, val, sub, accent) in enumerate(cards):
        c = tbl.rows[0].cells[i]
        c.width = Inches(w)
        set_cell_shading(c, "FFFFFF")
        set_cell_margins(c, top=85, bottom=85, left=100, right=100)
        set_cell_borders(
            c,
            top=("single", "18", accent),
            bottom=("single", "6", RULE_HEX),
            left=("single", "6", RULE_HEX),
            right=("single", "6", RULE_HEX),
        )
        p1 = c.paragraphs[0]
        p1.paragraph_format.space_before = Pt(0)
        p1.paragraph_format.space_after = Pt(2)
        r1 = p1.add_run(label)
        r1.bold = True
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(7.5)
        r1.font.color.rgb = _rgb(MUTED_HEX)

        p2 = c.add_paragraph()
        p2.paragraph_format.space_before = Pt(0)
        p2.paragraph_format.space_after = Pt(2)
        r2 = p2.add_run(val)
        r2.bold = True
        r2.font.name = "Georgia"
        r2.font.size = Pt(12.5)
        r2.font.color.rgb = _rgb(accent)

        p3 = c.add_paragraph()
        p3.paragraph_format.space_before = Pt(0)
        p3.paragraph_format.space_after = Pt(0)
        r3 = p3.add_run(sub)
        r3.font.name = "Times New Roman"
        r3.font.size = Pt(7.5)
        r3.font.color.rgb = _rgb(MUTED_HEX)

    sp = doc.add_paragraph()
    sp.paragraph_format.space_before = Pt(0)
    sp.paragraph_format.space_after = Pt(5)


def add_section_heading(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.keep_with_next = True
    pPr = p._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "8")
    bottom.set(qn("w:space"), "3")
    bottom.set(qn("w:color"), GOLD_HEX)
    pBdr.append(bottom)
    pPr.append(pBdr)
    run = p.add_run(text)
    run.bold = True
    run.font.name = "Georgia"
    run.font.size = Pt(11.5)
    run.font.color.rgb = _rgb(NAVY_HEX)


def add_sub_heading(doc: Document, text: str) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(9)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.bold = True
    run.font.name = "Georgia"
    run.font.size = Pt(9.8)
    run.font.color.rgb = _rgb(NAVY_HEX)


def add_body(doc: Document, text: str, italic: bool = False, size: float = 9.8) -> None:
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.line_spacing = 1.22
    run = p.add_run(text)
    run.italic = italic
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.font.color.rgb = _rgb(MUTED_HEX if italic else TEXT_HEX)


def add_styled_table(
    doc: Document,
    headers: list[str],
    rows: list[list[str]],
    col_widths: list[float] | None = None,
    right_align_cols: set[int] | None = None,
    bold_last_row: bool = False,
    bold_rows: set[int] | None = None,
    font_size: float = 8.3,
) -> None:
    right_align_cols = right_align_cols or set()
    bold_rows = bold_rows or set()
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_institutional_table_borders(table)

    hdr_row = table.rows[0]
    trPr = hdr_row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))
    trPr.append(OxmlElement("w:cantSplit"))
    for ci, h in enumerate(headers):
        cell = hdr_row.cells[ci]
        set_cell_shading(cell, NAVY_HEX)
        set_cell_margins(cell, top=70, bottom=70, left=65, right=65)
        set_cell_borders(cell, bottom=("single", "12", GOLD_HEX))
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT if ci in right_align_cols else WD_ALIGN_PARAGRAPH.LEFT
        r = p.add_run(h)
        r.bold = True
        r.font.name = "Times New Roman"
        r.font.size = Pt(font_size)
        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        if col_widths:
            cell.width = Inches(col_widths[ci])

    for ri, row in enumerate(rows):
        is_highlight = (bold_last_row and (ri == len(rows) - 1)) or (ri in bold_rows)
        tr = table.rows[ri + 1]
        tr._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        bg = TOTAL_BG_HEX if is_highlight else (TINT_HEX if ri % 2 == 1 else "FFFFFF")
        for ci, val in enumerate(row):
            val_s = str(val)
            cell = tr.cells[ci]
            set_cell_shading(cell, bg)
            set_cell_margins(cell, top=55, bottom=55, left=65, right=65)
            if is_highlight:
                set_cell_borders(
                    cell,
                    top=("single", "6", NAVY_HEX),
                    bottom=("double" if ri == len(rows) - 1 else "single", "6", NAVY_HEX),
                )
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.alignment = WD_ALIGN_PARAGRAPH.RIGHT if ci in right_align_cols else WD_ALIGN_PARAGRAPH.LEFT
            r = p.add_run(val_s)
            r.bold = is_highlight or (ci == 0 and len(val_s) <= 10)
            r.font.name = "Times New Roman"
            r.font.size = Pt(font_size)
            if ci in right_align_cols and val_s.startswith("+"):
                r.font.color.rgb = _rgb(EMERALD_HEX)
            elif ci in right_align_cols and val_s.startswith("-") and len(val_s) > 2:
                r.font.color.rgb = _rgb(CRIMSON_HEX)
            else:
                r.font.color.rgb = _rgb(NAVY_HEX if is_highlight else TEXT_HEX)
            if col_widths:
                cell.width = Inches(col_widths[ci])

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(4)


def build_docx(data: dict[str, Any]) -> None:
    doc = Document()
    for sec in doc.sections:
        sec.page_width = Inches(8.27)
        sec.page_height = Inches(11.69)
        sec.top_margin = Inches(0.65)
        sec.bottom_margin = Inches(0.65)
        sec.left_margin = Inches(0.58)
        sec.right_margin = Inches(0.58)
        sec.different_first_page_header_footer = True

        hp = sec.header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hr = hp.add_run("IMPERIAL COLLEGE OF MEDICAL & HEALTH SCIENCES  |  THIKA MAIN CAMPUS BUSINESS PLAN (2027)")
        hr.font.name = "Times New Roman"
        hr.font.size = Pt(8)
        hr.font.color.rgb = _rgb(MUTED_HEX)

        fp = sec.footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        fr1 = fp.add_run("Confidential — Board Investment & Cashflow Plan (Phase 1: Thika Main Campus)   |   Page ")
        fr1.font.name = "Times New Roman"
        fr1.font.size = Pt(8)
        fr1.font.color.rgb = _rgb(MUTED_HEX)
        fr2 = fp.add_run()
        fr2.font.name = "Times New Roman"
        fr2.font.size = Pt(8)
        fr2.font.color.rgb = _rgb(MUTED_HEX)
        add_page_number_to_run(fr2)

    rows = data["rows"]
    tot = data["totals"]
    cf = data["cashflow"]
    ho = data["health_only"]

    # Official ICMHS Letterhead Header Table (Crest + Institution Title)
    hdr_tbl = doc.add_table(rows=1, cols=2)
    hdr_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr_pr = hdr_tbl._tbl.tblPr
    hb = OxmlElement("w:tblBorders")
    for edge in ("top", "bottom", "left", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "none")
        hb.append(el)
    hdr_pr.append(hb)

    c_logo = hdr_tbl.rows[0].cells[0]
    c_logo.width = Inches(1.1)
    c_logo.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_margins(c_logo, top=20, bottom=20, left=0, right=60)
    logo_buf = _logo_png_bytes()
    if logo_buf is not None:
        lp = c_logo.paragraphs[0]
        lp.paragraph_format.space_before = Pt(0)
        lp.paragraph_format.space_after = Pt(0)
        lp.add_run().add_picture(logo_buf, width=Inches(0.92))

    c_title = hdr_tbl.rows[0].cells[1]
    c_title.width = Inches(6.0)
    c_title.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    set_cell_margins(c_title, top=20, bottom=20, left=40, right=0)

    p_inst = c_title.paragraphs[0]
    p_inst.paragraph_format.space_before = Pt(0)
    p_inst.paragraph_format.space_after = Pt(2)
    r_inst = p_inst.add_run("IMPERIAL COLLEGE OF MEDICAL AND HEALTH SCIENCES (ICMHS)")
    r_inst.bold = True
    r_inst.font.name = "Georgia"
    r_inst.font.size = Pt(10)
    r_inst.font.color.rgb = _rgb(ROYAL_HEX)

    p_title = c_title.add_paragraph()
    p_title.paragraph_format.space_before = Pt(0)
    p_title.paragraph_format.space_after = Pt(3)
    r_title = p_title.add_run("THIKA MAIN CAMPUS NEW COURSE EXPANSION BUSINESS PLAN")
    r_title.bold = True
    r_title.font.name = "Georgia"
    r_title.font.size = Pt(15)
    r_title.font.color.rgb = _rgb(NAVY_HEX)

    p_sub = c_title.add_paragraph()
    p_sub.paragraph_format.space_before = Pt(0)
    p_sub.paragraph_format.space_after = Pt(0)
    r_sub = p_sub.add_run("Phase 1 Operational, Expenditure & Cashflow Plan (January – December 2027)  |  Board Edition")
    r_sub.italic = True
    r_sub.font.name = "Times New Roman"
    r_sub.font.size = Pt(9.5)
    r_sub.font.color.rgb = _rgb(MUTED_HEX)

    add_accent_ribbon_docx(doc)
    sp0 = doc.add_paragraph()
    sp0.paragraph_format.space_before = Pt(0)
    sp0.paragraph_format.space_after = Pt(4)

    # Institutional Profile Table
    add_styled_table(
        doc,
        ["Institutional Attribute", "Phase 1 Specification — Thika Main Campus (Jan–Dec 2027)"],
        [
            ["Legal Entity & Governance", "Imperial College of Medical and Health Sciences (ICMHS) — Private Limited Company"],
            ["Campus & Phasing Scope", "Thika Main Campus ONLY (Thika Town, Kiambu County — ~600m from Thika Level 5 Hospital). Additional campus rollouts are deferred to a later phase and excluded from all 2027 costs and projections."],
            ["Motto, Vision & Mission", "Motto: Committed to Professional Excellence  |  Vision: Offering support to your career dreams  |  Mission: To offer transformative, medical & health training in Africa."],
            ["Core Values", "Self Discipline, Accountability, Respect, Excellence, Integrity, and Innovativeness"],
            ["Planning Horizon & Intakes", "One-Year Plan: January – December 2027 across 3 Intakes (Jan/Mar = 3 terms, May = 2 terms, Sep = 1 term)"],
            ["Financial & Cashflow Basis", "Strictly driven by Marketing's 2027 Thika Admissions (60% conversion of registrations — not raw registrations) and 2027 fee schedule"],
            ["Course Portfolio (6 Core Lines)", "Mortuary Science (L5, L6), Orthopaedic & Trauma Medicine (L5, L6), Optometry (L6), and AI & Data Science (L6 Diploma)"],
        ],
        col_widths=[2.1, 5.0],
        font_size=8.6,
    )

    # ABBREVIATIONS & DEFINITION OF TERMS
    add_section_heading(doc, "ABBREVIATIONS AND BRIEF DEFINITION OF TERMS")
    add_body(
        doc,
        "The following institutional, regulatory, academic, and financial terms apply consistently across all expenditure and cashflow schedules."
    )
    add_styled_table(
        doc,
        ["Abbreviation / Term", "Brief Definition"],
        [[term, defn] for term, defn in ABBREVIATIONS_AND_TERMS],
        col_widths=[1.75, 5.35],
        font_size=8.2,
    )

    doc.add_page_break()

    # EXECUTIVE SUMMARY
    add_section_heading(doc, "EXECUTIVE SUMMARY — PHASE 1: THIKA MAIN CAMPUS (JAN – DEC 2027)")
    add_kpi_strip_docx(
        doc,
        [
            ("2027 THIKA ADMISSIONS", f"{tot['adm_tot']}", f"{tot['student_terms_2027']} Billable Student-Terms", NAVY_HEX),
            ("2027 GROSS INFLOW", f"KES {fmt_kes(tot['inflow_2027'])}", "Tuition + Attachment Fee", ROYAL_HEX),
            ("TRACKED 2027 OPEX", f"KES {fmt_kes(tot['opex_2027'])}", "6 Trainers + Accreditation", GOLD_HEX),
            ("OPERATING SURPLUS", f"+KES {fmt_kes(tot['op_surplus_2027'])}", "Pre-CAPEX (72.6% Margin)", EMERALD_HEX),
        ],
    )
    add_body(
        doc,
        "This one-year business plan (January–December 2027) covers the Phase 1 launch of six new programmes exclusively at the "
        "ICMHS Thika Main Campus (Thika Town, Kiambu County). Other campus rollouts are deferred to a subsequent phase and are fully "
        "excluded from this plan's enrolment targets, capital budgets, staffing, and cashflow projections."
    )
    add_body(
        doc,
        f"Financial projections strictly use Marketing's projected Thika Admissions (60% conversion of registrations from '2027 Targets Thika'), "
        f"not raw registrations. Across 2027 (Jan/Mar = 3 terms, May = 2 terms, Sep = 1 term), the five active health programmes project "
        f"{tot['adm_tot']} admissions (converted from {tot['reg_tot']} registrations) and {tot['student_terms_2027']} billable student-terms. "
        f"This yields KES {fmt_kes(tot['tuition_2027'])} in tuition plus KES {fmt_kes(tot['att_levy_2027'])} in attachment fees — a total "
        f"2027 gross cash inflow of KES {fmt_kes(tot['inflow_2027'])}."
    )
    add_body(
        doc,
        f"Tracked 2027 expenditure comprises KES {fmt_kes(tot['opex_2027'])} in recurring OPEX and regulatory fees (12-month payroll for "
        f"{tot['trainers_thika']} Thika trainers = KES {fmt_kes(tot['sal_2027'])}; Thika accreditation & licensing = KES {fmt_kes(tot['accr_2027'])}) "
        f"and KES {fmt_kes(tot['capex_2027'], 2)} in upfront laboratory equipment CAPEX. Operations generate a 2027 operating surplus of "
        f"+KES {fmt_kes(tot['op_surplus_2027'])}, turning cash-positive every term (+KES 1.46M in Term 1, +KES 2.75M in Term 2, +KES 6.17M in Term 3) "
        f"before unbudgeted consumables, Thika Level 5 MoU fees, statutory payroll on-costs, and campus overheads."
    )

    add_styled_table(
        doc,
        ["2027 Key Metric — Thika Main Campus", "Full 6-Course Plan", "5 Health Courses (AI Gated)*", "Notes / Financial Basis"],
        [
            ["Estimated Registrations", f"{tot['reg_tot']}", f"{tot['reg_tot']}", "Marketing '2027 Targets Thika' (AI target pending)"],
            ["Projected Admissions (60% Conversion)", f"{tot['adm_tot']}", f"{tot['adm_tot']}", "72 Jan + 45 May + 99 Sep admissions"],
            ["Billable Student-Terms (2027)", f"{tot['student_terms_2027']}", f"{tot['student_terms_2027']}", "Jan = 3 terms, May = 2 terms, Sep = 1 term"],
            ["2027 Tuition Revenue (KES)", fmt_kes(tot["tuition_2027"]), fmt_kes(tot["tuition_2027"]), "Student-terms x 2027 termly fee"],
            ["2027 Attachment Fee (KES 5,000/adm)", fmt_kes(tot["att_levy_2027"]), fmt_kes(tot["att_levy_2027"]), f"{tot['adm_tot']} admissions x KES 5,000"],
            ["2027 Gross Cash Inflow (KES)", fmt_kes(tot["inflow_2027"]), fmt_kes(ho["inflow"]), "Term 1: 2.66M | Term 2: 3.95M | Term 3: 7.37M"],
            ["Upfront Accreditation & Licensing (KES)", fmt_kes(tot["accr_2027"]), fmt_kes(tot["accr_2027"] - 5_000), "KES 45,000 x 5 health lines (+ KES 5,000 AI)"],
            ["12-Month Trainer Payroll OPEX (KES)", fmt_kes(tot["sal_2027"]), fmt_kes(ho["trainers"] * 50_000 * 12), "KES 50,000/month x 12 months per trainer"],
            ["Total Tracked 2027 OPEX (KES)", fmt_kes(tot["opex_2027"]), fmt_kes(ho["opex"]), "Excludes unbudgeted consumables & statutory costs"],
            ["2027 Operating Surplus (Pre-CAPEX, KES)", f"+{fmt_kes(tot['op_surplus_2027'])}", f"+{fmt_kes(ho['op_surplus'])}", "Gross inflow less tracked OPEX"],
            ["Upfront Equipment CAPEX (KES)", fmt_kes(tot["capex_2027"], 2), fmt_kes(ho["capex"], 2), "4 Thika labs (or 3 health labs if AI gated)"],
            ["Year-End Net Cash Position (Post-CAPEX, KES)", fmt_kes(tot["net_after_capex_2027"], 2), fmt_kes(ho["net_post_capex"], 2), "Remaining unrecovered CAPEX carried to Year 2"],
        ],
        col_widths=[2.45, 1.25, 1.35, 2.05],
        right_align_cols={1, 2},
        bold_rows={5, 8, 9, 11},
        font_size=8.0,
    )
    add_body(
        doc,
        "*AI-Gated Column: Shows impact of deferring AI & Data Science (KES 2.0M CAPEX + KES 600K salary + KES 5K accreditation) until Marketing confirms an admission target.",
        italic=True,
        size=8.2,
    )

    # SECTION 1: REGULATORY, LICENSING & ACCREDITATION
    add_section_heading(doc, "1. REGULATORY, LICENSING AND ACCREDITATION COMPLIANCE (THIKA)")
    add_body(
        doc,
        "Launch for the January 2027 intake at Thika Main Campus is strictly gated on written TVETA and KHPOA approvals. All six "
        "programmes hold status 'Inspected — Awaiting Approval', with Thika accreditation and licensing fees totalling KES 230,000."
    )
    reg_rows = [
        [r["code"], r["short"], r["dept"].split(" (")[0], f"{r['regulator']} / {r['exam_body']}", r["tveta_status"], f"{r['kcse_grade']} ({r['clusters']})" if r["clusters"] != "None" else r["kcse_grade"], fmt_kes(r["accr_2027"])]
        for r in rows
    ] + [["TOTAL", "Thika Main Campus (6 Lines)", "3 Host Departments", "TVETA, KHPOA, CDACC", "License Nos. Pending", "Verified KCSE Criteria", fmt_kes(tot["accr_2027"])]]
    add_styled_table(
        doc,
        ["Code", "Programme & Level", "Host Department", "Regulator / Exam", "Approval Status", "KCSE & Clusters", "Thika Fee (KES)"],
        reg_rows,
        col_widths=[0.58, 1.38, 1.12, 0.95, 1.05, 1.24, 0.78],
        right_align_cols={6},
        bold_last_row=True,
        font_size=7.7,
    )

    # SECTION 2: COMPETITOR BENCHMARKING & 2027 THIKA ADMISSIONS
    add_section_heading(doc, "2. COMPETITOR BENCHMARKING AND 2027 THIKA ADMISSIONS")
    add_body(
        doc,
        "ICMHS's 2027 termly tuition (KES 28,000–34,000/term) sits competitively in the mid-market private tier — below Nairobi Women's "
        "(KES 45,000), Northcoast MTC (KES 38,400–58,400), and Tricent (KES 30,000–35,000), closely aligned with local Thika peers "
        "JFC Munene (KES 24,000–34,000) and Jodan (KES 28,000–30,000), and uncontested in AI & Data Science (Level 6)."
    )

    add_sub_heading(doc, "2.1 Medical Colleges Termly Tuition Fee Competitor Analysis (KES / Term)")
    comp_rows = [
        [c["course"], c["icmhs"], c["kmtc"], c["goshen"], c["jodan"], c["jfc_munene"], c["tricent"], c["nairobi_womens"], c["northcoast"], c["exam_body"]]
        for c in COMPETITOR_BENCHMARKS
    ]
    add_styled_table(
        doc,
        ["Course", "ICMHS", "KMTC", "Goshen", "Jodan", "JFC Mun.", "Tricent", "Nbi Wom.", "Northcoast", "Exam"],
        comp_rows,
        col_widths=[1.65, 0.6, 0.55, 0.55, 0.55, 0.65, 0.55, 0.68, 0.64, 0.68],
        right_align_cols={1, 2, 3, 4, 5, 6, 7, 8},
        font_size=7.5,
    )

    add_sub_heading(doc, "2.2 Thika Main Campus 2027 Registrations, Admissions (60% Conversion) & Billable Student-Terms")
    add_body(
        doc,
        "Financial and cashflow projections strictly utilize Admissions (60% conversion of registrations from '2027 Targets Thika'). "
        "Jan/Mar admissions bill for 3 terms in 2027, May admissions for 2 terms, and Sep admissions for 1 term."
    )
    adm_rows = [
        [
            r["code"], r["short"], fmt_kes(r["fee_per_term"]),
            f"{r['j_r']}/{r['m_r']}/{r['s_r']} ({r['reg_tot']})",
            f"{r['j_a']}/{r['m_a']}/{r['s_a']}",
            str(r["adm_tot"]),
            str(r["student_terms_2027"]),
            fmt_kes(r["tuition_2027"]),
        ]
        for r in rows
    ] + [[
        "TOTAL", "Thika Main Campus (2027)", "—",
        f"{tot['j_r']}/{tot['m_r']}/{tot['s_r']} ({tot['reg_tot']})",
        f"{tot['j_a']}/{tot['m_a']}/{tot['s_a']}",
        str(tot["adm_tot"]),
        str(tot["student_terms_2027"]),
        fmt_kes(tot["tuition_2027"]),
    ]]
    add_styled_table(
        doc,
        ["Code", "Programme", "Fee/Term", "Reg. (J/M/S)", "Adm. (J/M/S)", "Total Adm.", "Stud-Terms", "2027 Tuition (KES)"],
        adm_rows,
        col_widths=[0.54, 1.53, 0.65, 1.05, 0.95, 0.65, 0.68, 1.05],
        right_align_cols={2, 5, 6, 7},
        bold_last_row=True,
        font_size=7.6,
    )

    doc.add_page_break()

    # SECTION 3: CLEAR COST & EXPENDITURE BREAKDOWN (CAPEX, OPEX & PENDING ITEMS)
    add_section_heading(doc, "3. THIKA COST AND EXPENDITURE SCHEDULE (CAPEX, OPEX & PENDING ITEMS)")
    add_body(
        doc,
        "To keep budgeting transparent and easy to audit, 2027 expenditures at Thika Main Campus are separated into: "
        "(1) One-Off Equipment CAPEX, (2) Tracked 2027 Recurring OPEX & Regulatory Outlays, and (3) Unbudgeted Operational Costs pending Finance/Operations costing."
    )

    add_sub_heading(doc, "3.1 One-Off Capital Expenditure (CAPEX) — Thika Skills & Computer Laboratories")
    capex_rows = [
        [r["code"], r["short"], r["equip_note"], r["equip_status"], fmt_kes(r["capex_2027"], 2) if r["capex_2027"] > 0 else "0.00"]
        for r in rows
    ] + [[
        "TOTAL", "Thika Main Campus (4 Labs)",
        "Workbook-verified (Mortuary + Optometry): KES 14,148,815.80  |  Unquoted estimates (Ortho + AI): KES 8,534,181.40",
        "3 quotes required",
        fmt_kes(tot["capex_2027"], 2),
    ]]
    add_styled_table(
        doc,
        ["Code", "Programme", "Thika Laboratory Equipment Scope", "Cost Basis / Status", "Thika CAPEX (KES)"],
        capex_rows,
        col_widths=[0.55, 1.32, 2.75, 1.33, 1.15],
        right_align_cols={4},
        bold_last_row=True,
        font_size=7.6,
    )

    add_sub_heading(doc, "3.2 Tracked 2027 Recurring OPEX — Thika Trainer Payroll & Regulatory Fees")
    add_body(
        doc,
        f"Existing HoDs and Course Coordinators are already in post across the three host departments. Incremental 2027 staffing covers "
        f"{tot['trainers_thika']} dedicated Thika trainers (1 per course) at KES 50,000/month for 12 months (KES {fmt_kes(tot['sal_2027'])}), "
        f"plus one-time Thika accreditation fees of KES {fmt_kes(tot['accr_2027'])} = KES {fmt_kes(tot['opex_2027'])} total tracked 2027 OPEX."
    )
    opex_rows = [
        [r["code"], r["short"], r["trainer_qual"], str(r["trainers_thika"]), fmt_kes(r["sal_monthly"]), fmt_kes(r["sal_2027"]), fmt_kes(r["accr_2027"]), fmt_kes(r["opex_2027"])]
        for r in rows
    ] + [[
        "TOTAL", "Thika Tracked 2027 OPEX", "6 TVETA/Board-qualified trainers + Thika accreditation",
        str(tot["trainers_thika"]), fmt_kes(tot["sal_monthly"]), fmt_kes(tot["sal_2027"]), fmt_kes(tot["accr_2027"]), fmt_kes(tot["opex_2027"]),
    ]]
    add_styled_table(
        doc,
        ["Code", "Programme", "Verified Trainer Qualification", "Staff", "Mo. Pay", "12m Payroll", "Accred.", "Total OPEX (KES)"],
        opex_rows,
        col_widths=[0.54, 1.23, 2.13, 0.42, 0.62, 0.72, 0.58, 0.86],
        right_align_cols={3, 4, 5, 6, 7},
        bold_last_row=True,
        font_size=7.4,
    )

    add_sub_heading(doc, "3.3 Unbudgeted Cost Items & Thika Hospital MoU (Pending Finance / Operations Input)")
    add_styled_table(
        doc,
        ["Cost Item", "Scope at Thika Main Campus", "Current Status", "Action Owner"],
        [
            ["Employer Statutory Payroll On-Costs", "NSSF, SHIF, Affordable Housing Levy (AHL), and NITA on KES 3,600,000 gross payroll", "Excluded from tracked OPEX — quantify", "Finance & HR"],
            ["Laboratory Reagents & Consumables", "Mortuary chemicals/PPE, Orthopaedic casting materials, Optometry clinic supplies", "Pending unit consumption & supplier quotes", "Operations & Finance"],
            ["Thika Level 5 Hospital MoU & Assessments", "Clinical attachment placement fees, faculty supervision travel, and CDACC assessment costs", "Thika Level 5 MoU renewal/signing pending", "Principal & Operations"],
            ["Campus Utilities & Shared Overheads", "Electricity, water, ICT bandwidth, waste disposal, and equipment maintenance", "Absorbed in existing campus base; allocate share", "Finance Manager"],
        ],
        col_widths=[1.85, 2.55, 1.65, 1.05],
        font_size=7.6,
    )

    doc.add_page_break()

    # SECTION 4: FINANCIAL VIABILITY & TERM-BY-TERM CASHFLOW PROJECTIONS
    add_section_heading(doc, "4. ONE-YEAR FINANCIAL & TERM-BY-TERM CASHFLOW PROJECTIONS (2027)")

    add_sub_heading(doc, "4.1 Course-by-Course 2027 Financial Summary (Thika Main Campus)")
    fin_rows = [
        [
            r["code"], r["short"], str(r["adm_tot"]), str(r["student_terms_2027"]),
            fmt_kes(r["tuition_2027"]), fmt_kes(r["att_levy_2027"]), fmt_kes(r["inflow_2027"]),
            fmt_kes(r["opex_2027"]), fmt_kes(r["op_surplus_2027"]),
            fmt_kes(r["capex_2027"], 2), fmt_kes(r["net_after_capex_2027"], 2),
        ]
        for r in rows
    ] + [[
        "TOTAL", "Thika Phase 1 (Jan–Dec 2027)", str(tot["adm_tot"]), str(tot["student_terms_2027"]),
        fmt_kes(tot["tuition_2027"]), fmt_kes(tot["att_levy_2027"]), fmt_kes(tot["inflow_2027"]),
        fmt_kes(tot["opex_2027"]), fmt_kes(tot["op_surplus_2027"]),
        fmt_kes(tot["capex_2027"], 2), fmt_kes(tot["net_after_capex_2027"], 2),
    ]]
    add_styled_table(
        doc,
        ["Code", "Programme", "Adm.", "S-T", "Tuition", "Attach.", "Gross Inflow", "OPEX*", "Op. Surplus", "Thika CAPEX", "Post-CAPEX"],
        fin_rows,
        col_widths=[0.54, 1.21, 0.35, 0.35, 0.64, 0.54, 0.67, 0.58, 0.66, 0.78, 0.78],
        right_align_cols={2, 3, 4, 5, 6, 7, 8, 9, 10},
        bold_last_row=True,
        font_size=7.0,
    )

    add_sub_heading(doc, "4.2 Term-by-Term Cashflow Projection (Pre-Launch through Term 3, 2027 — KES)")
    add_body(
        doc,
        "Cashflows follow Thika's three staggered 2027 intakes (Jan/Mar, May, Sep). Continuing students pay tuition each term while new "
        "admissions also pay the one-time KES 5,000 attachment fee. Trainer payroll runs at KES 300,000/month (KES 1,200,000 per 4-month term)."
    )
    cf_rows = [
        ["New Admissions (Cohort Intake)", "0", str(cf["t1_new_adm"]), str(cf["t2_new_adm"]), str(cf["t3_new_adm"]), str(tot["adm_tot"])],
        ["Active Enrolled Learners (Cumulative)", "0", str(cf["t1_active"]), str(cf["t2_active"]), str(cf["t3_active"]), str(tot["student_terms_2027"]) + " S-T"],
        ["Tuition Cash Inflow", "0", fmt_kes(cf["t1_tuition"]), fmt_kes(cf["t2_tuition"]), fmt_kes(cf["t3_tuition"]), fmt_kes(tot["tuition_2027"])],
        ["Attachment Fee Inflow (KES 5,000/adm)", "0", fmt_kes(cf["t1_att"]), fmt_kes(cf["t2_att"]), fmt_kes(cf["t3_att"]), fmt_kes(tot["att_levy_2027"])],
        ["A. Total Gross Cash Inflow", "0", fmt_kes(cf["t1_inflow"]), fmt_kes(cf["t2_inflow"]), fmt_kes(cf["t3_inflow"]), fmt_kes(tot["inflow_2027"])],
        ["Accreditation & Licensing Outflow", fmt_kes(cf["pre_accr"]), "0", "0", "0", fmt_kes(tot["accr_2027"])],
        ["Trainer Payroll Outflow (6 Trainers x 4m)", "0", fmt_kes(cf["t1_opex"]), fmt_kes(cf["t2_opex"]), fmt_kes(cf["t3_opex"]), fmt_kes(tot["sal_2027"])],
        ["B. Total Tracked Operating Outflow", fmt_kes(cf["pre_opex"]), fmt_kes(cf["t1_opex"]), fmt_kes(cf["t2_opex"]), fmt_kes(cf["t3_opex"]), fmt_kes(tot["opex_2027"])],
        ["C. Net Operating Cash Flow (A - B)", fmt_kes(cf["pre_op_net"]), f"+{fmt_kes(cf['t1_op_net'])}", f"+{fmt_kes(cf['t2_op_net'])}", f"+{fmt_kes(cf['t3_op_net'])}", f"+{fmt_kes(tot['op_surplus_2027'])}"],
        ["Cumulative Operating Cash (Pre-CAPEX)", fmt_kes(cf["cum_op_pre"]), f"+{fmt_kes(cf['cum_op_t1'])}", f"+{fmt_kes(cf['cum_op_t2'])}", f"+{fmt_kes(cf['cum_op_t3'])}", f"+{fmt_kes(tot['op_surplus_2027'])}"],
        ["D. Upfront Equipment CAPEX Outlay", fmt_kes(cf["pre_capex"], 2), "0.00", "0.00", "0.00", fmt_kes(tot["capex_2027"], 2)],
        ["E. Net Cash Flow (Post-CAPEX)", fmt_kes(cf["pre_net"], 2), f"+{fmt_kes(cf['t1_op_net'], 2)}", f"+{fmt_kes(cf['t2_op_net'], 2)}", f"+{fmt_kes(cf['t3_op_net'], 2)}", fmt_kes(tot["net_after_capex_2027"], 2)],
        ["Cumulative Net Cash Balance (Post-CAPEX)", fmt_kes(cf["cum_net_pre"], 2), fmt_kes(cf["cum_net_t1"], 2), fmt_kes(cf["cum_net_t2"], 2), fmt_kes(cf["cum_net_t3"], 2), fmt_kes(tot["net_after_capex_2027"], 2)],
    ]
    add_styled_table(
        doc,
        ["Cashflow Line Item (KES)", "Pre-Launch", "Term 1 (Jan–Apr)", "Term 2 (May–Aug)", "Term 3 (Sep–Dec)", "2027 Full Year"],
        cf_rows,
        col_widths=[2.35, 0.92, 0.95, 0.95, 0.95, 0.98],
        right_align_cols={1, 2, 3, 4, 5},
        bold_rows={4, 7, 8, 12},
        font_size=7.6,
    )
    add_body(
        doc,
        "Cashflow Insight: Peak funding requirement (-KES 22.91M) occurs pre-launch for lab equipment and accreditation. Every academic term is "
        "cash-positive (+KES 1.46M in Term 1, +KES 2.75M in Term 2, +KES 6.17M in Term 3), reducing unrecovered CAPEX to KES 12.53M by Dec 2027 "
        "and positioning Thika Main Campus for full capital payback in Year 2 (2028) before future expansion to other campuses.",
        italic=True,
        size=8.4,
    )

    # SECTION 5: RISK ASSESSMENT & BOARD SIGN-OFF
    add_section_heading(doc, "5. RISK ASSESSMENT, GOVERNANCE CONTROLS AND BOARD SIGN-OFF")
    add_body(
        doc,
        "ICMHS enforces a strict Zero-Admission-Before-Approval policy at Thika Main Campus: no student admissions, fee collection, "
        "or public advertising may proceed prior to written TVETA and KHPOA approvals."
    )
    add_styled_table(
        doc,
        ["ID", "Risk Area", "2027 Thika Exposure (Verified Data)", "Mandatory Management Control", "Owner"],
        [
            ["R-01", "Regulatory Gate", "All 6 inspected lines await written TVETA/KHPOA approval; TVETA License Nos. pending issuance.", "Enforce zero-admission gate; secure written approval letters prior to Jan 2027 intake.", "Principal"],
            ["R-02", "Equipment CAPEX", f"Upfront Thika CAPEX totals KES {fmt_kes(tot['capex_2027'], 2)} vs. KES {fmt_kes(tot['inflow_2027'])} Year 1 inflow; Orthopaedic & AI unquoted.", "Secure 3 vendor quotes per lab; stage equipment purchases or arrange supplier credit/asset finance.", "Principal & Finance"],
            ["R-03", "Conversion Risk", f"Cashflow relies on 60% conversion ({tot['adm_tot']} Thika admissions); shortfall delays CAPEX payback.", "Track weekly registration-to-deposit conversion; enforce minimum cohort launch threshold.", "Marketing Manager"],
            ["R-04", "Unbudgeted OPEX", "Lab consumables, Thika Level 5 MoU/assessment costs, and statutory payroll on-costs are excluded.", "Finance & Ops to quantify consumables, MoU fees, and statutory payroll before launch.", "Finance & Ops"],
            ["R-05", "AI Intake Gap", "AI & Data Science (Level 6) carries KES 2.0M CAPEX + KES 600K salary with zero 2027 admission target.", "Gate AI lab procurement and trainer hiring until Marketing confirms viable 2027 AI intake.", "Principal & Marketing"],
        ],
        col_widths=[0.42, 0.95, 2.33, 2.50, 0.90],
        font_size=7.6,
    )

    add_styled_table(
        doc,
        ["Role / Authority", "Name & Title", "Recommendation", "Signature & Date"],
        [
            ["Principal", "", "[ ] Approve   [ ] Revise   [ ] Hold", ""],
            ["Operations Manager", "", "[ ] Ready     [ ] Revise   [ ] Hold", ""],
            ["Marketing Manager", "", "[ ] Validated [ ] Revise   [ ] Hold", ""],
            ["Finance Manager", "", "[ ] Viable    [ ] Revise   [ ] Reject", ""],
            ["Board Chair / Directors", "", "[ ] Final Go  [ ] Hold     [ ] No-Go", ""],
        ],
        col_widths=[1.6, 1.85, 2.15, 1.5],
        font_size=8.4,
    )

    doc.save(DOCX_FINAL)
    print(f"Saved FINAL DOCX: {DOCX_FINAL}")


# ==============================================================================
# INSTITUTIONAL PDF GENERATOR (REPORTLAB)
# ==============================================================================

def _pdf_page_furniture(canvas, doc):
    canvas.saveState()
    navy = colors.HexColor(f"#{NAVY_HEX}")
    gold = colors.HexColor(f"#{GOLD_HEX}")
    muted = colors.HexColor(f"#{MUTED_HEX}")
    if doc.page > 1:
        canvas.setFont("Times-Roman", 8)
        canvas.setFillColor(muted)
        canvas.drawString(0.55 * inch, A4[1] - 0.37 * inch, "IMPERIAL COLLEGE OF MEDICAL AND HEALTH SCIENCES")
        canvas.drawRightString(A4[0] - 0.55 * inch, A4[1] - 0.37 * inch, "Thika Main Campus Business Plan (Jan–Dec 2027)")
        canvas.setStrokeColor(navy)
        canvas.setLineWidth(0.7)
        canvas.line(0.55 * inch, A4[1] - 0.43 * inch, A4[0] - 0.55 * inch, A4[1] - 0.43 * inch)
        canvas.setStrokeColor(gold)
        canvas.setLineWidth(1.0)
        canvas.line(A4[0] - 2.65 * inch, A4[1] - 0.43 * inch, A4[0] - 0.55 * inch, A4[1] - 0.43 * inch)
    canvas.setStrokeColor(colors.HexColor(f"#{RULE_HEX}"))
    canvas.setLineWidth(0.4)
    canvas.line(0.55 * inch, 0.47 * inch, A4[0] - 0.55 * inch, 0.47 * inch)
    canvas.setFont("Times-Roman", 8)
    canvas.setFillColor(muted)
    canvas.drawString(0.55 * inch, 0.33 * inch, "Confidential — Phase 1: Thika Main Campus Board Investment & Cashflow Plan")
    canvas.drawRightString(A4[0] - 0.55 * inch, 0.33 * inch, f"Page {doc.page}")
    canvas.restoreState()


def build_pdf(data: dict[str, Any]) -> None:
    doc = SimpleDocTemplate(
        str(PDF_FINAL),
        pagesize=A4,
        leftMargin=0.55 * inch,
        rightMargin=0.55 * inch,
        topMargin=0.58 * inch,
        bottomMargin=0.58 * inch,
    )
    styles = getSampleStyleSheet()
    navy = colors.HexColor(f"#{NAVY_HEX}")
    royal = colors.HexColor(f"#{ROYAL_HEX}")
    gold = colors.HexColor(f"#{GOLD_HEX}")
    emerald = colors.HexColor(f"#{EMERALD_HEX}")
    crimson = colors.HexColor(f"#{CRIMSON_HEX}")
    ink = colors.HexColor(f"#{TEXT_HEX}")
    muted = colors.HexColor(f"#{MUTED_HEX}")
    tint = colors.HexColor(f"#{TINT_HEX}")
    total_bg = colors.HexColor(f"#{TOTAL_BG_HEX}")
    rule_c = colors.HexColor(f"#{RULE_HEX}")

    inst_s = ParagraphStyle("Inst", parent=styles["Normal"], fontName="Times-Bold", fontSize=9, textColor=royal, spaceAfter=2)
    title_s = ParagraphStyle("Title", parent=styles["Heading1"], fontName="Times-Bold", fontSize=14.5, leading=17, textColor=navy, spaceAfter=2)
    sub_s = ParagraphStyle("Sub", parent=styles["Normal"], fontName="Times-Italic", fontSize=8.8, textColor=muted, spaceAfter=2)
    h1 = ParagraphStyle("H1", parent=styles["Heading2"], fontName="Times-Bold", fontSize=10.5, textColor=navy, spaceBefore=9, spaceAfter=3)
    h2 = ParagraphStyle("H2", parent=styles["Heading3"], fontName="Times-Bold", fontSize=9.2, textColor=navy, spaceBefore=6, spaceAfter=3)
    body = ParagraphStyle("Body", parent=styles["Normal"], fontName="Times-Roman", fontSize=9.0, leading=12.4, textColor=ink, spaceAfter=4)
    note = ParagraphStyle("Note", parent=styles["Normal"], fontName="Times-Italic", fontSize=7.8, leading=10.2, textColor=muted, spaceAfter=4)

    hdr_l = ParagraphStyle("HdrL", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=7.2, leading=9.0, textColor=colors.white, alignment=0)
    hdr_r = ParagraphStyle("HdrR", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=7.2, leading=9.0, textColor=colors.white, alignment=2)
    cell_l = ParagraphStyle("CellL", parent=styles["Normal"], fontName="Times-Roman", fontSize=7.6, leading=9.5, textColor=ink, alignment=0)
    cell_r = ParagraphStyle("CellR", parent=styles["Normal"], fontName="Helvetica", fontSize=7.4, leading=9.5, textColor=ink, alignment=2)
    cell_bl = ParagraphStyle("CellBL", parent=styles["Normal"], fontName="Times-Bold", fontSize=7.6, leading=9.5, textColor=navy, alignment=0)
    cell_br = ParagraphStyle("CellBR", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=7.4, leading=9.5, textColor=navy, alignment=2)
    cell_pos = ParagraphStyle("CellPos", parent=cell_r, fontName="Helvetica-Bold", textColor=emerald)
    cell_neg = ParagraphStyle("CellNeg", parent=cell_r, fontName="Helvetica-Bold", textColor=crimson)

    rows = data["rows"]
    tot = data["totals"]
    cf = data["cashflow"]
    ho = data["health_only"]
    story: list[Any] = []

    # Official ICMHS Letterhead (Logo + Title + Dual-Tone Accent Stripe)
    logo_buf = _logo_png_bytes()
    title_block = [
        RP("IMPERIAL COLLEGE OF MEDICAL AND HEALTH SCIENCES (ICMHS)", inst_s),
        RP("THIKA MAIN CAMPUS NEW COURSE EXPANSION BUSINESS PLAN", title_s),
        RP("Phase 1 Operational, Expenditure &amp; Cashflow Plan (January – December 2027)  |  Board Edition", sub_s),
    ]
    if logo_buf is not None:
        hdr_tbl = RT([[RLImage(logo_buf, width=0.78 * inch, height=0.73 * inch), title_block]], colWidths=[0.92 * inch, 6.25 * inch])
        hdr_tbl.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
        story.append(hdr_tbl)
    else:
        story.extend(title_block)

    # 60% Navy / 40% Gold Signature Accent Bar
    stripe = RT([["", ""]], colWidths=[4.30 * inch, 2.87 * inch], rowHeights=[0.045 * inch])
    stripe.setStyle(TableStyle([("BACKGROUND", (0, 0), (0, 0), navy), ("BACKGROUND", (1, 0), (1, 0), gold), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    story.append(stripe)
    story.append(Spacer(1, 8))

    def make_table(
        headers: list[str],
        trows: list[list[str]],
        widths_in: list[float],
        right_cols: set[int] | None = None,
        bold_last: bool = False,
        bold_rows: set[int] | None = None,
    ):
        right_cols = right_cols or set()
        bold_rows = bold_rows or set()
        tbl_data = [[RP(h, hdr_r if ci in right_cols else hdr_l) for ci, h in enumerate(headers)]]
        for ri, row in enumerate(trows):
            is_hl = (bold_last and ri == len(trows) - 1) or (ri in bold_rows)
            row_cells = []
            for ci, v in enumerate(row):
                vs = str(v)
                if ci in right_cols:
                    if vs.startswith("+"):
                        st = cell_pos
                    elif vs.startswith("-") and len(vs) > 2:
                        st = cell_neg
                    else:
                        st = cell_br if is_hl else cell_r
                else:
                    st = cell_bl if is_hl else cell_l
                row_cells.append(RP(vs, st))
            tbl_data.append(row_cells)

        t = RT(tbl_data, colWidths=[w * inch for w in widths_in], repeatRows=1)
        ts = [
            ("BACKGROUND", (0, 0), (-1, 0), navy),
            ("LINEABOVE", (0, 0), (-1, 0), 1.0, navy),
            ("LINEBELOW", (0, 0), (-1, 0), 1.2, gold),
            ("LINEBELOW", (0, 1), (-1, -2), 0.35, rule_c),
            ("LINEBELOW", (0, -1), (-1, -1), 1.1, navy),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3.6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3.6),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]
        for ri in range(1, len(tbl_data)):
            data_idx = ri - 1
            if (bold_last and data_idx == len(trows) - 1) or (data_idx in bold_rows):
                ts.append(("BACKGROUND", (0, ri), (-1, ri), total_bg))
                ts.append(("LINEABOVE", (0, ri), (-1, ri), 0.6, navy))
            elif ri % 2 == 0:
                ts.append(("BACKGROUND", (0, ri), (-1, ri), tint))
        t.setStyle(TableStyle(ts))
        return t

    # Abbreviations & Definitions
    story.append(RP("ABBREVIATIONS AND BRIEF DEFINITION OF TERMS", h1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=gold, spaceAfter=5))
    story.append(make_table(["Abbreviation / Term", "Brief Definition"], [[t, d] for t, d in ABBREVIATIONS_AND_TERMS], [1.65, 5.52]))
    story.append(PageBreak())

    # Executive Summary + 4-Card KPI Strip
    story.append(RP("EXECUTIVE SUMMARY — PHASE 1: THIKA MAIN CAMPUS (JAN – DEC 2027)", h1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=gold, spaceAfter=6))

    kpi_lbl = ParagraphStyle("KpiL", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=6.5, textColor=muted, spaceAfter=1)
    kpi_val_navy = ParagraphStyle("KpiVN", parent=styles["Normal"], fontName="Times-Bold", fontSize=11, textColor=navy, spaceAfter=1)
    kpi_val_royal = ParagraphStyle("KpiVR", parent=kpi_val_navy, textColor=royal)
    kpi_val_gold = ParagraphStyle("KpiVG", parent=kpi_val_navy, textColor=colors.HexColor("#926F10"))
    kpi_val_em = ParagraphStyle("KpiVE", parent=kpi_val_navy, textColor=emerald)
    kpi_sub = ParagraphStyle("KpiS", parent=styles["Normal"], fontName="Times-Roman", fontSize=7.0, textColor=muted)

    kpi_tbl = RT(
        [[
            [RP("2027 THIKA ADMISSIONS", kpi_lbl), RP(f"{tot['adm_tot']}", kpi_val_navy), RP(f"{tot['student_terms_2027']} Student-Terms", kpi_sub)],
            [RP("2027 GROSS INFLOW", kpi_lbl), RP(f"KES {fmt_kes(tot['inflow_2027'])}", kpi_val_royal), RP("Tuition + Attachment", kpi_sub)],
            [RP("TRACKED 2027 OPEX", kpi_lbl), RP(f"KES {fmt_kes(tot['opex_2027'])}", kpi_val_gold), RP("6 Trainers + Accred.", kpi_sub)],
            [RP("OPERATING SURPLUS", kpi_lbl), RP(f"+KES {fmt_kes(tot['op_surplus_2027'])}", kpi_val_em), RP("Pre-CAPEX (72.6%)", kpi_sub)],
        ]],
        colWidths=[1.79 * inch] * 4,
    )
    kpi_tbl.setStyle(TableStyle([
        ("BOX", (0, 0), (0, 0), 0.5, rule_c), ("LINEABOVE", (0, 0), (0, 0), 2.0, navy),
        ("BOX", (1, 0), (1, 0), 0.5, rule_c), ("LINEABOVE", (1, 0), (1, 0), 2.0, royal),
        ("BOX", (2, 0), (2, 0), 0.5, rule_c), ("LINEABOVE", (2, 0), (2, 0), 2.0, gold),
        ("BOX", (3, 0), (3, 0), 0.5, rule_c), ("LINEABOVE", (3, 0), (3, 0), 2.0, emerald),
        ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("TOPPADDING", (0, 0), (-1, -1), 5), ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(kpi_tbl)
    story.append(Spacer(1, 6))

    story.append(RP(
        f"This Phase 1 business plan (January–December 2027) covers the six-course expansion exclusively at <b>ICMHS Thika Main Campus</b> "
        f"(~600m from Thika Level 5 Hospital); additional campus rollouts are deferred to a later phase and excluded from all 2027 figures. "
        f"Projections strictly use Marketing's projected <b>Admissions</b> (60% conversion) from '2027 Targets Thika': <b>{tot['adm_tot']} "
        f"admissions</b> ({tot['student_terms_2027']} billable student-terms), generating <b>KES {fmt_kes(tot['inflow_2027'])}</b> gross inflow "
        f"(KES {fmt_kes(tot['tuition_2027'])} tuition + KES {fmt_kes(tot['att_levy_2027'])} attachment fee). Against <b>KES {fmt_kes(tot['opex_2027'])}</b> "
        f"in tracked 2027 OPEX (6 trainers = KES {fmt_kes(tot['sal_2027'])}; Thika accreditation = KES {fmt_kes(tot['accr_2027'])}), Phase 1 delivers "
        f"a <b>+KES {fmt_kes(tot['op_surplus_2027'])}</b> operating surplus prior to upfront Thika equipment CAPEX of <b>KES {fmt_kes(tot['capex_2027'], 2)}</b>.",
        body,
    ))
    sum_rows = [
        ["Estimated Registrations (Marketing Thika)", str(tot["reg_tot"]), str(tot["reg_tot"])],
        ["Projected Admissions (60% Conversion)", str(tot["adm_tot"]), str(tot["adm_tot"])],
        ["Billable Student-Terms (Jan=3T, May=2T, Sep=1T)", str(tot["student_terms_2027"]), str(tot["student_terms_2027"])],
        ["2027 Gross Cash Inflow (Tuition + Attachment, KES)", fmt_kes(tot["inflow_2027"]), fmt_kes(ho["inflow"])],
        ["Tracked 2027 OPEX & Accreditation (KES)", fmt_kes(tot["opex_2027"]), fmt_kes(ho["opex"])],
        ["2027 Operating Surplus (Pre-CAPEX, KES)", f"+{fmt_kes(tot['op_surplus_2027'])}", f"+{fmt_kes(ho['op_surplus'])}"],
        ["Upfront Thika Equipment CAPEX (KES)", fmt_kes(tot["capex_2027"], 2), fmt_kes(ho["capex"], 2)],
        ["Year-End Net Cash Position (Post-CAPEX, KES)", fmt_kes(tot["net_after_capex_2027"], 2), fmt_kes(ho["net_post_capex"], 2)],
    ]
    story.append(make_table(["2027 Key Metric — Thika Main Campus", "Full 6-Course Plan", "5 Health Courses (AI Gated)"], sum_rows, [3.67, 1.75, 1.75], right_cols={1, 2}, bold_rows={3, 5, 7}))
    story.append(Spacer(1, 5))

    story.append(RP("1. REGULATORY, LICENSING AND ACCREDITATION COMPLIANCE (THIKA)", h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=gold, spaceAfter=4))
    reg_rows = [
        [r["code"], r["short"], f"{r['regulator']} / {r['exam_body']}", r["tveta_status"], f"{r['kcse_grade']} ({r['clusters']})" if r["clusters"] != "None" else r["kcse_grade"], fmt_kes(r["accr_2027"])]
        for r in rows
    ] + [["TOTAL", "Thika Main Campus (6 Lines)", "TVETA, KHPOA, CDACC", "License Nos. Pending", "Verified KCSE Criteria", fmt_kes(tot["accr_2027"])]]
    story.append(make_table(["Code", "Programme", "Regulator / Exam", "Approval Status", "KCSE & Clusters", "Thika Fee"], reg_rows, [0.55, 1.45, 1.15, 1.32, 1.85, 0.85], right_cols={5}, bold_last=True))
    story.append(PageBreak())

    story.append(RP("2. COMPETITOR BENCHMARKING AND 2027 THIKA ADMISSIONS", h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=gold, spaceAfter=4))
    story.append(RP("2.1 Medical Colleges Termly Tuition Fee Competitor Analysis (KES / Term)", h2))
    comp_rows = [[c["course"], c["icmhs"], c["kmtc"], c["goshen"], c["jodan"], c["jfc_munene"], c["tricent"], c["nairobi_womens"], c["northcoast"], c["exam_body"]] for c in COMPETITOR_BENCHMARKS]
    story.append(make_table(["Course", "ICMHS", "KMTC", "Goshen", "Jodan", "JFC Mun.", "Tricent", "Nbi Wom.", "N/Coast", "Exam"], comp_rows, [1.67, 0.6, 0.54, 0.54, 0.54, 0.62, 0.58, 0.68, 0.66, 0.74], right_cols={1, 2, 3, 4, 5, 6, 7, 8}))
    story.append(Spacer(1, 6))

    story.append(RP("2.2 Thika Main Campus 2027 Registrations, Admissions (60% Conversion) &amp; Student-Terms", h2))
    story.append(RP(
        "All 2027 financial and cashflow projections strictly utilize Marketing's projected Admissions (60% registration-to-admission conversion "
        "from '2027 Targets Thika'). Jan/Mar admissions bill for 3 terms in 2027, May admissions for 2 terms, and Sep admissions for 1 term.",
        body,
    ))
    adm_rows = [
        [r["code"], r["short"], fmt_kes(r["fee_per_term"]), f"{r['j_r']}/{r['m_r']}/{r['s_r']} ({r['reg_tot']})", f"{r['j_a']}/{r['m_a']}/{r['s_a']}", str(r["adm_tot"]), str(r["student_terms_2027"]), fmt_kes(r["tuition_2027"])]
        for r in rows
    ] + [["TOTAL", "Thika Main Campus (2027)", "—", f"{tot['j_r']}/{tot['m_r']}/{tot['s_r']} ({tot['reg_tot']})", f"{tot['j_a']}/{tot['m_a']}/{tot['s_a']}", str(tot["adm_tot"]), str(tot["student_terms_2027"]), fmt_kes(tot["tuition_2027"])]]
    story.append(make_table(["Code", "Programme", "Fee/Term", "Reg (J/M/S)", "Adm (J/M/S)", "Adm.", "S-T", "2027 Tuition"], adm_rows, [0.54, 1.53, 0.65, 1.05, 0.95, 0.60, 0.65, 1.20], right_cols={2, 5, 6, 7}, bold_last=True))
    story.append(PageBreak())

    story.append(RP("3. THIKA COST &amp; EXPENDITURE SCHEDULE (CAPEX &amp; 2027 TRACKED OPEX)", h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=gold, spaceAfter=4))
    story.append(RP("3.1 One-Off Laboratory Equipment CAPEX (Thika Main Campus Only)", h2))
    eq_rows = [
        [r["code"], r["short"], r["equip_note"], r["equip_status"], fmt_kes(r["capex_2027"], 2)]
        for r in rows
    ] + [["TOTAL", "Thika Labs (4 Labs)", "Workbook-verified: KES 14,148,815.80 | Estimates: KES 8,534,181.40", "3 quotes required", fmt_kes(tot["capex_2027"], 2)]]
    story.append(make_table(["Code", "Programme", "Equipment Scope", "Basis / Status", "Thika CAPEX (KES)"], eq_rows, [0.54, 1.30, 2.78, 1.35, 1.20], right_cols={4}, bold_last=True))
    story.append(Spacer(1, 5))

    story.append(RP("3.2 Tracked 2027 Operating Expenditure (6 Thika Trainers + Accreditation)", h2))
    st_rows = [
        [r["code"], r["short"], r["trainer_qual"], str(r["trainers_thika"]), fmt_kes(r["sal_monthly"]), fmt_kes(r["sal_2027"]), fmt_kes(r["accr_2027"]), fmt_kes(r["opex_2027"])]
        for r in rows
    ] + [["TOTAL", "Thika Tracked OPEX", "6 qualified trainers + Thika accreditation", str(tot["trainers_thika"]), fmt_kes(tot["sal_monthly"]), fmt_kes(tot["sal_2027"]), fmt_kes(tot["accr_2027"]), fmt_kes(tot["opex_2027"])]]
    story.append(make_table(["Code", "Programme", "Qualifications", "Staff", "Mo. Pay", "12m Payroll", "Accred.", "Total OPEX"], st_rows, [0.54, 1.25, 2.11, 0.42, 0.62, 0.72, 0.58, 0.93], right_cols={3, 4, 5, 6, 7}, bold_last=True))
    story.append(Spacer(1, 5))

    story.append(RP("3.3 Unbudgeted Cost Items &amp; Thika Hospital MoU (Pending Finance / Operations Input)", h2))
    story.append(make_table(
        ["Cost Item", "Scope at Thika Main Campus", "Current Status", "Owner"],
        [
            ["Employer Statutory Payroll On-Costs", "NSSF, SHIF, AHL, and NITA on KES 3,600,000 gross payroll", "Excluded from tracked OPEX — quantify", "Finance & HR"],
            ["Lab Reagents & Consumables", "Mortuary chemicals/PPE, Orthopaedic casting, Optometry supplies", "Pending unit consumption & quotes", "Ops & Finance"],
            ["Thika Level 5 MoU & Assessments", "Clinical placement fees, supervision travel & CDACC assessment costs", "Thika Level 5 MoU signing pending", "Principal & Ops"],
            ["Campus Utilities & Overheads", "Power, water, ICT bandwidth, waste disposal & maintenance", "Allocate share from campus base", "Finance Mgr"],
        ],
        [1.82, 2.55, 1.75, 1.05],
    ))
    story.append(PageBreak())

    story.append(RP("4. COURSE VIABILITY &amp; TERM-BY-TERM CASHFLOW PROJECTION (2027)", h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=gold, spaceAfter=4))
    story.append(RP("4.1 Course-by-Course Financial Projection (Jan–Dec 2027)", h2))
    fin_rows = [
        [r["code"], r["short"], str(r["adm_tot"]), str(r["student_terms_2027"]), fmt_kes(r["tuition_2027"]), fmt_kes(r["att_levy_2027"]), fmt_kes(r["inflow_2027"]), fmt_kes(r["opex_2027"]), fmt_kes(r["op_surplus_2027"]), fmt_kes(r["capex_2027"], 2), fmt_kes(r["net_after_capex_2027"], 2)]
        for r in rows
    ] + [["TOTAL", "Thika Phase 1", str(tot["adm_tot"]), str(tot["student_terms_2027"]), fmt_kes(tot["tuition_2027"]), fmt_kes(tot["att_levy_2027"]), fmt_kes(tot["inflow_2027"]), fmt_kes(tot["opex_2027"]), fmt_kes(tot["op_surplus_2027"]), fmt_kes(tot["capex_2027"], 2), fmt_kes(tot["net_after_capex_2027"], 2)]]
    story.append(make_table(["Code", "Programme", "Adm", "S-T", "Tuition", "Attach", "Inflow", "OPEX*", "Op.Surp", "CAPEX", "Post-CAPEX"], fin_rows, [0.54, 1.20, 0.35, 0.35, 0.64, 0.54, 0.67, 0.57, 0.65, 0.83, 0.83], right_cols={2, 3, 4, 5, 6, 7, 8, 9, 10}, bold_last=True))
    story.append(Spacer(1, 5))

    story.append(RP("4.2 Term-by-Term Cashflow Statement (Pre-Launch + Terms 1–3, 2027 — KES)", h2))
    cf_rows = [
        ["New Admissions / Active Learners", "0 / 0", f"{cf['t1_new_adm']} / {cf['t1_active']}", f"{cf['t2_new_adm']} / {cf['t2_active']}", f"{cf['t3_new_adm']} / {cf['t3_active']}", f"{tot['adm_tot']} / {tot['student_terms_2027']} S-T"],
        ["Tuition Fees Collected", "0", fmt_kes(cf["t1_tuition"]), fmt_kes(cf["t2_tuition"]), fmt_kes(cf["t3_tuition"]), fmt_kes(tot["tuition_2027"])],
        ["Attachment Fee (KES 5,000/adm)", "0", fmt_kes(cf["t1_att"]), fmt_kes(cf["t2_att"]), fmt_kes(cf["t3_att"]), fmt_kes(tot["att_levy_2027"])],
        ["A. Gross Cash Inflow", "0", fmt_kes(cf["t1_inflow"]), fmt_kes(cf["t2_inflow"]), fmt_kes(cf["t3_inflow"]), fmt_kes(tot["inflow_2027"])],
        ["B. Tracked Operating Outflow (Accred. + Payroll)", fmt_kes(cf["pre_opex"]), fmt_kes(cf["t1_opex"]), fmt_kes(cf["t2_opex"]), fmt_kes(cf["t3_opex"]), fmt_kes(tot["opex_2027"])],
        ["C. Net Operating Cash Flow (Pre-CAPEX)", fmt_kes(cf["pre_op_net"]), f"+{fmt_kes(cf['t1_op_net'])}", f"+{fmt_kes(cf['t2_op_net'])}", f"+{fmt_kes(cf['t3_op_net'])}", f"+{fmt_kes(tot['op_surplus_2027'])}"],
        ["Cumulative Operating Cash (Pre-CAPEX)", fmt_kes(cf["cum_op_pre"]), f"+{fmt_kes(cf['cum_op_t1'])}", f"+{fmt_kes(cf['cum_op_t2'])}", f"+{fmt_kes(cf['cum_op_t3'])}", f"+{fmt_kes(tot['op_surplus_2027'])}"],
        ["D. Upfront Equipment CAPEX Outlay", fmt_kes(cf["pre_capex"], 2), "0.00", "0.00", "0.00", fmt_kes(tot["capex_2027"], 2)],
        ["Cumulative Net Cash Balance (Post-CAPEX)", fmt_kes(cf["cum_net_pre"], 2), fmt_kes(cf["cum_net_t1"], 2), fmt_kes(cf["cum_net_t2"], 2), fmt_kes(cf["cum_net_t3"], 2), fmt_kes(tot["net_after_capex_2027"], 2)],
    ]
    story.append(make_table(["Cashflow Line Item (KES)", "Pre-Launch", "Term 1 (Jan–Apr)", "Term 2 (May–Aug)", "Term 3 (Sep–Dec)", "2027 Full Year"], cf_rows, [2.42, 0.95, 0.95, 0.95, 0.95, 0.95], right_cols={1, 2, 3, 4, 5}, bold_rows={3, 5, 8}))
    story.append(RP(
        f"*Tracked 2027 OPEX = 12-month trainer salaries (6 Thika trainers: KES {fmt_kes(tot['sal_2027'])}) + Thika accreditation (KES {fmt_kes(tot['accr_2027'])}). "
        "Excludes unbudgeted lab consumables, Thika Level 5 MoU/assessment costs, statutory payroll on-costs (NSSF/SHIF/AHL/NITA), and campus overheads. Zero-Admission-Before-Approval policy applies.",
        note,
    ))
    story.append(Spacer(1, 5))

    story.append(RP("5. RISK ASSESSMENT &amp; GOVERNANCE CONTROLS (THIKA MAIN CAMPUS)", h1))
    story.append(HRFlowable(width="100%", thickness=0.6, color=gold, spaceAfter=4))
    story.append(make_table(
        ["ID", "Risk Area", "2027 Thika Exposure", "Mandatory Management Control", "Owner"],
        [
            ["R-01", "Regulatory Gate", "All 6 inspected lines await written TVETA/KHPOA approval.", "Enforce zero-admission gate prior to Jan 2027 intake.", "Principal"],
            ["R-02", "Equipment CAPEX", f"Upfront CAPEX KES {fmt_kes(tot['capex_2027'], 2)}; Orthopaedic & AI unquoted.", "Secure 3 vendor quotes per lab; stage procurement or asset finance.", "Principal & Fin."],
            ["R-03", "Conversion Risk", f"Relies on 60% conversion ({tot['adm_tot']} admissions); shortfall slows payback.", "Track weekly registration-to-deposit conversion & cohort minimums.", "Marketing Mgr"],
            ["R-04", "Unbudgeted OPEX", "Consumables, Thika Level 5 MoU, and statutory payroll excluded.", "Finalize consumables, MoU, and statutory budgets pre-launch.", "Finance & Ops"],
            ["R-05", "AI Intake Gap", "AI & Data Science carries KES 2.0M CAPEX + 600K pay at 0 intake.", "Gate AI procurement & hiring until Marketing sets 2027 intake.", "Principal & Mktg"],
        ],
        [0.42, 0.95, 2.25, 2.65, 0.90],
    ))

    doc.build(story, onFirstPage=_pdf_page_furniture, onLaterPages=_pdf_page_furniture)
    print(f"Saved FINAL PDF: {PDF_FINAL}")


# ==============================================================================
# INSTITUTIONAL EXCEL WORKBOOK (THIKA ONLY)
# ==============================================================================

def build_xlsx(data: dict[str, Any]) -> None:
    wb = openpyxl.Workbook()
    wb.remove(wb.active)

    hdr_fill = PatternFill("solid", fgColor=NAVY_HEX)
    total_fill = PatternFill("solid", fgColor=TOTAL_BG_HEX)
    zebra_fill = PatternFill("solid", fgColor=TINT_HEX)
    sub_fill = PatternFill("solid", fgColor="EDF2F7")

    title_font = Font(name="Georgia", size=11.5, bold=True, color="FFFFFF")
    hdr_font = Font(name="Times New Roman", size=9.5, bold=True, color="FFFFFF")
    body_font = Font(name="Times New Roman", size=9.5, color=TEXT_HEX)
    bold_font = Font(name="Times New Roman", size=9.5, bold=True, color=NAVY_HEX)
    thin = Side(border_style="thin", color=RULE_HEX)
    gold_thick = Side(border_style="medium", color=GOLD_HEX)
    navy_thin = Side(border_style="thin", color=NAVY_HEX)
    navy_double = Side(border_style="double", color=NAVY_HEX)
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    hdr_border = Border(left=thin, right=thin, top=navy_thin, bottom=gold_thick)
    tot_border = Border(left=thin, right=thin, top=navy_thin, bottom=navy_double)

    def init_sheet(name: str, title: str, subtitle: str, headers: list[str], widths: list[int]):
        ws = wb.create_sheet(name)
        ws.freeze_panes = "A5"
        ncols = len(headers)
        ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=ncols)
        ws.cell(1, 1, title).font = title_font
        ws.cell(1, 1).fill = hdr_fill
        ws.cell(1, 1).alignment = Alignment(horizontal="left", vertical="center")
        ws.row_dimensions[1].height = 25

        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncols)
        ws.cell(2, 1, subtitle).font = Font(name="Times New Roman", size=9, italic=True, color=MUTED_HEX)
        ws.cell(2, 1).fill = sub_fill
        ws.row_dimensions[2].height = 18

        for ci, h in enumerate(headers, 1):
            c = ws.cell(4, ci, h)
            c.font = hdr_font
            c.fill = hdr_fill
            c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
            c.border = hdr_border
            ws.column_dimensions[get_column_letter(ci)].width = widths[ci - 1]
        ws.row_dimensions[4].height = 28
        return ws

    def style_row(ws, r: int, ncols: int, is_total: bool = False, num_cols: set[int] | None = None):
        num_cols = num_cols or set()
        for c in range(1, ncols + 1):
            cell = ws.cell(r, c)
            cell.font = bold_font if is_total else body_font
            if is_total:
                cell.fill = total_fill
                cell.border = tot_border
            else:
                if r % 2 == 0:
                    cell.fill = zebra_fill
                cell.border = border
            cell.alignment = Alignment(horizontal="right" if c in num_cols else "left", vertical="center", wrap_text=True)
            if c in num_cols and cell.value is not None:
                cell.number_format = "#,##0.00" if isinstance(cell.value, float) and not cell.value.is_integer() else "#,##0"

    n_courses = len(COURSES)
    last_r = 4 + n_courses
    tot_r = last_r + 1

    ws0 = init_sheet("0_Abbreviations_Terms", "0. ABBREVIATIONS AND BRIEF DEFINITION OF TERMS", "Standard institutional, regulatory, and financial definitions (Phase 1: Thika Main Campus).", ["Abbreviation / Term", "Brief Definition"], [24, 90])
    for idx, (term, defn) in enumerate(ABBREVIATIONS_AND_TERMS, 5):
        ws0.append([term, defn])
        style_row(ws0, idx, 2)

    ws1 = init_sheet("1_2027_Admissions_Thika", "1. THIKA MAIN CAMPUS — 2027 ADMISSIONS (JAN–DEC 2027)", "From marketing.xlsx ('2027 Targets Thika'). Financials strictly use ADMISSIONS (Jan=3T, May=2T, Sep=1T).", ["Code", "Programme", "Fee/Term (KES)", "Jan Reg", "Conv.", "Jan Adm (3T)", "May Reg", "Conv.", "May Adm (2T)", "Sep Reg", "Conv.", "Sep Adm (1T)", "Thika Reg", "Thika Adm", "Thika Stud-Terms"], [10, 30, 14, 10, 8, 12, 10, 8, 12, 10, 8, 12, 12, 12, 16])
    for idx, c in enumerate(COURSES, 5):
        j, m, s = c["thika_reg"]
        ws1.append([c["code"], f"{c['name']} ({c['level']})", c["fee_per_term"], j, c["conv"], f"=ROUND(D{idx}*E{idx},0)", m, c["conv"], f"=ROUND(G{idx}*H{idx},0)", s, c["conv"], f"=ROUND(J{idx}*K{idx},0)", f"=D{idx}+G{idx}+J{idx}", f"=F{idx}+I{idx}+L{idx}", f"=(3*F{idx})+(2*I{idx})+(1*L{idx})"])
        style_row(ws1, idx, 15, num_cols={3, 4, 6, 7, 9, 10, 12, 13, 14, 15})
    ws1.append(["TOTAL", "Thika Main Campus (Jan–Dec 2027)", "", f"=SUM(D5:D{last_r})", "", f"=SUM(F5:F{last_r})", f"=SUM(G5:G{last_r})", "", f"=SUM(I5:I{last_r})", f"=SUM(J5:J{last_r})", "", f"=SUM(L5:L{last_r})", f"=SUM(M5:M{last_r})", f"=SUM(N5:N{last_r})", f"=SUM(O5:O{last_r})"])
    style_row(ws1, tot_r, 15, is_total=True, num_cols={4, 6, 7, 9, 10, 12, 13, 14, 15})

    ws2 = init_sheet("2_Competitor_Benchmarks", "2. MEDICAL COLLEGES FEE COMPETITOR ANALYSIS (THIKA)", "Termly tuition fees payable (KES) from marketing.xlsx.", ["Course Name", "ICMHS (2027)", "KMTC", "Goshen", "Jodan", "JFC Munene", "Tricent", "Nairobi Women's", "Northcoast MTC", "Department", "Exam Body"], [30, 14, 12, 12, 12, 14, 12, 16, 15, 22, 14])
    for idx, cb in enumerate(COMPETITOR_BENCHMARKS, 5):
        ws2.append([cb["course"], cb["icmhs"], cb["kmtc"], cb["goshen"], cb["jodan"], cb["jfc_munene"], cb["tricent"], cb["nairobi_womens"], cb["northcoast"], cb["dept"], cb["exam_body"]])
        style_row(ws2, idx, 11)

    ws3 = init_sheet("3_Regulatory_Matrix", "3. REGULATORY, LICENSING AND ACCREDITATION MATRIX (THIKA MAIN CAMPUS)", "Thika Main Campus accreditation & licensing fees and KCSE criteria.", ["Code", "Programme", "Campus", "TVETA License No.", "Approval Status", "Regulator", "Exam Body", "KCSE Grade", "Cluster Subjects", "Accreditation Fee (KES)"], [10, 28, 18, 16, 26, 16, 16, 14, 28, 18])
    for idx, c in enumerate(COURSES, 5):
        ws3.append([c["code"], f"{c['name']} ({c['level']})", "Thika Main Campus", "", c["tveta_status"], c["regulator"], c["exam_body"], c["kcse_grade"], c["clusters"], c["accr_fee"]])
        style_row(ws3, idx, 10, num_cols={10})
    ws3.append(["TOTAL", "Thika Main Campus (6 Programmes)", "", "", "", "", "", "", "", f"=SUM(J5:J{last_r})"])
    style_row(ws3, tot_r, 10, is_total=True, num_cols={10})

    ws4 = init_sheet("4_Equipment_CAPEX_Thika", "4. LABORATORY EQUIPMENT CAPEX — THIKA MAIN CAMPUS ONLY", "Captures equipment budget strictly for Thika Main Campus (4 laboratories).", ["Code", "Programme", "Equipment Scope & Notes", "Verification Status", "Thika CAPEX (KES)"], [10, 28, 46, 26, 20])
    for idx, c in enumerate(COURSES, 5):
        ws4.append([c["code"], f"{c['name']} ({c['level']})", c["equip_note"], c["equip_status"], c["equip_capex"]])
        style_row(ws4, idx, 5, num_cols={5})
    ws4.append(["TOTAL", "Total Thika Equipment CAPEX", "Workbook-verified: KES 14,148,815.80 | Unquoted estimates: KES 8,534,181.40", "3 vendor quotes required", f"=SUM(E5:E{last_r})"])
    style_row(ws4, tot_r, 5, is_total=True, num_cols={5})

    ws5 = init_sheet("5_Trainers_OPEX_2027", "5. TRAINERS REQUIREMENT AND 2027 ANNUAL PAYROLL — THIKA MAIN CAMPUS", "12-month gross payroll (Jan–Dec 2027) for 6 Thika Main Campus trainers.", ["Code", "Programme", "Host Department", "Required Qualifications", "Trainers (Thika)", "Monthly Salary (KES)", "2027 Total Cost (12 mos, KES)"], [10, 28, 26, 38, 14, 18, 22])
    for idx, c in enumerate(COURSES, 5):
        ws5.append([c["code"], f"{c['name']} ({c['level']})", c["dept"], c["trainer_qual"], c["trainers_thika"], c["trainer_salary"], f"=E{idx}*F{idx}*12"])
        style_row(ws5, idx, 7, num_cols={5, 6, 7})
    ws5.append(["TOTAL", "Thika Incremental Staffing (6 Trainers)", "", "", f"=SUM(E5:E{last_r})", "", f"=SUM(G5:G{last_r})"])
    style_row(ws5, tot_r, 7, is_total=True, num_cols={5, 7})

    ws6 = init_sheet("6_2027_Financial_Model", "6. THIKA ONE-YEAR FINANCIAL MODEL (JAN–DEC 2027)", "Linked directly to Sheets 1 (Admissions), 3 (Regulatory), 4 (Equipment CAPEX), and 5 (12-Month Payroll).", ["Code", "Programme", "Thika Adm", "Stud-Terms", "Fee/Term (KES)", "2027 Tuition (KES)", "2027 Attach. Fee", "2027 Gross Inflow", "Thika Accred.", "2027 Trainer Sal.", "2027 Total OPEX", "2027 Op. Surplus", "Thika Equip. CAPEX", "2027 Net (Post-CAPEX)"], [10, 28, 11, 12, 13, 16, 14, 16, 13, 15, 15, 16, 18, 18])
    for idx, c in enumerate(COURSES, 5):
        ws6.append([c["code"], f"{c['name']} ({c['level']})", f"='1_2027_Admissions_Thika'!N{idx}", f"='1_2027_Admissions_Thika'!O{idx}", f"='1_2027_Admissions_Thika'!C{idx}", f"=D{idx}*E{idx}", f"=C{idx}*5000", f"=F{idx}+G{idx}", f"='3_Regulatory_Matrix'!J{idx}", f"='5_Trainers_OPEX_2027'!G{idx}", f"=I{idx}+J{idx}", f"=H{idx}-K{idx}", f"='4_Equipment_CAPEX_Thika'!E{idx}", f"=L{idx}-M{idx}"])
        style_row(ws6, idx, 14, num_cols={3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14})
    ws6.append(["TOTAL", "Thika Main Campus (Phase 1)", f"=SUM(C5:C{last_r})", f"=SUM(D5:D{last_r})", "", f"=SUM(F5:F{last_r})", f"=SUM(G5:G{last_r})", f"=SUM(H5:H{last_r})", f"=SUM(I5:I{last_r})", f"=SUM(J5:J{last_r})", f"=SUM(K5:K{last_r})", f"=SUM(L5:L{last_r})", f"=SUM(M5:M{last_r})", f"=SUM(N5:N{last_r})"])
    style_row(ws6, tot_r, 14, is_total=True, num_cols={3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14})

    ws7 = init_sheet(
        "7_2027_Cashflow_Projection",
        "7. THIKA MAIN CAMPUS — TERM-BY-TERM CASHFLOW PROJECTION (2027)",
        "Formula-linked schedule showing Pre-Launch outlays and Term 1 (Jan–Apr), Term 2 (May–Aug), and Term 3 (Sep–Dec) inflows, OPEX, CAPEX, and cumulative cash.",
        ["Cashflow Line Item (KES)", "Pre-Launch", "Term 1 (Jan–Apr)", "Term 2 (May–Aug)", "Term 3 (Sep–Dec)", "2027 Full Year"],
        [42, 16, 18, 18, 18, 18],
    )
    cf_sheet_rows = [
        ["New Admissions (Cohort Intake)", 0, f"='1_2027_Admissions_Thika'!F{tot_r}", f"='1_2027_Admissions_Thika'!I{tot_r}", f"='1_2027_Admissions_Thika'!L{tot_r}", "=SUM(B5:E5)"],
        ["Active Enrolled Learners", 0, "=C5", "=C6+D5", "=D6+E5", "=SUM(C6:E6)"],
        ["Tuition Fees Collected", 0, f"=SUMPRODUCT('1_2027_Admissions_Thika'!F5:F{last_r},'1_2027_Admissions_Thika'!C5:C{last_r})", f"=C7+SUMPRODUCT('1_2027_Admissions_Thika'!I5:I{last_r},'1_2027_Admissions_Thika'!C5:C{last_r})", f"=D7+SUMPRODUCT('1_2027_Admissions_Thika'!L5:L{last_r},'1_2027_Admissions_Thika'!C5:C{last_r})", "=SUM(B7:E7)"],
        ["Attachment Fee (KES 5,000/adm)", 0, "=C5*5000", "=D5*5000", "=E5*5000", "=SUM(B8:E8)"],
        ["A. Gross Cash Inflow", "=B7+B8", "=C7+C8", "=D7+D8", "=E7+E8", "=SUM(B9:E9)"],
        ["Accreditation & Licensing Outflow", f"='3_Regulatory_Matrix'!J{tot_r}", 0, 0, 0, "=SUM(B10:E10)"],
        ["Trainer Payroll Outflow (4 mos/term)", 0, f"='5_Trainers_OPEX_2027'!G{tot_r}/3", f"='5_Trainers_OPEX_2027'!G{tot_r}/3", f"='5_Trainers_OPEX_2027'!G{tot_r}/3", "=SUM(B11:E11)"],
        ["B. Total Tracked Operating Outflow", "=B10+B11", "=C10+C11", "=D10+D11", "=E10+E11", "=SUM(B12:E12)"],
        ["C. Net Operating Cash Flow (Pre-CAPEX)", "=B9-B12", "=C9-C12", "=D9-D12", "=E9-E12", "=F9-F12"],
        ["Cumulative Operating Cash (Pre-CAPEX)", "=B13", "=B14+C13", "=C14+D13", "=D14+E13", "=E14"],
        ["D. Upfront Equipment CAPEX Outlay", f"='4_Equipment_CAPEX_Thika'!E{tot_r}", 0, 0, 0, "=SUM(B15:E15)"],
        ["E. Net Cash Flow (Post-CAPEX)", "=B13-B15", "=C13-C15", "=D13-D15", "=E13-E15", "=F13-F15"],
        ["Cumulative Net Cash Balance (Post-CAPEX)", "=B16", "=B17+C16", "=C17+D16", "=D17+E16", "=E17"],
    ]
    highlight_cf = {9, 12, 13, 17}
    for r_idx, r_vals in enumerate(cf_sheet_rows, 5):
        ws7.append(r_vals)
        style_row(ws7, r_idx, 6, is_total=(r_idx in highlight_cf), num_cols={2, 3, 4, 5, 6})

    wb.save(XLSX_OUT)
    print(f"Saved XLSX: {XLSX_OUT}")


if __name__ == "__main__":
    model = compute_1yr_model()
    build_docx(model)
    build_pdf(model)
    build_xlsx(model)
    print("Done! Institutional Thika Main Campus (Phase 1) DOCX, PDF, and XLSX generated successfully.")
