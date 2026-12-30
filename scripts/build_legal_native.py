"""Build KNEC 19.1.0 Legal Aspects of Nutrition and Dietetics — Balanced, Post-2010 Authoritative Edition."""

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
OUT = ROOT / "materials/PENDING_REVIEW_TIER1/Legal Aspects of Nutrition and Dietetics.docx"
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
    txt = re.sub(r"\bCap\.\s*(\d+)", r"Cap \1", txt, flags=re.I)
    txt = re.sub(r"Section\s+3\s*\(\s*1\s*\)\s*\(\s*c\s*\)", "Section 3(1)(c)", txt, flags=re.I)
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
        ("Davey V. Hurrow", "Davey v. Harrow"),
        ("Conturier V. Hastie", "Couturier v. Hastie"),
        ("Scott V. Littledole", "Scott v. Littledale"),
        ("Krall V. Henry", "Krell v. Henry"),
        ("Dulien v. White", "Dulieu v. White"),
        ("MsuriMuhhiddin", "Msuri Muhhiddin"),
        ("De Minimus Non CuratLex", "De Minimis Non Curat Lex"),
        ("De Minimis Non CuratLex", "De Minimis Non Curat Lex"),
        ("actiopersonalismoritur cum persona", "actio personalis moritur cum persona"),
        ("UberrimaeFidei", "Uberrimae Fidei"),
        ("STANDARD/CRITERIA FOR PATENTRY", "Standard and Criteria for Patentability"),
        ("PATENTRY", "PATENTABILITY"),
        ("rincipally over ccreative", "principally over creative"),
        ("Itis the relationship", "It is the relationship"),
        ("grante or declined", "granted or declined"),
        ("agree remuneration", "agreed remuneration"),
        ("statuary torts", "statutory torts"),
        ("Workmen’s Compensation Act", "Work Injury Benefits Act (WIBA 2007)"),
        ("Workmen's Compensation Act", "Work Injury Benefits Act (WIBA 2007)"),
        ("Factories Act", "Occupational Safety and Health Act (OSHA 2007)"),
        ("local authorities", "county governments and statutory agencies"),
        ("concerned minister", "responsible Cabinet Secretary"),
        ("the minister", "the Cabinet Secretary"),
        ("Kshs.", "KES "),
        ("Kshs", "KES "),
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
            # Split cleanly on semicolons or word limits without exceeding 55 words
            parts = [pt.strip() for pt in chunk.split(";") if pt.strip()]
            if len(parts) > 1 and all(len(pt.split()) <= max_words for pt in parts):
                for idx_p, pt in enumerate(parts):
                    final.append(pt + ("" if pt.endswith((".", "!", "?")) else "."))
            else:
                for k in range(0, len(wds), max_words):
                    seg = " ".join(wds[k : k + max_words])
                    final.append(seg)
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
        if len(cx.split()) > 55:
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
    """Extract substantive content from source DOCX while stripping preview stubs and noise."""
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

    out: list[tuple[str, str]] = []
    i = 0
    while i < len(raw_items):
        pi, p_obj, cx = raw_items[i]
        st = p_obj.style.name if p_obj.style else ""
        is_lst = is_list_para(p_obj)
        if not st.startswith("Heading") and len(cx.split()) <= 10 and not cx.endswith(".") and ("(" not in cx or cx.startswith("(")):
            j = i
            while j < len(raw_items) and len(raw_items[j][2].split()) <= 12 and not raw_items[j][2].endswith(".") and not (raw_items[j][1].style.name or "").startswith("Heading"):
                j += 1
            if j - i >= 5 and j < len(raw_items):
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


def emit_stream(
    hb: BrightPathHandbook,
    topic_num: int,
    h2_start: int,
    stream: list[tuple[str, str]],
    seen_h2: set[str] | None = None,
    promote_h2: bool = True,
) -> int:
    """Emit parsed stream with guaranteed sequential X.Y numbering or demoted H3s inside authored X.Y sections."""
    if seen_h2 is None:
        seen_h2 = set()
    bul_buf: list[str] = []
    h2_idx = h2_start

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
            ct = heading_title(val).rstrip(":")
            norm = ct.upper()
            # Small sub-topic headings stay H3 so L2 X.Y stays high-level and uncluttered
            if not promote_h2 or HEADING_KW_RE.match(ct) or len(ct.split()) <= 2:
                hb.add_h3(ct)
            elif norm in seen_h2:
                hb.add_h3(ct)
            else:
                seen_h2.add(norm)
                h2_idx += 1
                hb.add_h2(f"{topic_num}.{h2_idx}  {norm}")
        elif kind == "H3":
            ct = clean(val).rstrip(":")
            if HEADING_KW_RE.match(ct):
                hb.add_h4(ct)
            else:
                hb.add_h3(ct)
        elif kind == "CASE":
            if idx + 1 < len(stream) and stream[idx + 1][0] == "PARA":
                p(hb, stream[idx + 1][1], bold_lead=f"Case Precedent ({val}):")
                idx += 2
                continue
            else:
                p(hb, f"Key Legal Authority: {val}.")
        elif kind == "PARA":
            m = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,38})\s*[–\-:]\s+(.{15,})$", val)
            if m and len(m.group(1).split()) <= 5 and "=" not in m.group(1):
                p(hb, m.group(2).strip(), bold_lead=m.group(1).strip() + ":")
            else:
                p(hb, val)
        idx += 1
    flush()
    return h2_idx


def main() -> None:
    src = Document(str(SRC_DOCX))
    syl = json.loads(SYL_PATH.read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "19.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    hb = BrightPathHandbook(
        unit_code="19.1.0",
        unit_title="Legal Aspects of Nutrition and Dietetics",
        module_label="Module I",
        subtitle="Complete Digital Study Notes",
        hours_text="44 Nominal Hours (30 Theory / 14 Practical)",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    p(
        hb,
        "Legal Aspects of Nutrition and Dietetics equips diploma trainees with practical mastery of Kenyan constitutional, "
        "judicial, tortious, contractual, employment, business enterprise, food-safety, public health, insurance, intellectual property, "
        "and regulatory licensing law governing nutrition and dietetics under KNEC Diploma Unit 19.1.0.",
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Explain the sources of Kenyan law and the post-2010 organization and jurisdiction of Kenyan courts and tribunals.",
        "Apply principles of tort, contract, employment law, business enterprise, insurance, and intellectual property to nutrition ventures.",
        "Enforce compliance with Cap 242, Cap 254, Cap 505, Food Hygiene Regulations, KNDI Act 2007, OSHA 2007, and EMCA.",
        "Navigate county government permitting, KNDI practitioner/facility licensing, and administrative natural justice safeguards.",
    ])
    hb.add_h2("KNEC 19.1.0 Curriculum Structure")
    hb.add_table_caption("KNEC Syllabus Topic Allocation for Unit 19.1.0 (44 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [[s["code"], s["title"], f"{s['theory_hours']}T / {s['practical_hours']}P ({s['theory_hours'] + s['practical_hours']}h)"] for s in unit["sub_modules"]],
        col_widths_mm=[26, 108, 36],
        font_size=8.4,
    )

    # ------------------------------------------------------------------
    # TOPIC 1: 19.1.01 SOURCES OF KENYA LAW (~3,800w, clean L2 1.1..1.5)
    # ------------------------------------------------------------------
    opener(hb, 1, subs[1], "Topic 1: Sources of Kenya Law")
    hb.add_figure(ASSETS / "fig1_1_sources_kenya_law.png",
                  "Figure 1.1: Hierarchy flowchart of the sources of Kenyan law under Constitution 2010 and Judicature Act (Cap 8).")
    seen1: set[str] = set()
    hb.add_h2("1.1  MEANING, CLASSIFICATION AND FUNCTIONS OF LAW")
    # Extract substantive meaning, law vs morality, classification & civil vs criminal (trimming repetitive double jurist blocks P156..169)
    s1_a = extract_source_stream(src, 140, 246, drop_ranges=[(156, 170), (231, 246)])
    emit_stream(hb, 1, 1, s1_a, seen_h2=seen1, promote_h2=False)

    hb.add_h2("1.2  THE CONSTITUTION 2010 AND LEGISLATION (PRIMARY & DELEGATED)")
    # Focus Constitution & Parliamentary Acts (trimming redundant judicial control repetition while keeping Parliamentary + Ultra Vires controls)
    s1_b = extract_source_stream(src, 250, 339, drop_ranges=[(292, 301), (322, 326)])
    emit_stream(hb, 1, 2, s1_b, seen_h2=seen1, promote_h2=False)
    bul(hb, [
        "Supremacy Clause (Art. 2(1) & 2(4)): All nutrition statutes, county laws, and institutional manuals derive authority from the Constitution 2010; inconsistent rules are void.",
        "Right to Food, Water & Health (Art. 43): Guarantees every person access to adequate safe food, clean potable water, and healthcare.",
        "Consumer Rights (Art. 46): Entitles consumers to safe quality food and truthful nutrient, ingredient, and expiry disclosures.",
        "Statutory Instruments Act (2013): Requires all Cabinet Secretary nutrition regulations to undergo public participation, tabling in Parliament, and publication in the Kenya Gazette.",
    ], style="check")

    hb.add_h2("1.3  COMMON LAW, EQUITY AND THE TWELVE MAXIMS OF EQUITY")
    s1_c = extract_source_stream(src, 339, 360)
    emit_stream(hb, 1, 3, s1_c, seen_h2=seen1, promote_h2=False)
    hb.add_table_caption("Table 1.1: The Twelve Maxims of Equity and Their Legal Meanings")
    hb.add_table(
        ["Maxim of Equity", "Core Rule & Key Authority"],
        [
            ["1. He who seeks equity must do equity", "A claimant seeking equitable relief must act fairly toward the opposing party now and in the future."],
            ["2. He who comes to equity must come with clean hands", "Past misconduct directly connected to the transaction bars equitable relief (Jones v Lenthal; Loughran)."],
            ["3. Equality is equity", "Where rival claimants hold uncertain shares (e.g., joint property or trusts), equity divides equally."],
            ["4. Equity looks to intent rather than form", "Substance overrides rigid technical wording, allowing contract rectification and relief from unfair penalties."],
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

    hb.add_h2("1.4  CUSTOMARY LAW, ISLAMIC LAW AND JUDICIAL PRECEDENT (CASE LAW)")
    s1_d = extract_source_stream(src, 434, 526, drop_ranges=[(495, 526)])
    emit_stream(hb, 1, 4, s1_d, seen_h2=seen1, promote_h2=False)
    bul(hb, [
        "Benefits of Judicial Precedent: Guarantees certainty, predictability, equality before the law, and practical time efficiency for recurring commercial and clinical disputes.",
        "Limits of Precedent: Creates rigidity if outdated rulings linger, produces bulky case digests, and allows courts to distinguish facts narrowly.",
    ], style="dot")

    hb.add_h2("1.5  INTERNATIONAL TREATIES AND CONVENTIONS (ART. 2(5)–(6))")
    p(hb, "Under Articles 2(5) and 2(6) of the Constitution of Kenya 2010, the general rules of international law and every treaty or convention ratified by Kenya automatically form part of Kenyan law:")
    bul(hb, [
        "WHO International Code of Marketing of Breast-Milk Substitutes (1981): Domesticated through Kenya's Breast Milk Substitutes (Regulation and Control) Act 2012 safeguarding infant nutrition.",
        "Codex Alimentarius Commission Standards: Global FAO/WHO benchmarks for food contaminants, aflatoxin tolerances, and fortification adopted by KEBS.",
        "WTO TRIPS Agreement & Paris Convention: Binding international IP treaties protecting Kenyan trademarks, food patents, and geographical indications.",
    ], style="diamond")
    hb.add_summary_box([
        "Law enforces social order, distinguishes criminal public offences from civil private wrongs, and derives supreme validity from the Constitution of Kenya 2010.",
        "Under the Constitution and Judicature Act (Cap 8), Kenyan law integrates primary Acts, delegated legislation, ratified treaties, common law, equity, case law, African customary law, and Islamic law.",
    ])
    prac(hb, [
        "Draw an annotated hierarchy chart mapping all sources of Kenyan law from Constitution 2010 down to subordinate county by-laws.",
        "Prepare a short report identifying two Kenyan nutrition Acts of Parliament and two ratified international treaties relevant to clinical nutrition.",
    ])
    hb.add_review_box([
        "Distinguish criminal wrongs from civil wrongs across parties, burden of proof, and court remedies.",
        "Explain parliamentary and judicial controls over delegated legislation (substantive vs. procedural ultra vires).",
        "State six maxims of equity and explain the three statutory limits on African customary law under Cap 8.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 2: 19.1.02 JUDICIARY (~1,600w, clean L2 2.1..2.4)
    # ------------------------------------------------------------------
    opener(hb, 2, subs[2], "Topic 2: Judiciary")
    hb.add_figure(ASSETS / "fig2_1_kenya_courts_2010.png",
                  "Figure 2.1: Structure and appellate pathway of Superior Courts, Subordinate Courts, and Specialized Tribunals in Kenya.")
    hb.add_h2("2.1  MEANING, INDEPENDENCE AND GUIDING PRINCIPLES OF THE JUDICIARY")
    p(hb, "The Judiciary is the constitutional arm of the Republic of Kenya entrusted with interpreting statutes, resolving civil and criminal disputes, checking legislative and executive excess, and protecting fundamental rights under Chapter 10 (Articles 159–173) of the Constitution of Kenya 2010.")
    p(hb, "Article 159(2) commands all courts and tribunals to uphold five principles: (a) justice shall be done to all irrespective of status; (b) justice shall not be delayed; (c) alternative dispute resolution (ADR)—reconciliation, mediation, arbitration, and traditional mechanisms—shall be promoted; (d) justice shall be administered without undue regard to procedural technicalities; and (e) constitutional values must always be protected.", bold_lead="Guiding Principles (Art. 159):")
    p(hb, "Judges and magistrates enjoy decisional independence, constitutional security of tenure, and independent budgetary funding via the Judiciary Fund managed by the Judicial Service Commission (JSC), chaired by the Chief Justice.", bold_lead="Judicial Independence:")

    hb.add_h2("2.2  CLASSIFICATION OF JUDICIAL JURISDICTION")
    bul(hb, [
        "Original Jurisdiction: Power of a court to hear and decide a case at first instance (e.g., Magistrates' Courts trying Cap 254 adulteration charges or the High Court hearing Article 43 right-to-food petitions).",
        "Appellate Jurisdiction: Authority of a superior court to review and uphold, vary, or set aside decisions of a lower court or statutory tribunal.",
        "Supervisory & Judicial Review Jurisdiction: High Court power under Article 165(6) to check subordinate courts and licensing bodies (KNDI, KEBS, County Health Boards) against illegality, irrationality, or procedural unfairness.",
        "Pecuniary & Territorial Jurisdiction: Statutory monetary caps (up to KES 20 million for Chief Magistrates under the Magistrates' Courts Act 2015) and geographic county assignment.",
    ], style="diamond")

    hb.add_h2("2.3  ROLES AND JURISDICTION OF KENYAN COURTS AND TRIBUNALS")
    hb.add_table_caption("Table 2.1: Structure, Constitutional Basis, and Nutrition Practice Jurisdiction of Kenyan Courts")
    hb.add_table(
        ["Court / Forum", "Constitutional / Statutory Basis", "Composition & Core Jurisdiction in Nutrition Practice"],
        [
            ["Magistrates' Courts", "Art. 169(1)(a); Magistrates' Courts Act (2015)", "Five ranks (Chief Magistrate down to Resident Magistrate; pecuniary civil ceiling KES 20M down to KES 5M). Try daily Cap 242, Cap 254, Cap 505 food offences and catering contract debts."],
            ["Kadhis' Courts", "Art. 170; Kadhis' Courts Act (Cap 11)", "Chief Kadhi and Kadhis. Determine Muslim personal status, marriage, divorce, and inheritance disputes where ALL parties profess Islam and consent to jurisdiction."],
            ["High Court", "Art. 165", "Unlimited original civil/criminal jurisdiction; interprets Constitution & Bill of Rights; hears Magistrates'/tribunal appeals; issues Certiorari, Prohibition, and Mandamus over KNDI/NEMA/County closures."],
            ["ELRC & ELC", "Art. 162(2)(a)–(b)", "Superior courts equal in status to High Court. ELRC hears unfair dismissal, severance, and OSHA 2007 workplace claims; ELC resolves EMCA food-plant effluent and commercial lease title disputes."],
            ["Court of Appeal", "Art. 164", "Led by elected President; normally sits in benches of 3 Judges (5 in major appeals). Strictly appellate review from High Court, ELRC, and ELC."],
            ["Supreme Court", "Art. 163", "Chief Justice, Deputy CJ, and 5 Judges. Apex precedent-binding court (Art. 163(7)); exclusive presidential petition jurisdiction, constitutional/public-importance appeals, and government advisory opinions."],
            ["Tribunals & ADR", "Art. 169(1)(d) & Art. 159(2)(c)", "KNDI Disciplinary Committee, National Environment Tribunal, Business Premises Rent Tribunal, and court-annexed mediation providing rapid specialist settlement."],
        ],
        col_widths_mm=[34, 46, 90],
        font_size=7.9,
    )

    hb.add_h2("2.4  COURT OFFICERS AND CIVIL VS. CRIMINAL NUTRITION PROCEEDINGS")
    p(hb, "Fair adjudication relies on distinct judicial and prosecutorial officers acting within clear evidentiary thresholds:")
    bul(hb, [
        "Judicial & Court Officers: Chief Justice (head of Judiciary), Judges, Magistrates, Kadhis, Court Registrars (taxation of costs & case administration), and Court Bailiffs/Auctioneers (decree execution).",
        "Prosecution & Legal Counsel: The Office of the Director of Public Prosecutions (ODPP) institutes criminal charges under Cap 254/242 on behalf of the Republic ('R v Accused' — proof beyond reasonable doubt), while the Attorney General represents government agencies in civil suits.",
        "Civil vs. Criminal Standard: Civil catering contract, clinic lease, or negligence claims run between private parties ('Plaintiff v Defendant') on a balance of probabilities, awarding damages or injunctions rather than fines or imprisonment.",
    ], style="check")
    hb.add_summary_box([
        "Chapter 10 of the Constitution 2010 organizes Kenya's courts cleanly into Superior Courts (Supreme Court, Court of Appeal, High Court, ELRC, ELC) and Subordinate Courts (Magistrates', Kadhis', Courts Martial, Tribunals).",
        "Knowing exact pecuniary caps, subject-matter exclusivity, and appellate pathways prevents nutrition, workplace, or environmental disputes from being dismissed for want of jurisdiction.",
    ])
    prac(hb, [
        "Sketch an organizational flowchart of Kenya's Judiciary showing appeal routes from a Sub-County Magistrates' Court or Tribunal up to the Supreme Court.",
        "Observe a live Magistrates' Court or Tribunal session and compile a brief report summarizing officer roles, burden of proof, and procedures observed.",
    ])
    hb.add_review_box([
        "State five constitutional principles guiding the Kenyan Judiciary under Article 159(2).",
        "Compare the jurisdictions of Magistrates' Courts, Kadhis' Courts, the High Court, and the Employment and Labour Relations Court.",
        "Explain three jurisdictions reserved exclusively or finally to the Supreme Court of Kenya under Article 163.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 3: 19.1.03 THE LAW OF TORT (~4,200w, clean L2 3.1..3.6)
    # ------------------------------------------------------------------
    opener(hb, 3, subs[3], "Topic 3: The Law of Tort")
    seen3: set[str] = set()
    hb.add_h2("3.1  MEANING, ELEMENTS AND FUNDAMENTAL TORT MAXIMS")
    s3_a = extract_source_stream(src, 1640, 1691)
    emit_stream(hb, 3, 1, s3_a, seen_h2=seen3, promote_h2=False)

    hb.add_h2("3.2  GENERAL DEFENCES AND LEGAL CAPACITY IN TORT")
    s3_b = extract_source_stream(src, 1691, 1779, drop_ranges=[(1692, 1702)])
    emit_stream(hb, 3, 2, s3_b, seen_h2=seen3, promote_h2=False)

    hb.add_h2("3.3  TRESPASS TO LAND, PERSON AND GOODS")
    p(hb, "Trespass protects physical integrity of property and the human body without requiring proof of actual financial damage (actionable per se):")
    p(hb, "Trespass to land is direct, unjustifiable interference with another's lawful land possession—by wrongful entry, remaining after licence expiry, or placing/projecting objects onto premises (Kelsen v Imperial Tobacco Co.). Statutory entry by a Public Health Officer under Cap 242, necessity, and licence are valid defences; remedies include damages, ejection, and injunction.", bold_lead="Trespass to Land:")
    s3_c = extract_source_stream(src, 1838, 1866)
    emit_stream(hb, 3, 3, s3_c, seen_h2=seen3, promote_h2=False)

    hb.add_h2("3.4  NUISANCE (PRIVATE VS. PUBLIC NUISANCE)")
    p(hb, "Nuisance governs continuous unlawful interference with premises enjoyment or public health comfort—especially relevant when commercial kitchens emit smoke, grease odours, or untreated wastewater:")
    bul(hb, [
        "Private Nuisance: Unreasonable ongoing interference with a neighbour's use of land. Sensitive trades receive no special shield (Robinson v Kilvert), but malicious harassment forfeits 'reasonable use' defences (Hollywood Silver Fox Farm v Emmett).",
        "Public Nuisance: Endangers health, safety, or comfort of the wider public (e.g., dumping slaughterhouse blood into streams), prosecuted criminally by the ODPP or actionable civilly on proof of special loss.",
        "Defences & Remedies: Defences cover triviality (de minimis), statutory authority, prescription (20 years), and general defences; remedies include self-help abatement, injunctions (Christie v Davey), and damages.",
    ], style="dot")

    hb.add_h2("3.5  NEGLIGENCE, RES IPSA LOQUITUR AND VICARIOUS LIABILITY")
    s3_d = extract_source_stream(src, 1930, 1988)
    emit_stream(hb, 3, 5, s3_d, seen_h2=seen3, promote_h2=False)
    hb.add_callout("Applying Tort Law in Clinical Nutrition & Food Premises", [
        "Under Donoghue v Stevenson (1932), sealed food manufacturers and institutional kitchens owe consumers a non-delegable duty of care against foreign objects, microbial toxins, or mislabelled allergens.",
        "Hospital employers bear vicarious liability for negligent enteral feed formulation or dietary miscalculation committed by employed nutritionists in the course of employment.",
    ], accent_hex="092B68", fill_hex="EFF6FF")

    hb.add_h2("3.6  DEFAMATION, PASSING OFF, MALICIOUS FALSEHOOD AND LIMITATION")
    s3_e = extract_source_stream(src, 1988, 2070)
    emit_stream(hb, 3, 6, s3_e, seen_h2=seen3, promote_h2=False)

    hb.add_summary_box([
        "Tortious liability arises from breach of a legal duty fixed by law rather than prior contract, redressing victims via unliquidated damages or injunctions.",
        "Nutrition practitioners must master all seven general defences, capacity limits, negligence (duty, breach, damage, res ipsa loquitur), trespass, nuisance, defamation, and passing off.",
    ])
    prac(hb, [
        "Research one East African res ipsa loquitur or food-contamination negligence case and summarize the three elements proven in court.",
        "Analyze which tort defences shield a County Public Health Officer seizing unsafe fortified flour inside a retail shop.",
    ])
    hb.add_review_box([
        "Contrast damnum sine injuria with injuria sine damno using decided authority (Mogul Steamship vs. Ashby v White).",
        "State seven general defences in tort and discuss legal capacity limits affecting minors, corporations, and the State.",
        "Explain the three legal ingredients of negligence and distinguish slander from libel in commercial food defamation.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 4: 19.1.04 THE LAW OF CONTRACT (~4,500w, clean L2 4.1..4.6)
    # ------------------------------------------------------------------
    opener(hb, 4, subs[4], "Topic 4: The Law of Contract")
    seen4: set[str] = set()
    hb.add_h2("4.1  ESSENTIALS AND CLASSIFICATION OF CONTRACTS")
    s4_a = extract_source_stream(src, 885, 984, drop_ranges=[(963, 977)])
    emit_stream(hb, 4, 1, s4_a, seen_h2=seen4, promote_h2=False)

    hb.add_h2("4.2  OFFER, INVITATION TO TREAT, ACCEPTANCE AND TERMS")
    p(hb, "A binding nutrition supply or clinic service contract requires an unequivocal offer matched by unconditional mirror-image acceptance:")
    bul(hb, [
        "Offer vs. Invitation to Treat: An offer is a clear willingness to be bound immediately upon acceptance (Carlill v Carbolic Smoke Ball Co.). Shop-shelf price displays (Pharmaceutical Society v Boots), tenders, and menu catalogues are invitations to treat—inviting customers to make offers.",
        "Termination of Offer: An offer ends through rejection or counter-offer (Hyde v Wrench), lapse of specified or reasonable time, revocation communicated before acceptance (Byrne v Van Tienhoven), death, or failure of a condition precedent.",
        "Rules of Acceptance: Acceptance must mirror the offer strictly, be communicated clearly (silence is not acceptance: Felthouse v Bindley), and—where post is authorized—takes effect upon proper posting (Adams v Lindsell).",
        "Contractual Terms (Conditions vs. Warranties): A Condition goes to the root of the agreement (e.g., delivering Grade 1 fortified maize rather than mouldy grain), entitling repudiation plus damages; a Warranty is collateral (e.g., delayed outer-carton branding), entitling damages only.",
    ], style="check")

    hb.add_h2("4.3  CONSIDERATION, PRIVITY AND INTENTION TO CREATE LEGAL RELATIONS")
    p(hb, "Consideration is the price paid in legal value for another's promise (Currie v Misa: a right, interest, profit, or detriment suffered). Consideration must be real and sufficient—need not match market value (Alliance Bank v Broom)—move from the promisee, be lawful, and cannot be a past completed act (Roscorla v Thomas) unless performed at the promisor's implied request (Lampleigh v Brathwait). Executed consideration is performed immediately upon acceptance, while executory consideration comprises mutual future promises.")
    p(hb, "Under the Doctrine of Privity of Contract, only parties who furnish consideration may sue or be sued on an agreement (Tweddle v Atkinson), subject to statutory exceptions including agency, negotiable instruments, trusts, and third-party insurance claims.", bold_lead="Privity of Contract:")
    p(hb, "Commercial food procurement and clinic service contracts carry a strong presumption of intention to create legal relations unless explicitly labelled 'binding in honour only', whereas domestic family arrangements are presumed social (Balfour v Balfour) unless spouses are formally separating in writing (Merritt v Merritt).", bold_lead="Intention to Create Legal Relations:")

    hb.add_h2("4.4  CONTRACTUAL CAPACITY (MINORS, CORPORATIONS AND SPECIAL PARTIES)")
    s4_cap = extract_source_stream(src, 1085, 1136, drop_ranges=[(1085, 1088)])
    emit_stream(hb, 4, 4, s4_cap, seen_h2=seen4, promote_h2=False)

    hb.add_h2("4.5  VITIATING FACTORS (MISTAKE, MISREPRESENTATION, DURESS AND ILLEGALITY)")
    s4_vit = extract_source_stream(src, 1137, 1208, drop_ranges=[(1137, 1143)])
    emit_stream(hb, 4, 5, s4_vit, seen_h2=seen4, promote_h2=False)

    hb.add_h2("4.6  DISCHARGE OF CONTRACT AND REMEDIES FOR BREACH")
    s4_dis = extract_source_stream(src, 1209, 1302, drop_ranges=[(1209, 1215), (1260, 1266)])
    emit_stream(hb, 4, 6, s4_dis, seen_h2=seen4, promote_h2=False)

    hb.add_summary_box([
        "A valid contract requires definite offer, unconditional acceptance, real consideration, intention to create legal relations, legal capacity, genuine consent, and lawful object.",
        "Contracts vitiated by operative mistake, misrepresentation, duress, undue influence, or illegality are void or voidable; discharge unlocks damages, quantum meruit, specific performance, injunction, or rescission.",
    ])
    prac(hb, [
        "Inspect an institutional food-supply contract, a staff service agreement, and a kitchen equipment lease to identify offer, consideration, conditions/warranties, and termination clauses.",
    ])
    hb.add_review_box([
        "Distinguish an offer from an invitation to treat with reference to Pharmaceutical Society v Boots and Carlill v Carbolic Smoke Ball Co.",
        "Explain contractual capacity rules protecting minors across binding, voidable, and void contracts.",
        "Contrast fraudulent, negligent, and innocent misrepresentation and describe five remedies for breach of contract.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 5: 19.1.05 CONTRACT OF EMPLOYMENT (~2,300w, 100% current post-2007 Kenyan law!)
    # ------------------------------------------------------------------
    opener(hb, 5, subs[5], "Topic 5: Contract of Employment")
    hb.add_h2("5.1  MEANING AND DISTINGUISHING TESTS OF AN EMPLOYMENT CONTRACT")
    p(hb, "In Kenya, employment relationships are governed by the Employment Act (No. 11 of 2007), the Labour Institutions Act (2007), the Labour Relations Act (2007), Article 41 of the Constitution of Kenya 2010 (Fair Labour Practices), OSHA 2007, and WIBA 2007. A contract of employment ('contract of service') creates an employer-employee relationship, distinct from an independent contractor ('contract for services') supplying freelance dietary consulting.")
    bul(hb, [
        "Control Test: Assesses whether the hospital or plant directs not only WHAT nutrition task is performed, but HOW, when, and where work happens (Yewens v Noakes).",
        "Integration / Organization Test: Checks whether the dietitian forms an integral permanent part of clinical ward operations rather than an external occasional specialist (Stevenson, Jordan & Harrison v Macdonald).",
        "Economic Reality / Multiple Test: Evaluates regular monthly salary vs. invoiced fees, statutory PAYE/NSSF/SHIF deductions, clinic-supplied anthropometry tools, and right to delegate.",
    ], style="diamond")

    hb.add_h2("5.2  TYPES OF EMPLOYMENT CONTRACTS IN KENYA")
    bul(hb, [
        "Permanent / Indefinite Contract: Continues indefinitely until lawfully terminated by notice, retirement, resignation, redundancy, or summary dismissal for gross misconduct.",
        "Fixed-Term Contract: Runs for a definite calendar period or specific funded nutrition project (e.g., 2-year NGO ASAL emergency contract) expiring automatically on the end date without notice unless renewed.",
        "Casual Employment (Sec. 2 & Sec. 37): Engagement paid daily with no guarantee of continuity beyond 24 hours; under Section 37, a casual employee working continuously for over 1 month (or cumulatively >= 3 months) automatically converts into a permanent term-contract employee entitled to full notice and leave.",
        "Probationary Contract (Sec. 42): Written trial engagement not exceeding 6 months (extendable once by mutual agreement up to 12 months); terminable on at least 7 days written notice or pay in lieu, though constitutional Art. 41 fair reasons still apply.",
        "Apprenticeship / Indentured Learnership & Piece-Work: Structured skill-training contracts for nutrition interns alongside output-based kitchen or packaging engagements.",
    ], style="dot")

    hb.add_h2("5.3  DUTIES OF EMPLOYER AND EMPLOYEE")
    hb.add_table_caption("Table 5.1: Reciprocal Common-Law and Statutory Duties in Nutrition Employment")
    hb.add_table(
        ["Duties of the Employer (Hospital / Food Plant)", "Duties of the Employee (Nutritionist / Dietitian)"],
        [
            ["Provide agreed work and pay agreed wages on time in Kenyan currency without unlawful deductions (Part IV).", "Render faithful, personal, diligent service (no unauthorized delegation to trainees)."],
            ["Issue written Section 10 particulars within 2 months of hiring and maintain statutory registers.", "Exercise reasonable professional skill, dietetic precision, and due care in MNT calculations."],
            ["Maintain safe premises, PPE, machine guards, and WIBA 2007 injury cover.", "Obey lawful and reasonable supervisory instructions within clinical/KNDI scope."],
            ["Indemnify employees for legitimate costs or liabilities incurred in lawful duty.", "Protect confidential patient nutritional charts, medical records, and proprietary food recipes."],
            ["Provide clean water, sanitary facilities, medical attention when ill, and statutory leave.", "Account honestly for hospital equipment, therapeutic milks (F-75/F-100), and petty cash."],
        ],
        col_widths_mm=[85, 85],
        font_size=8.0,
    )

    hb.add_h2("5.4  STATUTORY TERMS, LEAVE AND CONSTITUTIONAL EQUALITY RIGHTS")
    p(hb, "Part III, IV, V, and VII of the Employment Act (2007) embed mandatory minimum terms into every Kenyan contract that no employer can legally contract out of:")
    bul(hb, [
        "Wages, Payslips & Housing (Sec. 17–20 & Sec. 31): Pay at least Gazetted Regulation of Wages minimum rates under the Labour Institutions Act; provide itemized payslips; supply reasonable housing or pay a cash house allowance (commonly 15% of basic pay).",
        "Working Hours, Rest & Overtime (Sec. 27): Standard maximum normal week is 52 hours (45 hours in urban general orders), minimum 1 full rest day per 7 days, and statutory overtime pay (1.5x normal weekday rate; 2.0x rest days and public holidays).",
        "Annual Paid Leave (Sec. 28): Minimum 21 working days of paid annual leave after every 12 consecutive months of service (pro-rated 1.75 days/month after 2 months).",
        "Maternity, Paternity & Pre-Adoptive Leave (Sec. 29): Female employees receive 3 MONTHS maternity leave with full pay WITHOUT forfeiting annual leave, and are protected against pregnancy dismissal. Male employees receive 2 WEEKS paid paternity leave; pre-adoptive parents receive 1 month paid leave.",
        "Sick Leave (Sec. 30): After 2 consecutive months of service, an employee is entitled to up to 7 days sick leave with full pay and 7 days with half pay per 12-month period upon presenting a medical certificate.",
        "Public Holidays (Cap 110): Full paid time off on gazetted Kenyan national holidays (New Year, Good Friday, Easter Monday, Labour Day, Madaraka Day, Utamaduni Day, Mashujaa Day, Jamhuri Day, Christmas, Boxing Day, and Eid-ul-Fitr / Eid-ul-Adha as gazetted).",
        "Child Protection & Equality (Art. 27 & Sec. 5 & Children Act 2022): Strictly bans worst forms of child labour and prohibits workplace discrimination based on gender, pregnancy, HIV status, disability, religion, or ethnicity.",
    ], style="check")

    hb.add_h2("5.5  TERMINATION, SUMMARY DISMISSAL, REDUNDANCY AND ELRC REMEDIES")
    bul(hb, [
        "Termination by Notice (Sec. 35): Daily/casual contracts end at day's close; weekly contracts on 1 week notice; monthly contracts require 28 days (or 1 month) written notice or pay in lieu.",
        "Summary Dismissal for Gross Misconduct (Sec. 44): Immediate termination without notice is justified for absenting from work without leave, intoxication on duty, wilful neglect of patient feeds, abusive violence, theft/fraud of therapeutic stock, or arrest over cognizable offences for >14 days.",
        "Mandatory Fair Hearing Procedure (Sec. 41): Even in gross misconduct, the employer MUST explain specific allegations in a language understood by the employee, allow accompaniment by a colleague or shop-floor representative, and hear representations before deciding dismissal.",
        "Unfair Termination & Remedies (Sec. 45 & 49): Lacking valid reason OR procedural fairness renders termination unfair, entitling the Employment and Labour Relations Court (ELRC) to award notice pay, unpaid leave, up to 12 months gross wage compensation, reinstatement, or re-engagement plus mandatory Certificate of Service (Sec. 51).",
        "Redundancy (Sec. 40): Bona fide operational restructuring requires 1-month written notice to the union/employee AND local Labour Officer, objective selection criteria ('last in, first out' weighted by skill), cash payment of pending leave, notice pay, and minimum 15 days severance pay for each completed year of service.",
    ], style="dash")

    hb.add_h2("5.6  ESSENTIAL CLAUSES WHEN DRAFTING A NUTRITIONIST EMPLOYMENT CONTRACT")
    hb.add_table_caption("Table 5.2: Mandatory Particulars for Drafting an Employment Contract (Sec. 10, Employment Act 2007)")
    hb.add_table(
        ["Contract Clause", "Mandatory Legal Particulars"],
        [
            ["Parties & Job Description", "Full employer legal name/address, employee National ID, job title (e.g., Clinical Nutritionist), active KNDI licence requirement, and station."],
            ["Commencement & Term", "Exact start date, permanent vs. fixed-term expiry date, and probation clause (<= 6 months, 7 days mutual notice)."],
            ["Remuneration & Statutory Deductions", "Gross basic salary, 15% house allowance (or housed status), pay interval, and lawful PAYE, NSSF, SHIF, and Housing Levy deductions."],
            ["Hours, Leave & Benefits", "Weekly shift hours, 1 rest day, 21 working days annual leave, 3 months maternity / 2 weeks paternity leave, sick leave rules, and WIBA cover."],
            ["Discipline, Termination & Sec. 51", "Notice duration (>= 1 month), summary dismissal grounds, mandatory Sec. 41 hearing guarantee, and Certificate of Service on exit."],
        ],
        col_widths_mm=[48, 122],
        font_size=8.0,
    )
    hb.add_summary_box([
        "Kenya's Employment Act (2007) replaces colonial Cap 226/229 rules, establishing automatic casual-to-term conversion, 21-day annual leave, 3-month paid maternity leave without annual leave forfeiture, and 2-week paternity leave.",
        "Every dismissal or redundancy requires BOTH valid substantive grounds and strict procedural fairness (Sec. 40 and 41), enforced by the Employment and Labour Relations Court (ELRC).",
    ])
    prac(hb, [
        "Draft a complete Section 10 Employment Contract between a private nutrition wellness clinic and a newly hired Diploma Nutritionist.",
    ])
    hb.add_review_box([
        "Contrast a contract of service with a contract for services using three common-law tests.",
        "Outline mandatory employee entitlements for annual, maternity, paternity, and sick leave under Kenya's Employment Act 2007.",
        "Explain the procedural steps required under Section 41 before summary dismissal and the seven redundancy rules under Section 40.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 6: 19.1.06 BUSINESS ENTERPRISE (~1,600w, clean L2 6.1..6.3)
    # ------------------------------------------------------------------
    opener(hb, 6, subs[6], "Topic 6: Business Enterprise")
    hb.add_h2("6.1  FORMS OF BUSINESS OWNERSHIP IN NUTRITION AND DIETETICS")
    p(hb, "Nutritionists launching outpatient MNT clinics, institutional catering firms, bakeries, or fortified flour plants must register an appropriate enterprise structure via Kenya's Business Registration Service (BRS) on eCitizen:")
    hb.add_table_caption("Table 6.1: Comparative Legal Structure of Kenyan Business Enterprises")
    hb.add_table(
        ["Enterprise Form", "Governing Act & Membership", "Legal Status & Liability", "Advantages & Key Limitations"],
        [
            ["Sole Proprietorship", "Registration of Business Names Act (Cap 499); 1 owner.", "Unincorporated; owner bears unlimited personal liability for all business debts and tort claims.", "Lowest cost setup, rapid decisions, direct profits, privacy; restricted capital and terminates upon owner's death."],
            ["General Partnership", "Partnerships Act (2012); 2–20 partners under a Partnership Deed.", "Unincorporated; partners bear joint and several unlimited personal liability for firm debts.", "Pools clinical, culinary, and financial capital; vulnerable to partner disagreements or automatic dissolution on death."],
            ["Limited Liability Partnership (LLP)", "Limited Liability Partnership Act (2011); 2+ partners.", "Separate corporate body; innocent partners enjoy limited liability for co-partner misconduct.", "Ideal for multi-practitioner dietetic consultancies; requires formal BRS annual returns and designated manager."],
            ["Limited Liability Company (Ltd / PLC)", "Companies Act (2015); Private (1–50 shareholders) or Public (no cap).", "Separate artificial legal person (Salomon v Salomon); liability capped to unpaid shares.", "Perpetual succession, bank/investor credibility for food factories; higher statutory compliance, directors' duties, and audits."],
            ["Co-operative Society", "Co-operative Societies Act (Cap 490); min. 10 members.", "Body corporate with limited liability and one-member-one-vote democratic governance.", "Suited to dairy, honey, or grain-fortification farmer groups pooling processing plant costs; slower consensus decisions."],
        ],
        col_widths_mm=[34, 42, 46, 48],
        font_size=7.9,
    )
    hb.add_h3("Corporate Personality, Incorporation and Statutory Registration")
    p(hb, "Under Salomon v A. Salomon & Co. Ltd (1897), once a company receives its Certificate of Incorporation from BRS, it owns property, holds food licences, signs catering tenders, and suffers lawsuits in its own corporate name—shielding shareholders' personal assets unless courts 'lift the corporate veil' for fraud or tax evasion.", bold_lead="Separate Legal Personality:")
    bul(hb, [
        "Formation Sequence: Online eCitizen Name Search -> CR1/CR2/BN2 filing with Articles of Association or Partnership Deed -> Stamp duty & Certificate of Incorporation -> KRA PIN, eTIMS & NSSF/SHIF registration -> County Business Permit & KNDI/Public Health clearances.",
    ], style="check")

    hb.add_h2("6.2  METHODS OF ACQUIRING COMMERCIAL BUSINESS PREMISES")
    p(hb, "No nutrition clinic or commercial food unit can obtain public health approval without lawful premises occupancy. Five primary acquisition options operate in Kenya:")
    bul(hb, [
        "1. Outright Freehold or Long-Leasehold Purchase: Buying land/commercial buildings under the Land Registration Act (2012) secures permanent capital equity and freedom to install cold rooms or drains, though demanding heavy upfront capital.",
        "2. Fixed-Term Commercial Lease: Written lease conferring exclusive possession for a fixed term (commonly 5 years 3 months to stand outside Cap 301 controlled-tenancy rent tribunal restrictions) in exchange for reserved rent.",
        "3. Periodic Tenancy (Month-to-Month / Weekly): Tenancy continuing period-by-period until terminated by statutory notice; flexible at startup but offers minimal protection against rent hikes or redevelopment.",
        "4. Institutional Concession or Space Licence: Contractual right granting a therapeutic café or supplement desk designated space inside a hospital, university, or mall for fixed fees or revenue share.",
        "5. Tenancy at Will / Partner Contribution: Temporary occupancy of premises owned by a co-founder while commercial operations stabilize, formalized via written lease.",
    ], style="diamond")

    hb.add_h2("6.3  ESSENTIAL CHARACTERISTICS, COVENANTS AND TERMINATION OF LEASES")
    s6_prop = extract_source_stream(src, 2708, 2726)
    emit_stream(hb, 6, 3, s6_prop, promote_h2=False)
    p(hb, "Before executing any nutrition clinic or commercial kitchen lease, verify: (a) official Lands Registry ownership search; (b) County commercial/medical change-of-user zoning; (c) adequate municipal water pressure, 3-phase power, and grease-trap drainage; and (d) explicit repair and extractor-hood installation covenants.", bold_lead="Leasehold Due Diligence:")
    hb.add_summary_box([
        "Nutrition entrepreneurs choose among sole proprietorships, general partnerships, LLPs, limited liability companies (separate corporate entity), and co-operative societies.",
        "Business premises are acquired via purchase, fixed-term lease, periodic tenancy, concession licence, or partner contribution after checking exclusive possession, zoning, and sanitary compliance.",
    ])
    prac(hb, [
        "Survey three local nutrition clinics, bakeries, or catering outlets to document their legal ownership structure, BRS certificate type, and premises acquisition terms.",
    ])
    hb.add_review_box([
        "Compare a General Partnership, LLP, and Private Limited Company across liability, perpetual succession, and regulatory compliance.",
        "Explain the principle in Salomon v Salomon and state two grounds upon which a court may lift the corporate veil.",
        "List four legal hallmarks of a valid lease and describe four lawful ways a commercial tenancy ends.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 7: 19.1.07 SALE OF FOODS AND BEVERAGES (~1,800w, clean L2 7.1..7.3)
    # ------------------------------------------------------------------
    opener(hb, 7, subs[7], "Topic 7: Sale of Foods and Beverages")
    hb.add_h2("7.1  FOOD, DRUGS AND CHEMICAL SUBSTANCES ACT (CAP 254)")
    p(hb, "Cap 254 safeguards Kenyan consumers against unsafe, adulterated, decomposed, and dishonestly labelled food, beverages, and dietary supplements across importation, manufacturing, wholesale, retail, and institutional catering.")
    hb.add_table_caption("Table 7.1: Key Statutory Prohibitions, Inspection Powers and Defences Under Cap 254")
    hb.add_table(
        ["Cap 254 Provision", "Statutory Prohibition / Power", "Nutrition Illustration & Statutory Defence"],
        [
            ["Sec. 3: Poisonous or Adulterated Food", "Bans selling food containing toxic additives, excess contaminants, or impaired nutritive value without notice.", "Adding Sudan dye to palm oil, formalin to preserve milk, or exceeding KEBS aflatoxin B1 limits. Written supplier warranty + honest ignorance protects innocent retailers (Sec. 34)."],
            ["Sec. 4: Unwholesome / Decomposed Food", "Criminalizes selling mouldy, putrid, rancid, insect-infested, or diseased food unfit for human eating.", "Supplying weevil-riddled beans to a boarding school or spoiled chicken to a hospital cafeteria."],
            ["Sec. 5: False Labelling & Claims", "Prohibits packaging or advertising that deceives on composition, net weight, fortification, or medicinal cure claims.", "Claiming a herbal tea 'cures diabetes', or selling sugar syrup labelled '100% pure honey'."],
            ["Sec. 7: Insanitary Handling", "Makes preparing, storing, packing, or transporting food under unsanitary conditions an offence.", "Placing unsealed flour sacks on wet concrete floors beside leaking sewage or rodent droppings."],
            ["Sec. 28–32: Tripartite Sampling & Seizure", "Inspectors enter without warrant, buy/take 3 sealed sample portions (seller, Government Chemist, retained), detain suspect lots, and seek destruction orders.", "Obstructing an inspector or breaking official detention seals constitutes a separate criminal offence attracting fines and imprisonment."],
        ],
        col_widths_mm=[38, 60, 72],
        font_size=7.9,
    )

    hb.add_h2("7.2  FOOD HYGIENE REGULATIONS, LABELLING RULES AND BMS ACT (2012)")
    p(hb, "Subsidiary Food, Drugs and Chemical Substances (Food Hygiene) Regulations alongside Kenya's Breast Milk Substitutes (Regulation and Control) Act (2012) impose rigorous operational controls on kitchens, caterers, and infant-food outlets:")
    bul(hb, [
        "1. Structural Kitchen Standards: Smooth washable glazed walls, non-slip coved floors, fly-screened windows, grease-trap drainage, extractor hoods, and strict physical separation between raw prep, cooking, and wash-up sculleries.",
        "2. Water, Ice & Equipment Sanitization: Continuous potable water meeting KEBS drinking criteria; stainless steel worktops; colour-coded chopping boards; and hot-water sanitization >= 82 C or approved chlorine immersion.",
        "3. Medical Fitness & Personnel Hygiene: Every food handler must hold a current 6-monthly Medical Certificate confirming absence of Salmonella Typhi, cholera, amoebiasis, hepatitis A, open TB, or skin sepsis, plus clean protective aprons and hairnets.",
        "4. Temperature Danger-Zone Controls: Maintain hot served dishes >= 63 C, cold-chain perishables <= 5 C, and frozen meats <= -18 C, backed by strict FIFO batch rotation and locked separate chemical stores.",
        "5. KEBS Food Labelling (KS EAS 38): Packaged foods must declare product name, descending ingredient list, bold allergens, net weight, batch code, manufacture/expiry dates, manufacturer physical address, and storage directions.",
        "6. Breast Milk Substitutes Act (2012): Strictly prohibits consumer advertising, promotional discounts, free sample sachets, or health-facility giveaways of infant formula (0–6 months), bottles, or teats, protecting optimal breastfeeding.",
    ], style="check")

    hb.add_h2("7.3  TRADE DESCRIPTIONS ACT (CAP 505), SALE OF GOODS ACT (CAP 31) AND CONSUMER PROTECTION")
    p(hb, "Commercial integrity in beverage and food trade relies on three complementary consumer statutes:")
    bul(hb, [
        "Trade Descriptions Act (Cap 505): Criminalizes false or misleading commercial trade descriptions—including inflated net weights, adulterated composition ('pure butter' containing vegetable fat), forged KEBS Standardization Marks, or false geographical origin.",
        "Sale of Goods Act (Cap 31): Protects buyers via non-excludable implied conditions: seller's right to sell (Sec. 14), strict correspondence with description (Sec. 15), merchantable quality and fitness for consumption (Sec. 16), and bulk deliveries matching approved tender samples (Sec. 17). Breach lets hospitals reject entire rotten deliveries and sue for replacement price differences.",
        "Weights & Measures Act (Cap 513) & Consumer Protection Act (2012): Require annual stamping/calibration of butcher, bakery, and nutrition clinic scales, prohibit misleading price displays or tampered Best-Before stamps, and outlaw unconscionable disclaimer clauses.",
    ], style="dot")
    hb.add_summary_box([
        "Cap 254 prohibits adulteration, decomposed food, misleading cure claims, and unsanitary handling while empowering tripartite sampling and magistrate condemnation.",
        "Food Hygiene Regulations govern structural hygiene and 6-monthly handler medical checks; the BMS Act 2012 restricts formula promotion; and Caps 505, 31, and 513 guarantee honest descriptions, merchantable quality, and accurate weights.",
    ])
    prac(hb, [
        "Inspect an institutional kitchen against the Kenyan Food Hygiene Regulations checklist and draft a prioritized corrective action report.",
        "Audit labels on five retail food products (including one infant cereal) against Cap 254, KEBS KS EAS 38, Cap 505, and the BMS Act 2012.",
    ])
    hb.add_review_box([
        "Explain four statutory offences under Cap 254 and describe the tripartite sampling procedure and written warranty defence.",
        "List six mandatory food hygiene rules governing commercial catering premises and food handlers in Kenya.",
        "Identify three buyer protections implied under the Sale of Goods Act (Cap 31) and three offences under the Trade Descriptions Act (Cap 505).",
    ])

    # ------------------------------------------------------------------
    # TOPIC 8: 19.1.08 PUBLIC HEALTH, ENVIRONMENT & SAFETY LEGISLATION (~2,500w, ALL 8 ACTS IN FULL)
    # ------------------------------------------------------------------
    opener(hb, 8, subs[8], "Topic 8: Public Health & Safety Law")
    hb.add_figure(ASSETS / "fig8_1_nutrition_regulatory_map.png",
                  "Figure 8.1: Statutory regulatory ecosystem governing Kenyan nutritionists, food safety, worker protection, and waste management.")

    hb.add_h2("8.1  NARCOTIC DRUGS & PSYCHOTROPIC SUBSTANCES (CONTROL) ACT (CAP 245)")
    p(hb, "Replacing historical Dangerous Drugs legislation, Cap 245 controls manufacture, importation, possession, prescription, and supply of narcotic drugs and psychotropic substances. It governs clinical nutrition practice in hospital oncology/palliative feeding, anorexia nervosa psychiatry, bariatric clinics, and adolescent rehabilitation centres.")
    p(hb, "Criminal offences cover unlawful possession, trafficking, dispensing without authorized medical prescription, and secretly lacing 'slimming' herbal products with controlled stimulants (sibutramine or amphetamine analogues). Statutory penalties carry severe fines, asset forfeiture, and lengthy prison sentences up to life imprisonment; valid hospital prescription or Ministry authorization forms the strict legal defence.", bold_lead="Offences & Penalties:")

    hb.add_h2("8.2  FOOD, DRUGS AND CHEMICAL SUBSTANCES ACT (CAP 254)")
    p(hb, "Operationalizing food-chain policing across Kenya, Cap 254 mandates strict quality compliance for therapeutic milks, fortified flours, micronutrient premixes, and bottled beverages. Violations involving chemical preservatives above KEBS tolerances, false medicinal claims, or insanitary manufacturing trigger magistrate fines, imprisonment, licence revocation, and forfeiture of entire warehouse batches.")

    hb.add_h2("8.3  PUBLIC HEALTH ACT (CAP 242)")
    p(hb, "Enforced by National and County Directors of Public Health, Cap 242 anchors community sanitation, communicable disease notification, and premises protection:")
    bul(hb, [
        "Notifiable Infectious Diseases (Part III): Obligates hospital staff and kitchen managers to report cholera, typhoid, dysentery, or foodborne outbreaks immediately and isolate infected food handlers.",
        "Nuisances & Sanitation (Part IX): Requires habitable lighting/ventilation and empowers officers to serve statutory Abatement Notices against rat harborage, overflowing septic tanks, and foul drainage.",
        "Protection of Foodstuffs & Water (Parts X–XI): Compels dry dust- and vermin-proof storage of bread, milk, and cereals and authorizes immediate closure of contaminated boreholes or water cisterns.",
        "Meat & Milk Controls (Part XII): Restricts urban meat retail to inspected, stamped abattoir carcasses and criminalizes watered, sour, antibiotic-tainted, or tuberculous raw milk.",
        "Offences & Penalties: Ignoring an abatement notice or obstructing a Medical Officer of Health triggers conviction, daily recurring fines, and court-ordered premises closure.",
    ], style="check")

    hb.add_h2("8.4  USE OF POISONOUS SUBSTANCES & PEST CONTROL PRODUCTS ACT (CAP 346)")
    p(hb, "Governing toxic agrochemicals and storage fumigants alongside Kenya's Pest Control Products Act (Cap 346), grain millers, horticultural processors, and NCPB silos handling aluminium phosphide, rodenticides, or organophosphates must strictly protect workers and consumers.")
    p(hb, "Employers must register chemicals with the Pest Control Products Board (PCPB), issue approved respirators, aprons, and washing facilities, train staff, and respect pre-harvest/re-entry intervals so residues stay below MRLs. Wilfully removing supplied PPE or misusing fumigants inside food rooms renders the individual worker liable and provides the diligent employer a statutory defence.", bold_lead="Employer Duties, Defences & Offences:")

    hb.add_h2("8.5  ENVIRONMENTAL MANAGEMENT AND CO-ORDINATION ACT (EMCA, CAP 387)")
    p(hb, "Enforced by the National Environment Management Authority (NEMA), EMCA safeguards Kenya's right to a clean and healthy environment (Art. 42) across all food-processing projects:")
    bul(hb, [
        "Environmental Impact Assessment (EIA): Construction of dairy plants, abattoirs, edible oil refineries, or large institutional bakeries requires a prior NEMA EIA Licence.",
        "Effluent & Air Emission Controls: Processing plants must run grease traps and biological effluent treatment plants meeting BOD/COD standards before discharging wash water.",
        "Penalties & Restoration Orders: Illegal industrial discharge, river pollution with slaughterhouse whey/blood, or open-air plastic burning invites million-shilling fines, imprisonment, equipment forfeiture, and NEMA Restoration Orders.",
    ], style="diamond")

    hb.add_h2("8.6  DISPOSAL OF CONDEMNED FOODS, ASSETS AND CLINICAL BIO-WASTE")
    p(hb, "Under the Public Procurement and Asset Disposal Act (2015), Cap 242/254 condemnation orders, and EMCA Waste Management Regulations (2006), expired therapeutic rations (F-75, F-100, RUTF, CSB+), aflatoxin-condemned maize, and nutrition clinic sharps (lancets, used enteral feeding bags) cannot be sold as 'animal feed' uncertified or dumped in general municipal skips.")
    p(hb, "A legally constituted Board of Survey must inspect and document quantities, issue a Disposal Certificate, and oversee supervised incineration, crushing, or deep sanitary burial; unauthorized diversion of condemned stocks into markets triggers criminal fraud, public-officer surcharge, and NEMA prosecution.", bold_lead="Lawful Disposal Procedure:")

    hb.add_h2("8.7  NUTRITIONISTS AND DIETICIANS ACT (CAP 253B / ACT NO. 18 OF 2007)")
    p(hb, "Establishing the Kenya Nutritionists and Dieticians Institute (KNDI), this Act is the core professional statute regulating nutritionists and dieticians across Kenya:")
    bul(hb, [
        "Core Regulatory Functions: KNDI inspects training colleges, indexes admitted students, administers national licensure exams, accredits supervised internships, maintains the statutory Register, and issues Annual Practising Licences backed by mandatory CPD credits.",
        "Restricted Practice & Ethical Discipline: Only duly registered and currently licensed holders may practise clinical dietetics, run private nutrition clinics, or claim restricted statutory titles; the Disciplinary Committee investigates gross malpractice or false cure advertising.",
        "Offences & Penalties: Practising unregistered/unlicensed, using forged certificates, or obstructing KNDI inspectors is a criminal offence punishable by statutory fines, imprisonment, and erasure from the Register.",
    ], style="check")

    hb.add_h2("8.8  OCCUPATIONAL SAFETY AND HEALTH ACT (OSHA 2007 / CAP 514) & WIBA 2007")
    p(hb, "Enforced by the Directorate of Occupational Safety and Health Services (DOSHS), OSHA 2007 requires every commercial food factory, hospital kitchen, and clinical lab to provide safe machinery guarding (meat slicers, dough mixers), annual steam-boiler inspection, clear fire exits, chemical Material Safety Data Sheets (MSDS), ergonomic load training, and first-aid kits—paired with compulsory Work Injury Benefits Act (WIBA 2007) insurance compensating staff burns, slips, or repetitive-strain injuries. Failure attracts DOSHS improvement/prohibition notices, fines, and corporate prosecution.")

    hb.add_table_caption("Table 8.1: Quick Comparative Matrix of Kenya's Eight Core Nutrition & Public Safety Statutes")
    hb.add_table(
        ["Statute", "Primary Regulator", "Core Statutory Duty & Penalty Trigger"],
        [
            ["Cap 245 (Narcotics)", "Ministry of Health / Police / PPB", "Strict prescription control over opioids/stimulants; zero unlicensed weight-loss stimulants (heavy fines & long prison terms)."],
            ["Cap 254 (Food Safety)", "Public Health Officers / Govt Chemist", "Safe unadulterated food, honest claims, tripartite sampling (condemnation, fines, imprisonment)."],
            ["Cap 242 (Public Health)", "Directors of Public Health", "Abate nuisances, isolate notifiable outbreaks, protect water, meat, and milk (daily fines & premises closure)."],
            ["Cap 346 (Pest/Poisonous)", "Pest Control Products Board (PCPB)", "Registered fumigants, mandatory PPE, MRL compliance; employee PPE negligence cuts employer fault."],
            ["EMCA (Cap 387)", "NEMA", "Prior EIA licence, effluent treatment, and clean waste streams (million-shilling fines & restoration orders)."],
            ["Disposal & Waste Rules", "PPRA / Board of Survey / NEMA", "Board-witnessed destruction of expired F-75/RUTF & clinical sharps; diversion brings surcharge/prosecution."],
            ["Act No. 18 of 2007", "KNDI", "Student indexing, licensing, annual CPD renewal, ethical discipline (fines & Register erasure for quacks)."],
            ["OSHA 2007 / WIBA 2007", "DOSHS", "Safe kitchen machinery, MSDS, boiler inspections, injury reporting & WIBA cover (prohibition notices & fines)."],
        ],
        col_widths_mm=[38, 44, 88],
        font_size=7.7,
    )
    hb.add_summary_box([
        "KNEC Unit 19.1.08 spans eight essential statutes regulating controlled substances (Cap 245), food safety (Cap 254), sanitation (Cap 242), agrochemicals (Cap 346), environment (EMCA), disposal rules, professional licensure (KNDI Act 2007), and occupational safety (OSHA/WIBA 2007).",
        "Understanding statutory offences, inspection powers, PPE defences, and condemnation procedures protects patients, kitchen staff, communities, and the nutritionist's practising licence.",
    ])
    prac(hb, [
        "Conduct a comprehensive compliance inspection of an institutional kitchen or food plant against Cap 242, Cap 254, EMCA, Waste Disposal rules, KNDI Act, and OSHA 2007.",
        "Draft a hospital standard operating procedure (SOP) for Board-of-Survey condemnation and destruction of expired F-75/RUTF therapeutic nutrition stock.",
    ])
    hb.add_review_box([
        "Explain four ways the Public Health Act (Cap 242) safeguards municipal water supplies, meat, milk, and dry foodstuffs.",
        "Contrast employer duties with statutory worker-negligence defences under the Pest Control Products Act (Cap 346).",
        "Describe KNDI's core regulatory mandate under Act No. 18 of 2007 and state the lawful procedure for disposing of condemned therapeutic foods.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 9: 19.1.09 LAW OF INSURANCE (~1,500w, clean L2 9.1..9.4)
    # ------------------------------------------------------------------
    opener(hb, 9, subs[9], "Topic 9: Law of Insurance")
    hb.add_h2("9.1  DEFINITION, STRUCTURE AND REGULATION OF INSURANCE IN KENYA")
    p(hb, "An insurance contract is an aleatory legal agreement whereby an insurer, in consideration of periodic premiums paid by the insured, undertakes to indemnify the insured against measurable financial loss upon occurrence of an uncertain peril—or pay an agreed sum upon death or fixed endowment in life assurance.")
    p(hb, "Kenya's insurance sector is governed by the Insurance Act (Cap 487) and supervised by the Insurance Regulatory Authority (IRA), safeguarding insurer capital adequacy and fair policyholder claim settlement. Key documentation comprises the Proposal Form (basis of contract), temporary 30-day Cover Note, formal Policy Document, and written Endorsements.", bold_lead="Parties & Instruments:")

    hb.add_h2("9.2  SEVEN CORE PRINCIPLES OF INSURANCE WITH CASE AUTHORITIES")
    hb.add_table_caption("Table 9.1: Basic Principles of Insurance, Case Precedents and Nutrition Examples")
    hb.add_table(
        ["Principle", "Legal Doctrine & Leading Authority", "Practical Nutrition & Catering Application"],
        [
            ["1. Insurable Interest", "Insured must stand in a legal/pecuniary relationship suffering real loss if the subject perishes (Lucena v Craufurd; Dalby v India & London Life).", "A clinic owner can insure its own cold room and bio-impedance analyzer, never a competitor's unowned shop—distinguishing insurance from illegal gambling."],
            ["2. Utmost Good Faith (Uberrimae Fidei)", "Both parties must volunteer ALL material facts influencing underwriter risk pricing (Carter v Boehm).", "Concealing previous municipal sanitation notices or faulty fryer wiring voids a fire policy even if a third unrelated peril occurs."],
            ["3. Indemnity", "Compensation restores pre-loss financial position with zero windfall profit (Castellain v Preston); excludes life assurance.", "If an insured 3-year-old industrial blender burns, payout reflects depreciated market value or exact replacement rather than extra profit."],
            ["4. Subrogation", "After paying full indemnity, the insurer steps into the insured's legal rights to sue any liable third party (North British & Mercantile).", "After settling a food-spoilage claim triggered by negligent power utility wiring, the insurer sues KPLC/contractor in the clinic's name."],
            ["5. Contribution", "Where identical risks carry double policies, insurers share indemnity pro-rata so the insured never collects 200%.", "A warehouse insured for KES 4M each under two policies recovers only total KES 4M split KES 2M/2M after total fire loss."],
            ["6. Proximate Cause", "Payout attaches ONLY where the direct, dominant efficient cause is an insured peril rather than an exclusion (Leyland Shipping).", "If insured electrical fire triggers sprinklers wetting grain sacks, fire is the proximate cause and the loss succeeds."],
            ["7. Mitigation of Loss", "Insured must take reasonable emergency steps after disaster as though uninsured to halt avoidable extra loss.", "Following roof storm damage, kitchen staff must urgently tarp dry CSB+ sacks rather than leaving stock to soak in rain."],
        ],
        col_widths_mm=[36, 62, 72],
        font_size=7.8,
    )
    p(hb, "Most commercial stock fire policies embed an Average Clause penalizing under-insurance proportionally: Indemnity = (Sum Insured / Actual Value) x Actual Loss. For example, if fortified stock worth KES 2,000,000 is insured for only KES 1,000,000 and suffers KES 600,000 fire damage, the clinic recovers only KES 300,000 and bears the remaining KES 300,000 loss itself.", bold_lead="Worked Example — Average Clause:")

    hb.add_h2("9.3  CLASSES OF INSURANCE RELEVANT TO NUTRITION AND DIETETICS")
    bul(hb, [
        "1. Life Assurance (Whole Life, Endowment, Term & Group Life): Not contracts of indemnity; guarantee fixed lump-sum protection for practitioner families, loans, and hospital staff retirement benefits.",
        "2. Professional Indemnity Insurance: Vital malpractice policy shielding registered clinical nutritionists and dietitians against defence expenses and damages from alleged assessment or therapeutic-feeding errors.",
        "3. Public & Product Liability Insurance: Protects packaged food makers, school caterers, and wellness cafés against consumer foodborne illness, undeclared allergen anaphylaxis, or visitor slip-and-fall suits.",
        "4. Work Injury Benefits Act (WIBA 2007) Policy: Compulsory statutory employer insurance covering kitchen burns, meat-slicer cuts, chemical exposure, and workplace accidents.",
        "5. Fire, Burglary & Cold-Chain Stock Deterioration Cover: Safeguards laboratory equipment, deep freezers, and perishable raw milk/meat stocks against outage spoilage.",
        "6. Goods-in-Transit, Commercial Motor & SHIF Medical Insurance: Protects fortified rations transported across counties and employee health welfare.",
    ], style="check")

    hb.add_h2("9.4  STEP-BY-STEP INSURANCE CLAIMS PROCEDURE")
    hb.add_numbered([
        "1. Immediate Mitigation & Loss Notification: Halt ongoing damage safely, keep damaged assets un-discarded for inspection, and notify the insurer or broker in writing within the policy window (24–72 hours).",
        "2. Police / DOSHS Statutory Documentation: Secure a Kenya Police OB/Abstract for burglary, fire, or transit accidents, or file DOSHS Form 1 immediately for WIBA worker injuries.",
        "3. Honest Claim Form Completion: Record exact dates, loss causes, and item inventories without exaggeration—fraudulent inflation voids all policy recovery.",
        "4. Documentary Substantiation: Attach KRA eTIMS purchase invoices, stock movement ledgers, equipment asset registers, repair quotes, and clinician injury reports.",
        "5. Investigation, Loss Adjustment & Settlement: An IRA-licensed Loss Adjuster inspects damage, verifies proximate cause, applies excess or Average Clause math, issues indemnity payout, and exercises subrogation against negligent third parties.",
    ])
    hb.add_summary_box([
        "Insurance relies on seven legal doctrines—insurable interest, utmost good faith, indemnity, subrogation, contribution, proximate cause, and mitigation—supervised in Kenya by the IRA under Cap 487.",
        "Clinics and food enterprises pair Professional Indemnity, Product/Public Liability, WIBA, and Stock Deterioration covers with disciplined five-step claims documentation.",
    ])
    prac(hb, [
        "Design a risk-protection schedule selecting appropriate insurance policies for a commercial weaning-food processing plant employing 25 workers.",
        "Examine a sample Kenyan WIBA and commercial fire claim checklist to map required evidence from loss notice through settlement.",
    ])
    hb.add_review_box([
        "Explain utmost good faith and insurable interest using examples from clinical nutrition and catering businesses.",
        "Calculate recovery under an Average Clause when KES 3,000,000 of cold-room stock insured for KES 2,000,000 suffers KES 900,000 spoilage.",
        "Describe the five steps required to lodge and settle a valid insurance claim following a kitchen fire.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 10: 19.1.10 INTELLECTUAL PROPERTY LAW (~2,500w, clean L2 10.1..10.5, zero PATENTRY typo!)
    # ------------------------------------------------------------------
    opener(hb, 10, subs[10], "Topic 10: Intellectual Property Law")
    seen10: set[str] = set()
    hb.add_h2("10.1  MEANING AND SCOPE OF INTELLECTUAL PROPERTY LAW IN KENYA")
    p(hb, "Intellectual Property (IP) law protects intangible creations of the human intellect—novel fortified food formulations, therapeutic diet apps, clinical nutrition manuals, and commercial food brands—by granting creators time-limited exclusive economic rights. In Kenya, IP splits into Industrial Property (patents, utility models, industrial designs, and trademarks administered by the Kenya Industrial Property Institute [KIPI]) and Copyright (literary nutrition textbooks, recipes compilations, digital meal software, and videos overseen by KECOBO), reinforced against piracy by the Anti-Counterfeit Authority (ACA).")

    hb.add_h2("10.2  PATENTS, PATENTABILITY CRITERIA AND ENFORCEMENT")
    # Source P2561..2627 (with PATENTRY -> Patentability & minor headings cleanly at H3/H4 via promote_h2=False!)
    s10_pat = extract_source_stream(src, 2561, 2628, stop_on_review=False)
    emit_stream(hb, 10, 2, s10_pat, seen_h2=seen10, promote_h2=False)

    hb.add_h2("10.3  COPYRIGHT PROTECTION, EXCEPTIONS AND REMEDIES")
    s10_copy = extract_source_stream(src, 2628, 2650, stop_on_review=False)
    emit_stream(hb, 10, 3, s10_copy, seen_h2=seen10, promote_h2=False)

    hb.add_h2("10.4  TRADE AND SERVICE MARKS: REGISTRATION AND FUNCTIONS (CAP 506)")
    s10_tm = extract_source_stream(src, 2650, 2696, stop_on_review=False)
    emit_stream(hb, 10, 4, s10_tm, seen_h2=seen10, promote_h2=False)
    hb.add_h3("Economic Functions of Trade and Service Marks")
    bul(hb, [
        "Origin Function: Identifies the exact manufacturing kitchen or dietetic clinic accountable for a fortified porridge or clinic service.",
        "Quality Guarantee Function: Signals consistent nutrient fortification, hygienic preparation, and formulation standards over repeat purchases.",
        "Advertising & Goodwill Function: Concentrates brand reputation, enabling ethical product differentiation and licensing/franchising.",
        "Consumer Protection Function: Helps shoppers avoid confusing counterfeits and expired look-alikes.",
    ], style="diamond")
    hb.add_table_caption("Table 10.1: Statutory Registration Rules & Restrictions Under Kenya's Trade Marks Act (Cap 506)")
    hb.add_table(
        ["Statutory Aspect", "Legal Requirement Under Cap 506"],
        [
            ["Essential Requirements (Sec. 12)", "Mark (word, logo, slogan, packaging shape) must be graphically representable and distinctive—distinguishing one nutrition enterprise's goods/services from competitors."],
            ["KIPI Procedure & Duration", "Preliminary KIPI clearance search -> Form TM2 filing -> Formal & substantive examination -> 60-day KIPI Journal opposition window -> Registration valid 10 years, indefinitely renewable every 10 years."],
            ["Conditions & Disclaimers (Sec. 17)", "KIPI may register a composite food brand conditional on disclaiming exclusive monopoly over generic descriptive text (e.g., disclaiming 'Vitamin-Enriched Flour' while owning the logo)."],
            ["Un-Registrable Marks (Sec. 14–15)", "Purely descriptive/laudatory terms ('Fresh Milk', 'Best Porridge'), deceptive origin/cure claims, scandalous/immoral marks, protected state flags, and marks confusingly similar to earlier marks."],
        ],
        col_widths_mm=[48, 122],
        font_size=8.0,
    )

    hb.add_h2("10.5  INFRINGEMENT REMEDIES AND CURRENT GLOBAL IP TRENDS (WTO, TRIPS & WELL-KNOWN MARKS)")
    bul(hb, [
        "Civil & Criminal Remedies: Infringed trademark or patent owners may seek High Court injunctions, damages, account of profits, and delivery-up/destruction of counterfeit labels, alongside Anti-Counterfeit Authority (ACA Act 2008) criminal fines and border seizures.",
        "World Trade Organization (WTO) & TRIPS Agreement: Integrates binding IP minimums into global food trade—20-year patents, 10-year renewable trademarks, geographical indications (GIs), copyright, and undisclosed regulatory data protection.",
        "Well-Known Marks (Paris Convention Art. 6bis & Cap 506 Sec. 15A): Celebrated global and regional nutrition brands gain protection against confusing imitation or dilution in Kenya even prior to local registration or across adjacent goods.",
    ], style="check")
    hb.add_summary_box([
        "Kenyan IP law encompasses patents (KIPI, 20-year novelty term), copyright (KECOBO, automatic life+50y protection for nutrition manuals/apps), and trade/service marks (KIPI, renewable 10-year terms).",
        "Mastering Cap 506 registration steps, disclaimers, mark functions, infringement remedies, WTO TRIPS rules, and well-known mark protection safeguards nutrition enterprise innovations.",
    ])
    prac(hb, [
        "Survey five commercial Kenyan food/beverage brands to analyze how their marks fulfill origin, quality, and advertising functions, noting any visible Cap 506 disclaimers.",
        "Write a concise brief contrasting civil trademark remedies against ACA criminal enforcement under Kenya's WTO TRIPS commitments.",
    ])
    hb.add_review_box([
        "State four patentability criteria under Kenya's Industrial Property Act and explain three grounds for compulsory licensing.",
        "Outline the five procedural steps to register a nutrition product trademark at KIPI and list four categories of un-registrable marks under Cap 506.",
        "Discuss the impact of WTO TRIPS and Paris Convention Article 6bis well-known marks protection on Kenyan food markets.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 11: 19.1.11 ADMINISTRATIVE AUTHORITIES & LICENSING LAW (~1,500w, clean L2 11.1..11.4)
    # ------------------------------------------------------------------
    opener(hb, 11, subs[11], "Topic 11: Administrative Authorities & Licensing")
    hb.add_h2("11.1  DEVOLUTION AND COUNTY GOVERNMENT REGULATORY STRUCTURE")
    p(hb, "Under Chapter 11, Fourth Schedule Part 2 of the Constitution of Kenya 2010, and the County Governments Act (2012), 47 devolved County Governments administer county health facilities, refuse disposal, public markets, abattoirs, food hygiene inspection, and local trade licensing—complementing National Government policy, KEBS standards, and KNDI practitioner registration.")
    bul(hb, [
        "County Executive Committee: Led by the Governor and County Executive Committee Members (CECMs) heading departments—notably Health Services and Trade/Enterprise—deploying enforcement officers and issuing administrative notices.",
        "County Assembly: Enacts County Finance Acts (fixing annual permit and sanitary inspection fee schedules), County Trade Licensing Acts, and Public Health Sanitation By-Laws.",
        "Sub-County Inspectorate: County Public Health Officers (CPHOs) and Trade Compliance Officers inspect catering kitchens, verify food handler medical certificates, and serve closure notices on hazardous premises.",
    ], style="diamond")

    hb.add_h2("11.2  TRADE LICENSING, UNIFIED BUSINESS PERMITS AND INSPECTOR POWERS")
    p(hb, "Transitioning from the historical Trade Licensing Act (Cap 497) into County Trade Licensing Acts and National Single Business Permit harmonization, no person may carry on food manufacturing, catering, retail, or private dietetic consultancy without a current County Unified Business Permit displayed visibly at the premises.")
    bul(hb, [
        "Fee Tiering & Health Pre-Clearance: Permit fees scale by floor size, staff count, and commercial zone; food and nutrition premises cannot receive or renew a Trade Permit until County Public Health inspectors issue sanitary clearance.",
        "Concurrent National Regulators: Commercial nutrition enterprises simultaneously secure KEBS Standardization/Diamond Marks (Cap 496), NEMA environmental licences, DOSHS workplace registration, and Pharmacy & Poisons Board (Cap 244) approval if compounding specialized therapeutic diets.",
        "Statutory Enforcement Powers: Authorized licensing inspectors may enter premises during operational hours, demand original certificates, impose spot fines or sealing notices for unlicensed trade, and prosecute recalcitrant operators before Magistrates' Courts.",
    ], style="dot")

    hb.add_h2("11.3  STEP-BY-STEP PROCEDURE FOR LICENSING A NUTRITIONIST AND PRIVATE CLINIC")
    hb.add_table_caption("Table 11.1: Sequential Registration & Licensing Pathway for Practitioners and Facilities (19.1.11T3 & P2)")
    hb.add_table(
        ["Licensing Stage", "Competent Authority", "Procedural Steps & Mandatory Documentation"],
        [
            ["1. Student Indexing & Internship", "KNDI (Act No. 18 of 2007).", "Verify graduation from a KNDI-accredited institution (Diploma/Degree), pass KNDI national licensure examination, and complete supervised clinical/community internship logbooks."],
            ["2. Permanent Registration & Annual Licence", "KNDI Secretariat & Council.", "Submit prescribed application form, certified KNEC/university transcripts, National ID, good-conduct/passport photos, and registration/retention fees to receive Registration Number and Annual Practising Licence."],
            ["3. Private Clinic / Kitchen Accreditation", "KNDI Inspectorate + County Public Health.", "Pass physical inspection confirming dedicated counselling room, calibrated anthropometry tools, potable water, washrooms, medical waste disposal contract, and 6-month handler medical certificates."],
            ["4. Enterprise, Tax & Unified Business Permit", "BRS (eCitizen), KRA & County Revenue.", "Obtain BRS Business Certificate, KRA PIN/eTIMS setup, upload lease and health clearance on County e-portal, pay Finance Act fee, and display original Unified Business Permit on wall."],
        ],
        col_widths_mm=[38, 44, 88],
        font_size=7.9,
    )

    hb.add_h2("11.4  CONDUCT OF LICENSED PREMISES, ARTICLE 47 AND JUDICIAL REVIEW")
    p(hb, "Holding a KNDI Practising Licence and County Unified Permit imposes strict ongoing obligations on both practitioner and facility:")
    bul(hb, [
        "Practitioner Ethical Duties: Display original annual licences conspicuously, practise strictly inside KNDI scope (zero unauthorized prescription of restricted pharmaceuticals), preserve patient chart confidentiality, earn required annual CPD credits, and avoid miracle-cure advertising.",
        "Premises Maintenance Duties: Allow lawful unannounced inspection, keep fire extinguishers and first-aid kits stocked, maintain cold-chain logs, and renew permits prior to expiry.",
        "Article 47 & Natural Justice Safeguards: Under Article 47 of the Constitution 2010 and the Fair Administrative Action Act (2015), licensing bodies cannot arbitrarily revoke permits without written reasons, reasonable notice, and compliance with Natural Justice: (a) Audi Alteram Partem (right to a fair hearing prior to adverse action) and (b) Nemo Judex in Causa Sua (impartial adjudicator free from financial or personal bias).",
        "High Court Prerogative Remedies: Unlawful, ultra vires, or biased closure/revocation orders are challenged in the High Court via Certiorari (quashing an illegal order), Prohibition (stopping ongoing unlawful action), or Mandamus (compelling statutory licence issuance/renewal).",
    ], style="check")
    hb.add_summary_box([
        "Devolved County Governments oversee premises sanitation and Unified Single Business Permits while KNDI registers and licenses individual practitioners and clinics nationwide.",
        "Licensed practitioners must uphold ethical scopes and annual CPD, while administrative regulators remain strictly bound by Article 47, Natural Justice, and High Court judicial review.",
    ])
    prac(hb, [
        "Conduct a local field study mapping how your County Government's Health and Trade departments process Unified Business Permits and sanitary clearances.",
        "Compile a step-by-step procedural portfolio detailing every form, prerequisite, and authority involved in obtaining a KNDI Annual Practising Licence.",
    ])
    hb.add_review_box([
        "Describe how Kenya's County Assemblies, CECMs, and Public Health Officers regulate food and nutrition businesses.",
        "Outline the four sequential stages required for a nutrition graduate to obtain KNDI registration and open a licensed outpatient clinic.",
        "Explain the two rules of natural justice and distinguish Certiorari, Prohibition, and Mandamus in licensing disputes.",
    ])

    # ------------------------------------------------------------------
    # TOPIC 12: 19.1.12 EMERGING ISSUES AND TRENDS (~1,250w, clean L2 12.1..12.3)
    # ------------------------------------------------------------------
    opener(hb, 12, subs[12], "Topic 12: Emerging Issues and Trends")
    hb.add_h2("12.1  IDENTIFICATION OF EMERGING LEGAL TRENDS IN NUTRITION AND DIETETICS")
    p(hb, "Rapid health-tech innovation, rising diet-related non-communicable diseases (NCDs), online meal commerce, and universal health financing reforms are steadily transforming Kenya's nutrition legal landscape:")
    hb.add_table_caption("Table 12.1: Contemporary Legal Trends Reshaping Nutrition & Dietetics Practice in Kenya")
    hb.add_table(
        ["Emerging Legal Trend", "Statutory Driver & Practice Implication"],
        [
            ["Digital Health Privacy & Tele-Nutrition", "The Data Protection Act (2019), enforced by the Office of the Data Protection Commissioner (ODPC), designates dietary charts, anthropometry logs, and clinical HIV/diabetes nutrition records as sensitive personal health data requiring explicit patient consent, encrypted storage, and 72-hour breach reporting."],
            ["Social Health Authority (SHA / SHIF) Integration", "Transition under Kenya's Social Health Insurance Act (2023) ties outpatient MNT reimbursement to accredited KNDI facilities, standardized SOAP/ADIME documentation, and strict anti-fraud billing compliance."],
            ["Front-of-Pack Labelling & Fortification Enforcement", "Heightened KEBS audits of mandatory fortified maize flour, wheat flour, edible oils, and iodized salt align with evolving regional nutrient-profiling and warning-label rules on excess sugar, sodium, and trans fats."],
            ["E-Commerce Cloud Kitchens & Influencer Claims", "WhatsApp meal-prep kitchens, delivery couriers, and social-media supplement marketers fall directly under Cap 254 adulteration/false-claims prohibitions, Consumer Protection Act disclosure duties, and KNDI unauthorized-practice prosecution."],
            ["AI Diet Apps & Court-Annexed ADR", "Algorithmic diet apps blur liability boundaries between software developers and supervising dietitians, while court-annexed mediation speeds commercial catering dispute resolution."],
        ],
        col_widths_mm=[48, 122],
        font_size=7.9,
    )

    hb.add_h2("12.2  OPERATIONAL AND REGULATORY CHALLENGES ARISING FROM EMERGING TRENDS")
    bul(hb, [
        "Multi-Agency Licensing Overlap & Compliance Cost: Startup nutrition processors face stacked fee renewals and overlapping audits across County Trade, Public Health, KEBS, NEMA, DOSHS, PPB, and KNDI.",
        "Proliferation of Unlicensed Online 'Coaches': Self-styled influencers hawking unapproved herbal slimming teas and miracle diabetic regimens harm patients while undercutting licensed KNDI professionals.",
        "Tele-Health Privacy & Data Vulnerability: Clinics transmitting lab biomarkers or client dietary plans via unencrypted consumer chat tools risk steep ODPC administrative penalties.",
        "Regulatory Lag & Cross-Border E-Commerce: Frequent Finance Act fee shifts, EAC food-standard harmonization, and grey-market imported supplements leave small ventures exposed to inadvertent breaches.",
    ], style="dash")

    hb.add_h2("12.3  STRATEGIC COPING MECHANISMS FOR NUTRITION PRACTITIONERS")
    bul(hb, [
        "Institutionalize Data Protection & Consent Protocols: Adopt written Data Protection Act client privacy notices, password-encrypted electronic nutrition records, and clear tele-nutrition scope-of-practice disclaimers.",
        "Embed Continuous Legal CPD & Regulatory Scanning: Track Kenya Gazette statutory supplements, KNDI ethical circulars, KEBS fortification notices, and ODPC compliance guidelines every quarter.",
        "Leverage Co-operative Compliance & Association Advocacy: Pool SME food entrepreneurs into shared KEBS-certified kitchens and lab testing co-operatives while advocating through KNDI chapters for single-window eCitizen licensing.",
    ], style="check")
    hb.add_summary_box([
        "Key emerging legal trends span Data Protection Act (2019) clinical privacy, Social Health Authority reimbursement compliance, e-commerce meal delivery accountability, and nutrient-profile labelling.",
        "Proactive client consent templates, regular legal CPD, and cooperative/professional-association advocacy turn multi-agency complexity into durable institutional trust.",
    ])
    prac(hb, [
        "Audit five Kenyan online meal-delivery or nutrition-supplement social-media pages for compliance with Data Protection consent, Cap 254 claims rules, and KNDI practitioner credentials.",
        "Lead a seminar proposing single-window regulatory reforms to lower compliance barriers for startup Kenyan nutrition SMEs.",
    ])
    hb.add_review_box([
        "Discuss three emerging legal trends reshaping digital nutrition counselling and retail food marketing in Kenya.",
        "Explain three regulatory challenges facing small nutrition enterprises today and outline practical compliance coping strategies.",
    ])

    # ------------------------------------------------------------------
    # END MATTER: ABBREVIATIONS, GLOSSARY & AUTHORITATIVE REFERENCES
    # ------------------------------------------------------------------
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & Authoritative References", "")

    hb.add_h2("Common Legal Abbreviations")
    hb.add_table_caption("Frequently Used Legal & Institutional Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["ACA", "Anti-Counterfeit Authority (Kenya)"],
            ["ADR", "Alternative Dispute Resolution"],
            ["BMS", "Breast-Milk Substitutes"],
            ["BRS", "Business Registration Service"],
            ["CPHO", "County Public Health Officer"],
            ["DOSHS", "Directorate of Occupational Safety and Health Services"],
            ["ELC / ELRC", "Environment and Land Court / Employment and Labour Relations Court"],
            ["EMCA", "Environmental Management and Co-ordination Act (Cap 387)"],
            ["IRA", "Insurance Regulatory Authority"],
            ["JSC", "Judicial Service Commission"],
            ["KEBS", "Kenya Bureau of Standards"],
            ["KECOBO", "Kenya Copyright Board"],
            ["KIPI", "Kenya Industrial Property Institute"],
            ["KNDI", "Kenya Nutritionists and Dieticians Institute (Act No. 18 of 2007)"],
            ["MRL", "Maximum Residue Limit"],
            ["MSDS", "Material Safety Data Sheet"],
            ["NEMA", "National Environment Management Authority"],
            ["ODPC / ODPP", "Office of the Data Protection Commissioner / Office of the Director of Public Prosecutions"],
            ["OSHA / WIBA", "Occupational Safety and Health Act (2007) / Work Injury Benefits Act (2007)"],
            ["PCPB / PPB", "Pest Control Products Board / Pharmacy and Poisons Board"],
            ["SHIF / SHA", "Social Health Insurance Fund / Social Health Authority"],
            ["TRIPS / WTO", "Trade-Related Aspects of Intellectual Property Rights / World Trade Organization"],
        ],
        col_widths_mm=[38, 132],
        font_size=7.8,
    )

    hb.add_h2("Glossary of Key Legal Terms")
    hb.add_table_caption("Essential Doctrinal & Latin Legal Maxims")
    hb.add_table(
        ["Legal Term / Maxim", "Concise Meaning"],
        [
            ["Audi Alteram Partem", "Rule of natural justice requiring decision-makers to hear both sides fairly before imposing adverse action."],
            ["Certiorari / Mandamus", "High Court judicial review orders quashing an unlawful administrative decision (Certiorari) or compelling statutory performance (Mandamus)."],
            ["Damnum Sine Injuria", "Financial loss suffered without violation of any recognized legal right (e.g., lawful commercial competition)."],
            ["Injuria Sine Damno", "Violation of an absolute legal right actionable in court even without proving monetary damage."],
            ["Nemo Judex in Causa Sua", "Natural justice rule barring any adjudicator who has personal or pecuniary bias from judging a dispute."],
            ["Obiter Dicta / Ratio Decidendi", "Binding core legal principle of a judgment (ratio decidendi) vs. persuasive incidental judicial remarks (obiter dicta)."],
            ["Res Ipsa Loquitur", "'The thing speaks for itself'—presuming negligence when injury occurs under the defendant's exclusive control without ordinary explanation."],
            ["Stare Decisis", "Doctrine requiring lower courts to stand by and follow binding legal precedents set by superior courts."],
            ["Uberrimae Fidei", "Utmost good faith requiring voluntary disclosure of all material risk facts in insurance contracts."],
            ["Ultra Vires", "Conduct or subsidiary legislation exceeding the lawful powers granted by an enabling parent statute."],
        ],
        col_widths_mm=[48, 122],
        font_size=7.9,
    )

    hb.add_h2("Authoritative References & Statutory Sources")
    for idx, r in enumerate([
        "Republic of Kenya. Constitution of Kenya (2010). Nairobi: Government Printer.",
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 19.1.0: Legal Aspects of Nutrition and Dietetics).",
        "Republic of Kenya. Employment Act (No. 11 of 2007), Occupational Safety and Health Act (2007), and Work Injury Benefits Act (2007).",
        "Republic of Kenya. Public Health Act (Cap 242), Food, Drugs and Chemical Substances Act (Cap 254), and Trade Descriptions Act (Cap 505).",
        "Republic of Kenya. Nutritionists and Dieticians Act (Cap 253B / Act No. 18 of 2007) and Breast Milk Substitutes (Regulation and Control) Act (2012).",
        "Republic of Kenya. Environmental Management and Co-ordination Act (Cap 387), Pest Control Products Act (Cap 346), and Data Protection Act (2019).",
        "Republic of Kenya. Industrial Property Act (Cap 509), Trade Marks Act (Cap 506), Copyright Act (Cap 130), and Insurance Act (Cap 487).",
        "Ashiq Hussain. General Principles and Commercial Law of Kenya. Nairobi: East African Educational Publishers.",
    ], 1):
        hb.add_numbered_raw(f"{idx}.", r)

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
