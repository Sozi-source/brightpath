"""Build KNEC 19.1.0 Legal Aspects of Nutrition and Dietetics — Full Substantive Edition (Excesses Trimmed, Zero Important Content Lost)."""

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
SRC_DOCX = ROOT / "materials/UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Legal Aspects/LEGAL ASPECTS IN NUTRITION &  DIETETICS.docx"
SYL_PATH = ROOT / "materials/CURRICULUM/diploma-syllabus.json"
ASSETS = ROOT / "materials/POLISHED NOTES/_assets/legal"
OUT = ROOT / "materials/POLISHED NOTES/Legal Aspects of Nutrition and Dietetics.docx"
ICON_OBJ = ROOT / "materials/POLISHED NOTES/_assets/icons/icon_objectives.png"
ICON_PRAC = ROOT / "materials/POLISHED NOTES/_assets/icons/icon_practical.png"

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|precautions|"
    r"monitoring|prevention|treatment|diagnosis|classification|mechanism|"
    r"procedure|criteria|assessment|evaluation|general guidelines|key points|"
    r"defences|defenses|remedies|essentials|elements|duties|rights|powers|obligations|"
    r"infringement|termination|discharge|exceptions)\b",
    re.I,
)

SKIP_RE = re.compile(
    r"^(\d*S\s*T\s*U\s*D\s*Y\s*T\s*E\s*X\s*T|"
    r"SPECIFIC OBJECTIVES|LEARNING OBJECTIVES|BY THE END OF THIS TOPIC|"
    r"TOPIC\s+(ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN)\b|"
    r"REVISION QUESTIONS|SELF ASSESSMENT QUESTIONS|CHAPTER SUMMARY|"
    r"MADAM KEMUNTO|12\.\d+\.\d+\s*$|13\.\d+\s*$|INTRODUCTION\s*$|"
    r"THESE ARE EXPLAINED BELOW|BELOW ARE THE|NOTICE THE FOLLOWING POINTS)",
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
    txt = re.sub(r"\b\d*S?\s*T\s+U\s+D\s+Y\s+T\s+E\s+X\s+T\b", "", txt, flags=re.I)
    txt = re.sub(r"\bD\s+Y\s+T\s+E\s+X\s+T\b", "", txt, flags=re.I)
    txt = " ".join(txt.split())
    # QA-safe & OCR fixes preserving exact legal names/principles
    txt = re.sub(r"\bCap\.\s*(\d+)", r"Cap \1", txt, flags=re.I)
    repls = [
        ("invention.de", "invention."),
        ("Robinson sources and grounds whereof are stated herein..Kilvert, (1988).", "Robinson v. Kilvert (1889)"),
        ("Soltan v. De Held", "Soltau v. De Held"),
        ("(18940", "(1894)"),
        ("(18510", "(1851)"),
        ("(1957", "(1957)"),
        ("Great Bruam", "Great Britain"),
        ("McGrefor", "McGregor"),
        ("Morriss v. Marsden", "Morris v. Marsden"),
        ("Voughan v. Taff Vale", "Vaughan v. Taff Vale"),
        ("Chrisstle V. Aveyl", "Christie v. Davey"),
        ("Conturier V. Hastie", "Couturier v. Hastie"),
        ("Scott V. Littledole", "Scott v. Littledale"),
        ("Krall V. Henry", "Krell v. Henry"),
        ("De Minimus Non CuratLex", "De Minimis Non Curat Lex"),
        ("De Minimis Non CuratLex", "De Minimis Non Curat Lex"),
        ("actiopersonalismoritur cum persona", "actio personalis moritur cum persona"),
        ("UberrimaeFidei", "Uberrimae Fidei"),
        ("Workmen’s Compensation Act", "Work Injury Benefits Act (WIBA 2007)"),
        ("Workmen's Compensation Act", "Work Injury Benefits Act (WIBA 2007)"),
        ("Factories Act", "Occupational Safety and Health Act (OSHA 2007)"),
        ("tortuous liability", "tortious liability"),
        ("Law of torts", "Law of Torts"),
        ("NB:", "Note:"),
        ("NB/", "Note:"),
    ]
    for a, b in repls:
        txt = txt.replace(a, b)
    txt = re.sub(r"\s+([,;:.?])", r"\1", txt)
    return polish_student_text(txt)


def split_long(text: str, max_words: int = 50) -> list[str]:
    words = text.split()
    if len(words) <= max_words:
        return [text]
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", text) if s.strip()]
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
    t = re.sub(r"^\d+(?:\.\d+)*\s*", "", t)
    t = re.sub(r"^(?:[a-zA-Z]|\([a-zA-Z]+\)|[ivx]+)\)\s*", "", t, flags=re.I)
    t = re.sub(r"^[ivx]+\.\s+", "", t, flags=re.I).strip()
    if t.isupper() or (len(t) > 4 and sum(1 for c in t if c.isupper()) > sum(1 for c in t if c.islower())):
        t = t.title()
        for acr in ["Ict", "Ip", "Trips", "Wipo", "Kipi", "Kecobo", "Kndi", "Kebs", "Nema", "Osha", "Wiba", "Elrc", "Elc", "Ppb", "Brs", "Kra", "Shif", "Adr", "Llp", "Doshs", "Wto", "Aca"]:
            t = re.sub(rf"\b{acr}\b", acr.upper(), t)
    return t.replace("=", " - ")


def is_list_para(p_obj) -> bool:
    st = p_obj.style.name if p_obj.style else ""
    if "List" in st:
        return True
    pPr = p_obj._p.pPr
    if pPr is not None and pPr.find(qn("w:numPr")) is not None:
        return True
    return False


def p(hb: BrightPathHandbook, text: str, bold_lead: str | None = None) -> None:
    text = clean(text)
    if not text:
        return
    if 1 <= len(text.split()) <= 9 and not text.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(text):
        hb.add_h4(text.rstrip(":"))
        return
    chunks = split_long(text, 50)
    if bold_lead and chunks:
        hb.add_para(chunks[0], bold_lead=bold_lead)
        for extra in chunks[1:]:
            hb.add_para(extra)
    else:
        for ch in chunks:
            hb.add_para(ch)


def bul(hb: BrightPathHandbook, items: list[str], style: str = "dot") -> None:
    cleaned = []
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


def prac(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {clean(x.rstrip('.'))}." for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC if ICON_PRAC.exists() else None,
    )


def opener(hb: BrightPathHandbook, seq: int, sub: dict, h_lbl: str) -> None:
    title = sub["title"]
    comp = sub.get("competence") or f"The trainee should have the ability to apply legal principles of {title.lower()}."
    objs = [o.strip().rstrip(".") for o in sub.get("theory_objectives", [])]
    hb.new_section(h_lbl)
    hb.add_topic_banner(f"TOPIC {seq} · {sub['code']}", f"Topic {seq}: {title}", "")
    lines = [f"Competence: {comp.rstrip('.')}."]
    if objs:
        lines.append("By the end of this topic, the trainee should be able to:")
        lines.extend(f"• {o[0].upper() + o[1:]}." for o in objs)
    hb.add_callout(
        "COMPETENCE & SPECIFIC LEARNING OBJECTIVES",
        lines,
        accent_hex="092B68",
        fill_hex="F4F7FC",
        icon_path=ICON_OBJ if ICON_OBJ.exists() else None,
    )


def extract_source_stream(
    doc: Document,
    p_start: int,
    p_end: int,
    stop_on_review: bool = True,
    drop_ranges: list[tuple[int, int]] | None = None,
) -> list[tuple[str, str]]:
    """Extract full substantive content from source DOCX while stripping duplicated preview lists and noise."""
    drop_ranges = drop_ranges or []
    raw_items: list[tuple[int, object, str]] = []

    for pi in range(p_start, min(p_end, len(doc.paragraphs))):
        if any(a <= pi < b for a, b in drop_ranges):
            continue
        p_obj = doc.paragraphs[pi]
        raw = " ".join(p_obj.text.split())
        if not raw:
            continue
        cx = clean(raw)
        if not cx:
            continue
        up = cx.upper()
        if SKIP_RE.match(up):
            if stop_on_review and ("REVISION QUESTION" in up or "SELF ASSESSMENT" in up):
                break
            continue
        raw_items.append((pi, p_obj, cx))

    # Strip pure bare-title preview lists (when >=3 consecutive short <=6-word non-period lines precede fuller subsections)
    out: list[tuple[str, str]] = []
    i = 0
    while i < len(raw_items):
        pi, p_obj, cx = raw_items[i]
        st = p_obj.style.name if p_obj.style else ""
        is_lst = is_list_para(p_obj)
        # Check run of >=4 very short non-sentence preview stubs (e.g. enumerating maxims before explaining them)
        if not st.startswith("Heading") and len(cx.split()) <= 10 and not cx.endswith(".") and ("(" not in cx or cx.startswith("(")):
            j = i
            while j < len(raw_items) and len(raw_items[j][2].split()) <= 12 and not raw_items[j][2].endswith(".") and not (raw_items[j][1].style.name or "").startswith("Heading"):
                j += 1
            if j - i >= 5 and j < len(raw_items):
                # Convert redundant enumerations like P361-371 into skip only if later paragraphs repeat those exact words; otherwise emit as concise bullet list
                block_texts = [raw_items[k][2] for k in range(i, j)]
                later_text = " ".join(raw_items[k][2].upper() for k in range(j, min(len(raw_items), j + 45)))
                repeats = sum(1 for bt in block_texts if heading_title(bt).upper()[:18] in later_text)
                if repeats >= 3:
                    i = j
                    continue

        is_case = bool(re.search(r"\bv\.?\s+[A-Z]", cx) and len(cx.split()) <= 12 and ("(" in cx or "Ltd" in cx or "Co." in cx))
        is_upper_h = cx.isupper() and 2 <= len(cx.split()) <= 11 and len(cx) < 90 and not cx.endswith(".") and not is_case
        is_short_title = (
            not is_lst
            and not is_case
            and len(cx.split()) <= 9
            and len(cx) < 80
            and not cx.endswith((".", "?", ";", ","))
            and "=" not in cx
            and (" - " not in cx)
            and (st.startswith("Heading") or HEADING_KW_RE.match(cx) or cx.istitle() or re.match(r"^(?:[a-z]\)|[ivx]+\.|[0-9]+\.)\s+[A-Z]", cx, re.I))
        )

        if st == "Heading 2" or is_upper_h:
            ht = heading_title(cx)
            if ht:
                out.append(("H2", ht))
        elif is_short_title:
            ht = heading_title(cx)
            if ht:
                out.append(("H3", ht))
        elif is_case:
            out.append(("CASE", cx))
        elif is_lst or re.match(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", cx, re.I):
            btxt = re.sub(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", "", cx, flags=re.I)
            if len(btxt.split()) >= 2 and btxt.isupper() and len(btxt) < 80:
                out.append(("H3", heading_title(btxt)))
            else:
                out.append(("BULLET", btxt))
        else:
            out.append(("PARA", cx))
        i += 1
    return out


def emit_stream(hb: BrightPathHandbook, stream: list[tuple[str, str]], seen_h2: set[str] | None = None) -> None:
    if seen_h2 is None:
        seen_h2 = set()
    bul_buf: list[str] = []

    def flush():
        nonlocal bul_buf
        if bul_buf:
            bul(hb, bul_buf)
            bul_buf = []

    idx = 0
    while idx < len(stream):
        kind, val = stream[idx]
        if kind == "BULLET":
            bul_buf.append(val)
            idx += 1
            continue
        flush()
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
        elif kind == "CASE":
            # Attach case citation smoothly onto next explanatory paragraph if present
            if idx + 1 < len(stream) and stream[idx + 1][0] == "PARA":
                p(hb, stream[idx + 1][1], bold_lead=f"Case Precedent ({val}):")
                idx += 2
                continue
            else:
                p(hb, f"Key Legal Authority: {val}.")
        elif kind == "PARA":
            # Look for bold lead "Term - explanation"
            m = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,38})\s*[–\-:]\s+(.{15,})$", val)
            if m and len(m.group(1).split()) <= 5 and "=" not in m.group(1):
                p(hb, m.group(2).strip(), bold_lead=m.group(1).strip() + ":")
            else:
                p(hb, val)
        idx += 1
    flush()


def main() -> None:
    src = Document(str(SRC_DOCX))
    syl = json.loads(SYL_PATH.read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "19.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    hb = BrightPathHandbook(
        unit_code="19.1.0",
        unit_title="Legal Aspects of Nutrition and Dietetics",
        module_label="Module I",
        subtitle="Complete Digital Lecture Notes",
        hours_text="44 Nominal Hours (30 Theory / 14 Practical)",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    p(
        hb,
        "Legal Aspects of Nutrition and Dietetics provides diploma trainees with comprehensive mastery of Kenyan constitutional, "
        "judicial, tortious, contractual, employment, commercial, food-safety, public health, insurance, intellectual property, "
        "and regulatory licensing law governing nutrition and dietetics practice under KNEC Diploma Unit 19.1.0.",
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Explain sources of Kenyan law and the post-2010 jurisdiction and roles of Kenyan courts and tribunals.",
        "Apply principles of tort, contract, employment law, business enterprise, insurance, and intellectual property to nutrition ventures.",
        "Enforce compliance with Cap 242, Cap 254, Cap 505, Food Hygiene Regulations, KNDI Act 2007, OSHA 2007, and EMCA.",
        "Navigate county government permitting, KNDI licensing applications, and administrative justice safeguards cleanly.",
    ])
    hb.add_h2("KNEC 19.1.0 Curriculum Structure")
    hb.add_table_caption("KNEC Syllabus Topic Allocation for Unit 19.1.0 (44 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [[s["code"], s["title"], f"{s['theory_hours']}T / {s['practical_hours']}P ({s['theory_hours'] + s['practical_hours']}h)"] for s in unit["sub_modules"]],
        col_widths_mm=[26, 108, 36],
        font_size=8.4,
    )

    # TOPIC 1: 19.1.01 SOURCES OF KENYA LAW (Full substantive T1; bloated Equity essay P373..434 replaced by complete 12-maxim table)
    opener(hb, 1, subs[1], "Topic 1: Sources of Kenya Law")
    hb.add_figure(ASSETS / "fig1_1_sources_kenya_law.png",
                  "Figure 1.1: Hierarchy flowchart of the sources of Kenyan law under Constitution 2010 and Judicature Act (Cap 8).")
    seen1: set[str] = set()
    s1_a = extract_source_stream(src, 139, 360, drop_ranges=[(237, 245), (272, 276)])
    emit_stream(hb, s1_a, seen_h2=seen1)
    hb.add_h2("The Twelve Maxims of Equity")
    seen1.add("THE TWELVE MAXIMS OF EQUITY")
    p(hb, "Equity developed in the English Court of Chancery to soften the rigidity of strict common law by granting discretionary remedies (injunctions, specific performance, rescission, and rectification) guided by twelve foundational equitable maxims:")
    hb.add_table_caption("Twelve Maxims of Equity and Their Legal Meanings")
    hb.add_table(
        ["Maxim of Equity", "Core Rule & Key Authority"],
        [
            ["1. He who seeks equity must do equity", "A claimant seeking equitable relief must act fairly toward the opposing party now and in the future."],
            ["2. He who comes to equity must come with clean hands", "Past misconduct directly connected to the transaction bars equitable relief (Jones v Lenthal; Loughran)."],
            ["3. Equality is equity", "Where rival claimants hold uncertain shares (e.g., joint property or trusts), equity divides equally."],
            ["4. Equity looks to the intent rather than form", "Substance overrides rigid technical wording—allowing contract rectification and relief from unfair penalties."],
            ["5. Equity regards as done that which ought to be done", "Treats binding agreements for value as executed in equity (Walsh v Lonsdale; cf. Souza Figueiredo on registered leases)."],
            ["6. Equity imputes an intent to fulfil an obligation", "Where someone obliged to perform an act does a similar act, equity presumes it fulfilled the obligation."],
            ["7. Equity acts in personam", "Equitable orders bind the defendant's conscience personally (punishable by contempt), even over foreign property."],
            ["8. Equity will not assist a volunteer", "A person who gave no valuable consideration cannot compel specific performance (favouring purchasers for value without notice)."],
            ["9. Equity will not suffer a wrong to be without a remedy", "Ubi jus ibi remedium—where common law gives no adequate remedy for a legal right, equity intervenes."],
            ["10. Equity does not act in vain", "Courts refuse futile injunctions or orders that cannot practically be enforced."],
            ["11. Delay defeats equity (Laches)", "Equity assists the vigilant, not those who sleep unreasonably on their rights (subject to Statutory Limitation Acts)."],
            ["12. Equity follows the law", "Equitable rules supplement rather than overturn clear Acts of Parliament or valid common-law titles."],
        ],
        col_widths_mm=[62, 108],
        font_size=7.9,
    )
    s1_b = extract_source_stream(src, 434, 526)
    emit_stream(hb, s1_b, seen_h2=seen1)
    hb.add_h2("Constitution of Kenya 2010 Highlights for Nutritionists")
    seen1.add("CONSTITUTION OF KENYA 2010 HIGHLIGHTS FOR NUTRITIONISTS")
    bul(hb, [
        "Supremacy (Art. 2(1) & 2(4)): All nutrition statutes, county bylaws, and hospital policies derive authority from the Constitution 2010; conflicting rules are void.",
        "Right to Food, Clean Water & Health (Art. 43): Guarantees freedom from hunger and access to adequate, safe food and health care.",
        "Consumer Protection (Art. 46): Entitles consumers to accurate nutrient/ingredient disclosure and safe food goods.",
    ], style="check")
    hb.add_h2("International Treaties and Conventions (Art. 2(5)-(6))")
    p(hb, "Under Articles 2(5) and 2(6) of the Constitution of Kenya 2010, the general rules of international law and any treaty or convention ratified by Kenya form part of Kenyan law automatically:")
    bul(hb, [
        "WHO International Code of Marketing of Breast-Milk Substitutes (1981): Enacted locally via Kenya's Breast Milk Substitutes (Regulation and Control) Act 2012 protecting infant nutrition.",
        "Codex Alimentarius Standards: Global FAO/WHO food safety, fortification, and contaminant benchmarks guiding KEBS standards.",
        "WTO TRIPS Agreement & Paris Convention: Binding international frameworks protecting Kenyan food trademarks, patents, and geographical indications.",
    ], style="diamond")
    hb.add_summary_box([
        "Law enforces social order, protects fundamental rights, and distinguishes criminal public offences from civil private wrongs.",
        "Under the Constitution 2010 and Judicature Act (Cap 8), sources span the Constitution, Acts of Parliament, delegated legislation, ratified treaties, common law/equity, binding precedents, African customary law, and Islamic law.",
    ])
    prac(hb, [
        "Draw an annotated flow chart mapping all sources of Kenyan law in descending order of superiority.",
        "Research and submit a brief report identifying two Acts of Parliament and two ratified international treaties relevant to clinical nutrition and infant feeding.",
    ])
    hb.add_review_box([
        "Explain the differences between criminal wrongs and civil wrongs across party names, burden of proof, and remedies.",
        "Discuss parliamentary and judicial controls over delegated legislation (substantive vs. procedural ultra vires).",
        "Explain six maxims of equity and state the statutory conditions governing African customary law under Cap 8.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 2: 19.1.02 JUDICIARY (Expanded, detailed Chapter 10 Constitution 2010 coverage)
    # ------------------------------------------------------------------
    opener(hb, 2, subs[2], "Topic 2: Judiciary")
    hb.add_figure(ASSETS / "fig2_1_kenya_courts_2010.png",
                  "Figure 2.1: Structure and appellate pathway of Superior Courts, Subordinate Courts, and Specialized Tribunals in Kenya.")
    hb.add_h2("2.1 Meaning, Independence and Organisation of the Judiciary")
    p(hb, "The Judiciary is the constitutional arm of the Republic of Kenya entrusted with interpreting laws, resolving civil and criminal disputes, checking executive and legislative excess, and enforcing constitutional rights under Chapter 10 (Articles 159–173) of the Constitution of Kenya 2010.")
    p(hb, "Article 159(2) commands courts and tribunals to uphold five guiding principles: (a) justice must be done to all irrespective of status; (b) justice shall not be delayed; (c) alternative forms of dispute resolution (ADR)—including reconciliation, mediation, arbitration, and traditional dispute mechanisms—shall be promoted; (d) justice shall be administered without undue regard to procedural technicalities; and (e) the purpose and principles of the Constitution must always be protected.", bold_lead="Guiding Principles (Art. 159):")
    p(hb, "Judges and magistrates enjoy decisional independence, security of tenure, and financial autonomy through the Judiciary Fund overseen by the Judicial Service Commission (JSC), chaired by the Chief Justice.", bold_lead="Judicial Independence:")

    hb.add_h2("2.2 Classification of Judicial Jurisdiction")
    bul(hb, [
        "Original Jurisdiction: Authority of a court to hear and decide a dispute at first instance (e.g., Magistrates' Courts trying Cap 254 food adulteration offences or the High Court hearing Bill of Rights petitions).",
        "Appellate Jurisdiction: Power of a higher court to review and affirm, vary, or overturn the judgment of a lower court or administrative tribunal.",
        "Supervisory & Judicial Review Jurisdiction: High Court power under Article 165(6) to oversee subordinate courts and administrative licensing bodies (KNDI, KEBS, County Health Boards) to prevent illegality, irrationality, or procedural unfairness.",
        "Pecuniary & Territorial Jurisdiction: Statutory limits on maximum claim value (up to KES 20 million for Chief Magistrates under the Magistrates' Courts Act 2015) and geographic county assignment.",
    ], style="diamond")

    hb.add_h2("2.3 Detailed Roles of Kenyan Courts (KNEC 19.1.02T2)")
    hb.add_h3("A. Magistrates' Courts (Subordinate Courts - Art. 169)")
    p(hb, "Established under Article 169(1)(a) and the Magistrates' Courts Act (2015), Magistrates' Courts handle the vast majority of daily Kenyan civil and criminal litigation across five ranks: Chief Magistrate, Senior Principal Magistrate, Principal Magistrate, Senior Resident Magistrate, and Resident Magistrate.")
    bul(hb, [
        "Criminal Jurisdiction: Try statutory nutrition and public-health offences under the Public Health Act (Cap 242), Food, Drugs and Chemical Substances Act (Cap 254), Trade Descriptions Act (Cap 505), and Employment Act.",
        "Civil Jurisdiction: Determine contract, catering debt, and minor tort claims within pecuniary limits (Chief Magistrate up to KES 20M; Resident Magistrate up to KES 5M).",
    ], style="dot")
    hb.add_h3("B. Kadhis' Courts (Art. 170)")
    p(hb, "Presided over by the Chief Kadhi and Kadhis appointed by the JSC, Kadhis' Courts possess subordinate civil jurisdiction strictly limited to determining questions of Muslim law relating to personal status, marriage, divorce, and inheritance where ALL parties profess the Muslim religion and submit to the court's jurisdiction.")
    hb.add_h3("C. High Court of Kenya (Art. 165) & Equal-Status Superior Courts (Art. 162)")
    bul(hb, [
        "High Court Roles: Holds unlimited original jurisdiction in criminal and civil matters, determines violations of the Bill of Rights (such as right to food or fair licensing), interprets constitutional disputes, hears appeals from Magistrates' and Kadhis' Courts, and issues judicial review orders (Certiorari, Prohibition, Mandamus) over KNDI, KEBS, and NEMA.",
        "Employment and Labour Relations Court (ELRC - Art. 162(2)(a)): Equal in status to the High Court; exercises exclusive jurisdiction over employment contracts, unfair termination, severance disputes, trade unions, and OSHA 2007 workplace claims.",
        "Environment and Land Court (ELC - Art. 162(2)(b)): Equal in status to the High Court; resolves environmental pollution under EMCA, commercial lease land titles, and slaughterhouse/food-plant effluent disputes.",
    ], style="check")
    hb.add_h3("D. Court of Appeal (Art. 164)")
    p(hb, "Headed by a President elected from among its Judges, the Court of Appeal exercises strictly appellate jurisdiction—hearing appeals from the High Court, ELRC, ELC, and tribunals specified by Parliament. Normally constituted by three Judges of Appeal (five in constitutional benchmarks), it may confirm or reverse judgments, order retrials, or frame issues for trial.")
    hb.add_h3("E. Supreme Court of Kenya (Art. 163)")
    p(hb, "Sitting as Kenya's apex court and comprising the Chief Justice (President), Deputy Chief Justice, and five Judges, the Supreme Court exercises: (1) exclusive original jurisdiction over presidential election petitions; (2) appellate jurisdiction from the Court of Appeal on constitutional interpretation as of right, or matters certified as of general public importance; and (3) advisory opinion jurisdiction at the request of National or County Governments. Its decisions bind all other Kenyan courts (Art. 163(7)).")
    hb.add_h3("F. Tribunals and Alternative Dispute Resolution (ADR)")
    p(hb, "Sectoral tribunals—including the KNDI Disciplinary Committee, Standards Tribunal, National Environment Tribunal, and Business Premises Rent Tribunal—deliver specialist, lower-cost adjudication subject to High Court appeal. Simultaneously, court-annexed mediation enables hospital suppliers and caterers to resolve contract disputes rapidly outside adversarial trials.", bold_lead="Tribunals & ADR:")

    hb.add_summary_box([
        "Chapter 10 of the Constitution 2010 organizes courts cleanly into Superior Courts (Supreme Court, Court of Appeal, High Court, ELRC, ELC) and Subordinate Courts (Magistrates', Kadhis', Courts Martial, Tribunals).",
        "Understanding exact court roles directs clinical, commercial food, environmental, and employment disputes to the lawful forum without jurisdictional dismissal.",
    ])
    prac(hb, [
        "Sketch a clean organizational chart of Kenya's Judiciary illustrating original and appellate routes up to the Supreme Court.",
        "Attend or research a sitting at a local Magistrates' Court or Kadhis' Court and compile a field visit report describing court officers, case types, and procedures observed.",
    ])
    hb.add_review_box([
        "Outline five constitutional principles guiding the Judiciary under Article 159(2) of the Constitution of Kenya 2010.",
        "Distinguish the roles and jurisdictions of the High Court, Employment and Labour Relations Court (ELRC), and Court of Appeal.",
        "Explain three jurisdictions exercised exclusively or finally by the Supreme Court of Kenya under Article 163.",
    ])

    # TOPIC 3: 19.1.03 THE LAW OF TORT (Surgical trim of real-estate Trespass to Land P1793..1837 and Nuisance chapel/fox trivia P1866..1930 -> crisp authoritative summaries)
    opener(hb, 3, subs[3], "Topic 3: The Law of Tort")
    seen3: set[str] = set()
    s3_a = extract_source_stream(src, 1639, 1793, drop_ranges=[(1692, 1702), (1780, 1786)])
    emit_stream(hb, s3_a, seen_h2=seen3)
    hb.add_h2("Trespass to Land (Summary Principles)")
    seen3.add("TRESPASS TO LAND (SUMMARY PRINCIPLES)")
    p(hb, "Trespass to land is direct, unjustifiable physical interference with land in another's lawful possession—whether by wrongful entry, remaining after permission expires, or placing/projecting objects above or onto premises (Kelsen v Imperial Tobacco Co.). Actionable per se without proof of actual damage, it is defended by licence, statutory entry (e.g., Health Officer under Cap 242), or necessity, and remedied via damages, ejection, or injunction.")
    s3_b = extract_source_stream(src, 1838, 1866)
    emit_stream(hb, s3_b, seen_h2=seen3)
    hb.add_h2("Nuisance (Private vs. Public Nuisance)")
    seen3.add("NUISANCE (PRIVATE VS. PUBLIC NUISANCE)")
    p(hb, "Nuisance protects occupiers against continuous unlawful interference with use and enjoyment of premises or public comfort—critical when commercial kitchens emit foul grease odours, smoke, or wastewater:")
    bul(hb, [
        "Private Nuisance: Unreasonable ongoing interference with a neighbour's enjoyment of land (e.g., industrial kitchen chimney smoke). Liability does not protect abnormally delicate trades (Robinson v Kilvert), but malicious noise/odour fails 'reasonable use' defences (Hollywood Silver Fox Farm v Emmett).",
        "Public Nuisance: Endangers health, safety, or comfort of the general public (e.g., blocking a public road or discharging untreated effluent into a river), prosecuted criminally by the Attorney General/DPP or sued civilly upon proving special individual loss.",
        "Defences & Remedies: Defences include triviality (de minimis), statutory authority, prescription (20 years), and general tort defences; remedies include self-help abatement (without trespass/breach of peace), injunctions (Christie v Davey), and monetary damages.",
    ], style="dot")
    s3_c = extract_source_stream(src, 1930, 2070)
    emit_stream(hb, s3_c, seen_h2=seen3)
    hb.add_callout("Applying Tort Law in Clinical Nutrition & Food Premises", [
        "Under Donoghue v Stevenson (1932), sealed food manufacturers and institutional kitchens owe consumers a non-delegable duty of care against foreign contaminants, bacterial toxins, or mislabelled allergens.",
        "Hospital administrators face vicarious liability for negligent feeding calculations or contaminated enteral feeds administered by employed dietitians during the course of duty.",
    ], accent_hex="092B68", fill_hex="EFF6FF")
    hb.add_summary_box([
        "Tortious liability arises from breach of a legal duty fixed by law, compensating victims through unliquidated damages or injunctions.",
        "Practitioners must understand all seven general defences (consent, inevitable accident, Act of God, necessity, self-defence, mistake rules, statutory authority), eight capacity rules, and specific torts including negligence, defamation, trespass, nuisance, and passing off.",
    ])
    prac(hb, [
        "Research one Kenyan or East African res ipsa loquitur or food-contamination negligence judgment and summarize the three elements proven in court.",
        "Analyze which defences protect a Public Health Officer inspecting and seizing contaminated flour inside a retail shop.",
    ])
    hb.add_review_box([
        "Distinguish damnum sine injuria from injuria sine damno using decided case law (Mogul Steamship vs. Ashby v White).",
        "Explain the seven general defences available in tort and identify four limits on legal capacity to sue or be sued.",
        "Discuss the three elements of negligence and distinguish slander from libel under the law of defamation.",
    ])

    # TOPIC 4: 19.1.04 THE LAW OF CONTRACT (Drop Contracts of Record/Recognizances P969..976 & condense excessive Consideration/Domestic repetition P1009..1037 cleanly)
    opener(hb, 4, subs[4], "Topic 4: The Law of Contract")
    seen4: set[str] = set()
    s4_a = extract_source_stream(src, 884, 1009, drop_ranges=[(963, 976), (985, 992)])
    emit_stream(hb, s4_a, seen_h2=seen4)
    hb.add_h2("Consideration & Intention to Create Legal Relations")
    seen4.add("CONSIDERATION & INTENTION TO CREATE LEGAL RELATIONS")
    p(hb, "Consideration is the price paid in value for another's promise (Currie v Misa: some right, interest, profit, or forbearance suffered). Consideration must be real and legally sufficient (though it need not match exact market adequacy: Alliance Bank v Broom), move from the promisee, be lawful, and must not merely consist of a past completed act (Roscorla v Thomas) unless performed at the promisor's implied prior request (Lampleigh v Brathwait). Executed consideration is performed immediately upon acceptance, whereas executory consideration comprises mutual future promises.")
    p(hb, "Intention to create legal relations separates enforceable business agreements from social promises: commercial food tenders are strongly presumed legally binding unless expressly stated 'binding in honour only', whereas domestic/spousal allowances are presumed non-binding (Balfour v Balfour) unless spouses are formally separating under written agreement (Merritt v Merritt).", bold_lead="Intention Principle:")
    s4_b = extract_source_stream(src, 1037, 1302, drop_ranges=[(1039, 1047), (1137, 1143), (1209, 1215), (1260, 1266)])
    emit_stream(hb, s4_b, seen_h2=seen4)
    hb.add_summary_box([
        "A valid contract combines definite offer, mirror-image acceptance, lawful consideration, intention to create legal relations, capacity, free consent, and lawful object.",
        "Special capacity rules protect minors (binding only for necessaries and beneficial service contracts), persons of unsound mind, corporations, co-operatives, and trade unions.",
        "Contracts vitiated by mistake, misrepresentation, duress, undue influence, or illegality cannot be enforced normally; discharge by performance, agreement, frustration, or breach unlocks damages, quantum meruit, specific performance, injunction, or rescission.",
    ])
    prac(hb, [
        "Collect and inspect an institutional food-supply contract, a staff service agreement, and a commercial kitchen equipment lease to identify offer, consideration, conditions/warranties, and termination clauses.",
    ])
    hb.add_review_box([
        "Distinguish an offer from an invitation to treat with reference to Pharmaceutical Society v Boots and Fisher v Bell.",
        "Explain the special rules governing contracts entered into by minors (binding, voidable, and void contracts) with case authorities.",
        "Contrast the three categories of misrepresentation and outline five remedies available for breach of contract.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 5: 19.1.05 CONTRACT OF EMPLOYMENT (Full substantive T9 + Employment Act 2007 drafting guide)
    # ------------------------------------------------------------------
    opener(hb, 5, subs[5], "Topic 5: Contract of Employment")
    seen5: set[str] = set()
    s5 = extract_source_stream(src, 2755, 2871)
    emit_stream(hb, s5, seen_h2=seen5)
    hb.add_h2("5.8 Duties of Employer & Employee + Contract Drafting Structure")
    seen5.add("5.8 DUTIES OF EMPLOYER & EMPLOYEE + CONTRACT DRAFTING STRUCTURE")
    hb.add_table_caption("Essential Clauses When Drawing Up a Nutritionist Employment Contract (19.1.05P1)")
    hb.add_table(
        ["Contract Clause", "Mandatory Legal Particulars (Employment Act 2007 Sec. 10)"],
        [
            ["Parties & Job Description", "Full employer name/address, employee details, job title (e.g., Clinical Nutritionist), KNDI registration requirement, and workplace location."],
            ["Duration & Probation", "Unlimited/permanent or fixed-term dates; probation period (typically 3 - 6 months, 7 days notice during probation under Sec. 42)."],
            ["Remuneration & Deductions", "Gross monthly salary, pay interval, house allowance, overtime formula, and statutory PAYE, NSSF, and SHIF deductions."],
            ["Hours of Work & Leave", "Normal weekly hours (<= 45-52h), 1 weekly rest day, 21+ working days paid annual leave, maternity (3m), paternity (2w), and sick leave."],
            ["Termination & Sec. 41 Fair Hearing", "Mutual written notice period (>= 1 month if monthly paid), gross misconduct summary-dismissal grounds, and disciplinary hearing rights."],
        ],
        col_widths_mm=[46, 124],
        font_size=8.1,
    )
    hb.add_summary_box([
        "Kenya's Employment Act (2007) distinguishes employees under contracts of service from independent contractors and regulates probation, fixed-term, casual, and apprenticeship arrangements.",
        "Statutory terms guarantee minimum wages, written contract particulars, annual/maternity/paternity/sick leave, non-discrimination, procedural fairness under Section 41, and severance pay on redundancy.",
    ])
    prac(hb, [
        "Draft a full written contract of employment between a private hospital or wellness clinic and a newly recruited Diploma Nutritionist incorporating all Section 10 particulars under the Employment Act 2007.",
    ])
    hb.add_review_box([
        "Distinguish casual employment, probationary employment, and fixed-term contracts under Kenya's Employment Act 2007.",
        "Explain the substantive and procedural conditions required for a fair termination or redundancy under Sections 40, 41, and 45.",
        "State three duties owed by an employer and three duties owed by a clinical nutritionist employee.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 6: 19.1.06 BUSINESS ENTERPRISE (Enriched: full ownership comparison + Leases/Premises rules from T8 P2708-2725)
    # ------------------------------------------------------------------
    opener(hb, 6, subs[6], "Topic 6: Business Enterprise")
    hb.add_h2("6.1 Types of Business Ownership in Nutrition and Dietetics")
    p(hb, "Nutrition and dietetics graduates establish outpatient clinics, wellness gyms, institutional catering firms, bakery ventures, and fortified food manufacturers. Each venture must register under one of five legally distinct Kenyan enterprise forms via the Business Registration Service (BRS) on eCitizen:")
    hb.add_table_caption("Comparative Legal Structure of Kenyan Business Enterprises")
    hb.add_table(
        ["Enterprise Form", "Governing Act & Membership", "Legal Status & Liability", "Advantages & Key Limitations"],
        [
            ["Sole Proprietorship", "Registration of Business Names Act (Cap 499); 1 owner.", "Unincorporated; owner bears unlimited personal liability for business debts and tort claims.", "Fast low-cost registration, direct profit retention, full confidentiality; limited borrowing capacity and ends upon owner's death."],
            ["General Partnership", "Partnerships Act (2012); 2 - 20 partners under a Partnership Deed.", "Partners bear joint and several unlimited personal liability unless formed as LLP.", "Combines dietetic, culinary, and financial skills; vulnerable to partner deadlocks or dissolution upon exit/death."],
            ["Limited Liability Partnership (LLP)", "Limited Liability Partnership Act (2011); 2+ partners.", "Body corporate with separate legal entity; innocent partners enjoy limited liability.", "Blends corporate liability shield with flexible partnership management; requires formal BRS annual returns."],
            ["Limited Liability Company (Ltd / PLC)", "Companies Act (2015); Private (1 - 50 shareholders) or Public.", "Separate artificial legal person (Salomon v Salomon); liability limited by shares.", "Perpetual succession, investor/bank credibility for food factories; higher compliance, statutory audits, and director duties."],
            ["Co-operative Society", "Co-operative Societies Act (Cap 490); min. 10 members.", "Corporate body; limited liability; democratic one-member-one-vote governance.", "Ideal for dairy, honey, or grain-fortification farmer groups; slower consensus decision-making."],
        ],
        col_widths_mm=[34, 42, 46, 48],
        font_size=8.0,
    )
    hb.add_h3("Statutory Registration & Tax Prerequisites")
    bul(hb, [
        "Name Search & BRS Certificate: Reserve business/company name via eCitizen and obtain Certificate of Registration (BN3) or Certificate of Incorporation.",
        "Tax & Employer Registration: Obtain KRA PIN, Turnover Tax (under KES 25M) or VAT registration, eTIMS invoicing compliance, and NSSF/SHIF employer codes.",
        "Sectoral Clearances: Secure County Unified Single Business Permit, Public Health premises inspection, and KNDI facility compliance where offering clinical MNT.",
    ], style="check")

    hb.add_h2("6.2 Methods of Acquiring Business Premises and Leasehold Rules")
    p(hb, "Every food processor, clinic, or catering kitchen requires secure lawful premises before county public health licences can issue. Five primary acquisition pathways exist in Kenya:")
    bul(hb, [
        "1. Outright Freehold or Long-Leasehold Purchase: Buying land/commercial building transferred under the Land Registration Act (2012) offers permanent equity security and unrestricted kitchen/cold-room structural fit-out, though tying up large initial capital.",
        "2. Fixed-Term Commercial Lease: Written lease granting exclusive possession for a definite term (frequently 5 years 3 months to avoid automatic controlled-tenancy rent tribunal lock-in under Cap 301 Landlord and Tenant Act) in return for rent.",
        "3. Periodic Tenancy (Month-to-Month / Weekly): Informal occupancy renewing automatically each rent period until terminated by statutory notice; carries low initial commitment but weak security if landlords renovate.",
        "4. Concession, Franchise or Hospital Space Licence: Contractual licence granting a dietetic kiosk or therapeutic café defined floor space inside a hospital, university, or mall for a service fee or turnover share.",
        "5. Tenancy at Will / Contribution of Partner Premises: Occupying space belonging to a co-founder while commercial operations stabilize, formalized through a lease-to-entity agreement.",
    ], style="diamond")
    hb.add_h3("Essential Characteristics and Termination of Commercial Leases")
    p(hb, "For a commercial premises agreement to operate as a valid lease rather than a bare licence, four legal hallmarks must exist: (a) exclusive possession freeing the caterer from arbitrary landlord entry; (b) clearly defined premises boundaries; (c) a certain definite period (commencement and expiry); and (d) defined scope of permitted commercial grant (e.g., food processing or medical nutrition clinic).", bold_lead="Lease Elements:")
    p(hb, "Tenancies terminate lawfully by contractual expiry/effluxion of time, proper statutory notice to quit, forfeiture for non-payment of rent or breach of hygiene covenants, mutual surrender, or merger (tenant buying landlord's freehold reversion). Before signing any food-premises lease, inspect landlord title ownership, verify county commercial/medical change-of-user, confirm municipal water pressure and grease-trap drainage, and negotiate responsibility for extractor hoods and structural repairs.", bold_lead="Termination & Due Diligence:")

    hb.add_summary_box([
        "Business owners balance personal liability, capital raising, and regulatory complexity across sole proprietorships, partnerships, LLPs, limited companies, and co-operatives.",
        "Business premises may be purchased outright, leased on fixed/periodic terms, or operated via institutional concessions after checking exclusive possession, zoning, and sanitary infrastructure.",
    ])
    prac(hb, [
        "Conduct a field survey of three local nutrition clinics, bakeries, or catering outlets to document their ownership type, BRS certificate category, and how they acquired their business premises.",
    ])
    hb.add_review_box([
        "Compare a General Partnership, Limited Liability Partnership (LLP), and Private Limited Company across liability, perpetual succession, and capital mobilization.",
        "State four essential legal characteristics of a valid commercial lease and explain four ways a tenancy may be terminated.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 7: 19.1.07 SALE OF FOODS AND BEVERAGES (Enriched full Cap 254, Food Hygiene Regs, Cap 505 & Cap 31)
    # ------------------------------------------------------------------
    opener(hb, 7, subs[7], "Topic 7: Sale of Foods and Beverages")
    hb.add_h2("7.1 Food, Drugs and Chemical Substances Act (Cap 254)")
    p(hb, "Enacted to guarantee safe, unadulterated, honestly labelled food and therapeutic supplements across Kenya, Cap 254 governs manufacturing, importation, wholesale, retail, and institutional catering. Authorised public health officers and Government Chemists enforce compliance through unannounced sampling and prosecution.")
    hb.add_table_caption("Substantive Prohibitions, Defences and Enforcement Under Cap 254")
    hb.add_table(
        ["Cap 254 Section", "Statutory Rule & Offence", "Practical Nutrition Example & Statutory Defence"],
        [
            ["Sec. 3: Poisonous / Adulterated Food", "Prohibits selling any food containing poisonous substances or diminished in nutritive value without notice.", "Adding Sudan dye to palm oil, formalin to preserve milk, or exceeding aflatoxin B1 limits. Warranty defence requires written supplier guarantee + lack of knowledge."],
            ["Sec. 4: Unwholesome / Decomposed Food", "Offence to sell putrid, mouldy, rancid, insect-infested, or diseased food injurious to health.", "Serving maggot-infested maize flour in a boarding school or spoiled fish fillets in a hospital kitchen."],
            ["Sec. 5: Deceptive Packaging & False Claims", "Illegal to label, package, or advertise food falsely as to nature, substance, weight, or medicinal cure claims.", "Label claiming a herbal tea 'cures diabetes or HIV', or 'fruit juice' made purely of artificial flavour without fruit."],
            ["Sec. 7: Insanitary Conditions", "Offence to manufacture, preserve, store, or transport food under unsanitary conditions.", "Storing open flour sacks directly on damp floors near leaking sewage drains or rodent droppings."],
            ["Sec. 28-32: Sampling, Detention & Forfeiture", "Inspectors may seize suspect food, seal batches, submit tripartite samples to Government Chemist, and obtain magistrate destruction orders.", "Blocking an inspector from entering a kitchen or removing seals placed on suspect food constitutes a distinct criminal obstruction offence."],
        ],
        col_widths_mm=[38, 60, 72],
        font_size=8.0,
    )

    hb.add_h2("7.2 Food Hygiene Regulations (Food, Hygiene & Catering Standards)")
    p(hb, "Subsidiary Food, Drugs and Chemical Substances (Food Hygiene) Regulations and municipal public health rules prescribe mandatory operational standards for every commercial kitchen, bakery, canteen, and hospital dietary department:")
    bul(hb, [
        "1. Structural Premises Standards: Smooth, impervious, easily washable tiled walls and non-slip floors; coved wall-floor junctions; natural/mechanical extractor ventilation; fly-screened windows; and clear physical separation between raw food preparation, cooked zones, and scullery.",
        "2. Water, Ice & Equipment Hygiene: Continuous pressurized potable water meeting WHO/KEBS drinking standards; food-grade stainless steel worktops; dedicated colour-coded chopping boards preventing cross-contamination; and calibrated two-sink or dishwasher sanitization above 82 C.",
        "3. Medical Fitness & Personnel Hygiene: Every food handler must possess a current 6-monthly Medical Certificate confirming absence of typhoid (Salmonella Typhi), cholera, amoebiasis, hepatitis A, open TB, or septic skin lesions, wear clean white/light coats and hair restraints, and trim nails without nail polish.",
        "4. Temperature & Storage Controls: Maintain hot foods >= 63 C, chilled perishables <= 5 C, and frozen meats <= -18 C; enforce First-In, First-Out (FIFO) batch rotation; store chemicals separately in locked cabinets away from food racks.",
        "5. Refuse, Pest & Toilet Rules: Sanitary conveniences must never open directly into food preparation rooms; refuse bins must be foot-operated, lined, covered, and emptied daily.",
    ], style="check")

    hb.add_h2("7.3 Trade Descriptions Act (Cap 505), Sale of Goods Act (Cap 31) & Consumer Protection")
    p(hb, "Fair commercial exchange of foods and beverages is reinforced by three complementary Kenyan trade laws:")
    bul(hb, [
        "Trade Descriptions Act (Cap 505): Criminalizes applying any false or misleading trade description to goods or services in commerce—including false net quantity/weight, false composition ('pure ghee' blended with palm oil, 'sugar-free' snacks containing sucrose), false fortification percentages, false KEBS certification marks, or false geographical origin ('Imported Basmati' repacked locally).",
        "Sale of Goods Act (Cap 31): Protects institutional and retail food buyers via non-excludable implied conditions: good title (Sec. 14), strict correspondence with description (Sec. 15), merchantable quality and fitness for human consumption (Sec. 16), and correspondence of bulk deliveries to pre-tender samples (Sec. 17).",
        "Consumer Protection Act (2012) & Weights and Measures Act (Cap 513): Outlaw deceptive pricing, expired-date tampering, uncalibrated retail scales, and unconscionable supplier exclusion clauses.",
    ], style="dot")

    hb.add_summary_box([
        "Cap 254 enforces food wholesomeness, outlaws chemical adulteration and misleading disease-cure claims, and empowers inspectors to sample and condemn unsafe food.",
        "Food Hygiene Regulations set structural, cold-chain, water, and 6-monthly handler medical rules, while the Trade Descriptions Act (Cap 505) and Sale of Goods Act (Cap 31) ensure honest labelling and merchantable quality.",
    ])
    prac(hb, [
        "Audit a campus kitchen or hospital catering department against Kenyan Food Hygiene Regulations and prepare a corrective inspection report.",
        "Examine labels on five packaged commercial foods or beverages for statutory compliance with Cap 254 and the Trade Descriptions Act (Cap 505).",
    ])
    hb.add_review_box([
        "Explain four statutory offences under Cap 254 and describe the written warranty defence available to an innocent retailer.",
        "List six mandatory hygiene requirements prescribed for food handlers and commercial kitchen premises under Food Hygiene Regulations.",
        "Give three examples of offences prohibited under Kenya's Trade Descriptions Act (Cap 505) in beverage or flour retail.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 8: 19.1.08 PUBLIC HEALTH, ENVIRONMENT AND SAFETY LEGISLATION (Expanded thorough treatment of ALL 8 named statutes!)
    # ------------------------------------------------------------------
    opener(hb, 8, subs[8], "Topic 8: Public Health & Safety Law")
    hb.add_figure(ASSETS / "fig8_1_nutrition_regulatory_map.png",
                  "Figure 8.1: Statutory regulatory ecosystem governing Kenyan nutritionists, food safety, worker protection, and waste management.")

    hb.add_h2("8.1 Narcotic Drugs & Psychotropic Substances (Control) Act (Cap 245 / Dangerous Drugs)")
    p(hb, "Replacing colonial Dangerous Drugs statutes, Kenya's Narcotic Drugs and Psychotropic Substances (Control) Act (Cap 245) strictly regulates production, possession, prescription, and supply of habit-forming narcotics and psychotropic agents—intersecting nutrition practice in hospital pain/palliative care wards, eating-disorder psychiatry, weight-loss stimulants (sibutramine/amphetamines), and adolescent substance-abuse rehabilitation.")
    p(hb, "Offences include unlawful possession, trafficking, supply without medical prescription, and adulterating herbal supplements with controlled stimulants. Penalties involve heavy multi-million-shilling fines, asset forfeiture, and long or life imprisonment; lawful authority under licensed hospital pharmacy protocols constitutes the sole statutory defence.", bold_lead="Offences & Punishment:")

    hb.add_h2("8.2 Food, Drugs and Chemical Substances Act (Cap 254)")
    p(hb, "Operating as the core statutory enforcement arm behind Topic 7, Cap 254 establishes strict criminal liability for chemical/microbial adulteration, toxic food additives exceeding KEBS tolerances, sale of unwholesome or expired therapeutic foods, and deceptive nutritional health claims—punishable by statutory fines, imprisonment, licence suspension, and magistrate forfeiture of entire contaminated consignments.")

    hb.add_h2("8.3 Public Health Act (Cap 242)")
    p(hb, "Administered by National and County Directors of Public Health, Cap 242 imposes binding community health obligations directly relevant to nutritionists and institutional food managers:")
    bul(hb, [
        "Sanitation & Housing (Part IX): Requires habitable ventilation, dry plumbing, drain maintenance, and zero statutorily defined nuisances (rat harborage, overflowing septic tanks, stagnant breeding pools).",
        "Protection of Foodstuffs (Part X): Compels shopkeepers, millers, and kitchens to store grain, flour, bread, and cooked dishes inside clean dust- and pest-proof enclosures.",
        "Public Water Supplies (Part XI): Empowers health officers to inspect boreholes, tanks, and municipal taps, issue closure notices on contaminated sources, and prosecute deliberate water pollution.",
        "Meat, Milk and Other Foods (Part XII): Restricts urban meat sales to abattoir-inspected stamped carcasses and bans watered, sour, antibiotic-contaminated, or disease-bearing dairy milk.",
        "Offences & Punishments: Maintaining a nuisance after abatement notice, selling condemned meat/milk, or concealing notifiable outbreaks (cholera/typhoid) carries fines, daily recurring penalties, and forceful premises closure.",
    ], style="check")

    hb.add_h2("8.4 Use of Poisonous Substances & Pest Control Products Legislation (Cap 346)")
    p(hb, "Covering historical Use of Poisonous Substances rules alongside Kenya's Pest Control Products Act (Cap 346), agricultural workers, grain-silo fumigators (handling aluminium phosphide/organophosphates), and food-store pest operators must receive protective respirators, gloves, and hazard training before handling toxic agrochemicals.")
    p(hb, "Employers breach statute by supplying unapproved pesticides, omitting PPE, storing rodenticides on cereal shelves, or harvesting/selling produce with illegal pesticide residue levels; employees who wilfully disregard provided safety gear commit an individual offence and provide the employer a statutory due-diligence defence.", bold_lead="Offences, Penalties & Defences:")

    hb.add_h2("8.5 Environmental Conservation — EMCA (Cap 387)")
    p(hb, "The Environmental Management and Co-ordination Act (EMCA, Cap 387), enforced by NEMA, guarantees every Kenyan a clean and healthy environment:")
    bul(hb, [
        "Environmental Impact Assessment (EIA): New dairy processors, abattoirs, flour mills, and large institutional kitchens must obtain a NEMA EIA Licence before construction.",
        "Water & Effluent Standards: Food plants must install grease traps and pre-treatment lagoons meeting BOD/COD discharge standards before releasing wash water into municipal sewers or rivers.",
        "Offences & Penalties: Operating without an EIA licence, discharging untreated dairy whey or slaughterhouse blood into waterways, or open-burning plastics triggers severe fines, imprisonment, NEMA restoration orders, and plant shutdown.",
    ], style="diamond")

    hb.add_h2("8.6 Disposal of Condemned Foods, Assets & Clinical Bio-Waste Legislation")
    p(hb, "Under the Public Procurement and Asset Disposal Act (2015), Cap 242/254 condemnation orders, and EMCA Waste Management Regulations (2006), expired hospital therapeutic milks (F-75/F-100), damaged RUTF sachets, contaminated grain stores, and clinical nutrition bio-waste (used enteral tubes, lancets) CANNOT simply be sold cheaply or dumped in domestic bins.")
    p(hb, "Authorized Boards of Survey verify expiry, record batch quantities, witness irreversible crushing/incineration or supervised sanitary landfill burial, and issue destruction certificates; diverting condemned rations into human food markets or mixing clinical sharps with kitchen scraps attracts surcharge, criminal fraud charges, and NEMA fines.", bold_lead="Lawful Disposal & Penalties:")

    hb.add_h2("8.7 Nutritionists and Dieticians Act (Cap 253B / Act No. 18 of 2007)")
    p(hb, "This landmark Act establishes the Kenya Nutritionists and Dieticians Institute (KNDI) to govern education, practice, and professional ethics nationwide:")
    bul(hb, [
        "Accreditation & Indexing: KNDI approves college curricula, indexes students, administers competence examinations, and oversees mandatory internship placements.",
        "Registration & Annual Licensing: Only registered holders holding a current annual practising licence (backed by annual CPD points) may practise clinical dietetics, bill clients, or use restricted titles.",
        "Offences & Penalties: Practising while unregistered/unlicensed, falsifying credentials, or breaching patient confidentiality constitutes a criminal offence punishable by fines, imprisonment, and erasure from the Register.",
    ], style="check")

    hb.add_h2("8.8 Occupational Safety and Health Act (OSHA 2007 / Cap 514)")
    p(hb, "Enforced by the Directorate of Occupational Safety and Health Services (DOSHS), OSHA 2007 obligates every commercial food plant, hospital kitchen, and laboratory employer to maintain a safe workplace: guarded meat slicers and grain mills, annual statutory pressure-boiler inspections, clear fire exits, chemical Material Safety Data Sheets (MSDS), ergonomic load limits, first-aid stations, and mandatory reporting of workplace injuries (paired with compulsory WIBA insurance). Breaches attract DOSHS improvement/prohibition notices, fines, and criminal liability upon serious worker injury or fatality.", bold_lead="Workplace Duties & Penalties:")

    hb.add_summary_box([
        "KNEC 19.1.08 spans eight interlocking statutory regimes—Narcotics (Cap 245), Food Safety (Cap 254), Public Health (Cap 242), Poisonous/Pest Products (Cap 346), Environmental Conservation (EMCA Cap 387), Lawful Disposal rules, KNDI (Act 18 of 2007), and Workplace Safety (OSHA 2007).",
        "Every nutritionist must recognize statutory offences, reporting duties, PPE/sanitation protections, and statutory defences across these Acts.",
    ])
    prac(hb, [
        "Carry out a field inspection of a public hospital kitchen or food processor mapping compliance against Cap 242, Cap 254, EMCA, Waste Disposal rules, KNDI Act, and OSHA 2007.",
        "Compile a comprehensive reference table of key offences and maximum statutory penalties across all eight Acts.",
    ])
    hb.add_review_box([
        "Explain how the Public Health Act (Cap 242) safeguards public water supplies, meat, milk, and unwrapped foodstuffs.",
        "Describe the statutory duties of employers and statutory defence available under Pest Control Products / Poisonous Substances regulations.",
        "Outline the legal procedure for disposing of expired therapeutic nutrition commodities in a county referral hospital and state two penalties under Act No. 18 of 2007 (KNDI).",
    ])

    # ------------------------------------------------------------------
    # TOPIC 9: 19.1.09 LAW OF INSURANCE (Enriched with deep principles, case rules, classes & claims procedure)
    # ------------------------------------------------------------------
    opener(hb, 9, subs[9], "Topic 9: Law of Insurance")
    hb.add_h2("9.1 Definition and Structure of an Insurance Contract")
    p(hb, "An insurance contract is a binding aleatory contract whereby an underwriter (insurer), in exchange for a periodic consideration called a premium, undertakes to indemnify the policyholder (insured) against pecuniary loss arising from an uncertain future peril—or pay an agreed sum upon death or survival in life assurance. In Kenya, the Insurance Act (Cap 487) and the Insurance Regulatory Authority (IRA) supervise solvency, policy terms, and fair claims handling.")
    bul(hb, [
        "Core Parties & Documents: Proposer/Insured, Insurer, Broker/Agent, Proposal Form (basis of contract), Cover Note (temporary 30-day interim shield), Policy Document, and Endorsements.",
    ], style="dot")

    hb.add_h2("9.2 Seven Basic Principles of Insurance")
    hb.add_table_caption("Core Insurance Principles, Legal Rationale and Nutrition Practice Cases")
    hb.add_table(
        ["Principle", "Legal Doctrine", "Practical Nutrition & Catering Application"],
        [
            ["1. Insurable Interest", "Insured must stand to suffer real financial/legal loss upon destruction or death (Life Assurance Act / Marine rules).", "A clinic owner can insure its own bio-impedance scale and cold room—not a rival's unowned shop. Prevents wagering."],
            ["2. Utmost Good Faith (Uberrimae Fidei)", "Parties must proactively disclose ALL material facts affecting risk assessment (Carter v Boehm).", "Concealing prior municipal closure orders or unserviceable boiler cracks voids a catering fire policy even if unrelated."],
            ["3. Indemnity", "Restores the insured to pre-loss financial state—never profit (Castellain v Preston); excludes life assurance.", "If an insured blender bought 3 years ago burns, indemnity pays depreciated market value or replacement—not extra windfall profit."],
            ["4. Subrogation", "After full indemnity payout, the insurer steps into the insured's shoes to recover from any negligent third party.", "After paying a food-spoilage claim caused by a faulty electrical contractor, the insurer sues the contractor in the clinic's name."],
            ["5. Contribution", "Double-insured identical risks share payout proportionally between underwriters rather than paying 200%.", "A warehouse insured with two insurers for KES 4M each recovers only total KES 4M split KES 2M/2M after fire loss."],
            ["6. Proximate Cause", "Insurers pay ONLY when the direct, efficient dominant cause is an insured peril rather than an excluded exception.", "If power-cable fire (insured) triggers sprinkler water damage to flour sacks, fire is the proximate cause and payout succeeds."],
            ["7. Mitigation of Loss", "Insured must act prudently after an incident as though uninsured to contain escalating damage.", "After roof storm damage, kitchen staff must urgently cover dry rations with tarpaulins rather than leaving them in rain."],
        ],
        col_widths_mm=[38, 60, 72],
        font_size=7.9,
    )

    hb.add_h2("9.3 Classes of Insurance Relevant to Nutrition & Dietetics")
    bul(hb, [
        "1. Life Assurance (Whole Life, Endowment, Term & Group Life): Long-term contingency protection for practitioner families and hospital staff benefit schemes.",
        "2. Professional Indemnity Insurance: Essential malpractice shield covering registered dietitians and nutritionists against legal defence costs and damages from alleged diagnostic, enteral/parenteral calculation, or counselling errors.",
        "3. Public & Product Liability Insurance: Protects packaged food makers, bakeries, and restaurants against customer illness, allergen reactions, foreign-body injury, or visitor slip-and-fall claims.",
        "4. Work Injury Benefits Act (WIBA 2007) Policy: Compulsory statutory employer insurance covering kitchen burns, slicing injuries, chemical exposure, and workplace accidents.",
        "5. Fire, Burglary, Cold-Chain & Stock Deterioration Insurance: Covers factory machinery, anthropometric labs, deep freezers, and raw agricultural stocks.",
        "6. Medical Health Cover (SHIF & Private Schemes) and Goods-in-Transit / Motor Commercial Insurance: Protects staff health and fortified rations moving between county depots.",
    ], style="check")

    hb.add_h2("9.4 Step-by-Step Insurance Claims Procedure")
    hb.add_numbered([
        "1. Immediate Mitigation & Notice of Loss: Take emergency action to stop further spoilage/injury, preserve physical evidence, and notify the insurer/broker in writing within the policy notice window (usually 24–72 hours for WIBA/theft/fire).",
        "2. Police & Official Incident Reports: Secure a Kenya Police OB/Abstract for burglary, arson, or transit accidents, or file DOSHS Form 1 notice for workplace WIBA injuries.",
        "3. Submission of Completed Claim Form: Truthfully detail loss time, exact circumstances, affected equipment/stock, and estimated value without inflating figures (fraudulent exaggeration forfeits the entire claim).",
        "4. Documentary Substantiation: Submit tax invoices, asset registers, stock movement cards, repair quotations, or hospital medical reports verifying value and loss causation.",
        "5. Investigation, Loss Adjustment & Settlement: The insurer's Loss Adjuster inspects damage, verifies proximate cause, applies any policy excess/deductible or average clause (if under-insured), issues indemnity settlement, and enforces subrogation if third-party fault exists.",
    ])

    hb.add_summary_box([
        "Insurance operates under strict doctrines of insurable interest, utmost good faith, indemnity, subrogation, contribution, proximate cause, and mitigation.",
        "Food enterprises and clinics rely on Professional Indemnity, Product/Public Liability, WIBA, and Fire/Cold-Chain Stock policies backed by disciplined five-step claims documentation.",
    ])
    prac(hb, [
        "Design an insurance risk schedule matching appropriate policy classes to a commercial infant-porridge plant employing 25 kitchen and warehouse staff.",
        "Collect and study a real Kenyan commercial claim checklist from an insurer or the IRA to map required evidence from loss notice through adjustment.",
    ])
    hb.add_review_box([
        "Explain why utmost good faith and insurable interest are vital at policy inception using examples from food-manufacturing insurance.",
        "Contrast indemnity and subrogation with contribution, and explain the average clause when a nutrition warehouse is under-insured.",
        "Outline the five procedural steps required when filing a valid insurance claim following a kitchen fire or WIBA workplace injury.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 10: 19.1.10 INTELLECTUAL PROPERTY LAW (Full substantive T8_IP P2561..2695 + WTO/TRIPS/Well-known Marks)
    # ------------------------------------------------------------------
    opener(hb, 10, subs[10], "Topic 10: Intellectual Property Law")
    seen10: set[str] = set()
    # Preserve FULL Patents, Copyrights & Trade Marks content from source docx P2561..2696!
    s10 = extract_source_stream(src, 2561, 2696, stop_on_review=False)
    emit_stream(hb, s10, seen_h2=seen10)
    hb.add_h2("Trade & Service Mark Registration Rules: Conditions, Disclaimers & Un-Registrable Marks (Cap 506)")
    seen10.add("TRADE & SERVICE MARK REGISTRATION RULES: CONDITIONS, DISCLAIMERS & UN-REGISTRABLE MARKS (CAP 506)")
    hb.add_table_caption("Statutory Registration Rules & Restrictions Under Kenya's Trade Marks Act (Cap 506)")
    hb.add_table(
        ["Statutory Aspect", "Legal Requirement Under Cap 506"],
        [
            ["Essential Requirements (Sec. 12)", "A mark (word, logo, slogan, shape, packaging) must be capable of graphical representation and inherently distinctive—able to distinguish one trader's nutrition products/services from others in the same Nice class."],
            ["Procedure & 10-Year Duration", "Preliminary KIPI clearance search -> Form TM2 filing -> Formal & substantive examination -> 60-day KIPI Journal opposition period -> Certificate issued for 10 years, renewable indefinitely every 10 years."],
            ["Conditions & Disclaimers (Sec. 17)", "KIPI may register a composite food brand conditional on disclaiming exclusive monopoly over generic descriptive words inside the mark (e.g., disclaiming 'Vitamin-Enriched Flour' while owning the distinctive logo)."],
            ["Un-Registrable Marks (Sec. 14-15)", "Purely descriptive/laudatory terms ('Sweet Milk', 'Best Porridge'), deceptive marks (falsely claiming medicinal cure or origin), scandalous/immoral signs, protected national flags/emblems, and marks identical or confusingly similar to an earlier registered mark."],
        ],
        col_widths_mm=[46, 124],
        font_size=8.0,
    )
    hb.add_h2("Current Trends in Intellectual Property Law (WTO, TRIPS & Well-Known Marks)")
    bul(hb, [
        "World Trade Organization (WTO): Integrates intellectual property protection directly into global food and agricultural trade compliance among member countries including Kenya.",
        "TRIPS Agreement (Trade-Related Aspects of Intellectual Property Rights): Establishes binding minimum IP rules across trademarks, patents (20-year term), geographical indications (protecting regional specialty foods), copyright, and undisclosed regulatory test data.",
        "Protection of Well-Known Marks (Paris Convention Art. 6bis & Sec. 15A Cap 506): Famous global and regional nutrition brands receive protection against confusing imitation or dilution in Kenya even before local registration or across non-identical product classes.",
        "Anti-Counterfeit Authority (ACA Act 2008) & E-Commerce Enforcement: Empowers border customs seizures, criminal fines, and online marketplace takedowns against counterfeit infant formulas and fortified blends.",
    ], style="check")
    hb.add_summary_box([
        "Kenyan IP law spans patents (KIPI, 20-year protection for novel food processes), copyright (KECOBO, automatic life+50y protection for nutrition manuals/apps), and trade/service marks (KIPI, renewable 10-year registration).",
        "Understanding Cap 506 registration steps, disclaimers, un-registrable marks, infringement remedies, and WTO TRIPS well-known mark safeguards protects authentic nutrition brands.",
    ])
    prac(hb, [
        "Carry out a field survey of five Kenyan commercial food/beverage brands to evaluate how trademarks perform origin, quality, and advertising functions, noting any disclaimers or counterfeit risks.",
        "Prepare a short report analyzing civil and criminal remedies for trademark infringement alongside Kenya's obligations under WTO TRIPS and well-known marks.",
    ])
    hb.add_review_box([
        "State four patentability criteria under Kenya's Industrial Property Act and explain three circumstances allowing compulsory licensing.",
        "Outline the five steps in registering a food trade mark at KIPI and give four examples of un-registrable marks under Cap 506.",
        "Explain the impact of the WTO TRIPS Agreement and Article 6bis well-known marks protection on Kenya's food and supplement market.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 11: 19.1.11 ADMINISTRATIVE AUTHORITIES AND LICENSING LAW (Comprehensive county structure, Trade Licensing, Practitioner Application & Conduct + Natural Justice)
    # ------------------------------------------------------------------
    opener(hb, 11, subs[11], "Topic 11: Administrative Authorities & Licensing")
    hb.add_h2("11.1 Structure and Operations of County Government Authorities")
    p(hb, "Under Chapter 11 of the Constitution of Kenya 2010 and the County Governments Act (2012), Kenya operates 47 devolved County Governments that directly regulate county health facilities, sanitation, public markets, abattoirs, food hygiene inspection, and local trade licensing:")
    bul(hb, [
        "County Executive Committee: Comprises the Governor, Deputy Governor, and County Executive Committee Members (CECMs) heading specialized departments—especially the Department of Health Services and the Department of Trade, Tourism and Enterprise Development—tasked with implementing policies and supervising sub-county inspectors.",
        "County Assembly: Exercises legislative oversight, passing binding County Finance Acts (fixing annual single business permit and public-health inspection fees), County Trade Licensing Acts, and County Sanitation By-Laws.",
        "Sub-County & Ward Administration: County Public Health Officers (CPHOs) and Trade Inspectorate officers carry out routine on-site kitchen/clinic inspections, issue statutory compliance notices, verify food handler medical certificates, and close non-compliant premises.",
    ], style="diamond")

    hb.add_h2("11.2 Trade Licensing Framework and Business Permitting")
    p(hb, "Transitioning from the historical Trade Licensing Act (Cap 497) into modern County Trade Licensing Acts and National Single Business Permit harmonization, no person may carry on wholesale, retail, manufacturing, catering, or private nutrition consultancy trade without a valid County Single Business Permit (Unified Business Permit) displayed at the principal place of business.")
    bul(hb, [
        "Fee Tiering & Inspection Link: Annual permit fees depend on enterprise classification, premises floor size, staff count, and municipal zone; food and health businesses cannot obtain or renew a Trade Permit without prior Public Health sanitary clearance.",
        "Complementary National Regulators: Food processors additionally hold KEBS Standardization/Diamond Marks (Standards Act Cap 496), NEMA effluent/EIA clearances, and Pharmacy & Poisons Board (Cap 244) retention where manufacturing medical nutritional formulations.",
    ], style="dot")

    hb.add_h2("11.3 Step-by-Step Procedure for Applying for a Nutritionist & Facility Licence")
    hb.add_table_caption("Complete Licensing Application Procedure for Practitioners and Clinics (19.1.11T3 & P2)")
    hb.add_table(
        ["Stage", "Competent Authority", "Procedural Steps & Mandatory Documentation"],
        [
            ["1. Academic Indexing & Supervised Internship", "Kenya Nutritionists and Dieticians Institute (KNDI).", "Verify graduation from a KNDI-accredited institution (Diploma/Degree), pass any mandatory KNDI licensing assessment, and submit supervised internship logbooks."],
            ["2. Statutory Registration & Retention Licence", "KNDI (Act No. 18 of 2007).", "Submit formal application form, certified KNEC/university certificates, National ID, passport photos, and good-conduct/registration fee to obtain permanent Registration Number and Annual Practising Licence."],
            ["3. Private Clinic / Premises Accreditation", "KNDI + County Public Health Officer.", "Inspect physical counselling room, anthropometry equipment, potable water, sanitary washroom, waste-disposal contract, and medical certificates for all staff."],
            ["4. County Unified Business Permit & Tax Setup", "BRS (eCitizen), KRA & County Revenue Portal.", "Register enterprise, obtain KRA PIN, lodge County Unified Business Permit application online attaching tenancy agreement and health clearance, pay Finance Act fee, and print displayed permit."],
        ],
        col_widths_mm=[36, 48, 86],
        font_size=8.0,
    )

    hb.add_h2("11.4 Conduct of a Licensed Practitioner, Disciplinary Powers & Natural Justice")
    p(hb, "Issuance of a KNDI practising licence and County Hygiene Permit imposes strict continuing duties on both practitioner and premises:")
    bul(hb, [
        "Code of Professional Conduct: Display original practising licence visibly, practise strictly within KNDI diploma/degree scope (no unauthorized surgical/pharmacological prescribing), maintain strict patient chart confidentiality, complete required annual CPD points before licence renewal, and abstain from deceptive miracle-cure advertising.",
        "Premises Maintenance: Keep premises open for lawful unannounced inspection, honour temperature/sanitation standards, and renew all permits before annual expiry.",
        "Procedural Safeguards — Article 47 & Natural Justice: Whenever an administrative body proposes to refuse, suspend, or revoke a licence, the Fair Administrative Action Act (2015) and rules of natural justice require: (a) Audi Alteram Partem—prior written charges and a genuine opportunity to be heard; and (b) Nemo Judex in Causa Sua—an impartial adjudicator free from financial or personal bias.",
        "Judicial Review Remedies: Unlawful, biased, or ultra vires licensing revocation can be challenged in the High Court via Certiorari (quashing an illegal closure), Prohibition (stopping unlawful disciplinary acts), or Mandamus (compelling lawful licence renewal).",
    ], style="check")

    hb.add_summary_box([
        "County Governments regulate premises hygiene and Unified Single Business Permits through County Assemblies, CECMs, and Public Health Inspectors, while KNDI licenses practitioners nationwide.",
        "Every licensed practitioner must display current permits, uphold ethical standards, and renew CPD credits annually, while administrative bodies remain strictly bound by Article 47 and Natural Justice.",
    ])
    prac(hb, [
        "Conduct a field study of your County Government's Trade and Health Directorates mapping how Single Business Permits and Public Health clearances are processed.",
        "Write a step-by-step procedural report detailing every form, fee, and qualification required to obtain a KNDI Annual Practising Licence and open a private nutrition practice.",
    ])
    hb.add_review_box([
        "Describe the legislative and executive structure of a Kenyan County Government in enforcing food and health licensing.",
        "Outline the four sequential steps required for a graduate nutritionist to register with KNDI and license an outpatient clinic.",
        "Explain the two rules of natural justice and identify three prerogative judicial review orders available from the High Court.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 12: 19.1.12 EMERGING ISSUES AND TRENDS (Thorough coverage of trends, challenges, and coping strategies)
    # ------------------------------------------------------------------
    opener(hb, 12, subs[12], "Topic 12: Emerging Issues and Trends")
    hb.add_h2("12.1 Identification of Emerging Legal Trends in Nutrition and Dietetics")
    p(hb, "Rapid digitalization, non-communicable disease burdens, cross-border food commerce, and health-sector reforms are reshaping Kenya's nutrition regulatory environment:")
    hb.add_table_caption("Contemporary Legal Developments Shaping Kenyan Nutrition & Dietetics")
    hb.add_table(
        ["Emerging Legal Trend", "Statutory Driver & Practice Implication"],
        [
            ["Digital Health Privacy & Tele-Nutrition", "Kenya's Data Protection Act (2019), overseen by the Office of the Data Protection Commissioner (ODPC), classifies dietary charts, BMI logs, and HIV/medical nutrition notes as sensitive personal health data requiring explicit patient consent, breach notification, and encrypted storage."],
            ["Social Health Insurance (SHIF / UHC) Integration", "Transition toward Kenya's Social Health Authority demands formal KNDI facility accreditation, standardized nutrition-care documentation, and anti-fraud billing compliance for outpatient MNT reimbursement."],
            ["Front-of-Pack Labelling & Mandatory Fortification", "Strict KEBS monitoring of fortified maize flour, wheat flour, cooking oil, and iodized salt coincides with global/East African public-health moves toward warning labels on excess sugar, sodium, and trans fats."],
            ["E-Commerce Food Delivery & Influencer Claims", "Online cloud kitchens, WhatsApp meal prep services, and social-media supplement marketers fall squarely under Cap 254 adulteration/claims bans, Consumer Protection Act disclosure duties, and KNDI unauthorized-practice enforcement."],
            ["Artificial Intelligence & Court-Annexed ADR", "Algorithmic diet-planning apps create unresolved liability boundaries between software vendors and supervising dietitians, while court-annexed mediation offers faster commercial contract settlement."],
        ],
        col_widths_mm=[48, 122],
        font_size=8.0,
    )

    hb.add_h2("12.2 Operational Challenges Arising from Emerging Legal Trends")
    bul(hb, [
        "Multi-Agency Licensing Overlap & Compliance Cost: Startup food entrepreneurs juggle separate permits, fees, and inspections across County Trade, County Public Health, KEBS, NEMA, DOSHS, PPB, and KNDI.",
        "Proliferation of Unlicensed Online Practitioners: Self-styled online 'nutrition coaches' selling unverified herbal slimming teas or miracle diabetes diets undermine patient safety and fair competition.",
        "Digital Infrastructure & Privacy Gaps: Smaller clinics frequently transmit client lab sheets over unencrypted consumer chat tools without Data Protection Act consent notices.",
        "Slow Awareness of Statutory Updates: Rapidly revised KEBS standards, Finance Act fee adjustments, and East African Community (EAC) harmonized food rules leave small processors exposed to accidental non-compliance.",
    ], style="dash")

    hb.add_h2("12.3 Practical Coping Strategies for Nutrition Practitioners")
    bul(hb, [
        "Institutionalize Informed Consent & Encrypted EMRs: Adopt written Data Protection Act client consent templates, password-protected nutrition databases, and clear tele-nutrition scope disclaimers.",
        "Prioritize Continuous Legal CPD & Regulatory Subscriptions: Track Kenya Gazette legal notices, KNDI circulars, KEBS fortification updates, and ODPC compliance checklists.",
        "Strengthen Association Advocacy & Cooperative Pooling: Channel SME food enterprises into co-operatives sharing central KEBS lab testing and accredited kitchens, while engaging county governments through KNDI chapters to advocate unified single-window eCitizen licensing.",
    ], style="check")

    hb.add_summary_box([
        "Emerging legal priorities in Kenya include Data Protection Act (2019) health privacy, SHIF clinical reimbursement rules, online food/supplement accountability, and mandatory fortification oversight.",
        "Structured consent forms, ongoing legal CPD, and cooperative/association advocacy turn compliance challenges into sustainable practice trust.",
    ])
    prac(hb, [
        "Conduct a field audit of five online Kenyan meal-delivery or nutrition-supplement platforms evaluating compliance with Data Protection consent, Cap 254 labelling, and KNDI licensing.",
        "Host a group seminar proposing practical policy reforms to simplify multi-agency licensing for young Kenyan nutrition entrepreneurs.",
    ])
    hb.add_review_box([
        "Identify three emerging legal trends currently reshaping digital nutrition counselling and packaged food retail in Kenya.",
        "Discuss three compliance challenges faced by small Kenyan food enterprises and propose concrete coping strategies.",
    ])

    hb.save(OUT)


if __name__ == "__main__":
    main()
