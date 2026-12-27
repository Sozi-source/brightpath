"""Build KNEC 40.3.0 Nutrition in Emergencies in the locked BrightPath master A4 theme."""

from __future__ import annotations

import re
import sys
from pathlib import Path
from docx import Document
from docx.oxml.ns import qn

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath")
SRC_DOCX = ROOT / "materials/UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Nutrition in Emergencies & Malnutrition/NUTRITION IN EMERGENCIES full notes.docx"
ASSETS = ROOT / "materials/POLISHED NOTES/_assets/nie"
OUT = ROOT / "materials/POLISHED NOTES/Nutrition in Emergencies.docx"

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


def clean(txt: str) -> str:
    txt = " ".join((txt or "").replace("\u00a0", " ").split())
    repls = [
        ("DEFINATION", "DEFINITION"),
        ("Defination", "Definition"),
        ("defination", "definition"),
        ("ASESSMENTS", "ASSESSMENTS"),
        ("asessments", "assessments"),
        ("civil strike", "civil strife"),
        ("HIV and AIDs", "HIV and AIDS"),
        ("This are groups", "These are groups"),
        ("incase", "in case"),
        ("Oedema is present", "bilateral pitting oedema is present"),
        ("oC", " degrees C"),
        ("5 oC", "5 C"),
        ("20oC", "20 C"),
        ("NB/", "Note:"),
        ("NB:", "Note:"),
    ]
    for a, b in repls:
        txt = txt.replace(a, b)
    txt = re.sub(r"^\d+\.\d+\s+", "", txt)
    txt = re.sub(r"\s+([,;:.?])", r"\1", txt)
    return polish_student_text(txt)


def split_long(text: str, max_words: int = 48) -> list[str]:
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
    t = re.sub(r"^[a-zA-Z]\)\s*", "", t).strip()
    if t.isupper() or (len(t) > 4 and sum(1 for c in t if c.isupper()) > sum(1 for c in t if c.islower())):
        t = t.title()
        for acr in ["Gfd", "Sfp", "Tsfp", "Bsfp", "Otp", "Sc", "Cmam", "Imam", "Muac", "Bmi", "Whz", "Sam", "Mam", "Gam", "Iycf", "Hiv", "Aids", "Un", "Wfp", "Unicef", "Who", "Fao", "Unhcr", "Ngo", "Ngos", "Cbtd", "Ndma", "Wash", "M&E", "Cva"]:
            t = re.sub(rf"\b{re.escape(acr)}\b", acr.upper(), t)
    return t.replace("=", " - ")


def is_list_para(p) -> bool:
    st = p.style.name if p.style else ""
    if "List" in st:
        return True
    pPr = p._p.pPr
    if pPr is not None and pPr.find(qn("w:numPr")) is not None:
        return True
    return False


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

            # Ignore corrupted MS Word heading style if the line is clearly a long sentence/definition
            is_short_upper = raw.isupper() and len(raw) < 85 and not raw.endswith(".")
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


def emit_stream(hb: BrightPathHandbook, stream: list[tuple[str, str]], seen_h2: set[str] | None = None) -> None:
    if seen_h2 is None:
        seen_h2 = set()
    bul_buf: list[str] = []

    def flush_bullets():
        nonlocal bul_buf
        if bul_buf:
            cleaned = []
            for x in bul_buf:
                cx = clean(x)
                if not cx:
                    continue
                if len(cx.split()) > 60:
                    cleaned.extend(split_long(cx, 48))
                else:
                    cleaned.append(cx)
            if cleaned:
                hb.add_bullets(cleaned, strip_citations=True, style="dot")
            bul_buf = []

    for kind, val in stream:
        if kind == "BULLET":
            bul_buf.append(val)
            continue
        flush_bullets()
        if kind == "H2":
            k = val.strip().upper()
            if k in seen_h2:
                hb.add_h3(val)
            else:
                seen_h2.add(k)
                hb.add_h2(val)
        elif kind == "H3":
            ct = clean(val).rstrip(":")
            if HEADING_KW_RE.match(ct):
                hb.add_h4(ct)
            else:
                hb.add_h3(ct)
        elif kind == "PARA":
            txt = clean(val)
            if not txt:
                continue
            if 1 <= len(txt.split()) <= 9 and not txt.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(txt):
                hb.add_h4(txt.rstrip(":"))
                continue
            # Check for concise definition lead "Term - explanation"
            m = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)]{2,36})\s*[–\-:]\s+(.{15,})$", txt)
            if m and len(m.group(1).split()) <= 5 and "=" not in m.group(1):
                lead = m.group(1).strip() + ":"
                rest = m.group(2).strip()
                chunks = split_long(rest, 46)
                hb.add_para(chunks[0], bold_lead=lead)
                for extra in chunks[1:]:
                    hb.add_para(extra)
            else:
                for ch in split_long(txt, 48):
                    hb.add_para(ch)
        elif kind == "TABLE":
            render_nie_table(hb, int(val))
    flush_bullets()


def render_nie_table(hb: BrightPathHandbook, ti: int) -> None:
    if ti == 0:
        hb.add_table_caption("Rapid Emergency Assessment vs. In-Depth Nutrition Survey")
        hb.add_table(
            ["Assessment Type", "Timing", "Focus & Objective", "Core Methodology"],
            [
                ["Rapid Assessment", "Immediately (first 72 h - 2 weeks).", "Determine crisis magnitude, immediate survival gaps, and local coping strategies.", "Visual site walks, key informant interviews, and convenience MUAC screening."],
                ["In-Depth Nutrition Survey (SMART)", "Stabilized phase or escalating indicators.", "Measure representative GAM, SAM, stunting, mortality, and morbidity prevalence.", "Two-stage random cluster sampling and comparative trend analysis."],
            ],
            col_widths_mm=[34, 34, 52, 50],
            font_size=8.3,
        )
    elif ti == 1:
        hb.add_table_caption("Adult Acute Malnutrition Classification in Emergencies")
        hb.add_table(
            ["Indicator", "Well-Nourished", "Mild", "Moderate", "Severe (SAM)"],
            [
                ["Bilateral Pitting Oedema", "Absent", "Absent", "Absent", "Present (+ to +++)"],
                ["BMI (kg/m²)", ">= 18.5", "17.0 - 18.4", "16.0 - 16.9", "< 16.0"],
                ["Adult MUAC", ">= 23.0 cm", "21.0 - 22.9 cm", "18.5 - 20.9 cm", "< 18.5 cm (urgent < 16.0 cm)"],
            ],
            col_widths_mm=[38, 28, 30, 34, 40],
            font_size=8.2,
        )
    elif ti == 2:
        hb.add_table_caption("Child Anthropometric Classification Thresholds in Emergencies (6-59 Months)")
        hb.add_table(
            ["Nutrition Indicator", "Well-Nourished", "Moderate Acute / Stunted", "Severe Malnutrition"],
            [
                ["Bilateral Pitting Oedema", "Absent.", "Absent.", "Present (+, ++, or +++)."],
                ["Weight-for-Height (Wasting)", "-2.0 SD to +2.0 SD", "-3.0 SD to < -2.0 SD (MAM).", "< -3.0 SD (SAM)."],
                ["Height-for-Age (Stunting)", "-2.0 SD to +2.0 SD", "-3.0 SD to < -2.0 SD.", "< -3.0 SD (severe stunting)."],
                ["MUAC (6-59 months)", ">= 12.5 cm", "11.5 - 12.4 cm (MAM).", "< 11.5 cm (SAM)."],
            ],
            col_widths_mm=[44, 36, 46, 44],
            font_size=8.3,
        )
    elif ti == 3:
        hb.add_table_caption("Food Security Assessment Domains and Indicator Examples")
        hb.add_table(
            ["Food Security Pillar", "Key Emergency Assessment Indicators"],
            [
                ["Food Availability", "Rainfall anomalies, seasonal crop yields, pasture condition, livestock holdings, and market food stocks."],
                ["Food Access", "Household income sources, staple food prices, wage-to-cereal terms of trade, and crisis coping strategies."],
                ["Food Utilization", "GAM/SAM prevalence, WASH access, intra-household food allocation, and young child feeding practices."],
            ],
            col_widths_mm=[44, 126],
            font_size=8.4,
        )


def main() -> None:
    doc = Document(str(SRC_DOCX))

    hb = BrightPathHandbook(
        unit_code="40.3.0",
        unit_title="Nutrition in Emergencies",
        module_label="Module III",
        subtitle="Complete Digital Lecture Notes",
        hours_text="66 Nominal Hours (35 Theory / 31 Practical)",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Nutrition in Emergencies prepares nutritionists and dietitians to assess crisis vulnerability, coordinate "
        "humanitarian stakeholders, implement life-saving CMAM and general food interventions, and monitor "
        "emergency nutrition programmes to SPHERE standards aligned to KNEC Diploma Unit 40.3.0."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Classify disaster types, emergency phases, and physiological, geographical, and political nutrition vulnerability.",
        "Explain the roles of Kenya Government agencies, UN clusters, Red Cross, and NGOs under humanitarian standards.",
        "Conduct rapid nutrition assessments, SMART surveys, food security analyses, and emergency surveillance.",
        "Design and operate General Food Distribution, CMAM (SC, OTP, TSFP, BSFP), IYCF-E, and livelihood recovery.",
        "Evaluate emergency nutrition interventions using SPHERE minimum standards and outcome benchmarks.",
    ])
    hb.add_h2("KNEC 40.3.0 Curriculum Structure")
    hb.add_table_caption("KNEC Syllabus Topic Allocation for Unit 40.3.0 (66 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [
            ["40.3.01", "Introduction to Nutrition in Emergencies", "6h (4T / 2P)"],
            ["40.3.02", "Overview of Malnutrition in Emergencies", "8h (4T / 4P)"],
            ["40.3.03", "Roles and Responsibilities of Stakeholders in Humanitarian Activities", "8h (4T / 4P)"],
            ["40.3.04", "Approaches to Nutrition Situation Analysis", "10h (4T / 6P)"],
            ["40.3.05", "Food and Nutrition Emergency Responses", "10h (6T / 4P)"],
            ["40.3.06", "Nutrition Intervention Programs", "12h (6T / 6P)"],
            ["40.3.07", "Monitoring and Evaluation of Food and Nutrition Responses", "10h (6T / 4P)"],
            ["40.3.08", "Emerging Issues and Trends", "2h (1T / 1P)"],
        ],
        col_widths_mm=[26, 108, 36],
        font_size=8.4,
    )

    # TOPIC 1: 40.3.01 Introduction to Nutrition in Emergencies (P5..69)
    hb.new_section("Topic 1: Intro to Emergencies")
    hb.add_topic_banner("TOPIC 1 · 40.3.01", "Topic 1: Introduction to Nutrition in Emergencies", "Concepts, Disaster Typologies and Phases")
    emit_stream(hb, parse_nie_slice(doc, 5, 70))
    hb.add_figure(ASSETS / "fig1_1_disaster_cycle.png",
                  "Figure 1.1: The four-phase disaster management and emergency nutrition response cycle.")
    hb.add_summary_box([
        "Emergencies disrupt normal food systems, health care, and livelihoods, rapidly raising acute malnutrition and mortality risks.",
        "Disasters are classified as natural (sudden or slow onset), human-made/technological, or complex political emergencies.",
        "Effective emergency management integrates preparedness, rapid response, humanitarian relief, and livelihood rehabilitation.",
    ])
    hb.add_review_box([
        "Distinguish between a hazard, a sudden-onset natural disaster, and a complex emergency using Kenyan examples.",
        "Outline the four phases of the disaster management cycle and the priority nutrition actions in each phase.",
    ])

    # TOPIC 2: 40.3.02 Overview of Malnutrition in Emergencies (P70..128 + Micronutrients in crises)
    hb.new_section("Topic 2: Malnutrition in Emergencies")
    hb.add_topic_banner("TOPIC 2 · 40.3.02", "Topic 2: Overview of Malnutrition in Emergencies", "Vulnerability Drivers and Targeting Principles")
    seen2: set[str] = set()
    emit_stream(hb, parse_nie_slice(doc, 70, 129), seen_h2=seen2)
    hb.add_h2("High-Risk Micronutrient Deficiencies in Emergency Rations")
    hb.add_table_caption("Priority Micronutrient Outbreaks Linked to Limited Emergency Rations")
    hb.add_table(
        ["Deficiency Condition", "Missing Nutrient", "Risk Setting & Prevention"],
        [
            ["Scurvy", "Vitamin C (ascorbic acid)", "Prolonged refugee dependency on dry cereals/pulses without fresh produce; prevent with fortified blends or fresh vegetables."],
            ["Pellagra (3 Ds)", "Niacin (Vitamin B3)", "Monotonous unfortified maize diets lacking legumes or animal protein; prevent with groundnuts or fortified flour."],
            ["Xerophthalmia", "Vitamin A", "Post-measles and displaced children; deliver routine 6-monthly high-dose vitamin A capsules and fortified oil."],
            ["Beriberi", "Thiamine (Vitamin B1)", "Populations reliant on polished white rice; distribute parboiled/fortified cereals or pulses."],
        ],
        col_widths_mm=[36, 40, 94],
        font_size=8.3,
    )
    hb.add_summary_box([
        "Infants, young children (< 5 years), pregnant and lactating women, older persons, and chronically ill individuals face heightened mortality risk.",
        "Beneficiary targeting prioritizes households in greatest need through administrative criteria, community-based targeting (CBTD), or self-targeting.",
    ])
    hb.add_review_box([
        "Contrast physiological, geographical, and political vulnerability during acute food crises.",
        "Compare community-based targeting and distribution (CBTD) with administrative targeting, citing two advantages of each.",
    ])

    # TOPIC 3: 40.3.03 Humanitarian Stakeholders & Standards (P744..841)
    hb.new_section("Topic 3: Humanitarian Stakeholders")
    hb.add_topic_banner("TOPIC 3 · 40.3.03", "Topic 3: Roles and Responsibilities of Stakeholders in Humanitarian Activities", "Coordination, Mandate and Accountability")
    emit_stream(hb, parse_nie_slice(doc, 744, 842))
    hb.add_summary_box([
        "Humanitarian nutrition coordination unites national authorities (MoH, NDMA) with UN agencies (UNICEF, WFP, WHO, UNHCR, FAO, OCHA), Red Cross, donors, and NGOs.",
        "Core humanitarian principles (humanity, impartiality, neutrality, independence) and SPHERE accountability standards protect crisis-affected populations.",
    ])
    hb.add_review_box([
        "State the specific emergency nutrition mandates of UNICEF, WFP, WHO, and Kenya's National Drought Management Authority (NDMA).",
        "Explain the three core principles of the SPHERE Humanitarian Charter.",
    ])

    # TOPIC 4: 40.3.04 Approaches to Nutrition Situation Analysis (P129..416)
    hb.new_section("Topic 4: Situation Analysis")
    hb.add_topic_banner("TOPIC 4 · 40.3.04", "Topic 4: Approaches to Nutrition Situation Analysis", "Rapid Assessment, SMART Surveys, Food Security and Surveillance")
    emit_stream(hb, parse_nie_slice(doc, 129, 417))
    hb.add_summary_box([
        "Situation analysis combines rapid initial screening, representative SMART cluster surveys, food security indicators, and emergency health assessments.",
        "Continuous Nutrition Information Systems (NIS) and sentinel surveillance track early warning shifts before famine thresholds are breached.",
    ])
    hb.add_review_box([
        "List six essential datasets collected during an initial rapid emergency nutrition assessment.",
        "Explain why Global Acute Malnutrition (GAM) prevalence must be interpreted alongside mortality and food security data.",
    ])

    # TOPIC 5: 40.3.05 Food and Nutrition Emergency Responses (P417..479 + P592..656)
    hb.new_section("Topic 5: Emergency Responses")
    hb.add_topic_banner("TOPIC 5 · 40.3.05", "Topic 5: Food and Nutrition Emergency Responses", "General Food Distribution, Ration Planning and Livelihood Support")
    seen5: set[str] = set()
    emit_stream(hb, parse_nie_slice(doc, 417, 480), seen_h2=seen5)
    hb.add_h2("Livelihoods, Market and Production Support Interventions")
    seen5.add("LIVELIHOODS SUPPORT")
    emit_stream(hb, parse_nie_slice(doc, 592, 657), seen_h2=seen5)
    hb.add_summary_box([
        "General Food Distribution rations start from the SPHERE baseline of 2,100 kcal/person/day, adjusted upward for cold exposure, high activity, or zero household food access.",
        "Cash transfers, food-for-work, market stabilization, and agricultural/livestock inputs protect productive assets alongside food aid.",
    ])
    hb.add_review_box([
        "Calculate the adjusted daily energy target for an emergency population exposed to 10 C ambient temperatures without alternative food access.",
        "Give three examples each of income support, market support, and agricultural production support during drought recovery.",
    ])

    # TOPIC 6: 40.3.06 Nutrition Intervention Programs (P480..591 + IYCF-E)
    hb.new_section("Topic 6: Intervention Programs")
    hb.add_topic_banner("TOPIC 6 · 40.3.06", "Topic 6: Nutrition Intervention Programs", "CMAM Components: SC, OTP, TSFP and IYCF in Emergencies")
    hb.add_figure(ASSETS / "fig5_1_cmam_triage.png",
                  "Figure 6.1: Integrated Management of Acute Malnutrition (CMAM/IMAM) triage and referral pathways.")
    emit_stream(hb, parse_nie_slice(doc, 480, 592))
    hb.add_h2("Infant and Young Child Feeding in Emergencies (IYCF-E)")
    hb.add_bullets([
        "Protect and support exclusive breastfeeding (0-6 months) through dedicated mother-baby safe corners and skilled lactation counselling.",
        "Control unsolicited donations of breast-milk substitutes (BMS) and powdered infant formula under the International Code to prevent fatal diarrhoea outbreaks.",
        "Support continued breastfeeding up to 24 months and provide safe, nutrient-dense complementary foods for children 6-23 months.",
    ])
    hb.add_summary_box([
        "CMAM treats severe and moderate acute malnutrition across Stabilization Centres (complicated SAM), OTP (uncomplicated SAM with RUTF), and TSFP (MAM).",
        "Protecting exclusive breastfeeding and controlling untargeted infant formula donations saves infant lives in crowded displacement camps.",
    ])
    hb.add_review_box([
        "Differentiate admission criteria and therapeutic feeds used in a Stabilization Centre (SC) versus an Outpatient Therapeutic Programme (OTP).",
        "Why must untargeted distribution of infant formula be strictly prohibited during humanitarian emergencies?",
    ])

    # TOPIC 7: 40.3.07 Monitoring and Evaluation (P657..743 + SPHERE)
    hb.new_section("Topic 7: Monitoring and Evaluation")
    hb.add_topic_banner("TOPIC 7 · 40.3.07", "Topic 7: Monitoring and Evaluation of Food and Nutrition Responses", "Programme Indicators and SPHERE Minimum Standards")
    hb.add_figure(ASSETS / "fig7_1_sphere_benchmarks.png",
                  "Figure 7.1: SPHERE severity thresholds, general ration targets, and CMAM exit outcome benchmarks.")
    emit_stream(hb, parse_nie_slice(doc, 657, 744))
    hb.add_summary_box([
        "Emergency nutrition M&E tracks routine input, output, and pipeline indicators while evaluations judge impact, relevance, efficiency, and coverage.",
        "SPHERE benchmarks verify programme safety: OTP/SC cure rate > 75%, mortality < 10%, and defaulter rate < 15%.",
    ])
    hb.add_review_box([
        "State the three SPHERE exit outcome benchmarks for therapeutic feeding programmes and explain what elevated defaulter rates indicate.",
        "Outline four operational challenges encountered when conducting monitoring and evaluation in insecure conflict zones.",
    ])

    # TOPIC 8: 40.3.08 Emerging Issues and Trends (P842..878 + Modern Kenya/Global trends)
    hb.new_section("Topic 8: Emerging Issues")
    hb.add_topic_banner("TOPIC 8 · 40.3.08", "Topic 8: Emerging Issues and Trends", "Operational Challenges and Modern Humanitarian Innovations")
    emit_stream(hb, parse_nie_slice(doc, 842, len(doc.paragraphs)))
    hb.add_h2("Contemporary Shifts in Emergency Nutrition Programming")
    hb.add_bullets([
        "Cash and Voucher Assistance (CVA): Replacing or complementing bulky in-kind food rations where local markets remain functional.",
        "Shock-Responsive Social Protection: Scaling Kenya's Hunger Safety Net Programme (HSNP) horizontally and vertically ahead of peak drought alerts.",
        "Family MUAC and Simplified Protocols: Training caregivers to screen children early and harmonizing RUTF dosing when pipeline supplies tighten.",
        "Anticipatory Action and Climate Resilience: Linking NDMA satellite vegetation and IPC early warnings to pre-crisis triggers.",
    ])
    hb.add_summary_box([
        "Operational barriers include insecurity, dominance of food-only responses, stigma around HIV in crises, and shortage of surge nutrition specialists.",
        "Modern practice prioritizes shock-responsive cash transfers, Family MUAC early detection, and anticipatory climate action.",
    ])
    hb.add_review_box([
        "Discuss three major operational challenges affecting impartiality and impact in humanitarian nutrition responses.",
        "Explain how Cash and Voucher Assistance (CVA) and Kenya's Hunger Safety Net Programme improve emergency dignity and speed.",
    ])

    hb.save(OUT)


if __name__ == "__main__":
    main()
