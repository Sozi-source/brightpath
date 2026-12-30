"""Multi-source BrightPath compiler for KNEC 40.3.0 Nutrition in Emergencies.

Synthesizes:
1. NUTRITION IN EMERGENCIES full notes.docx (Core Kenyan Diploma lecture notes)
2. All 14 Harmonised Training Package (HTP) / Emergency Nutrition Units (`nie_u01.docx .. nie_u14.docx` cached in `tmp/nie_doc_cache/`):
   - Unit 1: Emergency concepts, global distribution & challenges
   - Unit 2: Humanitarian principles & UN/NGO/Red Cross agency mandates
   - Unit 3: Emergency health assessment
   - Unit 4: Food security assessment in emergencies
   - Unit 5: General Food Distribution (GFD) & ration calculation
   - Unit 6: Emergency Supplementary Feeding Programmes (TSFP & BSFP)
   - Unit 7: Therapeutic Care / CMAM (Stabilization Centre & OTP)
   - Unit 8: Micronutrient deficiencies in emergencies (scurvy, pellagra, beriberi, xerophthalmia)
   - Unit 9: Livelihood support, Cash/Voucher & asset protection
   - Unit 10: Infant and Young Child Feeding in Emergencies (IYCF-E) & BMS Code
   - Unit 11: HIV & AIDS in emergencies
   - Unit 12: Working with communities & Nutrition IEC
   - Unit 13: Monitoring and Evaluation of emergency responses
   - Unit 14: Standards, Red Cross/NGO Code of Conduct & Accountability (SPHERE, HAP-I)
3. Kenya MoH IMAM therapeutic feeding tables (F-75, F-100, RUTF dosing, appetite test)
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath")
SRC_DOCX = ROOT / "materials/UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Nutrition in Emergencies & Malnutrition/NUTRITION IN EMERGENCIES full notes.docx"
CACHE_DIR = ROOT / "tmp/nie_doc_cache"
SYL_PATH = ROOT / "materials/CURRICULUM/diploma-syllabus.json"
ASSETS = ROOT / "materials/POLISHED NOTES/_assets/nie"
ICON_OBJ = ROOT / "materials/POLISHED NOTES/_assets/icons/icon_objectives.png"
ICON_PRAC = ROOT / "materials/POLISHED NOTES/_assets/icons/icon_practical.png"
OUT_DEFAULT = ROOT / "materials/PENDING_REVIEW_TIER1/Nutrition in Emergencies.docx"

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|precautions|"
    r"monitoring|prevention|treatment|diagnosis|classification|mechanism|"
    r"procedure|criteria|assessment|evaluation|general guidelines|key points|"
    r"dietary sources|clinical features|deficiency|toxicity|key messages|"
    r"targeting|implementation|operational challenges)\b",
    re.I,
)


def clean(txt: str) -> str:
    txt = (
        (txt or "")
        .replace("\u00a0", " ")
        .replace("\uf0b7", " ")
        .replace("\uf0a7", " ")
        .replace("\uf0fc", " ")
        .replace("\uf0d8", " ")
        .replace("\uf020", " ")
    )
    txt = re.sub(r"[\uf000-\uf8ff]", "", txt)
    txt = " ".join(txt.split())
    repls = [
        ("DEFINATION", "DEFINITION"),
        ("Defination", "Definition"),
        ("defination", "definition"),
        ("ASESSMENTS", "ASSESSMENTS"),
        ("asessments", "assessments"),
        ("civil strike", "civil strife"),
        ("HIV and AIDs", "HIV and AIDS"),
        ("HIV/AIDs", "HIV and AIDS"),
        ("This are groups", "These are groups"),
        ("incase", "in case"),
        ("Oedema is present", "bilateral pitting oedema is present"),
        ("oC", " degrees C"),
        ("5 oC", "5 C"),
        ("20oC", "20 C"),
        ("chatter", "Charter"),
        ("principals of humanitarian", "principles of humanitarian"),
        ("COMMUNUTIES", "COMMUNITIES"),
        ("ACCOUNTABILTY", "ACCOUNTABILITY"),
        ("NB/", "Note:"),
        ("NB:", "Note:"),
        ("e.g ", "e.g. "),
        ("i.e ", "i.e. "),
    ]
    for a, b in repls:
        txt = txt.replace(a, b)
    txt = re.sub(r"^\d+\.\d+\s+", "", txt)
    txt = re.sub(r"\s+([,;:.?])", r"\1", txt)
    return polish_student_text(txt)


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


def split_long(text: str, max_words: int = 50) -> list[str]:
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


def heading_title(raw: str) -> str:
    t = clean(raw).strip(" :-.")
    t = re.sub(r"^\d+(?:\.\d+)*\.?\s*", "", t)
    t = re.sub(r"^(?:[a-zA-Z]|\([a-z0-9]+\)|[ivx]+)\)\s*", "", t, flags=re.I).strip()
    if t.isupper() or (len(t) > 4 and sum(1 for c in t if c.isupper()) > sum(1 for c in t if c.islower())):
        t = t.title()
        for acr in ["Gfd", "Sfp", "Tsfp", "Bsfp", "Esfp", "Esfps", "Otp", "Sc", "Cmam", "Imam", "Muac", "Bmi", "Whz", "Sam", "Mam", "Gam", "Iycf", "Iycf-E", "Ife", "Hiv", "Aids", "Un", "Wfp", "Unicef", "Who", "Fao", "Unhcr", "Undp", "Ngo", "Ngos", "Cbtd", "Ndma", "Wash", "M&E", "Cva", "Iasc", "Iec", "Bms", "Rutf", "Csb", "Ffw", "Hsnp", "Hap-I"]:
            t = re.sub(rf"\b{re.escape(acr)}\b", acr.upper(), t)
    return t.replace("=", " - ")


def _infer_bullet_style(heading: str) -> str:
    ht = heading.lower()
    if re.search(r"\b(disadvantages?|limitations?|challenges?|constraints?|risks?|deficienc|barriers?|problems?)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|objectives?|principles?|standards?|prevention|management|strategies?|protections?|indicators?)\b", ht):
        return "check"
    if re.search(r"\b(types?|components?|stages?|methods?|sources?|categories|groups?|mandates?|roles?|tools?)\b", ht):
        return "diamond"
    return "dot"


def is_list_para(p) -> bool:
    st = p.style.name if p.style else ""
    if "List" in st or "Bullet" in st:
        return True
    pPr = p._p.pPr
    return pPr is not None and pPr.find(qn("w:numPr")) is not None


def norm_key(t: str) -> str:
    k = re.sub(r"^\d+(?:\.\d+)*\s*", "", t).strip().lower()
    return re.sub(r"[^a-z0-9]+", " ", k).strip()


def parse_nie_slice(doc: Document, p_start: int, p_end: int) -> list[tuple[str, str]]:
    p_map = {p._element: i for i, p in enumerate(doc.paragraphs)}
    t_map = {t._element: i for i, t in enumerate(doc.tables)}
    out: list[tuple[str, str]] = []
    started = False
    for el in doc.element.body:
        if el.tag == qn("w:p"):
            pi = p_map.get(el)
            if pi is None or pi < p_start:
                continue
            if pi >= p_end:
                break
            started = True
            p = doc.paragraphs[pi]
            raw = " ".join(p.text.split())
            if not raw or raw in {".", "-", "•"}:
                continue
            if raw.startswith("Table ") and len(raw) < 70:
                continue

            is_short_upper = raw.isupper() and len(raw) < 85 and not raw.endswith(".") and len(raw.split()) >= 2
            is_short_title = (
                len(raw.split()) <= 10
                and len(raw) < 80
                and not raw.endswith((".", "?", ";", ","))
                and "=" not in raw
                and (" - " not in raw and " – " not in raw)
                and (raw[0].isupper() or re.match(r"^(Step\s+\d+|Stage\s+\d+|[a-z]\))", raw, re.I))
            )

            if is_short_upper:
                out.append(("H2", heading_title(raw)))
            elif is_short_title and not is_list_para(p):
                if HEADING_KW_RE.match(raw) or len(raw.split()) <= 7:
                    out.append(("H3", heading_title(raw)))
                else:
                    out.append(("PARA", raw))
            elif is_list_para(p) or re.match(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", raw, re.I):
                btxt = re.sub(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", "", raw, flags=re.I)
                if len(btxt.split()) >= 2 and btxt.isupper():
                    out.append(("H3", heading_title(btxt)))
                else:
                    out.append(("BULLET", btxt))
            else:
                out.append(("PARA", raw))
        elif el.tag == qn("w:tbl") and started:
            ti = t_map.get(el)
            if ti is not None:
                out.append(("TABLE", str(ti)))
    return out


def extract_htp_unit(unit_filename: str, max_words: int = 1200) -> list[tuple[str, str]]:
    """Extract clean structured paragraphs/headings/bullets from a cached NIE Unit .docx."""
    p = CACHE_DIR / unit_filename
    if not p.exists():
        return []
    doc = Document(str(p))
    out: list[tuple[str, str]] = []
    wc = 0
    skip_mode = False
    for para in doc.paragraphs:
        raw = clean(para.text)
        if not raw or raw in {".", "-", "•"}:
            continue
        low = raw.lower()
        if low.startswith(("key messages of", "key messages", "references", "further reading")):
            skip_mode = True
            continue
        if skip_mode:
            continue
        if raw.startswith("As described in Module"):
            continue
        if wc >= max_words:
            break
        is_lst = is_list_para(para)
        if not is_lst and len(raw.split()) <= 10 and not raw.endswith((".", "?", ";", ",")) and "=" not in raw:
            out.append(("H3", heading_title(raw)))
        elif is_lst:
            out.append(("BULLET", re.sub(r"^[•▪\-]\s*", "", raw)))
        else:
            out.append(("PARA", raw))
        wc += len(raw.split())
    return out


def emit_stream(
    hb: BrightPathHandbook,
    topic_num: int,
    h2_start: int,
    stream: list[tuple[str, str]],
    seen_h2: set[str] | None = None,
    render_tables: bool = True,
) -> int:
    if seen_h2 is None:
        seen_h2 = set()
    h2_idx = h2_start
    cur_style = "dot"
    bul_buf: list[str] = []

    def flush_bullets():
        nonlocal bul_buf
        if bul_buf:
            cleaned = []
            for x in bul_buf:
                cx = clean(x)
                if not cx:
                    continue
                for ch in split_long(ensure_period(cx, is_bullet=True), 50):
                    cleaned.append(ch)
            if cleaned:
                hb.add_bullets(cleaned, strip_citations=True, style=cur_style)
            bul_buf = []

    for kind, val in stream:
        if kind == "BULLET":
            bul_buf.append(val)
            continue
        flush_bullets()
        if kind == "H2":
            ct = heading_title(val)
            nk = norm_key(ct)
            if not ct:
                continue
            if nk in seen_h2:
                hb.add_h3(ct)
            else:
                seen_h2.add(nk)
                h2_idx += 1
                hb.add_h2(f"{topic_num}.{h2_idx}  {ct}".upper())
            cur_style = _infer_bullet_style(ct)
        elif kind == "H3":
            ct = clean(val).rstrip(":")
            if not ct:
                continue
            if HEADING_KW_RE.match(ct) and len(ct.split()) <= 5:
                hb.add_h4(ct)
            else:
                hb.add_h3(ct)
            cur_style = _infer_bullet_style(ct)
        elif kind == "PARA":
            txt = clean(val)
            if not txt:
                continue
            if 1 <= len(txt.split()) <= 9 and not txt.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(txt):
                hb.add_h4(txt.rstrip(":"))
                continue
            m = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)]{2,36})\s*[–\-:]\s+(.{15,})$", txt)
            if m and len(m.group(1).split()) <= 5 and "=" not in m.group(1):
                lead = m.group(1).strip() + ":"
                rest = m.group(2).strip()
                chunks = split_long(rest, 48)
                hb.add_para(chunks[0], bold_lead=lead)
                for extra in chunks[1:]:
                    hb.add_para(extra)
            else:
                for ch in split_long(txt, 50):
                    hb.add_para(ch)
        elif kind == "TABLE" and render_tables:
            render_nie_table(hb, int(val))
    flush_bullets()
    return h2_idx


def render_nie_table(hb: BrightPathHandbook, ti: int) -> None:
    if ti == 0:
        hb.add_table_caption("Table 4.1: Rapid Emergency Assessment vs. In-Depth Nutrition Survey")
        hb.add_table(
            ["Assessment Type", "Timing", "Focus & Objective", "Core Methodology"],
            [
                ["Rapid Assessment", "Immediately (first 72 h - 2 weeks).", "Determine crisis magnitude, immediate survival gaps, and local coping strategies.", "Visual site walks, key informant interviews, and convenience MUAC screening."],
                ["In-Depth Nutrition Survey (SMART)", "Stabilized phase or escalating indicators.", "Measure representative GAM, SAM, stunting, mortality, and morbidity prevalence.", "Two-stage random cluster sampling and comparative trend analysis."],
            ],
            col_widths_mm=[34, 34, 52, 50],
            font_size=8.1,
        )
    elif ti == 1:
        hb.add_table_caption("Table 4.2: Adult Acute Malnutrition Classification in Emergencies")
        hb.add_table(
            ["Indicator", "Well-Nourished", "Mild", "Moderate", "Severe (SAM)"],
            [
                ["Bilateral Pitting Oedema", "Absent", "Absent", "Absent", "Present (+ to +++)"],
                ["BMI (kg/m²)", ">= 18.5", "17.0 - 18.4", "16.0 - 16.9", "< 16.0"],
                ["Adult MUAC", ">= 23.0 cm", "21.0 - 22.9 cm", "18.5 - 20.9 cm", "< 18.5 cm (urgent < 16.0 cm)"],
            ],
            col_widths_mm=[38, 28, 30, 34, 40],
            font_size=8.0,
        )
    elif ti == 2:
        hb.add_table_caption("Table 4.3: Child Anthropometric Classification Thresholds in Emergencies (6-59 Months)")
        hb.add_table(
            ["Nutrition Indicator", "Well-Nourished", "Moderate Acute / Stunted", "Severe Malnutrition"],
            [
                ["Bilateral Pitting Oedema", "Absent.", "Absent.", "Present (+, ++, or +++)."],
                ["Weight-for-Height (Wasting)", "-2.0 SD to +2.0 SD", "-3.0 SD to < -2.0 SD (MAM).", "< -3.0 SD (SAM)."],
                ["Height-for-Age (Stunting)", "-2.0 SD to +2.0 SD", "-3.0 SD to < -2.0 SD.", "< -3.0 SD (severe stunting)."],
                ["MUAC (6-59 months)", ">= 12.5 cm", "11.5 - 12.4 cm (MAM).", "< 11.5 cm (SAM)."],
            ],
            col_widths_mm=[44, 36, 46, 44],
            font_size=8.1,
        )
    elif ti == 3:
        hb.add_table_caption("Table 4.4: Food Security Assessment Domains and Indicator Examples")
        hb.add_table(
            ["Food Security Pillar", "Key Emergency Assessment Indicators"],
            [
                ["Food Availability", "Rainfall anomalies, seasonal crop yields, pasture condition, livestock holdings, and market food stocks."],
                ["Food Access", "Household income sources, staple food prices, wage-to-cereal terms of trade, and crisis coping strategies."],
                ["Food Utilization", "GAM/SAM prevalence, WASH access, intra-household food allocation, and young child feeding practices."],
            ],
            col_widths_mm=[44, 126],
            font_size=8.2,
        )


def topic_opener(hb: BrightPathHandbook, num: int, sub: dict, h_lbl: str) -> None:
    title = sub["title"]
    comp = sub.get("competence") or f"The trainee should have the ability to apply principles of {title.lower()}."
    objs = [o.strip().rstrip(".") for o in sub.get("theory_objectives", [])]
    hb.new_section(h_lbl)
    hb.add_topic_banner(f"TOPIC {num} · {sub['code']}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {comp.rstrip('.')}."]
    if objs:
        lines.append("By the end of this topic, the trainee should be able to:")
        lines.extend(f"• {o[0].upper() + o[1:]}." for o in objs[:6])
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {ensure_period(clean(x), is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


def main() -> None:
    syl = json.loads(SYL_PATH.read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "40.3.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    doc = Document(str(SRC_DOCX))

    hb = BrightPathHandbook(
        unit_code="40.3.0",
        unit_title="Nutrition in Emergencies",
        module_label="Module III",
        subtitle="Complete Digital Study Notes",
        hours_text="66 Nominal Hours (35 Theory / 31 Practical)",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Nutrition in Emergencies equips diploma nutritionists and dietitians with field-ready knowledge, technical "
        "skills, and humanitarian accountability principles to classify disaster vulnerability, coordinate multi-agency "
        "responses, execute rapid and SMART situation analyses, design General Food Distribution and livelihood "
        "support, deliver CMAM and IYCF-E programmes, and evaluate interventions against SPHERE benchmarks under KNEC Unit 40.3.0."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Classify disaster types, emergency phases, IPC severity stages, and physiological, geographical, and political vulnerability.",
        "Explain humanitarian principles, the Red Cross/NGO Code of Conduct, and mandates of UN clusters, Kenya MoH, NDMA, and NGOs.",
        "Conduct rapid nutrition assessments, SMART surveys, emergency health assessments, food security analyses, and surveillance.",
        "Design General Food Distribution rations, CMAM (SC, OTP, TSFP, BSFP), micronutrient prevention, IYCF-E, and M&E to SPHERE standards.",
    ])
    hb.add_h2("KNEC 40.3.0 Curriculum Structure")
    hb.add_table_caption("Table 0.1: KNEC Syllabus Topic Allocation for Unit 40.3.0 (66 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [[s["code"], s["title"], f"{s['theory_hours']}T / {s['practical_hours']}P ({s['theory_hours'] + s['practical_hours']}h)"] for s in unit["sub_modules"]],
        col_widths_mm=[26, 108, 36],
        font_size=8.2,
    )

    # TOPIC 1: 40.3.01 Introduction to Nutrition in Emergencies
    topic_opener(hb, 1, subs[1], "Topic 1: Intro to Emergencies")
    seen1: set[str] = set()
    n1 = emit_stream(hb, 1, 0, parse_nie_slice(doc, 5, 70), seen_h2=seen1)
    hb.add_h2(f"1.{n1 + 1}  EMERGENCY CLASSIFICATION SYSTEMS AND RESPONSE TYPOLOGIES")
    emit_stream(hb, 1, n1 + 1, extract_htp_unit("nie_u01.docx", 750), seen_h2=seen1)
    hb.add_figure(ASSETS / "fig1_1_disaster_cycle.png", "Figure 1.1: The four-phase disaster management and emergency nutrition response cycle.")
    hb.add_summary_box([
        "Emergencies disrupt normal food systems, health care, and livelihoods, rapidly raising acute malnutrition and mortality risks.",
        "Disasters span sudden-onset natural hazards, slow-onset droughts, technological crises, and protracted complex political emergencies.",
        "Effective emergency management links preparedness, early warning, rapid relief, and livelihood rehabilitation.",
    ])
    practical_box(hb, [
        "Classify four historical Kenyan and East African emergencies (drought, floods, displacement, disease outbreak) by onset speed, trigger, and nutrition response.",
    ])
    hb.add_review_box([
        "Distinguish between a hazard, a sudden-onset natural disaster, and a complex emergency using Kenyan examples.",
        "Outline the four phases of the disaster management cycle and the priority nutrition actions in each phase.",
    ])

    # TOPIC 2: 40.3.02 Overview of Malnutrition in Emergencies
    topic_opener(hb, 2, subs[2], "Topic 2: Malnutrition in Emergencies")
    seen2: set[str] = set()
    n2 = emit_stream(hb, 2, 0, parse_nie_slice(doc, 70, 129), seen_h2=seen2)
    hb.add_h2(f"2.{n2 + 1}  MICRONUTRIENT DEFICIENCIES AND PREVENTION IN EMERGENCIES")
    seen2.add("MICRONUTRIENT DEFICIENCIES AND PREVENTION IN EMERGENCIES")
    hb.add_table_caption("Table 2.1: Priority Micronutrient Outbreaks Linked to Limited Emergency Rations")
    hb.add_table(
        ["Deficiency Condition", "Missing Nutrient", "Risk Setting & Prevention"],
        [
            ["Scurvy", "Vitamin C (ascorbic acid)", "Prolonged dependency on dry cereals/pulses without fresh produce; prevent with fortified CSB+/++ or fresh produce."],
            ["Pellagra (3 Ds / 4 Ds)", "Niacin (Vitamin B3)", "Monotonous unfortified maize diets lacking legumes or animal protein; prevent with groundnuts or fortified flour."],
            ["Xerophthalmia", "Vitamin A", "Post-measles and displaced children; deliver routine 6-monthly high-dose vitamin A capsules and fortified oil."],
            ["Beriberi", "Thiamine (Vitamin B1)", "Populations reliant on polished white rice; distribute parboiled/fortified cereals or pulses."],
        ],
        col_widths_mm=[36, 40, 94],
        font_size=8.0,
    )
    emit_stream(hb, 2, n2 + 1, extract_htp_unit("nie_u08.docx", 850), seen_h2=seen2)
    hb.add_h2(f"2.{n2 + 2}  HIV AND AIDS IN HUMANITARIAN EMERGENCIES")
    emit_stream(hb, 2, n2 + 2, extract_htp_unit("nie_u11.docx", 750), seen_h2=seen2)
    hb.add_summary_box([
        "Infants, children < 5 years, pregnant/lactating women, older persons, and people living with HIV face heightened mortality risk.",
        "Beneficiary targeting combines administrative criteria, community-based targeting (CBTD), and self-targeting.",
        "Monotonous unfortified food baskets trigger preventable outbreaks of scurvy, pellagra, beriberi, and xerophthalmia.",
    ])
    practical_box(hb, [
        "Design a community-based targeting (CBTD) verification checklist for a drought-affected pastoralist ward in northern Kenya.",
    ])
    hb.add_review_box([
        "Contrast physiological, geographical, and political vulnerability during acute food crises.",
        "Compare community-based targeting and distribution (CBTD) with administrative targeting, citing two advantages of each.",
        "Explain four strategies used to prevent micronutrient outbreaks in long-term refugee camps.",
    ])

    # TOPIC 3: 40.3.03 Roles & Responsibilities of Stakeholders
    topic_opener(hb, 3, subs[3], "Topic 3: Humanitarian Stakeholders")
    seen3: set[str] = set()
    n3 = emit_stream(hb, 3, 0, parse_nie_slice(doc, 744, 842), seen_h2=seen3)
    hb.add_h2(f"3.{n3 + 1}  CORE HUMANITARIAN PRINCIPLES AND AGENCY MANDATES")
    emit_stream(hb, 3, n3 + 1, extract_htp_unit("nie_u02.docx", 850), seen_h2=seen3)
    hb.add_h2(f"3.{n3 + 2}  RED CROSS/NGO CODE OF CONDUCT AND ACCOUNTABILITY INITIATIVES")
    emit_stream(hb, 3, n3 + 2, extract_htp_unit("nie_u14.docx", 800), seen_h2=seen3)
    hb.add_summary_box([
        "Humanitarian nutrition coordination unites host governments (MoH, NDMA) with UN agencies (UNICEF, WFP, WHO, UNHCR, FAO, OCHA), Red Cross, donors, and NGOs.",
        "Humanitarian principles (humanity, impartiality, neutrality, independence) and SPHERE / HAP accountability protect affected dignity.",
    ])
    practical_box(hb, [
        "Map the Nutrition Cluster coordination structure in Kenya showing lead agencies for CMAM, General Food Distribution, IYCF-E, and livestock/agriculture.",
    ])
    hb.add_review_box([
        "State the specific emergency nutrition mandates of UNICEF, WFP, WHO, UNHCR, and Kenya's National Drought Management Authority (NDMA).",
        "Explain the four core humanitarian principles and three commitments of the Red Cross/NGO Code of Conduct.",
    ])

    # TOPIC 4: 40.3.04 Approaches to Nutrition Situation Analysis
    topic_opener(hb, 4, subs[4], "Topic 4: Situation Analysis")
    seen4: set[str] = set()
    n4 = emit_stream(hb, 4, 0, parse_nie_slice(doc, 129, 417), seen_h2=seen4)
    hb.add_h2(f"4.{n4 + 1}  EMERGENCY HEALTH AND EPIDEMIC ASSESSMENT")
    emit_stream(hb, 4, n4 + 1, extract_htp_unit("nie_u03.docx", 700), seen_h2=seen4)
    hb.add_h2(f"4.{n4 + 2}  EMERGENCY FOOD SECURITY ASSESSMENT AND LIVELIHOOD LINKAGES")
    emit_stream(hb, 4, n4 + 2, extract_htp_unit("nie_u04.docx", 750), seen_h2=seen4)
    hb.add_summary_box([
        "Situation analysis combines rapid initial screening, representative SMART cluster surveys, food security indicators, and emergency health checks.",
        "Linking GAM prevalence with crude/under-5 mortality, measles vaccination coverage, WASH, and food security prevents misdiagnosis.",
    ])
    practical_box(hb, [
        "Simulate a 72-hour multi-sectoral rapid emergency assessment checklist covering MUAC screening, water access, market food availability, and measles risk.",
    ])
    hb.add_review_box([
        "List six essential datasets collected during an initial rapid emergency nutrition assessment.",
        "Explain why Global Acute Malnutrition (GAM) prevalence must be interpreted alongside mortality and food security data.",
    ])

    # TOPIC 5: 40.3.05 Food and Nutrition Emergency Responses
    topic_opener(hb, 5, subs[5], "Topic 5: Emergency Responses")
    seen5: set[str] = set()
    n5 = emit_stream(hb, 5, 0, parse_nie_slice(doc, 417, 480), seen_h2=seen5)
    hb.add_h2(f"5.{n5 + 1}  PLANNING AND CALCULATING GENERAL FOOD DISTRIBUTION RATIONS")
    seen5.add("PLANNING AND CALCULATING GENERAL FOOD DISTRIBUTION RATIONS")
    emit_stream(hb, 5, n5 + 1, extract_htp_unit("nie_u05.docx", 950), seen_h2=seen5)
    hb.add_h2(f"5.{n5 + 2}  LIVELIHOODS, MARKET AND PRODUCTION SUPPORT INTERVENTIONS")
    seen5.add("LIVELIHOODS MARKET AND PRODUCTION SUPPORT INTERVENTIONS")
    n5_b = emit_stream(hb, 5, n5 + 2, parse_nie_slice(doc, 592, 657), seen_h2=seen5)
    emit_stream(hb, 5, n5_b, extract_htp_unit("nie_u09.docx", 850), seen_h2=seen5)
    hb.add_summary_box([
        "General Food Distribution starts from the SPHERE baseline of 2,100 kcal/person/day (10–12% protein, >= 17% fat), adjusted for cold exposure, activity, or zero food access.",
        "Cash/voucher transfers, food-for-work, market support, and agricultural/livestock inputs protect productive assets alongside food aid.",
    ])
    practical_box(hb, [
        "Design a 2,100 kcal/person/day General Food Distribution food basket (maize meal, beans, fortified vegetable oil, CSB+, iodized salt) and compute monthly tonnage for 5,000 beneficiaries.",
    ])
    hb.add_review_box([
        "Calculate the adjusted daily energy target for an emergency population exposed to 10 C ambient temperatures without alternative food access.",
        "Give three examples each of income support, market support, and agricultural production support during drought recovery.",
    ])

    # TOPIC 6: 40.3.06 Nutrition Intervention Programs
    topic_opener(hb, 6, subs[6], "Topic 6: Intervention Programs")
    seen6: set[str] = set()
    hb.add_figure(ASSETS / "fig5_1_cmam_triage.png", "Figure 6.1: Integrated Management of Acute Malnutrition (CMAM/IMAM) triage and referral pathways.")
    n6 = emit_stream(hb, 6, 0, parse_nie_slice(doc, 480, 592), seen_h2=seen6)
    hb.add_h2(f"6.{n6 + 1}  KENYA IMAM / CMAM ADMISSION, THERAPEUTIC PHASES AND DISCHARGE CRITERIA")
    hb.add_table_caption("Table 6.1: Summary of Kenya MoH IMAM / CMAM Treatment Components (6–59 Months)")
    hb.add_table(
        ["CMAM Component", "Admission Criteria", "Therapeutic / Supplementary Protocol", "Discharge / Cure Criteria"],
        [
            ["Stabilization Centre (Inpatient SC)", "SAM (WHZ < -3 SD, MUAC < 11.5 cm, or oedema +++) WITH medical complications or failed appetite test.", "Phase 1: F-75 (130 mL/kg/day) + medical stabilization; Transition: F-100 or RUTF; Phase 2: F-100/RUTF catch-up.", "Transfer to OTP once appetite returns, oedema subsides, and infections are controlled."],
            ["Outpatient Therapeutic Programme (OTP)", "Uncomplicated SAM (MUAC < 11.5 cm, WHZ < -3 SD, or oedema +/++) WITH passed appetite test and alert status.", "Ready-to-Use Therapeutic Food (RUTF, ~150–200 kcal/kg/day) + routine amoxicillin, vitamin A, measles/deworming.", "MUAC >= 12.5 cm (or WHZ >= -2 SD) and zero oedema for 2 consecutive weekly visits."],
            ["Targeted Supplementary Feeding (TSFP)", "MAM (MUAC 11.5–12.4 cm or WHZ -3 to < -2 SD) without oedema; acutely malnourished PLW (MUAC < 23.0 cm).", "Fortified blended food (CSB++ / Super Cereal Plus ~200 g/day) or RUSF (Plumpy'Sup) + IYCF counselling.", "MUAC >= 12.5 cm (or >= 23.0 cm for PLW) maintained for 2 consecutive visits."],
            ["Blanket Supplementary Feeding (BSFP)", "All children 6–59 months and PLW in high-GAM (> 15%) emergency zones regardless of individual anthropometry.", "Monthly fortified ration (CSB++ / LNS) to prevent sudden deterioration into MAM/SAM.", "Terminates when seasonal crisis / GAM threshold stabilizes below emergency trigger."],
        ],
        col_widths_mm=[34, 46, 50, 40],
        font_size=7.5,
    )
    hb.add_h2(f"6.{n6 + 2}  INFANT AND YOUNG CHILD FEEDING IN EMERGENCIES (IYCF-E)")
    emit_stream(hb, 6, n6 + 2, extract_htp_unit("nie_u10.docx", 850), seen_h2=seen6)
    hb.add_h2(f"6.{n6 + 3}  WORKING WITH COMMUNITIES AND NUTRITION IEC")
    emit_stream(hb, 6, n6 + 3, extract_htp_unit("nie_u12.docx", 750), seen_h2=seen6)
    hb.add_summary_box([
        "CMAM treats acute malnutrition across Stabilization Centres (complicated SAM with F-75/F-100), OTP (uncomplicated SAM with RUTF), TSFP (MAM), and BSFP.",
        "Protecting exclusive breastfeeding and prohibiting untargeted infant formula donations prevents fatal diarrhoeal outbreaks.",
        "Community mobilization and clear Nutrition IEC empower caregivers with early screening and ration-preparation skills.",
    ])
    practical_box(hb, [
        "Conduct a mock RUTF appetite test and compute daily F-75 (130 mL/kg/day) and RUTF sachet requirements for an 8 kg child with SAM.",
    ])
    hb.add_review_box([
        "Differentiate admission criteria and therapeutic feeds used in a Stabilization Centre (SC) versus an Outpatient Therapeutic Programme (OTP).",
        "Why must untargeted donations of breast-milk substitutes (infant formula) be strictly prohibited during humanitarian emergencies?",
    ])

    # TOPIC 7: 40.3.07 Monitoring and Evaluation
    topic_opener(hb, 7, subs[7], "Topic 7: Monitoring and Evaluation")
    seen7: set[str] = set()
    hb.add_figure(ASSETS / "fig7_1_sphere_benchmarks.png", "Figure 7.1: SPHERE severity thresholds, general ration targets, and CMAM exit outcome benchmarks.")
    n7 = emit_stream(hb, 7, 0, parse_nie_slice(doc, 657, 744), seen_h2=seen7)
    hb.add_h2(f"7.{n7 + 1}  EVALUATION PARAMETERS AND THERAPEUTIC / SFP PERFORMANCE BENCHMARKS")
    emit_stream(hb, 7, n7 + 1, extract_htp_unit("nie_u13.docx", 900), seen_h2=seen7)
    hb.add_table_caption("Table 7.1: SPHERE Minimum Exit Outcome Benchmarks for Therapeutic and Supplementary Feeding")
    hb.add_table(
        ["Programme Exit Indicator", "SPHERE Acceptable Target", "Alarming / Action Trigger"],
        [
            ["Cure / Recovery Rate", "> 75% (OTP/SC and TSFP)", "< 50% (review clinical protocols, pipeline breaks, or late referral)."],
            ["Mortality Rate", "< 10% (OTP/SC) | < 3% (TSFP)", "> 15% (SC/OTP) or > 10% (TSFP) — immediate medical audit."],
            ["Defaulter Rate", "< 15%", "> 25% — strengthen community health volunteer defaulter tracing."],
            ["Programme Coverage", "> 50% rural | > 70% urban | > 90% camp", "Low coverage signals access barriers, distance, or stigma."],
        ],
        col_widths_mm=[48, 56, 66],
        font_size=8.0,
    )
    hb.add_summary_box([
        "Emergency nutrition M&E tracks routine input, output, and pipeline indicators while evaluations judge effectiveness, efficiency, relevance, and impact.",
        "SPHERE benchmarks verify programme safety: cure rate > 75%, mortality < 10% (< 3% TSFP), and defaulter rate < 15%.",
    ])
    practical_box(hb, [
        "Compute cure rate, defaulter rate, and mortality rate from a sample monthly OTP register and compare against SPHERE minimum standards.",
    ])
    hb.add_review_box([
        "State the three SPHERE exit outcome benchmarks for therapeutic feeding programmes and explain what elevated defaulter rates indicate.",
        "Outline four operational challenges encountered when conducting monitoring and evaluation in insecure conflict zones.",
    ])

    # TOPIC 8: 40.3.08 Emerging Issues and Trends
    topic_opener(hb, 8, subs[8], "Topic 8: Emerging Issues")
    seen8: set[str] = set()
    n8 = emit_stream(hb, 8, 0, parse_nie_slice(doc, 842, len(doc.paragraphs)), seen_h2=seen8)
    hb.add_h2(f"8.{n8 + 1}  CONTEMPORARY SHIFTS IN EMERGENCY NUTRITION PROGRAMMING")
    hb.add_bullets([
        "Cash and Voucher Assistance (CVA): Replacing or complementing bulky in-kind food rations via mobile money (M-Pesa) and e-vouchers where local food markets remain functional.",
        "Shock-Responsive Social Protection: Scaling Kenya's Hunger Safety Net Programme (HSNP) horizontally and vertically ahead of peak ASAL drought alerts.",
        "Family MUAC and Simplified Protocols: Training caregivers to screen children early and harmonizing combined SAM/MAM RUTF dosing when pipeline supplies tighten.",
        "Anticipatory Action and Climate Resilience: Linking NDMA satellite vegetation anomalies and IPC early warnings to pre-crisis preventative financing.",
    ], style="check")
    hb.add_summary_box([
        "Operational barriers include insecurity, dominance of food-only responses, stigma around HIV in crises, and shortage of surge nutrition specialists.",
        "Modern practice prioritizes shock-responsive cash transfers, Family MUAC early detection, and anticipatory climate action.",
    ])
    practical_box(hb, [
        "Evaluate whether in-kind food aid or mobile Cash and Voucher Assistance (CVA) is better suited for a drought-hit Kenyan county with intact markets versus a flooded cut-off district.",
    ])
    hb.add_review_box([
        "Discuss three major operational challenges affecting impartiality and impact in humanitarian nutrition responses.",
        "Explain how Cash and Voucher Assistance (CVA) and Kenya's Hunger Safety Net Programme improve emergency dignity and speed.",
    ])

    # End Matter
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & Authoritative References", "")
    hb.add_h2("Common Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["BMS", "Breast-Milk Substitutes"],
            ["BSFP / TSFP", "Blanket / Targeted Supplementary Feeding Programme"],
            ["CBTD", "Community-Based Targeting and Distribution"],
            ["CMAM / IMAM", "Community-Based / Integrated Management of Acute Malnutrition"],
            ["CSB+ / CSB++", "Corn-Soy Blend Plus / Super Cereal Plus"],
            ["CVA", "Cash and Voucher Assistance"],
            ["GAM / MAM / SAM", "Global / Moderate / Severe Acute Malnutrition"],
            ["GFD", "General Food Distribution"],
            ["HSNP", "Hunger Safety Net Programme (Kenya)"],
            ["IASC", "Inter-Agency Standing Committee"],
            ["IYCF-E", "Infant and Young Child Feeding in Emergencies"],
            ["NDMA", "National Drought Management Authority (Kenya)"],
            ["OTP / SC", "Outpatient Therapeutic Programme / Stabilization Centre"],
            ["RUTF / RUSF", "Ready-to-Use Therapeutic Food / Supplementary Food"],
            ["SMART", "Standardized Monitoring and Assessment of Relief and Transitions"],
        ],
        col_widths_mm=[42, 128],
        font_size=7.9,
    )
    hb.add_h2("Authoritative References & Curriculum Sources")
    for idx, r in enumerate([
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 40.3.0: Nutrition in Emergencies).",
        "The Sphere Project. Humanitarian Charter and Minimum Standards in Humanitarian Response.",
        "Ministry of Health, Kenya. National Guideline for Integrated Management of Acute Malnutrition (IMAM).",
        "Global Nutrition Cluster / Emergency Nutrition Network (ENN). Harmonised Training Package (HTP) Modules 1–14: Nutrition in Emergencies.",
        "IFE Core Group. Operational Guidance on Infant and Young Child Feeding in Emergencies.",
        "BrightPath Emergency Nutrition Lecture Series. Nutrition in Emergencies Complete Module.",
    ], 1):
        hb.add_numbered_raw(f"{idx}.", r)

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT_DEFAULT
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
