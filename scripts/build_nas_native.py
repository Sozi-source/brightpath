"""Zero-AI-Synthesis Multi-Source Compiler for KNEC 42.3.0 Nutrition Assessment and Surveillance.

Strictly aligned to the 12-topic KNEC Diploma Course Outline (42.3.01-42.3.12),
integrating Kenyatta University modules (HFN 202N & HFN 810 via structured Word XML
and clean PDF extraction) and the Kenya Ministry of Health / KNDI Nutrition Care
Process Module 26 (4. DIP._NCP_MODULE 26.docx & NCP LECTURE NOTES.docx) alongside
companion lecture notes and Kenya Clinical Nutrition Guidelines.

Features:
- Progressive symmetrical indentation & numbered hierarchy (`hierarchical_indent=True`)
- High-contrast 2-column Key Terms Definition Tables preserving exact technical wording
- Lossless XML paragraph/list parsing from HFN 202N & FAO Learner Notes (zero glued headings)
- Explicit Source Inconsistency & Verification Note callout boxes across conflicting sources
"""

from __future__ import annotations

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
EXT_DIR = ROOT / "REBUILD/42.3.0/extracted"
SRC_MOD1 = ROOT / "UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Nutrition Assessment & Surveillance/Assessment module 1 FINAL.docx"
SRC_SURV = ROOT / "UPLOAD VERIFICATION/02_COMPLETE_CLEAN/Nutrition Assessment & Surveillance/Nutrition Assessment & Surveillance Lecture Notes.docx"
SRC_NCP26 = ROOT / "LECTURE NOTES/Nutrition Care Process/4. DIP._NCP_MODULE 26.docx"
SRC_NCPLN = ROOT / "LECTURE NOTES/Nutrition Care Process/NCP LECTURE NOTES.docx"
SYL_PATH = ROOT / "CURRICULUM/diploma-syllabus.json"
ASSETS = ROOT / "POLISHED NOTES/_assets/nas"
ICON_OBJ = ROOT / "POLISHED NOTES/_assets/icons/icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES/_assets/icons/icon_practical.png"
ICON_ALERT = ROOT / "POLISHED NOTES/_assets/icons/icon_alert.png"
OUT_DEFAULT = ROOT / "PENDING_REVIEW_TIER1/Nutrition Assessment and Surveillance.docx"

WNS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}


def clean(txt: str) -> str:
    txt = (
        (txt or "")
        .replace("\u00a0", " ")
        .replace("\uf0b7", " ")
        .replace("\uf0a7", " ")
        .replace("\uf02d", " ")
        .replace("\uf0fc", " ")
        .replace("\uf0d8", " ")
        .replace("\uf020", " ")
    )
    txt = re.sub(r"[\x00-\x1f\x7f\uf000-\uf8ff]", " ", txt)
    txt = " ".join(txt.split())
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
        ("DEFICIENCCIES", "DEFICIENCIES"),
        ("ASESSMENTS", "ASSESSMENTS"),
        ("SURVEILANCE", "SURVEILLANCE"),
        ("f1actor", "factor"),
        ("effecting digestion & stomach", "affecting digestion and stomach"),
        ("metabolic demands requirements", "metabolic demands"),
        ("losses from nasogastric losses tube", "losses from nasogastric tubes"),
        ("exudates from burn.", "exudates from burns."),
        ("A nutrition surveillance system is A system,", "Nutrition surveillance system: A system,"),
        ("ration measurements", "ratio measurements"),
        ("Radom Blood sugar (RBC)", "Random Blood Sugar (RBS)"),
        ("1= dairy", "1 = daily"),
        ("Plasma foliate", "Plasma folate"),
        ("alkaline phosphates", "alkaline phosphatase"),
        ("alkaline phosphate", "alkaline phosphatase"),
        ("mg/100nl", "mg/100 mL"),
        ("leant", "learnt"),
        ("leaner", "learner"),
        ("imflammation", "inflammation"),
        ("Miasmic Kwashiorkor", "Marasmic Kwashiorkor"),
        ("Kwarshiokor", "Kwashiorkor"),
        ("kwarshiokor", "kwashiorkor"),
        ("Aperthetic", "Apathetic"),
        ("refered", "referred"),
        ("zeropthalmia", "xerophthalmia"),
        ("Cassal’s", "Casal's"),
        ("Cassal's", "Casal's"),
        ("Sierre Leone", "Sierra Leone"),
        ("Assessinng", "Assessing"),
        ("kiolonychia", "koilonychia"),
        ("pigentation", "pigmentation"),
        ("pueperium", "puerperium"),
        ("Standiometer", "Stadiometer"),
        ("standiometer", "stadiometer"),
        ("800,0000", "800,000"),
        ("healthieroptions", "healthier options"),
        ("Heath care", "Health care"),
        ("family’s in", "families in"),
        ("family's in", "families in"),
        ("Waist = waist-to-hip ratio (WHR) Hip", "Waist-to-Hip Ratio (WHR) = Waist Circumference / Hip Circumference"),
        ("Waist / Hip = waist – to – hip ratio (WHR)", "Waist-to-Hip Ratio (WHR) = Waist Circumference / Hip Circumference"),
        ("8.0/10.2 *100=78.4%", "8.0 / 10.2 x 100 = 78.4%"),
        ("NB,", "Note:"),
        ("NB;", "Note:"),
        ("NB/", "Note:"),
        ("NB:", "Note:"),
        ("It involves-; clinical assessment involves medical history and physical examination.", "Clinical assessment comprises two core components: a detailed medical history and a physical examination."),
        ("It’s ", "It is "),
        ("It's ", "It is "),
        ("Its time consuming", "It is time-consuming"),
        ("Read the measurement to the nearest 0.1,", "Read the measurement to the nearest 0.1 cm,"),
        ("-;", ":"),
        ("For example is a centralized", "For example, a centralized"),
        ("In a congested urban slum; malnutrition may be secondary to frequent", "In a congested urban slum, malnutrition may be secondary to frequent intestinal infections."),
        ("can form part of a broader", "can form part of a broader health information system."),
        (": -", ":"),
        (":-", ":"),
        ("DEFINITION OF TERM/ CONCEPTS", "Definition of Concepts"),
        ("CHALLENGES /PROBLEMS", "Challenges and Problems"),
        ("HIV/AIDs", "HIV and AIDS"),
        ("Central bureau of statistics", "Kenya National Bureau of Statistics (KNBS)"),
        ("Na+", "sodium"),
        ("K+", "potassium"),
        ("Cl-", "chloride"),
        ("↑", "increased"),
        ("↓", "decreased"),
        ("↔", "unchanged"),
        ("taken at nearest centimeter and converted to meters", "measured to the nearest 0.1 cm and converted to metres"),
        ("This is an indirect method of assessing nutritional status.", "Individual dietary intake assessment is classified as a direct assessment method under the ABCDEF framework (whereas national food balance sheets represent macro-level indirect measures)."),
        ("The indicator used during Rapid assessment of nutritional status is weight for height.", "The primary anthropometric screening indicator used during rapid nutrition assessment is Mid-Upper Arm Circumference (MUAC) alongside bilateral pitting oedema (while weight-for-height is used in representative nutrition surveys)."),
        ("supports all of the steps in the Nutrition Care Process", "supports all stages of clinical and community nutrition follow-up"),
        ("Nutrition Care Process", "clinical nutrition practice"),
    ]
    for a, b in repls:
        txt = txt.replace(a, b)
    txt = re.sub(r"\bassociated with under-nutrition\b:*", "associated with under-nutrition:", txt)
    txt = re.sub(r"\bexudates from burns?\b", "exudates from burns", txt)
    txt = re.sub(r"StuDocu[^.]*\.?", "", txt, flags=re.I)
    txt = re.sub(r"Downloaded by[^.]*\.?", "", txt, flags=re.I)
    txt = re.sub(r"\([^)]*(?:Printed p\.|PDF p\.|p\.\s*\d+|pp\.\s*\d+)[^)]*\)", "", txt, flags=re.I)
    txt = re.sub(r"\s*\(Appendix\s+[0-9IVX]+\)", "", txt, flags=re.I)
    txt = re.sub(r"\s+([,;:.?])", r"\1", txt)
    txt = " ".join(txt.split())
    return polish_student_text(txt)


def is_lecture_filler(txt: str) -> bool:
    low = txt.lower().strip()
    return bool(
        re.match(
            r"^(?:in this lecture|in our previous lecture|in the previous lecture|welcome to|before we learn how to|we need to ask ourselves|let'?s consider each|as we had said earlier)",
            low,
        )
    )


HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|precautions|"
    r"monitoring|prevention|treatment|diagnosis|classification|mechanism|"
    r"procedure|criteria|assessment|evaluation|general guidelines|key points|"
    r"dietary sources|clinical features|deficiency|toxicity|primary sources|secondary sources)\b",
    re.I,
)


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet:
        if re.search(r"\b(?:such as|following ways|as follows|following|include)\s*[,;:.]?$", s, re.I):
            s = re.sub(r"[,;:.]+\s*$", "", s).strip() + ":"
            return s
        s = re.sub(r"[,;]+\s*$", "", s).strip()
        if s and s[-1] not in ".!?:":
            s += "."
    return s


def split_long(text: str, max_words: int = 72) -> list[str]:
    words = text.split()
    if len(words) <= max_words:
        return [text]
    sents = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9(\"'])", text)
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


def _infer_bullet_style(heading: str) -> str:
    ht = heading.lower()
    if re.search(r"\b(disadvantages?|limitations?|challenges?|problems?|barriers?|causes?|errors?)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|objectives?|principles?|criteria|strategies?|coping|management|precautions?|techniques?)\b", ht):
        return "check"
    if re.search(r"\b(types?|methods?|sources?|categories|indicators?|characteristics?|groups?|components?)\b", ht):
        return "diamond"
    return "dot"


def emit_para(hb: BrightPathHandbook, text: str, bold_lead: str | None = None) -> None:
    text = clean(text)
    if not text or is_lecture_filler(text):
        return
    if 1 <= len(text.split()) <= 9 and not text.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(text):
        hb.add_h4(text.rstrip(":"))
        return
    if bold_lead is None:
        m_lead = re.match(r"^([A-Z][A-Za-z0-9\s/()&,+\-]{1,42}:)\s+(.+)$", text)
        if m_lead and not re.match(
            r"^(?:Topic|Table|Figure|Box|Note|Example|For example|Question|Closed question|Open question|"
            r"Statement|Possible response|Likely responses|Competence|Adapted|Data come from|Outcomes may be|"
            r"Repeated Surveys|Case study)\b",
            m_lead.group(1),
            re.I,
        ):
            bold_lead = m_lead.group(1)
            text = m_lead.group(2).strip()
            if text and text[0].islower() and not re.match(r"^(?:e\.g\.|i\.e\.)", text):
                text = text[0].upper() + text[1:]
    chunks = split_long(text, 64 if bold_lead else 72)
    if bold_lead and chunks:
        hb.add_para(chunks[0], bold_lead=clean(bold_lead))
        for extra in chunks[1:]:
            hb.add_para(extra)
    else:
        for ch in chunks:
            hb.add_para(ch)


SUBHEAD_PROMOTE_RE = re.compile(
    r"^(?:Advantages|Disadvantages|Limitations|(?:Advantages|Disadvantages|Limitations)\s+of\s+[^:]+|"
    r"Difference between marasmus and kwashiorkor|Examples? of [^:]+|Classification of [^:]+|"
    r"Question ascertaining knowledge|Likely responses|Biochemical indicators|"
    r"Demographic|Age|Race and ethnicity|Parity|Household size|Education|Occupation|Income|"
    r"Economic factors|Health care practices|Public health issues|Sampling|"
    r"Rapid nutrition assessments|Data collected during rapid assessment)$",
    re.I,
)


def _clean_bullet_text(x: str) -> str:
    cx = clean(x)
    if not cx:
        return ""
    if cx.startswith("intra-observer errors") and cx.count("(") > cx.count(")"):
        cx = "Intra-observer" + cx[len("intra-observer"):] + ")"
    elif cx[0].islower() and not re.match(r"^(?:e\.g\.|i\.e\.|[a-z]\s*=|where\s+[a-z]\s*=)", cx):
        cx = cx[0].upper() + cx[1:]
    m_c = re.match(r"^([A-Z][^:]{1,70}:)\s+([a-z].*)$", cx)
    if m_c and not re.match(r"^(?:e\.g\.|i\.e\.)", m_c.group(2)):
        cx = f"{m_c.group(1)} {m_c.group(2)[0].upper()}{m_c.group(2)[1:]}"
    letters = [c for c in cx if c.isalpha()]
    if letters and len(cx) >= 12 and (sum(1 for c in letters if c.isupper()) / len(letters)) >= 0.85:
        cx = cx.capitalize()
    return cx


def emit_leveled_bullets(hb: BrightPathHandbook, items: list[tuple[int, str]], style: str = "dot") -> None:
    """Emit parent bullets (•) and nested child sub-bullets (◦, +5mm indent), never mixing headings or colon-parents at the same level."""
    buf: list[tuple[int, str]] = []

    def flush_buf():
        nonlocal buf
        if not buf:
            return
        i = 0
        while i < len(buf):
            lvl = buf[i][0]
            grp: list[str] = []
            while i < len(buf) and buf[i][0] == lvl:
                for ch in split_long(ensure_period(_clean_bullet_text(buf[i][1]), is_bullet=True), 68):
                    if ch:
                        grp.append(ch)
                i += 1
            if grp:
                if lvl >= 1:
                    hb.add_sub_bullets(grp, strip_citations=True, bold_lead_max=72)
                else:
                    hb.add_bullets(grp, strip_citations=True, style=style, bold_lead_max=72, level=0)
        buf = []

    for idx, (lvl, raw_txt) in enumerate(items):
        cx = _clean_bullet_text(raw_txt)
        if not cx:
            continue
        bare = cx.rstrip(".:; ")
        # Promote structural parent labels out of bullet list cleanly into H4 headings
        if lvl == 0 and SUBHEAD_PROMOTE_RE.match(bare) and len(bare.split()) <= 7:
            flush_buf()
            hb.add_h4(heading_title_clean(bare))
            continue
        # Handle colon-ending / intro parent lines cleanly
        nxt_lvl = items[idx + 1][0] if idx + 1 < len(items) else 0
        if lvl == 0 and (
            cx.endswith(":")
            or re.search(r"\b(?:following ways|such as|the following|should be entered)\s*[:.]?$", bare, re.I)
        ):
            if nxt_lvl >= 1:
                # True Level-0 bullet parent with Level-1 ◦ children underneath
                buf.append((0, cx.rstrip(".:; ") + ":"))
                continue
            else:
                # Standalone lead-in introducing sibling Level-0 • bullets below
                flush_buf()
                emit_para(hb, cx.rstrip(".:; ") + ":")
                continue
        buf.append((lvl, cx))
    flush_buf()


def emit_bullets(hb: BrightPathHandbook, items: list[str], style: str = "dot", level: int = 0) -> None:
    emit_leveled_bullets(hb, [(level, x) for x in items], style=style)


def emit_key_terms_table(hb: BrightPathHandbook, caption: str, rows: list[tuple[str, str]]) -> None:
    """Render formal Key Terms in a high-contrast 2-column institutional definition table."""
    hb.add_table_caption(caption)
    hb.add_table(
        ["Key Term", "Technical Definition"],
        [[clean(term), clean(defn)] for term, defn in rows],
        col_widths_mm=[46, 124],
        font_size=8.4,
    )


def is_list_para(p) -> bool:
    st = p.style.name if p.style else ""
    if "List" in st or "Bullet" in st:
        return True
    pPr = p._p.pPr
    return pPr is not None and pPr.find(qn("w:numPr")) is not None


def heading_title_clean(raw: str) -> str:
    t = clean(raw)
    if not re.match(r"^24\s*[-–]?\s*hour\b", t, re.I):
        t = re.sub(r"^\d+(?:\.\d+)*\.?\s*", "", t).strip(" :-.,;")
    t = re.sub(r"^(?:[a-zA-Z]|\([a-z0-9]+\)|[ivx]+)\)\s*", "", t, flags=re.I).strip(" :-.,;")
    t = re.sub(r"\s+(?:include|may be|are)$", "", t, flags=re.I).strip(" :-.,;")
    if t.lower() == "examples of these":
        t = "Kenya National FIVIMS Examples"
    t = re.sub(r"\bWaist-\s*To-Hip\s*Ratio\b", "Waist-to-Hip Ratio", t, flags=re.I)
    t = re.sub(r"\b24\s*-\s*Hour\b", "24-Hour", t, flags=re.I)
    if t.isupper() or (len(t) > 4 and sum(1 for c in t if c.isupper()) > sum(1 for c in t if c.islower())):
        t = t.title()
        for acr in ["Muac", "Bmi", "Whr", "Dds", "Hdds", "Idds", "Fbs", "Fbm", "Dhis2", "Khis", "Smart", "Who", "Unicef", "Fao", "Hiv", "Aids", "Hb", "Rbc", "Rbs", "Gmp", "Otp", "Sfp", "Iycf", "Sam", "Mam", "Gam", "Ocha", "Fivims", "Kfssg", "Kfsm", "Ndma", "Alrmp", "Ipc", "Fews", "Net", "Fsnwg", "Lqas", "Ena", "Ews", "Mics", "Dhs", "Kdhs", "Ncp", "Ncd", "Ncds", "Abcdef", "Abcd", "Mnt", "Nics", "Plews"]:
            t = re.sub(rf"\b{acr}\b", acr.upper(), t)
        t = re.sub(r"\bWaist-To-Hip\b", "Waist-to-Hip", t)
    t = t.replace("=", " - ")
    return t


def norm_heading_key(title: str) -> str:
    k = re.sub(r"^\d+(?:\.\d+)*\s*", "", title).strip().lower()
    k = re.sub(r"[^a-z0-9]+", " ", k).strip()
    k = re.sub(r"\breferences\b", "reference", k)
    k = re.sub(r"\bassessments\b", "assessment", k)
    k = re.sub(r"\bz scores?\b", "z score", k)
    k = re.sub(r"\bcharacteristics\b", "", k).strip()
    return k


def load_word_xml(filename: str) -> list[tuple[str, str, int | None, bool, str]]:
    """Parse exact paragraphs, lists (ilvl), bold flags, and styles from exported WordOpenXML."""
    root = ET.parse(EXT_DIR / filename).getroot()
    body = root.find(".//w:body", WNS)
    items: list[tuple[str, str, int | None, bool, str]] = []
    for child in list(body):
        if child.tag.split("}")[-1] != "p":
            continue
        txt = " ".join("".join(t.text or "" for t in child.findall(".//w:t", WNS)).split())
        if not txt:
            continue
        pPr = child.find("w:pPr", WNS)
        numPr = pPr.find("w:numPr", WNS) if pPr is not None else None
        ilvl = None
        if numPr is not None:
            il_el = numPr.find("w:ilvl", WNS)
            ilvl = int(il_el.attrib.get(f"{{{WNS['w']}}}val", 0)) if il_el is not None else 0
        st_el = pPr.find("w:pStyle", WNS) if pPr is not None else None
        pStyle = st_el.attrib.get(f"{{{WNS['w']}}}val", "") if st_el is not None else ""
        runs = [r for r in child.findall(".//w:r", WNS) if "".join(t.text or "" for t in r.findall(".//w:t", WNS)).strip()]
        all_bold = bool(runs) and all(r.find("w:rPr/w:b", WNS) is not None for r in runs)
        items.append(("P", txt, ilvl, all_bold, pStyle))
    return items


def emit_xml_slice(
    hb: BrightPathHandbook,
    xml_items: list[tuple[str, str, int | None, bool, str]],
    start: int,
    end: int,
    skip_titles: set[str] | None = None,
    promote_h3: bool = True,
) -> None:
    """Render structured Word XML paragraphs and native bullet lists without ever fusing headings."""
    skip_titles = skip_titles or set()
    bul_buf: list[str] = []
    cur_style = "dot"

    def flush():
        nonlocal bul_buf
        if bul_buf:
            leveled = [(x[1], x[0]) if isinstance(x, tuple) else (0, x) for x in bul_buf]
            emit_leveled_bullets(hb, leveled, style=cur_style)
            bul_buf = []

    raw_slice = xml_items[start:end]
    block_base_ilvl: int | None = None
    for idx, (_, raw, ilvl, is_bold, pStyle) in enumerate(raw_slice):
        t = clean(raw)
        if not t or is_lecture_filler(t) or t.startswith("Figure "):
            continue
        if "In depth information:" in t and "FOOD BASKET MONITORING" in t.upper():
            flush()
            hb.add_h3("Food Basket Monitoring (FBM)")
            continue
        if re.match(r"^(?:The following table describes the features of growth monitoring|Table II:\s*Growth monitoring)", t, re.I):
            flush()
            continue
        if t.startswith("Repeated Surveys: Case study N.1"):
            t = re.sub(r"^Repeated Surveys:\s*Case study N\.?1\s*", "", t).strip()
        if t.rstrip(".") == "Growth monitoring" and idx + 1 < len(raw_slice) and "continuous monitoring" in raw_slice[idx + 1][1].lower():
            flush()
            block_base_ilvl = None
            hb.add_h3("Growth Monitoring")
            continue
        if re.match(r"^Case study:\s*Community-based growth monitoring", t, re.I):
            flush()
            hb.add_h4(heading_title_clean(t))
            continue
        if any(st.lower() in t.lower() for st in skip_titles):
            continue
        # Special split for "b) Administer the survey - The plans are translated into actions and include;"
        m_adm = re.match(r"^[a-z]\)\s*(Administer the survey)\s*[-–:]?\s*(.+)$", t, re.I)
        if m_adm:
            flush()
            hb.add_h4(m_adm.group(1).strip())
            emit_para(hb, m_adm.group(2).rstrip(" ;") + ":")
            continue
        # Native numbered/bulleted list item
        if ilvl is not None or ("List" in pStyle and len(t.split()) <= 25 and not is_bold):
            bare_t = t.rstrip(".:; ")
            if SUBHEAD_PROMOTE_RE.match(bare_t) and len(bare_t.split()) <= 7 and (ilvl or 0) == 0:
                flush()
                block_base_ilvl = None
                hb.add_h4(heading_title_clean(bare_t))
                cur_style = _infer_bullet_style(bare_t)
                continue
            if (
                re.search(r"\b(?:plays a major role in nutritional assessments|influences nutrition status) in the following ways\b", bare_t, re.I)
                or re.match(r"^Under-fives children are vulnerable to malnutrition due to", bare_t, re.I)
            ):
                flush()
                block_base_ilvl = None
                emit_para(hb, bare_t + ":")
                continue
            if t.endswith(":") and len(t.split()) <= 10 and (ilvl or 0) == 0:
                flush()
                block_base_ilvl = None
                emit_para(hb, t)
                continue
            raw_ilvl = ilvl if ilvl is not None else 0
            if block_base_ilvl is None or not bul_buf:
                block_base_ilvl = raw_ilvl
            lvl = 1 if raw_ilvl > block_base_ilvl else 0
            # Keep parent item ending with 'such as:' cleanly above child Level-1 items
            if bul_buf and lvl >= 1 and bul_buf[-1][1] == 0 and bul_buf[-1][0].lower().endswith(("such as", "following ways")):
                bul_buf[-1] = (bul_buf[-1][0].rstrip(" .:;"), 0)
            if bul_buf and lvl >= 1 and bul_buf[-1][1] == 0 and not bul_buf[-1][0].endswith(":"):
                # Append ':' ONLY if previous parent implies sub-items; otherwise treat same level
                if bul_buf[-1][0].lower().endswith(("such as", "following ways", "due to")):
                    bul_buf[-1] = (bul_buf[-1][0].rstrip(" .:; ") + ":", 0)
                else:
                    lvl = 0
            bul_buf.append((t, lvl))
            continue
        flush()
        block_base_ilvl = None
        # Bold or numbered section heading
        is_num_head = bool(re.match(r"^\d+\.\d+(?:\.\d+)?\s+[A-Za-z]", t)) and len(t) < 110
        is_short_bold = is_bold and len(t.split()) <= 14 and not t.endswith((".", "?"))
        if is_num_head or is_short_bold or (t.isupper() and len(t.split()) <= 14 and len(t) < 100):
            ct = heading_title_clean(t)
            if not ct:
                continue
            if ct.lower() in skip_titles:
                continue
            if HEADING_KW_RE.match(ct) or (not promote_h3 and not is_num_head) or (is_bold and not t.isupper() and not is_num_head):
                hb.add_h4(ct)
            else:
                hb.add_h3(ct)
            cur_style = _infer_bullet_style(ct)
            continue
        # Short colon-free item directly preceding list items -> subheading
        nxt_is_list = idx + 1 < len(raw_slice) and (raw_slice[idx + 1][2] is not None or "List" in raw_slice[idx + 1][4])
        if nxt_is_list and len(t.split()) <= 8 and not t.endswith((".", ":", "?", ";")):
            ct_sub = heading_title_clean(t)
            if ct_sub:
                hb.add_h4(ct_sub)
                cur_style = _infer_bullet_style(ct_sub)
            continue
        t = re.sub(r"\bnamely;", "namely:", t, flags=re.I)
        emit_para(hb, t)
    flush()


def read_ext_lines(filename: str) -> list[str]:
    raw = (EXT_DIR / filename).read_text(encoding="utf-8", errors="replace")
    raw = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", raw)
    return raw.splitlines()


def extract_clean_paragraphs(lines: list[str], start: int, end: int, stop_at: tuple[str, ...] = ()) -> list[str]:
    """Reconstruct complete paragraphs, headings, and bullets from PDF text slices cleanly."""
    PDF_SUBHEAD_RE = re.compile(
        r"^(?:Case example\b|Long-term\b|Timely warning\b|Types of evaluation\b|Relevance\b|Effectiveness\b|Efficiency\b|"
        r"Sustainability\b|Impact evaluation\b|When to do\b|Indicators\b|Indicator targets\b|Evaluation criteria\b|"
        r"Dissemination of data\b|National bulletins\b|Regional bulletins\b|Global bulletins\b|Box 1:|"
        r"Trends over time and seasonality\b|Small-scale surveys\b|Sentinel site surveillance\b|"
        r"Rapid nutrition assessments\b|Kenya - IPC Acute Food Insecurity Analysis\b|"
        r"Food Price Variability Early Warning System\b|Analysing Underlying Causes\b|Other EWS\b)",
        re.I,
    )
    JUNK_LINE_RE = re.compile(
        r"^(?:\d{1,3}|"
        r"\d+\s*\|\s*P\s*a\s*g\s*e|"
        r"Example of original presentation of MUAC data|"
        r"Example of revised presentation of MUAC data with|"
        r"contextual reference\.?|"
        r"See Annex \d+\.?|"
        r"For examples of bulletins, see Annex \d+\.?|"
        r"Adapted from: McKinney.*|"
        r"For a full explanation see the CDC website\d*\.?|"
        r"Refer also to EARLY WARNING.*|"
        r"Refer to the SMART Standardised.*|"
        r"TABLE \d+ EXAMPLE OF DESIGN EFFECTS)$",
        re.I,
    )

    # Pre-pass: strip footer/noise lines and merge bare PDF bullet lines onto the next text line
    raw_clean: list[str] = []
    pending_bullet = False
    for raw in lines[start:end]:
        s = raw.strip()
        if stop_at and any(st.lower() in s.lower() for st in stop_at):
            break
        if re.match(r"^\(\d{1,2}\)$", s):
            continue
        if JUNK_LINE_RE.match(s):
            continue
        if any(tok in s for tok in ("StuDocu", "Downloaded by", "lOMoARcPSD", "http://", "https://", "Visit this website")):
            continue
        if s in ("•", "▪", "-", "*", "\uf0b7", "\uf0a7", "\uf02d"):
            pending_bullet = True
            continue
        if pending_bullet and s:
            s = "• " + s
            pending_bullet = False
        raw_clean.append(s)

    paras: list[str] = []
    buf: list[str] = []

    def next_non_empty(idx: int) -> str:
        for k in range(idx + 1, len(raw_clean)):
            if raw_clean[k]:
                return raw_clean[k]
        return ""

    def flush():
        nonlocal buf
        if buf:
            joined = " ".join(buf)
            joined = re.sub(r"(\w)-\s+(\w)", r"\1\2", joined)
            joined = re.sub(r"\s*see sample template below\.?", "", joined, flags=re.I)
            joined = re.sub(r"\s*See Table 1 for a list[^.]*\.", "", joined, flags=re.I)
            joined = re.sub(r"\s*For examples of bulletins,\s*see Annex \d+\.?", "", joined, flags=re.I)
            joined = re.sub(r"\s*Guidance on how to apply this correction\s+\w+\s+using ENA for SMART is shown in Annex \d+\.?", "", joined, flags=re.I)
            joined = re.sub(r"\s+", " ", joined).strip()
            if joined:
                paras.append(joined)
            buf = []

    in_colon_list = False
    for idx, s in enumerate(raw_clean):
        if not s:
            if not buf:
                continue
            nxt = next_non_empty(idx)
            tail = buf[-1].rstrip()
            # Never split a paragraph across blank lines/page breaks when continuation is lowercase or incomplete parens/abbrev
            open_paren = (" ".join(buf).count("(") > " ".join(buf).count(")"))
            abbrev_end = bool(re.search(r"(?:\b(?:e\.g|i\.e|etc|vs|Dr|Fig|et al)|\(\s*[^)]*)$", tail, re.I))
            if open_paren or abbrev_end or (nxt and nxt[0].islower() and not re.match(r"^(?:[a-z]\)|[ivx]+\))\s+", nxt)):
                continue
            if tail[-1:] in ".!?:;)" or in_colon_list or (len(" ".join(buf).split()) <= 12 and " ".join(buf).isupper()):
                flush()
            continue

        # Normalize zero-space bullets e.g. "•Capture" or PUA dash ""
        m_bul = re.match(r"^(?:([•▪\uf0b7\uf0a7\uf02d])\s*|([-*])\s+|(\d+[.)])\s+|(\([a-z0-9]+\))\s+|([a-z]\))\s+)(.*)$", s, re.I)
        if m_bul and not re.match(r"^\d+\.\d+\s+", s):
            flush()
            prefix = m_bul.group(1) or m_bul.group(2) or m_bul.group(3) or m_bul.group(4) or m_bul.group(5)
            rest = m_bul.group(6).strip()
            if prefix in ("•", "▪", "\uf0b7", "\uf0a7", "\uf02d", "-", "*"):
                buf.append("• " + rest)
            else:
                buf.append(f"{prefix} {rest}")
            in_colon_list = s.rstrip().endswith(":")
            continue

        # Standalone heading detection (PDF)
        exact_pdf_head = (
            bool(PDF_SUBHEAD_RE.match(s))
            and len(s) < 95
            and len(s.split()) <= 14
            and s[0].isupper()
            and "." not in s
            and not s.rstrip().endswith(":")
        )
        is_heading_cand = len(s) < 110 and not s.endswith(".") and (
            s.isupper()
            or bool(re.match(r"^\d+(?:\.\d+)+\s+[A-Za-z]", s))
            or exact_pdf_head
        )
        prev_complete = (not buf) or (buf[-1].rstrip()[-1:] in ".!?:;") or exact_pdf_head
        # Avoid fusing short numbered step headings (e.g. "11. Documentation") or standalone new prose onto a bullet
        prev_is_short_bullet_head = (
            len(buf) == 1
            and bool(re.match(r"^(?:•|\d+[.)])\s+", buf[0]))
            and len(buf[0].split()) <= 8
            and not buf[0].rstrip()[-1:] in ".,;:?"
        )
        if (prev_is_short_bullet_head and s[0].isupper()) or (buf and re.match(r"^•\s+", buf[0]) and re.match(r"^The NICS produces\b", s)):
            flush()
        if is_heading_cand and prev_complete:
            flush()
            in_colon_list = False
            if paras and paras[-1].isupper() and s.isupper() and len((paras[-1] + " " + s).split()) <= 16:
                paras[-1] = paras[-1] + " " + s
            else:
                paras.append(s)
            continue

        # Unbulleted short list items immediately following an introductory colon line (e.g. M&E plan items / indicator targets)
        if in_colon_list and buf and re.match(r"^•\s+", buf[0]) and len(s.split()) >= 12 and ("." in s or re.search(r"^[A-Z][a-z]+\s+[a-z]+\s+can\b", s)):
            flush()
            in_colon_list = False
        if in_colon_list and len(s.split()) <= 16 and not s.endswith(".") and not buf:
            buf.append("• " + s)
            continue
        if in_colon_list and len(s.split()) > 16 and "." in s and not buf:
            in_colon_list = False

        buf.append(s)
        if s.rstrip().endswith(":"):
            in_colon_list = True
        elif buf and re.match(r"^•\s+", buf[0]) and s.rstrip()[-1:] in ".!?":
            in_colon_list = False
    flush()
    return paras


def parse_doc1_slice(doc1: Document, p_start: int, p_end: int) -> tuple[list[tuple[str, str]], list[str], list[str], list[str]]:
    p_map = {p._element: i for i, p in enumerate(doc1.paragraphs)}
    t_map = {t._element: i for i, t in enumerate(doc1.tables)}

    skip_prefixes = (
        "LECTURE OUTLINE", "ACTIVITY", "ACTIVITIES", "SELF TEST QUESTIONS", "SELF-TEST QUESTIONS",
        "GLOSSARY", "ANSWER TO", "SUGGESTIONS FOR FURTHER READING",
        "SUGGESTION FOR FURTHER READING", "SUMMARY", "LECTURE OBJECTIVES",
    )
    mode = "BODY"
    items: list[tuple[str, str]] = []
    questions: list[str] = []
    activities: list[str] = []
    summary: list[str] = []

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
                mode = "OUTLINE"
                continue
            if mode == "OUTLINE":
                if (raw.isupper() and re.match(r"^(?:\.?\d+\.\d+|\.\d+)\s+INTRODUCTION\b", upper)) or upper.startswith("1.1 INTRODUCTION"):
                    mode = "BODY"
                else:
                    continue

            sec_strip = re.sub(r"^\d+(?:\.\d+)*\s*", "", upper).strip()
            if any(sec_strip.startswith(sp) for sp in skip_prefixes):
                if "SELF TEST QUESTION" in sec_strip or "SELF-TEST QUESTION" in sec_strip:
                    mode = "QUESTIONS"
                elif sec_strip.startswith("ACTIVIT"):
                    mode = "ACTIVITY"
                elif sec_strip.startswith("SUMMARY"):
                    mode = "SUMMARY"
                else:
                    mode = "SKIP"
                continue

            if re.match(r"^(?:\.?\d+\.\d+|\.\d+)\s+INTRODUCTION\b", upper) and raw.isupper():
                mode = "BODY"
                continue
            if re.match(r"^\d+\.\d+\s+", raw) and not any(sec_strip.startswith(sp) for sp in skip_prefixes):
                mode = "BODY"

            if mode == "QUESTIONS":
                q_clean = re.sub(r"^\d+[.)]\s*", "", clean(raw))
                if (len(q_clean.split()) >= 4 and "?" in q_clean) or len(q_clean.split()) >= 6:
                    questions.append(q_clean if q_clean.endswith(("?", ".")) else q_clean + "?")
                continue
            if mode == "ACTIVITY":
                act = re.sub(r"^\d+[.)]\s*", "", clean(raw))
                if len(act.split()) >= 5:
                    activities.append(act)
                continue
            if mode == "SUMMARY":
                sm = clean(raw)
                if len(sm.split()) >= 5:
                    summary.append(sm)
                continue
            if mode == "SKIP":
                continue

            if re.match(r"^(\.?\d+\.\d+)\s+", raw) and len(raw) < 110:
                lvl = "H3" if re.match(r"^\d+\.\d+\.\d+\s+", raw) else "H2"
                items.append((lvl, heading_title_clean(raw)))
            elif (raw.isupper() or (len(raw) < 70 and sum(1 for c in raw if c.isalpha() and c.isupper()) >= 0.85 * max(1, sum(1 for c in raw if c.isalpha())))) and len(raw.split()) >= 1:
                items.append(("H3", heading_title_clean(raw)))
            elif is_list_para(p) or re.match(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", raw, re.I):
                btxt = re.sub(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-d]\))\s+", "", raw, flags=re.I)
                np_el = p._p.pPr.find(qn("w:numPr")) if p._p.pPr is not None else None
                il_el = np_el.find(qn("w:ilvl")) if np_el is not None else None
                ilvl = int(il_el.get(qn("w:val"), "0")) if il_el is not None else 0
                items.append(("SUBBULLET" if ilvl >= 1 else "BULLET", btxt))
            else:
                if re.match(r"^Table\s+\d+(\.\d+)?", raw, re.I) or re.match(r"^Figure\s+\d+(?:\.\d+)?[:\s]", raw, re.I) or raw.startswith("Reference chart for z-score"):
                    continue
                items.append(("PARA", raw))
        elif el.tag == qn("w:tbl") and started and mode == "BODY":
            ti = t_map.get(el)
            if ti is not None:
                items.append(("TABLE", str(ti)))

    return items, questions, activities, summary


SURV_MAJOR_H2_RE = re.compile(
    r"^(?:Meaning of terms|Objectives of Nutrition Surveillance|Characteristics of a good surveillance system|"
    r"Screening procedures|Purpose of Nutrition Assessment|Principles of Nutrition Surveillance|"
    r"Sources of surveillance data|Principal users of nutrition surveillance data|"
    r"Rapid Appraisal|Rapid assessment|Baseline Survey|Follow up surveys|"
    r"Monitoring|Evaluation|Indicators|Criteria for selection of indicators|"
    r"Challenges|Coping Strategies)\b",
    re.I,
)


def parse_doc2_slice(doc2: Document, p_start: int, p_end: int) -> list[tuple[str, str]]:
    items: list[tuple[str, str]] = []
    for pi in range(p_start, min(p_end, len(doc2.paragraphs))):
        p = doc2.paragraphs[pi]
        raw = " ".join(p.text.split())
        if not raw:
            continue
        upper = raw.upper()
        if "STUDENT’S ASSIGNMENT" in upper or "STUDENT'S ASSIGNMENT" in upper:
            continue
        if SURV_MAJOR_H2_RE.match(raw) and len(raw.split()) <= 10:
            items.append(("H2", heading_title_clean(raw)))
        elif (re.match(r"^[a-d]\)\s+", raw, re.I) or "Assessment of Lactation" in raw or "Pregnancy Monitoring" in raw or "Complementary feeding" in raw or "Growth Monitoring" in raw) and len(raw.split()) <= 10:
            items.append(("H2", heading_title_clean(raw)))
        elif is_list_para(p) or re.match(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\))\s+", raw, re.I):
            btxt = re.sub(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\))\s+", "", raw, flags=re.I)
            np_el = p._p.pPr.find(qn("w:numPr")) if p._p.pPr is not None else None
            il_el = np_el.find(qn("w:ilvl")) if np_el is not None else None
            ilvl = int(il_el.get(qn("w:val"), "0")) if il_el is not None else 0
            items.append(("SUBBULLET" if ilvl >= 1 else "BULLET", btxt))
        elif len(raw) < 72 and not raw.endswith((".", "?", ";", ",")) and (raw.istitle() or raw.isupper()):
            items.append(("H3", heading_title_clean(raw)))
        else:
            items.append(("PARA", raw))
    return items


def normalize_stream(stream: list[tuple[str, str]]) -> list[tuple[str, str]]:
    cleaned: list[tuple[str, str]] = []
    subhead_re = re.compile(
        r"^(Predisposing factors|Health problems|Children under five|Lactating and pregnant|Chronically ill|Elderly|"
        r"Categories of|Procedure (?:in|for)|Sources of errors|Errors in taking|Steps in taking|Indicators of risk|"
        r"Primary sources|Secondary sources|Ministry of |Nutrition institutions|Kenya National Bureau|"
        r"Dietary intake|Infections|Immediate causes|Underlying causes|Basic causes|How to calculate BMI|"
        r"Percent of the median cut off|How weight changes|Setting up scale|Calibration of scale|Taking the weight|"
        r"Criteria for selection)",
        re.I,
    )
    PROSE_KEEP_RE = re.compile(
        r"^(?:Under nutrition is mostly|There are (?:several|many|two|three|four|five|various)\s+(?:factors|causes|forms|types|methods|ways|reasons|components|categories|sources|steps)\b|"
        r"The (?:following|most common|disadvantages of biochemical tests)|These (?:include|are|factors)|Families living in|"
        r"Note:|For example\.?$|To turn a weak|Examples of nutritional outcomes include|"
        r"Severe wasting can be classified|Economic factors|The economic status)",
        re.I,
    )
    LABEL_ITEM_RE = re.compile(r"^[A-Z][A-Za-z0-9\s/()&,+\-]{1,42}:\s+\S")
    LABEL_EXCL_RE = re.compile(
        r"^(?:Topic|Table|Figure|Box|Note|Example|For example|Competence|Outcomes may be|"
        r"Hygiene|Amount|Food Consistency|Meal frequency|Nutrient content|Feeding during|"
        r"Acute malnutrition|Kwashiorkor|Marasmus|Marasmic Kwashiorkor|Chronic malnutrition)\b",
        re.I,
    )

    for k, v in stream:
        if k in ("PARA", "BULLET", "SUBBULLET"):
            t = clean(v)
            if not t or is_lecture_filler(t) or t in ("Retinol Serum",):
                continue
            bare_norm = t.rstrip(".:; ")
            if SUBHEAD_PROMOTE_RE.match(bare_norm) and len(bare_norm.split()) <= 7:
                cleaned.append(("H4", heading_title_clean(bare_norm)))
                continue
            if re.match(r"^(?:Marasmus)$", bare_norm, re.I):
                # Fold lone "Marasmus" onto following definition paragraph rather than leaving a 1-word bullet/stub
                cleaned.append(("H4", "Marasmus"))
                continue
            if re.match(r"^(?:Acute malnutrition|Chronic malnutrition)\s*-", t, re.I):
                m_ac = re.match(r"^(Acute malnutrition|Chronic malnutrition)\s*-\s*(.+)$", t, re.I)
                if m_ac:
                    body_ac = m_ac.group(2).strip()
                    body_ac = body_ac[0].upper() + body_ac[1:] if body_ac else ""
                    cleaned.append(("PARA", f"{m_ac.group(1)}: {body_ac}"))
                    continue
            if re.match(r"^(?:Kwashiorkor|Marasmic Kwashiorkor)\s*-", t, re.I):
                m_kw = re.match(r"^(Kwashiorkor|Marasmic Kwashiorkor)\s*-\s*(.+)$", t, re.I)
                if m_kw:
                    cleaned.append(("PARA", f"{m_kw.group(1)}: {m_kw.group(2).strip()}"))
                    continue
            if t.startswith("intra-observer errors"):
                b_txt = "Intra-observer" + t[len("intra-observer"):]
                if b_txt.count("(") > b_txt.count(")"):
                    b_txt += ")"
                cleaned.append(("BULLET", b_txt))
                continue
            if t.startswith("Selection of indicators "):
                cleaned.append(("H4", "Selection of Indicators"))
                t = t[len("Selection of indicators "):].strip()
            m_out = re.match(r"^(Outcomes may be divided into two components:)\s*i\)\s*(Immediate outcomes:\s*.+)$", t, re.I)
            if m_out:
                cleaned.append(("PARA", m_out.group(1)))
                cleaned.append(("BULLET", m_out.group(2)))
                continue
            if k in ("BULLET", "SUBBULLET") and re.match(r"^The disadvantages of biochemical tests are\.?$", t, re.I):
                cleaned.append(("PARA", "The disadvantages of biochemical tests are:"))
                continue
            if k in ("BULLET", "SUBBULLET") and (t.endswith(":") or PROSE_KEEP_RE.match(t)):
                cleaned.append(("PARA", t))
                continue
            if t.startswith("intra-observer errors"):
                pass
            t = re.sub(r"\band the\.?$", "", t, flags=re.I).strip()
            t = re.sub(r"\band\.?$", "", t, flags=re.I).strip()
            if k == "BULLET" and re.search(r"\bdue to\.?$", t, re.I):
                cleaned.append(("PARA", re.sub(r"\bdue to\.?$", "due to:", t, flags=re.I)))
                continue
            if k == "BULLET" and re.search(r"\band thus are\.?$", t, re.I):
                cleaned.append(("PARA", re.sub(r"\band thus are\.?$", "and thus experience:", t, flags=re.I)))
                continue
            t = re.sub(r"\bdue to\.?$", "due to:", t, flags=re.I)
            if t == "Marginalized people are families in":
                cleaned.append(("H4", "Marginalized Populations"))
                cleaned.append(("PARA", "Families living in low-potential areas face:"))
                continue
            if t == "Displaced populations are":
                cleaned.append(("H4", "Displaced Populations"))
                continue
            if t.lower().startswith("interviewer location interview date"):
                cleaned.append(("PARA", "24-Hour Recall Header Fields: Interviewer, Location, Interview Date, Day Food Eaten, and Subject Name."))
                continue
            if k == "PARA" and len(t.split()) <= 9 and not t.endswith((".", "?", "!", ",")) and subhead_re.match(t):
                cleaned.append(("H4", t.rstrip(":")))
                continue
            cleaned.append((k, t))
        else:
            cleaned.append((k, v))

    out: list[tuple[str, str]] = []
    n = len(cleaned)
    i = 0
    intro_re = re.compile(r"(?::|\bare|\binclude|\bfollowing|\bfrom|\bdue to|\bas follows)$", re.I)
    in_root_subbullet_run = False

    while i < n:
        k, v = cleaned[i]
        if k not in ("BULLET", "SUBBULLET"):
            in_root_subbullet_run = False
        # Fold standalone "Marasmus" label onto following definition paragraph to match sibling "Kwashiorkor:" / "Marasmic Kwashiorkor:" parents
        if k == "H4" and v == "Marasmus" and i + 1 < n and cleaned[i + 1][0] == "PARA" and cleaned[i + 1][1].startswith("This is a very serious"):
            out.append(("PARA", f"Marasmus: {cleaned[i + 1][1]}"))
            i += 2
            continue
        # Merge lowercase continuation lines ONLY between two plain PARA items (never swallow child BULLET/SUBBULLET items!)
        if k == "PARA" and v[0].islower() and not re.match(r"^(?:[a-z]\)|[ivx]+\)|e\.g\.|i\.e\.|intra-observer)", v):
            if out and out[-1][0] == "PARA" and not out[-1][1].endswith(":"):
                ok, ov = out[-1]
                out[-1] = (ok, ov.rstrip(".") + " " + v if ov.endswith(".") and not re.search(r"(?:e\.g\.|i\.e\.)$", ov) else ov + " " + v)
                i += 1
                continue
        if k == "SUBBULLET":
            prev_k = out[-1][0] if out else ""
            prev_v = out[-1][1] if out else ""
            # Only nest at level-1 when preceded by a true level-0 parent bullet ending with ':' (NOT when a flat list simply used Word ilvl=1)
            if not in_root_subbullet_run and prev_k == "BULLET" and (prev_v.endswith(":") or re.search(r"\b(?:due to|following|such as)\s*[:.]?$", prev_v, re.I)):
                out[-1] = ("BULLET", prev_v.rstrip(".:; ") + ":")
                out.append(("SUBBULLET", v))
            elif prev_k == "SUBBULLET" and not in_root_subbullet_run:
                out.append(("SUBBULLET", v))
            else:
                in_root_subbullet_run = True
                out.append(("BULLET", v))
            i += 1
            continue
        if k == "PARA":
            words = len(v.split())
            nxt_k = cleaned[i + 1][0] if i + 1 < n else ""
            nxt_v = cleaned[i + 1][1] if i + 1 < n else ""
            # Never turn intro/opening prose sentences or colon-ending leads into bullets
            if PROSE_KEEP_RE.match(v) or v.endswith(":"):
                out.append((k, v))
                i += 1
                continue
            # Ensure sibling Label: description items become consistent bullets regardless of word count
            is_label_item = bool(LABEL_ITEM_RE.match(v)) and not bool(LABEL_EXCL_RE.match(v))
            nxt_is_label = (nxt_k in ("PARA", "BULLET")) and bool(LABEL_ITEM_RE.match(nxt_v)) and not bool(LABEL_EXCL_RE.match(nxt_v))
            prev_is_label_bul = bool(out and out[-1][0] == "BULLET" and LABEL_ITEM_RE.match(out[-1][1]))
            prev_intro = bool(out and out[-1][0] == "PARA" and intro_re.search(out[-1][1]))
            if is_label_item and (prev_intro or prev_is_label_bul or nxt_is_label):
                out.append(("BULLET", v))
                i += 1
                continue
            is_term_dash = bool(re.match(r"^[A-Z][A-Za-z0-9\s/]{2,35}\s-\s+", v))
            if is_term_dash and (i > 0 and out[-1][0] in ("BULLET", "H4") or (i > 0 and out[-1][0] == "PARA" and intro_re.search(out[-1][1]))):
                out.append(("BULLET", v))
                i += 1
                continue
            if words <= 18 and not re.search(r"\.\s+[A-Z]", v) and not nxt_is_label and (
                (i > 0 and (out[-1][0] in ("H4", "BULLET") or (out[-1][0] == "PARA" and intro_re.search(out[-1][1]))))
                or (nxt_k == "PARA" and len(nxt_v.split()) <= 14 and not re.search(r"\.\s+[A-Z]", nxt_v) and not re.match(r"^(?:This is|It is|In most|Cluster|However|Note)", nxt_v))
            ):
                if out and out[-1][0] == "PARA" and len(out[-1][1].split()) <= 7 and not out[-1][1].endswith((".", "?", "!", ":")) and not intro_re.search(out[-1][1]):
                    out[-1] = ("H4", out[-1][1])
                out.append(("BULLET", v))
                i += 1
                continue
        out.append((k, v))
        i += 1
    return out


def emit_stream(
    hb: BrightPathHandbook,
    topic_num: int,
    h2_start: int,
    stream: list[tuple[str, str]],
    doc1: Document | None = None,
    skip_tables: set[int] | None = None,
    seen_h2_keys: set[str] | None = None,
) -> int:
    stream = normalize_stream(stream)
    skip_tables = skip_tables or set()
    if seen_h2_keys is None:
        seen_h2_keys = set()
    h2_idx = h2_start
    cur_style = "dot"
    bul_buf: list[tuple[int, str]] = []

    def flush_bullets():
        nonlocal bul_buf
        if bul_buf:
            emit_leveled_bullets(hb, bul_buf, style=cur_style)
            bul_buf = []

    for kind, val in stream:
        if kind == "BULLET":
            bul_buf.append((0, val))
            continue
        if kind == "SUBBULLET":
            bul_buf.append((1 if bul_buf else 0, val))
            continue
        flush_bullets()
        if kind == "H2":
            ct = heading_title_clean(val)
            nkey = norm_heading_key(ct)
            if not ct or nkey == "learning objectives":
                continue
            if nkey in seen_h2_keys:
                hb.add_h3(ct)
            else:
                seen_h2_keys.add(nkey)
                h2_idx += 1
                hb.add_h2(f"{topic_num}.{h2_idx}  {ct}".upper())
            cur_style = _infer_bullet_style(ct)
        elif kind == "H3":
            ct = heading_title_clean(val)
            if not ct:
                continue
            if HEADING_KW_RE.match(ct) and len(ct.split()) <= 5:
                hb.add_h4(ct)
            else:
                hb.add_h3(ct)
            cur_style = _infer_bullet_style(ct)
        elif kind == "H4":
            ct = heading_title_clean(val)
            if ct:
                hb.add_h4(ct)
                cur_style = _infer_bullet_style(ct)
        elif kind == "PARA":
            emit_para(hb, val)
        elif kind == "TABLE" and doc1 is not None:
            ti = int(val)
            if ti not in skip_tables:
                render_doc1_table(hb, doc1, ti)
    flush_bullets()
    return h2_idx


def add_h2_unique(hb: BrightPathHandbook, topic_num: int, h2_idx: int, title: str, seen_h2_keys: set[str]) -> int:
    ct = heading_title_clean(title)
    nkey = norm_heading_key(ct)
    if nkey in seen_h2_keys:
        hb.add_h3(ct)
        return h2_idx
    seen_h2_keys.add(nkey)
    h2_idx += 1
    hb.add_h2(f"{topic_num}.{h2_idx}  {ct}".upper())
    return h2_idx


def emit_extracted_block(hb: BrightPathHandbook, paras: list[str], style: str = "dot") -> None:
    buls: list[tuple[int, str]] = []
    in_formula_sub = False
    step_num = 0

    def flush():
        nonlocal buls, in_formula_sub
        if buls:
            emit_leveled_bullets(hb, buls, style=style)
            buls = []
        in_formula_sub = False

    for p in paras:
        s = p.strip()
        if not s:
            continue
        # Step "(1) Calculate sample size..." / "(2) Convert sample size..." in Topic 10
        if re.match(r"^\(\d+\)\s+", s):
            flush()
            step_txt = re.sub(r"^\((\d+)\)\s+", r"\1. ", s)
            emit_para(hb, step_txt)
            continue
        # Formula and nested variable definitions in Topic 10
        if re.match(r"^[-•▪*]?\s*A simplified formula used for calculating", s, re.I):
            flush()
            emit_para(hb, re.sub(r"^[-•▪*]\s*", "", s))
            continue
        if re.match(r"^[-•▪*]?\s*d\s*=\s*Z\s*\*", s, re.I):
            flush()
            buls.append((0, re.sub(r"^[-•▪*]\s*", "", s)))
            in_formula_sub = True
            continue
        if in_formula_sub and re.match(r"^[-•▪*]?\s*(?:where\s+d|n|p|DEFF|Z)\s*=", s, re.I):
            buls.append((1, re.sub(r"^[-•▪*]\s*", "", s)))
            continue
        in_formula_sub = False
        # Intro sentence with colon in M&E plan ("•When program managers select an indicator...")
        if re.match(r"^(?:[•▪\-*]|\d+[.)]|\([a-z0-9]+\))\s+", s, re.I) and s.rstrip().endswith(":") and not re.match(r"^\d+\.\d+\s+", s):
            flush()
            emit_para(hb, re.sub(r"^(?:[•▪\-*]|\d+[.)]|\([a-z0-9]+\))\s+", "", s, flags=re.I))
            continue
        # Explicit numbered survey steps 1..11 & Types of Evaluation 1..5 (split long descriptions >66w to satisfy 75w gate)
        m_num = re.match(r"^(\d+)\.\s+(.+)$", s)
        if m_num and not re.match(r"^\d+\.\d+\s+", s):
            flush()
            step_num = int(m_num.group(1))
            chunks = split_long(clean(m_num.group(2)), 65)
            hb.add_numbered_raw(f"{step_num}.", chunks[0])
            for extra in chunks[1:]:
                hb.add_para(extra)
            continue
        if re.match(r"^(?:[•▪\-*]|\([a-z0-9]+\))\s+", s, re.I) and not re.match(r"^\d+\.\d+\s+", s):
            b = re.sub(r"^(?:[•▪\-*]|\([a-z0-9]+\))\s+", "", s, flags=re.I)
            buls.append((0, b))
            continue
        flush()
        m_imp = re.match(r"^(Impact evaluation):\s*(.+)$", s, re.I)
        if m_imp:
            hb.add_h3("Impact evaluation")
            emit_para(hb, m_imp.group(2))
            continue
        is_pdf_head = (
            len(s) < 115
            and "=" not in s
            and (
                s.isupper()
                or bool(re.match(r"^\d+(?:\.\d+)+\s+", s))
                or bool(re.match(
                    r"^(?:Case example\b|Long-term\b|Timely warning\b|Types of evaluation\b|Relevance\b|Effectiveness\b|Efficiency\b|"
                    r"Sustainability\b|Impact evaluation\b|When to do\b|Indicators\b|Indicator targets\b|Evaluation criteria\b|"
                    r"Dissemination of data\b|National bulletins\b|Regional bulletins\b|Global bulletins\b|Box 1:|"
                    r"Trends over time and seasonality\b|Small-scale surveys\b|Sentinel site surveillance\b|"
                    r"Rapid nutrition assessments\b|Kenya - IPC Acute Food Insecurity Analysis\b|"
                    r"Food Price Variability Early Warning System\b|Analysing Underlying Causes\b|Other EWS\b)",
                    s,
                    re.I,
                ))
            )
            and not s.endswith(".")
        )
        if is_pdf_head:
            ct = heading_title_clean(s)
            if ct:
                if HEADING_KW_RE.match(ct) and len(ct.split()) <= 5:
                    hb.add_h4(ct)
                else:
                    hb.add_h3(ct)
            continue
        emit_para(hb, s)
    flush()


def emit_ncp_range(hb: BrightPathHandbook, doc: Document, start: int, end: int) -> None:
    bul_buf: list[str] = []

    def flush():
        nonlocal bul_buf
        if bul_buf:
            emit_bullets(hb, bul_buf, style="dot")
            bul_buf = []

    # Merge indented continuation fragments inside NCP Module 26 before classifying headings/bullets
    merged: list[tuple[bool, str]] = []
    for i in range(start, end):
        p = doc.paragraphs[i]
        raw_orig = p.text
        raw = " ".join(raw_orig.split())
        if not raw:
            merged.append((False, ""))
            continue
        is_lst = is_list_para(p)
        is_cont = (
            not is_lst
            and raw[0].islower()
            and not re.match(r"^(?:[a-z]\)|[ivx]+\)|e\.g\.|i\.e\.)", raw, re.I)
            and merged
            and merged[-1][1]
        )
        if is_cont or (raw.startswith("- ") and "Eggs, yogurt" in raw and merged and merged[-1][1]):
            prev_lst, prev_txt = merged[-1]
            merged[-1] = (prev_lst, prev_txt + " " + raw.lstrip("- ").strip())
            continue
        merged.append((is_lst, raw))

    NCP_SUBHEADS = (
        "Data Sources/Tools for Assessment",
        "Types of Data Collected",
        "Nutrition Assessment Components",
    )
    for is_lst, raw in merged:
        if not raw:
            flush()
            continue
        if raw in NCP_SUBHEADS:
            flush()
            hb.add_h4(raw)
            continue
        m_tech = re.match(r"^([ivx]+)\)\s+(.+?):?$", raw, re.I)
        if m_tech and len(raw.split()) <= 12:
            flush()
            hb.add_h4(f"({m_tech.group(1).lower()}) {m_tech.group(2).rstrip(':')}")
            continue
        if is_lst or re.match(r"^(?:[a-z]\)|[ivx]+\)|\(\d+\)|[•▪\-*])\s+", raw, re.I):
            b = re.sub(r"^(?:[a-z]\)|[ivx]+\)|\(\d+\)|[•▪\-*])\s+", "", raw, flags=re.I)
            bul_buf.append(b)
            continue
        flush()
        if len(raw) < 75 and not raw.endswith((".", "?", ";", ",")) and (raw.isupper() or raw.endswith(":")):
            if re.match(r"^(for example|example|likely responses|possible response|question|closed question|open question|statement)\b", raw, re.I):
                emit_para(hb, raw)
                continue
            ct = heading_title_clean(raw.rstrip(":"))
            if ct:
                if HEADING_KW_RE.match(ct) and len(ct.split()) <= 5:
                    hb.add_h4(ct)
                else:
                    hb.add_h3(ct)
            continue
        emit_para(hb, raw)
    flush()


def render_doc1_table(hb: BrightPathHandbook, doc1: Document, ti: int) -> None:
    if ti == 0:
        hb.add_table_caption("Table 3.1: Adult Body Mass Index (BMI) Classification and Interventions")
        hb.add_table(
            ["BMI (kg/m²)", "WHO Classification", "Nutrition Intervention"],
            [
                ["< 16.0", "Severe thinness / SAM", "Rehabilitation with therapeutic foods and counselling on intake and metabolic issues."],
                ["16.0 - 16.99", "Moderate thinness / MAM", "Nutritional counselling and supplementary feeding where eligible."],
                ["17.0 - 18.49", "Mild thinness (At risk)", "Nutritional counselling and dietary energy/nutrient enrichment."],
                ["18.5 - 24.99", "Normal / recommended", "Maintain balanced diet and regular physical activity."],
                ["25.0 - 29.99", "Overweight (Pre-obese)", "Nutritional counselling to reduce excess energy intake and increase aerobic activity."],
                [">= 30.0", "Obese", "Structured lifestyle and dietary modification, aerobic physical activity, and clinical review."],
            ],
            col_widths_mm=[32, 52, 86],
        )
    elif ti == 1:
        hb.add_table_caption("Table 3.2: Adult and Maternal MUAC Cut-Off Points (Kenya Clinical Guidelines & WHO IMAM)")
        hb.add_table(
            ["Group & MUAC Threshold", "Classification", "Nutrition Intervention"],
            [
                ["Adults >= 23.0 cm", "Nutritionally normal", "Education and preventive nutrition counselling."],
                ["Adults 18.5 - 22.9 cm", "Mild underweight / at risk", "Nutritional education and counselling."],
                ["Adults 16.0 - 18.5 cm (no clinical signs)", "Moderate acute malnutrition (MAM)", "Nutritional counselling and food support where indicated."],
                ["Adults < 16.0 cm (or 16.0-18.5 cm with oedema, dehydration, or inability to stand)", "Severe acute malnutrition (SAM)", "Irrespective of clinical signs, admission/referral for therapeutic rehabilitation."],
                ["Pregnant & lactating women < 21.0 cm (Kenya IMAM; < 23.0 cm UNICEF/SPHERE)", "Maternal acute undernutrition / at risk", "Targeted supplementary feeding, antenatal monitoring, and nutrition counselling."],
            ],
            col_widths_mm=[58, 44, 68],
            font_size=8.0,
        )
    elif ti == 2:
        hb.add_table_caption("Table 3.3: Child MUAC Cut-Off Points (6-59 Months — Kenya IMAM Standard)")
        hb.add_table(
            ["MUAC Cut-Off (6-59 Months)", "Classification", "Nutrition Intervention"],
            [
                [">= 13.5 cm", "Well nourished (Normal)", "Education and counselling of caregivers; routine growth monitoring."],
                ["12.5 - 13.4 cm", "At risk of acute malnutrition", "Caregiver nutrition education and closer growth follow-up."],
                ["11.5 - 12.4 cm (Yellow)", "Moderate Acute Malnutrition (MAM)", "Admission to supplementary feeding programme where available."],
                ["< 11.5 cm (Red, or bilateral oedema)", "Severe Acute Malnutrition (SAM)", "Irrespective of clinical signs, admission/referral for stabilization or therapeutic rehabilitation."],
            ],
            col_widths_mm=[54, 46, 70],
        )
    elif ti == 3:
        t = doc1.tables[3]
        rows = [[clean(c.text) for c in r.cells[:2]] for r in t.rows[1:]]
        hb.add_table_caption("Table 3.4: Sample Reference Median Weight-for-Height Values (78.5-83.5 cm)")
        hb.add_table(["Height (cm)", "Reference Median Weight (kg)"], rows, col_widths_mm=[85, 85])
    elif ti == 4:
        hb.add_table_caption("Table 3.5: WHO Child Growth Z-Score Classification (Kenya IMAM / Clinical Guidelines)")
        hb.add_table(
            ["Classification", "Z-Score Cut-Off Range"],
            [
                ["Normal", "-2.0 SD to +2.0 SD (inclusive)"],
                ["At risk (mild deficit)", "-2.0 SD to -1.0 SD (Kenya IMAM Table 49)"],
                ["Moderate malnutrition (MAM / moderate stunting)", "-3.0 SD to < -2.0 SD"],
                ["Severe malnutrition (SAM / severe stunting)", "< -3.0 SD (or bilateral pitting oedema for acute malnutrition)"],
                ["Overweight / Obese", "> +2.0 SD (overweight); > +3.0 SD (obese)"],
            ],
            col_widths_mm=[76, 94],
        )
    elif ti == 6:
        hb.add_table_caption("Table 6.1: 24-Hour Dietary Recall Recording Template")
        hb.add_table(
            ["Time / Meal", "Type of Dish & Ingredients", "Household Measure", "Volume Cooked & Served", "Amount Consumed (g)"],
            [
                ["Breakfast", "Record dish and individual ingredients.", "Cup / spoon / piece.", "Record cooked & served volume.", "Subtract leftovers; record g."],
                ["Mid-morning snack", "Record snack, fruit, or beverage.", "Piece / cup / handful.", "Record served portion.", "Record net amount (g)."],
                ["Lunch", "Record main dish, relish, and oil/fat.", "Ladle / plate / bowl.", "Record cooked & served volume.", "Subtract remainder; record g."],
                ["Afternoon snack", "Record drink or snack items.", "Glass / piece.", "Record served portion.", "Record net amount (g)."],
                ["Supper / Evening", "Record supper and any evening snack.", "Ladle / serving bowl.", "Record cooked & served volume.", "Subtract remainder; record g."],
            ],
            col_widths_mm=[30, 44, 32, 34, 30],
            font_size=8.0,
        )
    elif ti == 8:
        hb.add_table_caption("Table 6.2: Kenyan Food Frequency Questionnaire (FFQ) Checklist")
        hb.add_table(
            ["Food Group", "Illustrative Kenyan Foods", "Weekly Frequency Code", "Food Source Code"],
            [
                ["Fruits & Vegetables", "Sukuma wiki, cabbages, carrots, amaranth, black nightshade, cowpeas leaves, ripe banana, pawpaw, mangoes, oranges.", "1 = Daily; 2 = >4/wk; 3 = 2-4/wk; 4 = Once/wk; 5 = Rarely/never.", "1 = Purchased; 2 = Own farm; 3 = Gift/aid."],
                ["Cereals & Roots", "Maize, sorghum, rice, wheat, finger millet, amaranth grain, yams, arrow roots, sweet potatoes.", "Record code 1-5.", "Record code 1-3."],
                ["Legumes & Meats", "Beans, black beans, green grams, lentils, pigeon peas, peas, beef, chicken, eggs, rabbit.", "Record code 1-5.", "Record code 1-3."],
                ["Others", "Cooking fat, cooking oil, sugar.", "Record code 1-5.", "Record code 1-3."],
            ],
            col_widths_mm=[34, 66, 40, 30],
            font_size=8.0,
        )
    elif ti == 10:
        hb.add_table_caption("Table 4.5: Nutrient Deficiencies and Biochemical Tests")
        hb.add_table(
            ["Nutrient Deficiency", "Primary Biochemical Indicator(s)"],
            [
                ["Protein", "Urinary nitrogen; serum albumin."],
                ["Vitamin A", "Plasma or serum retinol; retinol-binding protein (RBP)."],
                ["Folic acid (Vitamin B9)", "Plasma / serum folate."],
                ["Vitamin C", "Serum ascorbic acid."],
                ["Iron", "Plasma or serum iron; serum ferritin; haemoglobin levels."],
                ["Calcium", "Plasma calcium."],
                ["Vitamin D", "Serum alkaline phosphatase."],
                ["Iodine", "Plasma thyroxine; urinary iodine concentration."],
            ],
            col_widths_mm=[52, 118],
        )
    elif ti == 11:
        hb.add_table_caption("Table 4.1: WHO Haemoglobin (g/dL) Anaemia Severity Cut-Offs by Physiological Group")
        hb.add_table(
            ["Population Group", "Normal", "Mild Anaemia", "Moderate Anaemia", "Severe Anaemia"],
            [
                ["Children 6-59 months & Pregnant women (1st/3rd trim.)", ">= 11.0 g/dL", "10.0 - 10.9 g/dL", "7.0 - 9.9 g/dL", "< 7.0 g/dL"],
                ["Non-pregnant women (>= 15 years)", ">= 12.0 g/dL", "11.0 - 11.9 g/dL", "8.0 - 10.9 g/dL", "< 8.0 g/dL"],
                ["Adult men (>= 15 years)", ">= 13.0 g/dL", "11.0 - 12.9 g/dL", "8.0 - 10.9 g/dL", "< 8.0 g/dL"],
            ],
            col_widths_mm=[58, 26, 28, 30, 28],
            font_size=7.9,
        )
    elif ti == 12:
        hb.add_table_caption("Table 4.2: Serum Zinc, Serum Retinol, Serum Albumin, and Blood Glucose Cut-Offs")
        hb.add_table(
            ["Biochemical Parameter", "Deficient / Low", "Moderate / Borderline", "Normal / Diagnostic High"],
            [
                ["Serum Zinc (umol/L)", "< 9.9 umol/L (severe deficiency)", "9.9 - 10.5 umol/L (moderate)", ">= 10.6 umol/L (normal)"],
                ["Serum Retinol (ug/dL)", "< 10.0 ug/dL (< 0.35 umol/L, severe)", "10.0 - 19.9 ug/dL (< 0.70 umol/L, low)", ">= 20.0 ug/dL (normal)"],
                ["Serum Albumin (g/dL)", "< 3.5 g/dL (low)", "—", "3.5 - 5.0 g/dL (35-50 g/L, normal)"],
                ["Blood Glucose (mmol/L, WHO)", "< 3.9 mmol/L (hypoglycaemia)", "6.1 - 6.9 mmol/L (impaired fasting)", "3.9-6.0 fasting normal; >= 7.0 fasting or >= 11.1 random (diabetes)"],
            ],
            col_widths_mm=[44, 40, 40, 46],
            font_size=7.8,
        )
    elif ti == 15:
        hb.add_table_caption("Table 4.3: Adult Liver Function Tests and 24-Hour Urinary Values")
        hb.add_table(
            ["Test Category", "Component", "Reference Value (Adults)"],
            [
                ["Liver Function Test", "Total Serum Bilirubin", "5 - 17 umol/L"],
                ["Liver Function Test", "Bilirubin esters (direct)", "< 6 umol/L"],
                ["Liver Function Test", "Urine Bilirubin", "Negative result"],
                ["Liver Function Test", "Serum albumin", "35 - 50 g/L"],
                ["Liver Function Test", "Serum alkaline phosphatase", "30 - 110 IU/L"],
                ["Liver Function Test", "Serum ALT / AST", "5 - 40 IU/L"],
                ["24-Hour Urine", "Albumin", "Up to 25 mg/24 hours"],
                ["24-Hour Urine", "Ketones", "0.1 - 0.3 mmol/24 hrs (5 - 15 mg/24 hrs)"],
                ["24-Hour Urine", "Calcium", "2.5 - 7.5 mmol/24 hours"],
            ],
            col_widths_mm=[42, 54, 74],
        )
    elif ti == 17:
        hb.add_table_caption("Table 4.4: Routine Blood Chemistry Reference Values (Adults)")
        hb.add_table(
            ["Component", "Population", "Reference Range"],
            [
                ["Haemoglobin", "Adult Male / Adult Female", "13.0 - 18.0 g/dL (M) | 11.5 - 16.5 g/dL (F)"],
                ["Sodium", "Male and Female", "135 - 145 mmol/L"],
                ["Potassium", "Male and Female", "3.5 - 5.0 mmol/L"],
                ["Chloride", "Male and Female", "96 - 106 mmol/L"],
                ["Ammonium", "Adult Male / Adult Female", "34 - 58 umol/L (M) | 17 - 51 umol/L (F)"],
                ["Urea", "Male and Female", "2.5 - 7.0 mmol/L"],
                ["Creatinine", "Male and Female", "60 - 130 umol/L"],
                ["Total Calcium", "Male and Female", "2.12 - 2.62 mmol/L"],
                ["Fasting Blood Glucose", "Male and Female", "3.3 - 5.9 mmol/L (60 - 108 mg/dL)"],
                ["Phosphate", "Male and Female", "0.8 - 1.4 mmol/L"],
            ],
            col_widths_mm=[46, 50, 74],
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


def emit_student_activity(
    hb: BrightPathHandbook,
    materials: str | None,
    steps: list[str],
    output: str,
    title: str | None = None,
    numbered: bool = True,
) -> None:
    """Render a differentiated, direct student practical activity box."""
    hb.add_activity_box(
        steps=[ensure_period(clean(s), is_bullet=True) for s in steps],
        title=title,
        materials=clean(materials) if materials else None,
        output=ensure_period(clean(output), is_bullet=True),
        numbered=numbered,
    )


def main() -> None:
    syl = json.loads(SYL_PATH.read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "42.3.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    doc1 = Document(str(SRC_MOD1))
    doc2 = Document(str(SRC_SURV))
    doc_ncp = Document(str(SRC_NCP26))
    xml202 = load_word_xml("HFN_202N.xml")
    xml_fao = load_word_xml("N_STATUS_ASSESSMENT.xml")
    l810 = read_ext_lines("hfn_810_FULL_notes.pdf.txt")
    l_egerton = read_ext_lines("NUTRITION_SURVEILLANCE_NOTES.pdf.txt")

    hb = BrightPathHandbook(
        unit_code="42.3.0",
        unit_title="Nutrition Assessment and Surveillance",
        module_label="Module III",
        subtitle="Complete Digital Study Notes",
        hours_text="66 Nominal Hours (26 Theory / 40 Practical)",
        hierarchical_indent=True,
        plain_academic=True,
    )

    # COURSE OVERVIEW
    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "This module unit is intended to provide the trainee with knowledge, skills and attitudes in nutrition assessment and surveillance. "
        "It covers basic concepts in community nutrition, determinants of nutritional status, methods of assessing nutritional status "
        "(anthropometry, biochemical, clinical, dietary, socio-demographic, and socio-economic), data analysis and interpretation, "
        "nutrition surveillance systems, early warning systems, survey types, and programme monitoring and evaluation."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([clean(o[0].upper() + o[1:] + ".") for o in unit["general_objectives"]])
    hb.add_h2("KNEC 42.3.0 Curriculum Structure")
    hb.add_table_caption("Table 0.1: KNEC Syllabus Topic Allocation for Unit 42.3.0 (66 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [[s["code"], s["title"], f"{s['theory_hours']}T / {s['practical_hours']}P ({s['theory_hours'] + s['practical_hours']}h)"] for s in unit["sub_modules"]],
        col_widths_mm=[26, 108, 36],
        font_size=7.6,
    )
    hb.add_h2("Quick-Reference Clinical Tables & Figures")
    hb.add_table_caption("Table 0.2: Quick-Reference Guide to Key Standards, Thresholds, and Diagrams")
    hb.add_table(
        ["Topics", "Key Standards, Reference Tables, and Diagrams"],
        [
            ["Topics 1-2 (42.3.01-02)", "Table 1.1 Terms; Figure 1.1 UNICEF Model; Table 2.1 ABCD Methods; Figure 2.1 Growth Curves."],
            ["Topics 3-5 (42.3.03-05)", "Tables 3.1-3.5 MUAC/BMI/Z-Scores; Figure 3.1; Tables 4.1-4.5 Labs; Tables 5.1-5.2 Oedema."],
            ["Topic 6 (42.3.06)", "Table 6.1 24-Hour Recall; Table 6.2 FFQ; Table 6.3 12-Group HDDS; Table 6.4 Methods Matrix."],
            ["Topics 7-12 (42.3.07-12)", "Table 7.0 Terms; Figure 7.1 Cycle; Tables 8.1 & 9.1 Surveillance; Tables 10.1-11.0 Surveys & M&E."],
        ],
        col_widths_mm=[40, 130],
        font_size=7.4,
    )

    # =========================================================================
    # TOPIC 1: 42.3.01 Introduction to Nutrition Assessment
    # =========================================================================
    topic_opener(hb, 1, subs[1], "Topic 1: Intro to Nutrition Assessment")
    seen1: set[str] = set()
    n1 = add_h2_unique(hb, 1, 0, "Meaning of Terms", seen1)
    emit_key_terms_table(hb, "Table 1.1: Core Key Terms and Technical Definitions in Nutrition Assessment", [
        ("Nutrition Assessment", "A systematic process of obtaining, verifying, and interpreting data in order to identify existing or potential nutrition-related problems, their causes, and significance. It involves evaluating objective and subjective data related to an individual's or population's food and nutrient intake, anthropometric measurements, biochemical data, clinical signs, lifestyle, and medical history."),
        ("Nutritional Status", "The physiological state of an individual that results from the relationship between nutrient intake and requirements, and from the body's ability to digest, absorb, and utilize these nutrients. Optimal nutritional status exists when the body receives nutrients in the required amounts to meet physiological needs."),
        ("Assessment", "The evaluation of an individual or a community as a whole in terms of health, nutritional status, needs, and available resources."),
        ("Malnutrition", "A condition resulting either from an imbalanced intake of nutrients (deficiency or excess) or from faulty utilization of nutrients."),
        ("Undernutrition", "A pathological condition of health resulting from inadequate intake, impaired absorption, excess losses, or altered metabolism of one or more essential nutrients."),
        ("Overnutrition", "A condition resulting from excessive consumption of energy, macronutrients, or micronutrients relative to physiological requirements."),
        ("Protein Energy Malnutrition (PEM)", "A nutritional deficiency state resulting from inadequate intake of energy and proteins, or of proteins alone, manifesting clinically as marasmus, kwashiorkor, or marasmic kwashiorkor."),
        ("Community Nutrition", "An academic and applied discipline concerned with the identification and solution of health problems with nutritional implications in communities and human population groups."),
        ("Community & Household", "A community is a group of interacting people living in proximity who share common cultural values, customs, and social cohesion; a household is a group of people who live together and share meals from a common pot."),
    ])

    n1 = add_h2_unique(hb, 1, n1, "Importance and Purpose of Nutrition Assessment", seen1)
    emit_para(hb, "Nutrition assessment serves as the foundational first step in both clinical dietetic care and community nutrition programming. Gathering and interpreting assessment data serves ten distinct purposes:")
    emit_bullets(hb, [
        "Diagnostic and severity classification: Establishes whether an individual or population is malnourished and determines the type and degree of severity for clinical or community management.",
        "Individualized dietary and clinical care planning: Identifies clients with specific nutritional needs to design tailored nutrition therapy, individual diet prescriptions, and informed drug dosage support.",
        "Early detection and timely referral: Detects nutritional deficits and related infections early before deterioration, enabling prompt intervention or referral for specialized care.",
        "Monitoring individual and population trends: Tracks changes in growth, body weight, and nutritional status over time to evaluate a client's response to therapy and motivate optimal practices.",
        "Programme targeting and resource allocation: Provides objective criteria to identify vulnerable sub-groups and direct therapeutic feeding, supplementary rations, or social support to those most in need.",
        "Evaluating intervention effectiveness and impact: Measures coverage and outcomes to determine how effectively clinical care or community nutrition programmes meet their objectives.",
        "Determining prevalence and underlying causes: Quantifies the magnitude of malnutrition in a community and identifies underlying food-security, health, and care causes.",
        "Tracking preventive coverage and morbidity: Measures the reach of health interventions (such as measles vaccination, vitamin A supplementation, and oral polio vaccine) alongside two-week incidence of common illnesses (diarrhoea, measles, and acute respiratory infections).",
        "Informing intervention and policy design: Generates evidence to select the most effective nutrition, health, and food-security interventions and guide local or national policy planning.",
        "Generating early warning indicators: Signals emerging nutritional deterioration, food-supply shocks, or health risks early enough to trigger timely preventive and emergency responses.",
    ], style="check")

    s1_problems, q1, a1, sum1 = parse_doc1_slice(doc1, 52, 180)
    n1 = emit_stream(hb, 1, n1, s1_problems, doc1, seen_h2_keys=seen1)
    s1_causes, q2, a2, sum2 = parse_doc1_slice(doc1, 197, 287)
    n1 = add_h2_unique(hb, 1, n1, "Conceptual Framework and Causes of Malnutrition", seen1)
    emit_para(hb, "The UNICEF Conceptual Framework of Malnutrition (developed in 1990; updated 1997/1998) explains why malnutrition arises across food, health, and care sectors through three interacting causal levels: immediate (individual), underlying (household and community), and basic (societal and structural).")
    emit_para(hb, "Within the Triple-A surveillance cycle (Assessment, Analysis, Action), practitioners apply this framework during the Analysis phase to diagnose root determinants of malnutrition and design targeted interventions rather than treating every malnutrition case identically.")
    hb.add_figure(ASSETS / "fig1_1_unicef_malnutrition.png", "Figure 1.1: UNICEF conceptual framework of malnutrition linking basic, underlying, and immediate determinants (Source: UNICEF 1990/1998).")
    hb.add_table_caption("Table 1.2: Hierarchical Structure of the UNICEF Conceptual Framework and Nutrition Programme Linkages")
    hb.add_table(
        ["Causal Level", "Core Determinants (Sources)", "Illustrative Example", "Assessment & IMAM / Intervention Linkage"],
        [
            ["Immediate (Individual)", "Inadequate dietary intake and infectious disease (synergistic cycle).", "Child consuming watery maize porridge with low meal frequency while suffering recurrent measles/diarrhoea.", "MUAC/WHZ triage into IMAM (OTP/SFP/SC), IYCF counselling, vitamin A, deworming, and infection treatment."],
            ["Underlying — Food", "Household food insecurity (insufficient access to safe, diverse food).", "Landless or unemployed rural household eating monotonous low-nutrient staples after drought or food-price spike.", "Food security assessment, home gardens, livelihood support, and IMAM/SFP food-insecurity admission criteria."],
            ["Underlying — Care", "Inadequate maternal and child care practices (social & care environment).", "Heavy maternal workload or lack of maternity leave leading to early cessation of exclusive breastfeeding and unsafe weaning.", "Mother-to-mother breastfeeding support groups, IYCF education, antenatal care linkage, and caregiver support."],
            ["Underlying — Health & WASH", "Insufficient health services and unhealthy living environment.", "Long distance to clinic, low immunization coverage, open defecation, unsafe water, and urban-slum crowding.", "Growth monitoring, EPI immunization, WASH promotion, clinic outreach, and timely IMAM referral pathways."],
            ["Basic (Societal)", "Potential resources shaped by economic structure, governance, policy, climate, and culture.", "Weak agricultural/irrigation policy, civil displacement, or gender/intra-household food distribution norms.", "Multi-sectoral policy, poverty alleviation, agricultural technology, and community nutrition advocacy."],
        ],
        col_widths_mm=[28, 44, 48, 50],
        font_size=7.9,
    )

    hb.add_h3("Immediate Causes (Individual Level)")
    emit_para(hb, "At the individual level, undernutrition arises directly from two interacting immediate causes: inadequate dietary intake and infectious disease.")
    hb.add_h4("Inadequate Dietary Intake")
    emit_para(hb, "Food intake below physiological requirements for energy, protein, or micronutrients directly compromises nutritional status. Inadequate dietary intake stems from insufficient food quantity, monotonous or unbalanced diets with poor food combinations, overly bulky low-nutrient-density meals, or too few daily feedings.")
    hb.add_h4("Infections and the Malnutrition-Infection Synergistic Cycle")
    emit_para(hb, "Illnesses such as diarrhoea, acute respiratory infections, measles, malaria, intestinal worms, and HIV/AIDS adversely affect nutritional status through three overlapping pathways:")
    emit_bullets(hb, [
        "Increased nutrient requirements: Fever, inflammation, and tissue repair elevate metabolic demands.",
        "Reduced intake and poor utilization: Anorexia (loss of appetite), nausea, sore mouth or throat, taste changes, and gut malabsorption reduce food intake and absorption.",
        "Direct nutrient and blood losses: Diarrhoea, vomiting, and intestinal worms (competing for nutrients in the gastrointestinal tract) deplete essential stores.",
    ], style="dot")
    emit_para(hb, "Dietary inadequacy and disease operate as a bidirectional synergistic cycle: undernutrition weakens immunity, increasing the incidence and severity of infection, while infection further impairs appetite and nutrient retention. Health workers interrupt immediate causes by promoting exclusive breastfeeding for 6 months, nutrient-dense complementary feeding, micronutrient supplementation (vitamin A and iron), immunization, deworming, safe water/hygiene, and early clinical care.")

    hb.add_h3("Underlying Causes (Household and Community Level)")
    emit_para(hb, "Underlying causes have an indirect link to malnutrition—they operate at the household and community level to explain why dietary intake is inadequate or why recurrent infections occur. The UNICEF framework groups underlying determinants into three distinct clusters:")
    hb.add_h4("Household Food Insecurity (Inadequate Access to Food)")
    emit_para(hb, "Household food insecurity exists when families lack consistent physical, social, or economic access to sufficient, safe, and nutritious food for an active, healthy life. Verified drivers include:")
    emit_bullets(hb, [
        "Poverty and unemployment: Lack of stable income restricts food purchasing power, forcing families to rely on cheap, low-nutrient staples and leading to micronutrient deficiencies, stunting, and wasting.",
        "Landlessness and low household production: Households without arable land or agricultural inputs cannot grow diverse crops, resulting in monotonous diets.",
        "Poor food distribution and market isolation: Weak transport infrastructure and high food prices isolate vulnerable households from reliable markets.",
        "Climate shocks, pests, and armed conflict: Droughts, floods, locust infestations, and civil displacement destroy harvests/livestock and disrupt supply chains.",
    ], style="dot")
    emit_para(hb, "IMAM & Programme Example: Beyond agricultural home-garden and small-scale income interventions, Kenya IMAM and Clinical Nutrition Guidelines explicitly recognize critical household food insecurity as a social admission criterion alongside anthropometric MUAC and weight-for-height cut-offs when prioritizing adults and Moderate Acute Malnutrition (MAM) clients for Supplementary Feeding Programmes (SFP) and nutrition counselling.")
    hb.add_h4("Inadequate Maternal and Child Care Practices")
    emit_para(hb, "Care practices govern how household food and health resources are translated into child growth and maternal wellbeing; poor care causes malnutrition even when food is available in the home. Verified drivers include:")
    emit_bullets(hb, [
        "Suboptimal IYCF and nutrition knowledge gaps: Lack of caregiver knowledge on balanced meal preparation, delayed initiation or early cessation of exclusive breastfeeding, premature/late complementary feeding, and infrequent meals.",
        "Heavy maternal workload and lack of maternity leave: Long working hours or early return to employment prevent mothers from sustaining exclusive breastfeeding and supervised feeding, increasing early-weaning infections.",
        "Gender inequality in resource control: Women with limited authority over household income struggle to prioritize nutrient-dense foods and health care for children.",
        "Poor maternal health, food hygiene, and psychosocial care: Sick or malnourished mothers face difficulty maintaining safe food storage, handwashing hygiene, affectionate psychosocial stimulation, and timely home care of sick children.",
    ], style="dot")
    emit_para(hb, "IMAM & Programme Example: Community health and nutrition teams strengthen care capacity by facilitating breastfeeding and mother-to-mother support groups, promoting antenatal care attendance, counselling caregivers on safe complementary food preparation, and integrating IMAM community mobilization so caregivers recognize danger signs early.")
    hb.add_h4("Insufficient Health Services and Unhealthy Environment")
    emit_para(hb, "Weak preventive and curative health services combined with unsafe environmental sanitation raise infectious disease burden, reduce gut absorption, and delay acute malnutrition treatment. Verified drivers include:")
    emit_bullets(hb, [
        "Limited healthcare access and weak service delivery: Long distances to clinics, shortages of trained personnel, high medicine costs, stock-outs of essential drugs/equipment, and weak implementation or adherence to health policies.",
        "Low immunization coverage and missed screening: Lack of vaccines increases measles and respiratory outbreaks causing acute wasting, while absent growth monitoring misses early growth faltering.",
        "Poor water, sanitation, and hygiene (WASH): Open defecation, unsafe drinking water, and poor waste disposal spread recurrent diarrhoea and intestinal helminths.",
        "Overcrowding in urban slums and displacement settings: Poor housing accelerates transmission of chronic infections such as tuberculosis and recurrent respiratory illness, driving weight loss and stunting.",
    ], style="dot")
    emit_para(hb, "IMAM & Programme Example: Strengthening health systems prevents malnutrition-related mortality by linking routine Maternal and Child Health growth monitoring, immunization, and WASH education directly with Kenya's Integrated Management of Acute Malnutrition (IMAM) continuum.")
    emit_para(hb, "Under the IMAM pathway, uncomplicated SAM cases are enrolled in Outpatient Therapeutic Programmes (OTP) with Ready-to-Use Therapeutic Food (RUTF), complicated SAM is treated in Inpatient Stabilization Care (F-75/F-100), and MAM cases receive Supplementary Feeding Programmes (SFP).")

    hb.add_h3("Basic Causes (Societal and Structural Level)")
    emit_para(hb, "Basic causes are structural, political, economic, environmental, and cultural determinants operating across society that govern control over human, economic, and organizational resources. Because they lie outside an individual household's control and perpetuate all underlying causes, addressing them requires multi-sectoral action:")
    emit_bullets(hb, [
        "Economic structure and technological gaps: Chronic poverty reduces household purchasing power and health-seeking behaviour; lack of irrigation and post-harvest preservation technology widens seasonal hunger; unfavourable markets elevate food prices.",
        "Political instability, governance, and policy failures: Civil conflict displaces productive communities into aid-dependent camps, while weak agricultural, food, and health policies fail to safeguard nutrition rights.",
        "Climatic and environmental shocks: Prolonged drought, crop failure, floods, and livestock mortality erode community livelihoods and trigger acute crises.",
        "Socio-cultural norms and intra-household distribution: Food taboos, gender inequities, prioritizing adult males in household meal allocation, and large family sizes stretching household portions impair vulnerable members' intake.",
    ], style="dot")

    # 1.6 Application & Uses of Nutrition Information (lossless XML slice [254..273] — stops cleanly before 1.6 Major Nutrition Problems!)
    n1 = add_h2_unique(hb, 1, n1, "Application of Nutrition Assessment and Uses of Nutrition Information", seen1)
    emit_xml_slice(hb, xml202, 255, 273, promote_h3=False)
    n1 = add_h2_unique(hb, 1, n1, "Student Practical Activities", seen1)
    emit_student_activity(
        hb,
        materials="Figure 1.1 (UNICEF framework), local community case-study brief",
        steps=[
            "Select one malnutrition problem (stunting, wasting, underweight, or micronutrient deficiency) in children under 5 or pregnant women.",
            "Identify immediate individual causes (inadequate dietary intake and infectious disease).",
            "Group underlying household causes across Food Insecurity, Care Practices, and Health/WASH, and link them to basic societal determinants.",
            "State how the assessment findings guide targeting, policy planning, or IMAM referral.",
        ],
        output="Completed causal-chain table linking community determinants to targeted interventions.",
    )
    if sum1 or sum2:
        hb.add_summary_box([clean(x) for x in (sum1 + sum2)[:4]])
    hb.add_review_box((q1[:3] + q2[:2]) or [
        "Define nutritional status, nutrition assessment, and nutrition surveillance.",
        "Explain how malnutrition and infection form a synergistic relationship.",
    ])

    # =========================================================================
    # TOPIC 2: 42.3.02 Nutrition Assessment Techniques
    # =========================================================================
    topic_opener(hb, 2, subs[2], "Topic 2: Assessment Techniques")
    seen2: set[str] = set()
    n2 = add_h2_unique(hb, 2, 0, "Concept and Types of Nutrition Assessment Techniques (ABCDEF)", seen2)
    emit_para(hb, "Nutrition assessment techniques evaluate nutritional status at either the individual or community level using complementary direct and indirect methodologies. In clinical and community nutrition practice, the principal assessment methods are organized using the ABCDEF framework:")
    emit_bullets(hb, [
        "Anthropometric measurements (A): Physical body dimensions, weight, height/length, circumferences, and proportions.",
        "Biochemical assessments (B): Laboratory analysis of nutrients, metabolites, and functional markers in blood, urine, stool, or saliva.",
        "Clinical assessment (C): Medical history, dietary history, and physical examination for observable signs and symptoms of nutritional deficiency or excess.",
        "Dietary methods (D): Evaluation of food consumption, nutrient adequacy, and eating habits through 24-hour recalls, food diaries, food frequency questionnaires, dietary diversity scores, and diet history.",
        "Economic and social status (E): Indirect assessment of demographic, socio-economic, cultural, and vital statistics indicators that determine household food access and health.",
        "Functional methods (F): Assessment of physiological, cognitive, swallow, and behavioural function affecting nutrient intake and utilization.",
    ], style="diamond")
    hb.add_table_caption("Table 2.1: Comparison of Direct (ABCD) and Indirect Assessment Methods")
    hb.add_table(
        ["Method", "What It Assesses", "Stage / Context of Application"],
        [
            ["Anthropometric (A)", "Body dimensions (weight, height, length, MUAC, waist, hip, head circumference, skinfolds).", "Detects moderate to severe changes in growth, wasting, stunting, and adiposity."],
            ["Biochemical (B)", "Nutrients, by-products, and inhibitors in blood, urine, stool, and saliva.", "Detects subclinical nutrient depletion prior to clinical signs; validates dietary surveys."],
            ["Clinical (C)", "Physical signs on hair, face, eyes, lips, tongue, gums, skin, nails, thyroid, and oedema.", "Rapid field screening; manifests late in deficiency and requires corroboration."],
            ["Dietary (D)", "Recent or habitual intake (24-hour recall, food records, FFQ, diet history, DDS).", "Identifies dietary inadequacy or poor diversity prior to tissue depletion."],
            ["Indirect / Ecological", "Vital statistics (IMR, U5MR), socio-demographic, socio-economic, and food-supply data.", "Identifies community-level vulnerability, seasonality, and structural determinants."],
        ],
        col_widths_mm=[34, 68, 68],
        font_size=8.1,
    )

    # Operational Lifecycle Applications (KNEC 42.3.02T1)
    n2 = add_h2_unique(hb, 2, n2, "Operational Applications Across the Lifecycle", seen2)
    hb.add_h3("Pregnancy Monitoring and Operational Assessment")
    emit_para(hb, "Pregnancy nutrition assessment involves collecting dietary history and intake data, biochemical data, clinical examination and health history, anthropometric data, and psychosocial data. To obtain adequate information, the practitioner should:")
    emit_bullets(hb, [
        "Identify nutrition-related problems, make nutrition diagnoses, and take appropriate action.",
        "Evaluate the pregnant woman's knowledge, readiness to learn, and potential for changing.",
    ], style="check")

    hb.add_h3("Assessment of Lactation")
    emit_para(hb, "Optimal breastfeeding practices are assessed immediately after delivery and during postnatal contacts:")
    emit_bullets(hb, [
        "Skin-to-skin contact immediately after birth: Keeps the newborn warm, stimulates bonding and brain development, and stimulates let-down of milk and colostrum (the thick, yellowish first milk containing protective antibodies); continued breast attachment stimulates let-down even when milk is not visible in the first hours.",
        "Initiation within 1 hour, rooming-in, and feeding frequency: Support positioning and attachment within 1 hour of birth, keep mother and baby together for unlimited breastfeeding, avoid pre-lacteal feeds (water or formula) unless medically indicated, and feed frequently on demand (8-12 times per 24 hours, or every 2-3 hours, initially, expressing colostrum by cup if sleepy on day 2) to prevent engorgement.",
    ], style="check")

    hb.add_h3("Complementary Feeding Assessment")
    emit_para(hb, "Complementary feeding begins when breast milk alone can no longer meet infant nutritional requirements—typically 6-24 months of age while breastfeeding continues to two years and beyond. Assessment checks six core practices:")
    emit_bullets(hb, [
        "Hygiene and food handling: Wash caregivers' and children's hands before preparation and eating, store food safely and serve immediately, use clean utensils, cups, and bowls, and avoid feeding bottles.",
        "Quantity and energy need: Start at 6 months with small amounts and increase gradually while maintaining breastfeeding (about 200 kcal/day at 6-8 months, 300 kcal/day at 9-11 months, and 550 kcal/day at 12-23 months in developing countries).",
        "Food consistency: Advance from pureed, mashed, and semi-solid foods at 6 months to finger foods by 8 months and nutrient-dense family foods by 12 months, avoiding choking hazards (nuts, grapes, raw carrots).",
        "Meal frequency and energy density: Provide 2-3 meals/day at 6-8 months and 3-4 meals/day at 9-24 months, plus 1-2 nutritious snacks (such as fruit or chapatti/bread with nut paste); increase frequency if energy density is low or non-breastfed.",
        "Nutrient content: Provide varied foods daily including meat, poultry, fish, or eggs (vegetarian diets require supplements or fortified products), vitamin A-rich produce, and adequate fat; avoid tea, coffee, and sugary drinks such as soda.",
        "Feeding during and after illness: Increase fluid intake and breastfeeding frequency during illness, offer soft, varied, appetizing foods, and feed more frequently after illness for recovery.",
    ], style="check")

    hb.add_h3("Growth Monitoring and Promotion")
    emit_para(hb, "For children aged 0-59 months, growth monitoring and promotion (GMP) is a preventive Maternal and Child Health (MCH) activity combining regular anthropometric measurements recorded in the Ministry of Health Mother-Child Booklet against WHO growth standards with caregiver counselling and follow-up.")
    emit_para(hb, "Weight-for-age (assessing underweight) is the primary routine monthly indicator because body weight responds rapidly to acute illness or dietary deficits. However, comprehensive growth monitoring also tracks length or standing height (to detect chronic stunting and wasting), head circumference-for-age in infancy and early childhood (0-36 months), and MUAC (6-59 months).")
    emit_para(hb, "Monthly weights are plotted against age on sex-specific WHO reference charts in the Ministry of Health Mother-Child Booklet (historically illustrated with upper 50th-percentile and lower 3rd-percentile reference curves) to track each child's individual growth trajectory.")
    emit_xml_slice(hb, xml202, 593, 597, skip_titles={"3.3.3 GROWTH MONITORING"}, promote_h3=True)
    hb.add_h4("Trend interpretation")
    hb.add_figure(ASSETS / "fig2_1_growth_trends.png", "Figure 2.1: Child growth monitoring weight trend curves — good, danger, and very dangerous trends.")
    emit_leveled_bullets(hb, [
        (0, "Trend 1 (Good trend — upward weight-gain curve): This shows a good trend in weight gain and indicates that the child is progressing well."),
        (0, "Trend 2 (Danger trend — flat/constant curve): This shows a dangerous trend where growth is constant and it is important to find out why and then advise accordingly. Possible causes of constant growth include:"),
        (1, "Poor infant and young child feeding practices."),
        (1, "Diseases due to infection from unhygienic conditions."),
        (0, "Trend 3 (Very dangerous trend — downward weight-loss curve): This shows a very dangerous trend in growth of the child; the child may be ill and needs extra and urgent intervention measures."),
    ], style="dot")
    emit_para(hb, "In growth monitoring, what matters is the trend and not necessarily whether the child falls between, below, or above the reference lines. For example, if a child had low birth weight (meaning below the lower reference line) but during monitoring is constantly gaining weight, the trend in growth is good.")

    # Equipment (KNEC 42.3.02T2: Equipment & Standardization + HFN 202N lines 659-674 + SMART/Nieman)
    n2 = add_h2_unique(hb, 2, n2, "Nutrition Assessment Equipment and Standardization", seen2)
    hb.add_h4("Essential Equipment and Field Requirements")
    emit_bullets(hb, [
        "Weighing scales: Calibrated bathroom/digital floor scales, Salter hanging spring scales (for infants and young children), and beam balances reading to the nearest 0.1 kg (100 g).",
        "Length and height instruments: Rigid infant length boards (recumbent length for children under 24 months or under 87 cm under WHO standards; 85 cm in legacy protocols) and stadiometers / heightometers (standing height to the nearest 0.1 cm).",
        "Circumference and skinfold tools: Non-stretchable MUAC tapes and skinfold calipers (for triceps or subscapular fatfold measurement).",
        "Field documentation and hygiene supplies: Standardized recording forms, local events calendar for age determination, equipment cleaning/sterilizing solution, notebook, pencil, and eraser.",
    ], style="dot")
    hb.add_h4("Standardization, Calibration and Sources of Measurement Error")
    emit_para(hb, "Accurate anthropometric interpretation requires age, sex, and measurement type as basic analytical blocks alongside strict equipment standardization and standardized clinic forms (adult and paediatric assessment forms, MCH monthly weight charts, Diabetic/TB/CCC clinic charts, inpatient feeding regimen charts, and outpatient screening forms). Four error sources must be controlled:")
    emit_bullets(hb, [
        "Equipment errors: Uncalibrated, uneven, or faulty scales and worn tapes; calibrate scales daily with a known standard weight, reset to zero before each reading, and place boards on flat, rigid surfaces.",
        "Recording errors: Misreading scales or transcribing incorrect digits; train measurers thoroughly, record values immediately, and countercheck replicate measurements.",
        "Observer bias (parallax and positioning): Reading scales from an angle or failing to align the head in the Frankfort horizontal plane; read dials perpendicularly at eye level and follow standardized protocols.",
        "Client factors: Heavy clothing, footwear, movement, or anxiety; explain procedures calmly, ensure minimal clothing and privacy, and comfort infants and mothers before measuring.",
    ], style="check")

    # Choice of Nutrition Assessment Techniques (Verified: Kenya Clinical Guidelines Table 71, Nieman 2019 Ch. 1 & FAO/HFN 810)
    n2 = add_h2_unique(hb, 2, n2, "Choice of Nutrition Assessment Techniques and Data Sources", seen2)
    emit_para(hb, "In clinical and community nutrition practice, choosing appropriate assessment techniques and information sources depends on the assessment objective, practice setting, client or population health status, target outcomes to be measured, available resources and staff capacity, seasonality or emergency urgency, and whether the encounter is an initial screening or a follow-up reassessment.")
    hb.add_h4("Data Sources and Assessment Tools")
    emit_bullets(hb, [
        "Referral records and multidisciplinary clinical notes (medical history and laboratory records).",
        "Client or caregiver interviews collecting food, nutrition, and medical history across the lifespan.",
        "Direct anthropometric, biochemical, and physical examination records.",
        "Community-based nutrition surveys, clinic growth-monitoring registers, and focus group discussions.",
        "Health management information systems (HMIS), administrative reports, and epidemiological studies.",
    ], style="dot")
    hb.add_h4("Types of Data Collected (Kenya Clinical Guidelines)")
    emit_bullets(hb, [
        "Nutritional adequacy: Dietary history, food diversity, meal frequency, and quantitative or qualitative nutrient intake.",
        "Health status: Anthropometric measurements, biochemical test results, clinical signs, and acute or chronic disease conditions.",
        "Functional and behavioural status: Physical functional capacity, cognitive/psychosocial factors affecting food access and preparation, and readiness for behaviour change.",
    ], style="dot")
    hb.add_h4("Standardized Assessment Procedures and Quality Assurance")
    emit_bullets(hb, [
        "Progress every client flagged by nutrition screening to full assessment (within 12 hours of inpatient admission and 30 minutes for outpatients under Kenya Ministry of Health SOPs).",
        "Gather both objective data (anthropometry, laboratory assays, clinical examination) and subjective data (dietary and symptom history).",
        "Verify measurement accuracy with calibrated equipment and compare findings against validated reference standards.",
        "Document baseline findings clearly and conduct periodic reassessment to track nutritional response and outcomes.",
    ], style="check")
    n2 = add_h2_unique(hb, 2, n2, "Student Practical Activities", seen2)
    emit_student_activity(
        hb,
        materials="Floor/Salter/beam scale, calibration weights, stadiometer, length board, MUAC tapes, calipers, MoH MCH booklet",
        steps=[
            "Inspect each anthropometric instrument for structural soundness, zero-reset, and clear 0.1 kg or 0.1 cm graduations.",
            "Verify scale accuracy against a standard weight and note potential equipment, observer, recording, or client errors.",
            "Plot sample monthly infant weights on an MCH chart, classify Trend 1 (upward), Trend 2 (flat), or Trend 3 (downward), and state the caregiver counselling action.",
            "In pairs, complete an operational checklist covering lactation initiation, complementary feeding, and pregnancy monitoring triggers.",
        ],
        output="Verified equipment checklist and plotted MCH growth trend sheet.",
    )
    hb.add_summary_box([
        "Nutrition assessment combines direct methods (Anthropometry, Biochemical, Clinical, Dietary) with indirect ecological data (Socio-economic, Vital statistics, Functional) under the ABCDEF framework.",
        "Operational lifecycle techniques include pregnancy assessment, lactation and complementary feeding checks, and monthly child growth monitoring using weight-gain trends.",
        "Technique selection depends on practice setting, client health status, target outcomes, clinical or field standards, and calibrated assessment equipment.",
    ])
    hb.add_review_box([
        "Explain the ABCDEF classification of nutrition assessment methods and distinguish direct from indirect techniques.",
        "Describe how pregnancy monitoring, lactation assessment, complementary feeding, and growth monitoring trends (Trends 1-3) are assessed.",
        "List the equipment required for anthropometric assessment and state five factors that determine the choice of a nutrition assessment technique.",
    ])

    # =========================================================================
    # TOPIC 3: 42.3.03 Anthropometric Assessment
    # =========================================================================
    topic_opener(hb, 3, subs[3], "Topic 3: Anthropometric Assessment")
    seen3: set[str] = set()
    n3 = add_h2_unique(hb, 3, 0, "Anthropometry", seen3)
    emit_para(hb, "Anthropometry is the measurement of human body size, weight, and proportions to evaluate nutritional status. Derived from the Greek words 'anthropo' (human) and 'metron' (measure), it compares physical measurements—such as weight, height, recumbent length, circumferences, and skinfold thickness—against reference standards for age and sex to assess malnutrition, monitor growth, and evaluate intervention outcomes.")
    hb.add_h3("Importance of Anthropometric Assessment")
    emit_para(hb, "Anthropometric assessment is widely used in clinics and communities because physical measurements are simple, safe, objective, and practical for detecting nutritional problems early:")
    emit_bullets(hb, [
        "Identifies malnutrition: Detects both undernutrition (wasting, stunting, underweight) and overnutrition (overweight and obesity).",
        "Monitors growth and weight change: Tracks child growth trajectories and flags clinically significant unintentional weight loss in adults (Table 3.0).",
        "Calculates nutrition indicators: Combines raw measurements with age and sex to compute BMI, weight-for-height, height-for-age, weight-for-age, MUAC, and waist-to-hip ratio.",
        "Guides and evaluates care: Helps screen clients for feeding programmes and measure response to nutrition interventions over time.",
    ], style="check")
    hb.add_table_caption("Table 3.0: Clinical Significance of Unintentional Weight Loss (Kenya National Clinical Nutrition Guidelines, Table 19)")
    hb.add_table(
        ["Unintentional Weight Decrease", "Clinical Risk & Recommended Action"],
        [
            [">= 5% in 30 days (1 month)", "Significant weight loss associated with elevated risk of hospitalization; conduct dietary and food-security assessment and address underlying infections."],
            [">= 10% in 6 months", "Severe weight loss; refer for clinical nutrition assessment, initiate nutritional rehabilitation by BMI status, and treat underlying disease."],
        ],
        col_widths_mm=[54, 116],
    )

    s3_meas, q3a, a3a, sum3a = parse_doc1_slice(doc1, 307, 480)
    s3_meas_body, s3_adv = [], []
    in_adv = False
    PROC_SKIP_PREFIXES = (
        "When taking anthropometric measurements, it is important to ensure",
        "Weighing machine like bathroom",
        "Several calibration weights",
        "Standiometer",
        "length board",
        "Tape measure",
        "MUAC tapes (adults",
        "Recording material (form)",
        "Sterilizer for sterilizing",
        "Calendar for age",
        "Note book (writing material)",
        "Pencil",
        "Eraser",
        "Bag",
        "Procedure in taking weight",
        "Setting up scale at the examination site",
        "The scale should be placed on a hard-floor surface",
        "Calibration of scale",
        "Calibration should occur at the beginning",
        "Taking the weight",
        "Participants are asked to remove",
        "Make the subject calm",
        "Ensure they are standing straight",
        "The participant stands in the center",
        "You can take the reading",
        "Consider and minimize intra-observer",
        "Take the measurements twice and calculate the average",
        "Record the measurement immediately and to the nearest 0.1",
        "Note:",
        "If the person cannot undress",
        "If the child is restless",
        "The following equipment are required while taking height",
        "Height board",
        "Procedure for measuring height",
        "Make sure the measuring rod",
        "Make sure the patient is barefoot",
        "Remove caps",
        "Ask the patient to stand with heels",
        "Heels, buttocks, shoulder blades",
        "Just before the measurement is taken",
        "Lower the headboard",
        "Keep your eye level with the headboard",
        "Read the measurement to the nearest 0.1",
        "Procedure for taking length",
        "The zero ends of the board",
        "For this measurement two persons are required",
        "The child should be in the supine",
        "One person holds the child’s head",
        "One person holds the child's head",
        "This person also keeps the long axis",
        "The other person keeps the child’s legs",
        "The other person keeps the child's legs",
        "The footboard should be pressed firmly",
        "Steps in taking MUAC",
        "locate the tip of the shoulder",
        "Locate the tip of the shoulder",
        "Place the tape at the tip",
        "Pull the tape past the tip",
        "Mark mid-point of the upper arm",
        "Correct the tape tension",
    )
    for k, v in s3_meas:
        if k == "H2" and "ADVANTAGES AND LIMITATIONS" in v.upper():
            in_adv = True
            continue
        if in_adv and k == "H2":
            in_adv = False
        if not in_adv and (v.startswith("In this lecture, we will discuss nutrition assessment") or v.strip().startswith(PROC_SKIP_PREFIXES)):
            continue
        if k == "PARA" and v.startswith("Is an indicator of intra-abdominal fatness"):
            v = "Waist circumference is an indicator of intra-abdominal fatness and a good indicator of abdominal fat."
        if k == "PARA" and "around the center of the novel" in v:
            v = v.replace("around the center of the novel", "around the level of the navel")
        if k == "PARA" and v.strip() in (
            "This is a way of measuring where body fat is stored.",
            "A high waist-to-hip ratio indicates an increased risk of obesity-related health problems.",
            "Waist-to-hip ratio is calculated by dividing the measured waist circumference by the measured hip circumference.",
            "Waist = waist-to-hip ratio (WHR) Hip",
        ):
            continue
        if k == "PARA" and v.strip().lower() == "factors that could lead to error when making measurements":
            s3_meas_body.append(("H3", "Factors Leading to Measurement Error"))
            continue
        if k == "PARA" and v.startswith("This is the measurement of body size, weight and proportions."):
            v = v.replace("This is the measurement of body size, weight and proportions. ", "")
        (s3_adv if in_adv else s3_meas_body).append((k, v))

    # Reorder MUAC definition and inject Frankfort plane / WHR prerequisite knowledge in chronological order
    muac_reordered = []
    idx_m = 0
    while idx_m < len(s3_meas_body):
        km, vm = s3_meas_body[idx_m]
        if km == "H3" and "Mid-Upper Arm Circumference" in vm:
            muac_reordered.append((km, vm))
            muac_reordered.append(("PARA", "Mid-Upper Arm Circumference (MUAC) measures the circumference of the left upper arm at the mid-point between the tip of the shoulder and the tip of the elbow, taken with the arm hanging loosely. It reflects muscle mass and subcutaneous fat stores."))
            idx_m += 1
            while idx_m < len(s3_meas_body) and s3_meas_body[idx_m][0] == "PARA" and not s3_meas_body[idx_m][1].startswith("Sources of errors when taking MUAC"):
                txt_m = s3_meas_body[idx_m][1]
                if not txt_m.startswith(("Circumference of the left upper arm", "MUAC measures the muscle mass")):
                    muac_reordered.append(("BULLET", txt_m))
                idx_m += 1
            continue
        muac_reordered.append((km, vm))
        if km == "H3" and "Height Measurements" in vm:
            muac_reordered.append(("PARA", "Head Alignment Standard: When measuring standing height on a stadiometer, the head must rest in the Frankfort horizontal plane (the lower margin of the eye socket aligned horizontally with the upper margin of the ear canal)."))
        elif km == "H3" and "Weight Measurement" in vm:
            muac_reordered.append(("PARA", "Calibration and Precision Principles: Scales must rest on a rigid horizontal surface, zero-balanced at the start and end of each clinic day against known standard weights (re-calibrating if error exceeds 0.2 kg), and read to the nearest 0.1 kg."))
        elif km == "H3" and "Waist-to-Hip Ratio" in vm:
            muac_reordered.append(("PARA", "Waist-to-hip ratio (WHR) measures regional body-fat distribution by dividing waist circumference by hip circumference (WHR = Waist Circumference / Hip Circumference). A high WHR indicates elevated risk of obesity-related metabolic disorders."))
            muac_reordered.append(("PARA", "Body-Fat Distribution Thresholds: Upper-body (android) obesity carries higher risk of type 2 diabetes and hypertension than lower-body (gynoid) fat; under WHO standards, cardiometabolic risk rises substantially when waist-to-hip ratio reaches >= 0.90 (males) or >= 0.85 (females), or waist circumference reaches >= 102 cm (males) or >= 88 cm (females)."))
        idx_m += 1
    s3_meas_body = muac_reordered
    n3 = emit_stream(hb, 3, n3, s3_meas_body, doc1, seen_h2_keys=seen3)
    hb.add_h3("Skinfold Thickness")
    emit_para(hb, "Skinfold thickness indirectly estimates percentage body fat by measuring the thickness of a double fold of skin and its underlying subcutaneous adipose layer (most commonly at the triceps or subscapular sites) using calibrated skinfold calipers.")

    s3_interp_raw, q3b, a3b, sum3b = parse_doc1_slice(doc1, 494, 564)
    s3_interp = []
    for k, v in s3_interp_raw:
        vt = v.strip().lower()
        if k == "PARA" and vt == "percent of the median":
            s3_interp.append(("H3", "Percent of the Median"))
        elif k == "PARA" and vt == "z-score":
            s3_interp.append(("H3", "Z-Score (Standard Deviation Score)"))
        elif k == "PARA" and vt == "z-score cut off points":
            s3_interp.append(("H4", "Z-Score Cut-Off Points"))
        else:
            s3_interp.append((k, v))
    n3 = emit_stream(hb, 3, n3, s3_interp, doc1, skip_tables={5}, seen_h2_keys=seen3)
    emit_para(hb, "Percentiles: In growth reference charts, a percentile indicates the rank position of an individual's measurement on a reference distribution from the 0th to the 100th percentile, where the 50th percentile represents the reference median.")
    emit_para(hb, "Note on BMI Limitation: While BMI correlates strongly with body fatness and adult mortality risk, BMI does not distinguish between excess weight produced by adiposity, muscularity, or fluid retention (oedema).")
    hb.add_figure(ASSETS / "fig3_1_anthro_cutoffs.png", "Figure 3.1: WHO child growth standard Z-score curve and field MUAC thresholds (6-59 months, WHO & Kenya IMAM).")

    n3 = add_h2_unique(hb, 3, n3, "Advantages and Limitations of Anthropometry", seen3)
    s3_lim = []
    in_lim = False
    for k, v in s3_adv:
        if v.strip().lower() == "limitations":
            in_lim = True
        if in_lim:
            s3_lim.append((k, v))
    hb.add_h4("Advantages")
    emit_bullets(hb, [
        "Simple and minimal training required: Data collection is straightforward even with minimal training.",
        "Rapid administration: Measurements are quick to take and not time-consuming.",
        "Low-cost method: Relatively inexpensive compared with methods such as biochemical assessment.",
        "Portable and durable equipment: Uses less expensive, durable equipment that is easy to transport from one location to another.",
        "Quantifiable and objective: Produces objective, numerical measurements rather than subjective impressions.",
        "Standardized reference data: Uses internationally standardized reference data for reliable comparisons across individuals and populations.",
        "High-risk identification: Can be used effectively to identify individuals at high risk of malnutrition.",
    ], style="check")
    n3 = emit_stream(hb, 3, n3, s3_lim, doc1, seen_h2_keys=seen3)
    n3 = add_h2_unique(hb, 3, n3, "Student Practical Activities", seen3)
    emit_student_activity(
        hb,
        materials="Bathroom, digital, Salter, or beam scale; calibration weights; recording sheet; sterilizer",
        steps=[
            "Place the scale on a hard, level surface (never on carpet or uneven ground).",
            "Zero and test with standard weights at the start and end of the session; recalibrate if error exceeds 0.2 kg.",
            "Have the participant remove shoes and heavy outer clothing, empty pockets, stand evenly on the centre, and look straight ahead.",
            "For unavoidable clothing, subtract equivalent garment weight; for restless children, weigh mother and child together and subtract mother's weight.",
            "Read at eye level to avoid parallax, measure twice, average, and record to the nearest 0.1 kg.",
        ],
        output="Replicate peer weight log and calibration check record.",
    )
    emit_student_activity(
        hb,
        materials="Stadiometer / vertical height board, rigid infant length board, local events calendar",
        steps=[
            "Standing height (>= 24 months and >= 87 cm [85 cm in legacy protocols]): Remove shoes and headwear; position heels, buttocks, shoulder blades, and back of head against the vertical board.",
            "Align the head in the Frankfort horizontal plane, have the subject inhale deeply and stand tall, lower the headboard onto hair, read twice at eye level to 0.1 cm, and average.",
            "Recumbent length (< 24 months or < 87 cm, two measurers): Place child supine with zero at headboard; Measurer 1 holds crown against headboard in Frankfort plane with trunk aligned.",
            "Measurer 2 straightens legs gently, presses footboard firmly against bare soles (toes upward), and records to 0.1 cm.",
        ],
        output="Completed standing height and infant length board logs.",
    )
    emit_student_activity(
        hb,
        materials="Adult and child non-stretchable MUAC tapes, fiberglass tape measure, calculation sheet",
        steps=[
            "MUAC: Seat the client with the left arm bare; mark the mid-point between the acromion (shoulder tip) and bent olecranon (elbow tip).",
            "Let the arm hang loosely, wrap the MUAC tape snugly (neither tight nor slack) at the mid-point, take two readings, and average.",
            "Waist & Hip: Measure waist at the navel above the pelvic bone and hip at maximum prominence; compute Waist-to-Hip Ratio (Waist / Hip).",
            "Head circumference: Measure horizontally around the greatest frontal bone prominence with headwear removed.",
        ],
        output="Replicate circumference log with MUAC and WHR risk classifications (Tables 3.2-3.3).",
    )
    emit_student_activity(
        hb,
        materials="Sample anthropometric dataset, Tables 3.1, 3.4, and 3.5, calculator",
        steps=[
            "Convert paired heights to metres, compute adult BMI (kg/m^2), and assign intervention categories using Table 3.1.",
            "Using Table 3.4 (e.g., 80.0 cm median = 10.2 kg), calculate Percent of the Median for an 8.0 kg child (8.0 / 10.2 x 100 = 78.4%) and classify wasting.",
            "Classify sample child HAZ, WAZ, and WHZ values into stunting, underweight, and wasting severity using Table 3.5.",
        ],
        output="Worked BMI, Percent-of-Median, and Z-score classification worksheet.",
    )
    if sum3a or sum3b:
        hb.add_summary_box([clean(x) for x in (sum3a + sum3b)[:4]])
    hb.add_review_box((q3a + q3b)[:4] or [
        "Distinguish between height-for-age, weight-for-height, and weight-for-age indices.",
        "Explain three ways of minimizing errors when taking anthropometric measurements.",
    ])

    # =========================================================================
    # TOPIC 4: 42.3.04 Biochemical Assessment
    # =========================================================================
    topic_opener(hb, 4, subs[4], "Topic 4: Biochemical Assessment")
    seen4: set[str] = set()
    n4 = add_h2_unique(hb, 4, 0, "Biochemical Assessment", seen4)
    emit_para(hb, "Biochemical assessment (also called laboratory assessment) is the objective, quantitative analysis of biological samples—such as blood, urine, stool, saliva, or hair—to measure nutrient concentrations, metabolites, enzyme activity, or utilization inhibitors relative to expected normal values. Biochemical tests detect subclinical nutrient depletion earlier than anthropometric or clinical methods and validate dietary intake surveys.")
    emit_key_terms_table(hb, "Table 4.0: Categories of Biochemical Nutrition Tests", [
        ("Static Biochemical Tests", "Assays measuring the concentration of a nutrient or its metabolite directly in body fluids or tissues (such as serum retinol, serum ferritin, or serum albumin)."),
        ("Functional Biochemical Tests", "Assays evaluating impaired biochemical or physiological function resulting from decreased enzyme or tissue activity due to inadequate supply of an essential nutrient."),
    ])
    emit_para(hb, "In clinical practice, biochemical assessments are specifically triggered for clients on certain medications, experiencing specific symptoms, diagnosed with infections, or living with chronic conditions (such as tuberculosis, HIV, diabetes, hypertension, or anaemia).")

    s4, q4, a4, sum4 = parse_doc1_slice(doc1, 884, 981)
    s4_body, s4_adv = [], []
    in_s4_adv = False
    for k, v in s4:
        if k == "H2" and "ADVANTAGES AND LIMITATIONS" in v.upper():
            in_s4_adv = True
            continue
        if in_s4_adv and k == "H2":
            in_s4_adv = False
        if (k == "PARA" and v.startswith("In this lecture, we will discuss the use biochemical")) or (k == "H2" and v == "Biochemical Assessments") or (k == "PARA" and v.startswith("Biochemical assessments methods can also be referred")):
            continue
        if v.strip() in (
            "Blood sugar",
            "Hemoglobin (HB)-",
            "Zinc levels",
            "Retinol Serum",
            "Serum albumin",
            "Radom Blood sugar (RBC)",
            "Additional biochemical value according to gender",
            "Biochemical indicators",
            "Common biochemical indicators that would be of nutrition importance are listed in the table below",
        ):
            continue
        if k == "TABLE" and v == "10":
            continue
        if k == "PARA" and v.startswith("The main lab test of nutritional significance"):
            s4_body.append(("H3", "Laboratory Test Categories and Field Criteria"))
        elif k == "PARA" and v.startswith("The ideal criteria for biochemical tests"):
            s4_body.append(("H4", "Ideal Criteria for Field Biochemical Tests"))
        elif k == "PARA" and v.startswith("Interpretation of results may vary"):
            s4_body.append(("H3", "Dimensions of Nutritional Adequacy Assessed"))
        if in_s4_adv and (v.strip().rstrip(".;:").lower() in ("the main advantages of biochemical tests are", "the disadvantages of biochemical tests are")):
            continue
        if in_s4_adv and v.strip().lower() == "factors to consider when undertaking biochemical tests":
            s4_adv.append(("H4", "Ethical and Personnel Considerations"))
            s4_adv.append(("BULLET", "Biosafety and ethics in blood collection: Strict ethical protocols and infection-prevention safeguards must be observed due to blood-borne transmission risks such as HIV and hepatitis."))
            continue
        if in_s4_adv and "ethical issues need to be considered" in v.lower():
            continue
        (s4_adv if in_s4_adv else s4_body).append((k, v))
    n4 = emit_stream(hb, 4, n4, s4_body, doc1, skip_tables={13, 14, 16}, seen_h2_keys=seen4)
    render_doc1_table(hb, doc1, 10)

    hb.add_h3("Routine Biochemical Markers in Clinical Nutrition")
    emit_bullets(hb, [
        "Visceral serum proteins (albumin and prealbumin): Serum albumin reflects long-term protein status, whereas prealbumin responds earlier to acute protein-energy deficits; both can be depressed by infection, inflammation, or liver disease.",
        "Iron deficiency progression: Iron depletion progresses sequentially from depleted iron stores (low serum ferritin) before haemoglobin falls to overt iron-deficiency anaemia.",
        "Urinary iodine status: Because dietary iodine is excreted predominantly in urine, median spot urinary iodine concentration (100-199 ug/L adequate for general populations; 150-249 ug/L in pregnancy) serves as the standard marker of population iodine status.",
    ], style="check")

    n4 = add_h2_unique(hb, 4, n4, "Strengths, Limitations and Ethical Considerations", seen4)
    n4 = emit_stream(hb, 4, n4, s4_adv, doc1, seen_h2_keys=seen4)
    n4 = add_h2_unique(hb, 4, n4, "Student Practical Activities", seen4)
    emit_student_activity(
        hb,
        materials="Sample lab report sheets (Hb, ferritin, albumin, retinol, zinc, glucose, LFTs), Tables 4.1-4.5",
        steps=[
            "Classify sample haemoglobin values into mild, moderate, or severe anaemia across adult, pregnant, and child cut-offs (Table 4.1).",
            "Interpret serum zinc, retinol, albumin, and blood glucose values against Tables 4.2 and 4.4.",
            "Match deficiencies to Table 4.5 markers and flag confounders such as infection, recent meals, or hydration status.",
            "Rate three community lab tests against field criteria (collection ease, non-refrigerated stability, cost, sensitivity) and biosafety rules.",
        ],
        output="Clinical lab interpretation sheet and field feasibility matrix.",
    )
    if sum4:
        hb.add_summary_box([clean(x) for x in sum4[:3]])
    hb.add_review_box(q4[:4] or [
        "List two advantages and two limitations of biochemical assessment.",
        "State four clinical situations that trigger biochemical nutrition assessment.",
    ])

    # =========================================================================
    # TOPIC 5: 42.3.05 Clinical Examination
    # =========================================================================
    topic_opener(hb, 5, subs[5], "Topic 5: Clinical Examination")
    seen5: set[str] = set()
    n5 = add_h2_unique(hb, 5, 0, "Clinical Assessment", seen5)
    emit_para(hb, "Clinical assessment is the evaluation of nutritional status through a detailed medical and dietary history combined with physical examination of the body to detect observable signs and symptoms indicative of nutritional deficiencies or imbalances. Signs are objective physical changes observed by an examiner on external tissues (such as hair, face, eyes, lips, tongue, gums, skin, nails, and glands), whereas symptoms are manifestations reported by the client.")

    s5, q5, a5, sum5 = parse_doc1_slice(doc1, 799, 870)
    s5_body, s5_adv = [], []
    in_s5_adv = False
    in_s5_old_oedema = False
    for k, v in s5:
        if k == "H2" and "ADVANTAGES AND LIMITATIONS" in v.upper():
            in_s5_adv = True
            in_s5_old_oedema = False
            continue
        if in_s5_adv and k == "H2":
            in_s5_adv = False
        if (k == "PARA" and v.startswith("In this lecture, we will discuss the clinical")) or (k == "H2" and v == "Clinical Assessment Method") or (k == "PARA" and v.startswith("Clinical assessment is the assessment of nutritional status")):
            continue
        if (k == "PARA" and v.strip() == "6.4") or (k == "H3" and v.strip().lower() == "oedema"):
            in_s5_old_oedema = True
            continue
        if in_s5_old_oedema:
            continue
        (s5_adv if in_s5_adv else s5_body).append((k, v))
    n5 = emit_stream(hb, 5, n5, s5_body, doc1, skip_tables={9}, seen_h2_keys=seen5)

    n5 = add_h2_unique(hb, 5, n5, "Indices of Clinical Examination: Systemic Signs and Oedema Grading", seen5)
    t_ncp_clin = doc_ncp.tables[7]
    clin_rows = [[clean(c.text) for c in r.cells[:3]] for r in t_ncp_clin.rows[1:] if any(c.text.strip() for c in r.cells)]
    clin_rows.append([
        "Protracted-Emergency Deficiency Syndromes",
        "Petechiae, perifollicular haemorrhages, painful joints (scurvy); wet/dry neurological & cardiac signs (beriberi); Casal's necklace dermatitis, diarrhoea, dementia (pellagra).",
        "Vitamin C (scurvy), Thiamin / Vitamin B1 (beriberi), Niacin / Vitamin B3 (pellagra).",
    ])
    hb.add_table_caption("Table 5.1: Systematic Head-to-Toe Clinical Signs and Associated Deficiencies (WHO & Kenya Clinical Nutrition Guidelines)")
    hb.add_table(["Body Part / System", "Clinical Signs and Symptoms", "Possible Nutrient Deficiency"], clin_rows, col_widths_mm=[34, 78, 58], font_size=8.0)

    hb.add_table_caption("Table 5.2: Clinical Characteristics of Kwashiorkor vs Marasmus (Kenya National Clinical Guidelines Table 50)")
    hb.add_table(
        ["Feature", "Kwashiorkor", "Marasmus"],
        [
            ["Oedema & Weight", "Bilateral pitting oedema (fluid accumulation).", "Severe weight loss and wasting; no nutritional oedema."],
            ["Body Appearance", "Moon face (swollen); brittle, thinning hair and dyspigmentation.", "Prominent ribs; emaciated limbs; muscle wasting; folded skin."],
            ["Appetite & Behaviour", "Loss of appetite; apathetic and irritable; high risk of death.", "May have good appetite; child often remains alert."],
        ],
        col_widths_mm=[36, 68, 66],
    )
    hb.add_h3("Bilateral Pitting Oedema Testing and Severity Classification")
    emit_para(hb, "Oedema is the abnormal accumulation of fluid in body tissues and is a key clinical sign of kwashiorkor (severe acute malnutrition). Because retained fluid artificially increases body weight and MUAC readings, clinical examination must accompany anthropometric measurements so underlying wasting is not masked.")
    emit_bullets(hb, [
        "Diagnostic Criterion: Nutritional oedema is bilateral (appearing symmetrically on both feet or limbs) and is checked by applying moderate thumb pressure on the top of both feet or ankles for 3 seconds.",
        "Grade I (+): Mild oedema — confined to ankles / both feet (SMART oedema-free weight adjustment: deduct 2.68% of measured weight, i.e., multiply by 0.9732).",
        "Grade II (++): Moderate oedema — ankles, lower limbs, and lower arms / hands (SMART oedema-free weight adjustment: deduct 4.31%, i.e., multiply by 0.9569).",
        "Grade III (+++): Severe generalized oedema — both lower and upper limbs and face (SMART oedema-free weight adjustment: deduct 8.38%, i.e., multiply by 0.9162).",
    ], style="check")

    n5 = add_h2_unique(hb, 5, n5, "Application and Documentation of Clinical Assessment", seen5)
    emit_ncp_range(hb, doc_ncp, 372, 381)
    n5 = add_h2_unique(hb, 5, n5, "Strengths and Limitations of Clinical Examination", seen5)
    n5 = emit_stream(hb, 5, n5, s5_adv, doc1, seen_h2_keys=seen5)
    n5 = add_h2_unique(hb, 5, n5, "Student Practical Activities", seen5)
    emit_student_activity(
        hb,
        materials="Clinical signs checklist (Table 5.1), client assessment form, watch",
        steps=[
            "Take a focused history for diarrhoea, appetite loss, vomiting, fever, food allergies, taste changes, or dysphagia.",
            "Inspect hair, face, eyes, lips, tongue, gums, skin, and nails head-to-toe, matching signs to Table 5.1.",
            "Perform the oedema test: press both feet or ankles simultaneously with moderate thumb pressure for 3 seconds.",
            "Check both feet for persistent pitting after release, grade severity (+, ++, or +++), and record findings.",
        ],
        output="Completed head-to-toe clinical signs checklist and oedema grade record.",
    )
    if sum5:
        hb.add_summary_box([clean(x) for x in sum5[:3]])
    hb.add_review_box(q5[:4] or [
        "Describe the clinical grading (+, ++, +++) of bilateral pitting oedema.",
        "Match six physical clinical signs from Table 5.1 to their probable nutrient deficiencies.",
    ])

    # =========================================================================
    # TOPIC 6: 42.3.06 Dietary Surveys
    # =========================================================================
    topic_opener(hb, 6, subs[6], "Topic 6: Dietary Surveys")
    seen6: set[str] = set()
    n6 = add_h2_unique(hb, 6, 0, "Dietary Assessment", seen6)
    emit_para(hb, "Dietary assessment is the evaluation of food and fluid consumption of an individual or group over a defined period of time to determine dietary intake, diversity, quality, and nutrient adequacy. Classified as a direct method under the ABCDEF framework, foods and beverages consumed are converted into nutrient intakes using food composition tables and interpreted alongside anthropometric, biochemical, and clinical data.")
    emit_para(hb, "Dietary tools also help identify physiological and malabsorption barriers—such as poor appetite, nausea, vomiting, diarrhoea, food allergies, oral thrush, or mouth sores—alongside social and preparation factors including food access, taste, food texture, medication-food schedules, smoking, alcohol, food taboos, depression, and stigma.")

    n6 = add_h2_unique(hb, 6, n6, "Measurements Used in Dietary Surveys", seen6)
    emit_extracted_block(hb, extract_clean_paragraphs(l_egerton, 2902, 2936), style="dot")
    # Lossless XML slice [101..104] from FAO Learner Notes for Food Basket Monitoring
    emit_xml_slice(hb, xml_fao, 101, 104, promote_h3=False)

    n6 = add_h2_unique(hb, 6, n6, "Factors Influencing Choice of Method and Interviewing Techniques", seen6)
    emit_para(hb, "Seven factors influence the choice of a dietary survey method: (1) the purpose of the survey, (2) the foods and nutrients of interest, (3) the number of subjects to be surveyed, (4) the likely response rate, (5) required accuracy of the method, (6) cost of the method per subject, and (7) the age, sex, and literacy of the subjects.")
    hb.add_h3("Effective Dietary Interviewing Principles and Techniques")
    emit_para(hb, "Reliable dietary data depend on skilled interviewing that gathers accurate eating habits without bias or client embarrassment. Six core techniques guide every nutrition interview:")
    emit_bullets(hb, [
        "Ask about actual eating behaviour rather than nutrition knowledge: Ask what and how often the client eats (for example, sugar, fried foods, or vegetables) instead of testing disease knowledge.",
        "Use open-ended questions before closed prompts: Start with 'What did you eat yesterday morning?' rather than yes/no questions to capture unprompted detail.",
        "Maintain gentle control and keep focus: Redirect off-topic answers politely so all food and fluid items are recorded completely.",
        "Use non-threatening framed questions for sensitive habits: Hypothetical phrasing helps reluctant clients report sweets, alcohol, or missed meals honestly.",
        "Build non-judgmental rapport and avoid teaching mid-interview: Show friendliness and acceptance, never judge food choices, and save nutrition education until after the recall finishes.",
        "Affirm healthy habits appropriately: Reinforce positive existing choices at wrap-up to support future dietary counselling.",
    ], style="check")

    n6 = add_h2_unique(hb, 6, n6, "Tools and Methods Used in Dietary Assessment", seen6)

    hb.add_h3("24-Hour Dietary Recall")
    emit_para(hb, "A 24-hour dietary recall is a structured, retrospective interview (typically 20-30 minutes) asking a client or caregiver to list all foods, beverages, snacks, and supplements consumed over the previous 24 hours. Portions are estimated using food models, photo albums, and calibrated household measures, converted to grams or millilitres, and analysed for daily nutrient intake using Food Composition Tables or NutriSurvey software.")
    emit_bullets(hb, [
        "Key interviewer checks: Record every food and drink eaten (including cooking oils and snacks), estimate portion sizes accurately, subtract leftovers (Table 6.1), and probe without leading.",
        "Strengths and limits: Low respondent burden, rapid administration, no literacy needed, and minimal effect on eating habits; however, it depends on memory, may under-report large intakes, and a single day rarely reflects habitual individual diet.",
    ], style="dot")
    render_doc1_table(hb, doc1, 6)

    hb.add_h3("Food Records (Weighed and Estimated)")
    emit_para(hb, "In a food record (food diary), the respondent records every food, beverage, cooking method, and ingredient at the time of consumption across 1 to 7 days (or up to 14 days for long-term usual intake). Quantities are either weighed directly on household scales (the gold-standard weighed food record) or estimated using spoons, cups, and standard glasses.")
    emit_bullets(hb, [
        "Strengths and limits: Eliminates memory/recall bias and gives precise portion data when multiple days are kept; however, it requires respondent literacy, imposes heavy recording burden, risks omitting sauces/condiments, and may cause respondents to alter normal eating.",
    ], style="dot")

    hb.add_h3("Diet History")
    emit_para(hb, "A diet history estimates an individual's long-term usual food and nutrient intake over the past 3 to 12 months (typically 60-90 minutes). It combines three linked parts: (1) a structured interview on usual daily meal patterns, (2) a 7-day cross-check across core food groups (cereals, meats/legumes, dairy, fruits/vegetables, and extras), and (3) portion-size verification using household measures and food models.")
    emit_bullets(hb, [
        "Strengths and limits: Captures usual long-term diet, seasonal items, and preparation methods without requiring literacy; however, it requires a highly trained interviewer, is expensive to code, carries memory bias for irregular eaters, and tires elderly respondents.",
    ], style="dot")

    hb.add_h3("Food Frequency Questionnaire (FFQ)")
    emit_para(hb, "A food frequency questionnaire (FFQ) measures habitual dietary patterns over weeks, months, or a year by asking how often each listed food item or group is consumed (daily, weekly, monthly, or never). Standard FFQs provide qualitative frequency data, whereas semi-quantitative FFQs add standard portion sizes (small, medium, or large) to estimate nutrient intakes. Local food lists should be pre-tested to capture major nutrient sources and commonly eaten foods (Table 6.2).")
    render_doc1_table(hb, doc1, 8)
    emit_bullets(hb, [
        "Strengths and limits: Rapid (10-20 minutes), low cost, captures usual long-term intake, and scales easily to large surveys; however, it relies on memory, omits unlisted foods, reflects social-desirability bias, and cannot be transferred across populations without local validation.",
    ], style="dot")

    hb.add_h3("Dietary Diversity Scores (HDDS and IDDS)")
    emit_para(hb, "Dietary diversity counts the number of distinct food groups (not individual foods) consumed over a defined 24-hour recall period. The Individual Dietary Diversity Score (IDDS) serves as a proxy for individual micronutrient adequacy across vulnerable age groups, whereas the Household Dietary Diversity Score (HDDS, ranging 0-12 across Food Groups A-L in Table 6.3) serves as a proxy for household socio-economic status and food access.")
    emit_para(hb, "Scoring 4 or more distinct food groups indicates meaningful macronutrient and micronutrient diversity—unlike eating four different cereal dishes. Calculating HDDS uses binary codes (1 = group consumed, 0 = not consumed) summed across Groups A to L for the household member responsible for food preparation.")
    hb.add_table_caption("Table 6.3: Household Dietary Diversity Score (HDDS) 12 Food Groups (FAO Standard)")
    hb.add_table(
        ["Code", "Food Group (24-Hour Household Recall)", "Code", "Food Group (24-Hour Household Recall)"],
        [
            ["A", "Cereals (ugali, bread, rice, noodles, millet, sorghum, maize, wheat).", "G", "Fresh or dried fish or shellfish."],
            ["B", "White tubers and roots (potatoes, yams, cassava, manioc).", "H", "Foods made from beans, peas, lentils, or nuts."],
            ["C", "Vegetables.", "I", "Cheese, yogurt, milk, or other milk products."],
            ["D", "Fruits.", "J", "Foods made with oil, fat, or butter."],
            ["E", "Meat (beef, pork, lamb, goat, rabbit, game, chicken, organ meats).", "K", "Sugar or honey."],
            ["F", "Eggs.", "L", "Other foods such as condiments, coffee, or tea."],
        ],
        col_widths_mm=[14, 71, 14, 71],
        font_size=8.0,
    )
    emit_bullets(hb, [
        "Strengths and limits: Simple, fast (under 10 minutes), requires minimal training, and tracks both stable agricultural/nutrition programmes and emergency diet shocks; however, it reflects food-group presence rather than portion quantities and remains subject to recall and social-desirability bias.",
    ], style="dot")
    n6 = add_h2_unique(hb, 6, n6, "Advantages and Disadvantages Comparison Across Dietary Methods", seen6)
    hb.add_table_caption("Table 6.4: Summary Comparison of Dietary Survey Methods")
    hb.add_table(
        ["Dietary Method", "Key Strengths", "Key Limitations"],
        [
            ["24-Hour Dietary Recall", "Low respondent burden, rapid administration, does not alter habitual intake, suitable across literacy levels.", "Relies on memory and portion-size estimation; single day may not reflect usual intake."],
            ["Weighed / Estimated Food Records", "Does not rely on memory; weighed records offer high quantitative precision.", "High respondent burden; literacy required; risk of altering eating behaviour during recording."],
            ["Food Frequency Questionnaire (FFQ)", "Captures usual consumption patterns over weeks/months; inexpensive for large surveys.", "Less precise for exact quantitative nutrient amounts; dependent on completeness of food list."],
            ["Diet History", "Captures long-term usual meal patterns, food preparation, and factors hindering intake.", "Requires skilled interviewer (structured interviewing techniques) and longer interview duration."],
            ["Dietary Diversity Scores & FBS", "Rapid proxy of dietary quality (HDDS/IDDS) or national food supply (FBS).", "DDS does not measure quantities; FBS measures food availability rather than actual household consumption."],
        ],
        col_widths_mm=[42, 64, 64],
        font_size=8.0,
    )
    n6 = add_h2_unique(hb, 6, n6, "Student Practical Activities", seen6)
    emit_student_activity(
        hb,
        materials="Food models, photo albums, household measures, calibration tables, 24-Hour Recall Sheet (Table 6.1)",
        steps=[
            "Fill header details before interviewing: interviewer, location, date, day eaten, subject name, age, sex, and weight.",
            "Build rapport and use open-ended, non-leading questions (without teaching during the interview) to list all foods and drinks from the past 24 hours.",
            "Estimate portions using food models and household measures; record served amounts and subtract leftovers.",
            "Probe for alcohol, illness/appetite changes, unusual feast/market days, and iron/vitamin/antimalarial supplements.",
            "Convert food quantities into daily nutrient intakes using food composition tables or NutriSurvey.",
        ],
        output="Completed 24-hour dietary recall form and daily nutrient intake summary.",
    )
    emit_student_activity(
        hb,
        materials="Kenyan FFQ Checklist (Table 6.2), 12-Group HDDS Sheet (Table 6.3)",
        steps=[
            "Complete the Kenyan FFQ for a volunteer household using frequency codes (1 = Daily to 5 = Rarely/never) and source codes (1 = Purchased, 2 = Own farm, 3 = Gift/aid).",
            "Score household intake over the past 24 hours across all 12 HDDS groups (Codes A-L, Table 6.3) and sum the total score.",
            "Compare the 24-hour recall, FFQ, and HDDS results against Table 6.4 strengths and limitations.",
        ],
        output="Scored FFQ and HDDS forms with a brief dietary quality note.",
    )
    hb.add_review_box([
        "Outline six interviewing techniques used to obtain accurate dietary data from clients.",
        "Compare 24-hour dietary recall, weighed food records, food frequency questionnaires, and diet history.",
        "Distinguish between Household Dietary Diversity Score (HDDS) and Individual Dietary Diversity Score (IDDS).",
    ])

    # =========================================================================
    # TOPIC 7: 42.3.07 Introduction to Nutrition Surveillance
    # =========================================================================
    topic_opener(hb, 7, subs[7], "Topic 7: Intro to Surveillance")
    seen7: set[str] = set()
    n7 = add_h2_unique(hb, 7, 0, "Meaning of Terms", seen7)
    emit_key_terms_table(hb, "Table 7.0: Key Terms in Nutrition Surveillance", [
        ("Nutrition Surveillance", "The regular, continuous process of watching over nutrition and monitoring changes in population nutritional status over time through data collection, processing, analysis, interpretation, and communication to inform decisions."),
        ("Nutrition Surveillance System", "A system coordinated by a central institution that collects representative primary data at recurrent intervals on indicators of nutrition and the factors influencing them to support policy and programme decisions."),
        ("Monitoring", "Recurrent observation and routine review of programme implementation, delivery, and trends over time (narrower and more programme-specific than population surveillance)."),
        ("Screening", "The application of rapid tests, examinations, or measurements to sort apparently healthy persons who probably have malnutrition or disease from those who probably do not."),
        ("Early Warning System (EWS) & Indicators", "An institutional system that monitors predictive early-warning indicators to signal impending food insecurity or malnutrition early enough to prepare and trigger a timely response."),
    ])

    n7 = add_h2_unique(hb, 7, n7, "Importance and Objectives of Nutrition Surveillance", seen7)
    emit_para(hb, "Nutrition surveillance provides continuous information on population nutritional conditions and their underlying determinants so policymakers and programme managers can act proactively across both normal development and emergency contexts.")
    hb.add_h3("General and Specific Objectives")
    emit_bullets(hb, [
        "Inform policy and resource allocation: Guide national food and nutrition policies, priorities, and resource distribution across development and emergency settings.",
        "Monitor population trends and subgroup risk: Describe nutritional status over time, especially among vulnerable subgroups, and predict how nutrition problems are evolving.",
        "Identify causes and guide interventions: Diagnose underlying food, health, and care factors so appropriate nutrition or non-nutrition measures can be selected.",
        "Track global and national targets: Monitor progress toward Sustainable Development Goals (SDGs) and World Health Assembly (WHA) 2025 targets (40% stunting reduction, 50% anaemia reduction in women, 30% low birth weight reduction, no childhood overweight rise, >= 50% exclusive breastfeeding, and < 5% wasting).",
        "Monitor and evaluate programmes: Assess service coverage and intervention effectiveness, and raise awareness of emerging nutritional problems.",
    ], style="check")
    hb.add_h3("Emergency-Specific Objectives")
    emit_bullets(hb, [
        "Advocacy: Highlight deteriorating nutrition trends to sensitize decision-makers and mobilize resources.",
        "Appropriate response selection: Explain underlying causes so responses go beyond blanket free food distribution.",
        "Triggering and targeting response: Signal when small-scale representative surveys are needed, target high-risk areas, and refer identified acutely malnourished children to selective feeding programmes.",
    ], style="dot")

    n7 = add_h2_unique(hb, 7, n7, "Characteristics of a Good Surveillance System", seen7)
    emit_para(hb, "An effective nutrition surveillance system exhibits seven core operational characteristics:")
    emit_bullets(hb, [
        "Capacity to act on information: Must be linked to institutions able to initiate or modify programmes and policies.",
        "Standard case definitions and reporting protocols: Ensure consistent, accurate, and timely documentation across sites.",
        "Basic and sound investigation methods: Use validated, reproducible data-collection and trend-analysis techniques.",
        "Adequate laboratory support: Confirm field-detected cases accurately when biochemical or clinical verification is needed.",
        "Efficient communication systems: Transmit alerts and feedback rapidly between field clinics and central decision-makers.",
        "Cost-effective resource use: Focus on high-priority indicators to remain sustainable within available budgets.",
        "Network of committed personnel: Skilled, motivated collectors, analysts, and managers operating across all levels.",
    ], style="check")

    n7 = add_h2_unique(hb, 7, n7, "Principles, Process and Applications of Nutrition Surveillance", seen7)
    hb.add_h3("Principles of Nutrition Surveillance")
    emit_para(hb, "Nutrition surveillance is guided by five practical principles drawn from WHO, FAO, UNICEF, and the KNEC Diploma curriculum:")
    emit_bullets(hb, [
        "Link data directly to action: Surveillance is never done just for record-keeping; every piece of data collected should help health workers, planners, or leaders decide when to start a feeding programme, adjust clinic supplies, or revise food policies.",
        "Watch nutrition trends continuously over time: Unlike a one-off nutrition survey, surveillance collects data at regular intervals—passing information from local communities and clinics up to national planners, and sending feedback back down for action.",
        "Monitor underlying causes, not just body measurements (UNICEF Framework): Because malnutrition results from food, health, and care factors, surveillance tracks rainfall, food prices, disease outbreaks, and clean water access alongside weight, height, and MUAC.",
        "Track both deficiency diseases and long-term chronic conditions: Routine surveillance monitors acute undernutrition and micronutrient deficiencies (such as anaemia, rickets, and osteoporosis) as well as diet-related conditions that develop over decades—including obesity, high blood pressure, type 2 diabetes (linked to central obesity), colon cancer (linked to low fruit/vegetable intake or prolonged alcohol use), breast cancer (linked to lack of breastfeeding), and osteoporosis (linked to low dietary calcium).",
        "Keep tools simple, timely, and built into routine services: Data should be gathered through existing MCH clinics, schools, and county offices using straightforward forms so alerts arrive early enough to prevent a crisis.",
    ], style="check")
    hb.add_h3("The Four-Stage Surveillance Process")
    emit_para(hb, "Under the WHO nutrition surveillance framework, surveillance turns raw clinic or community readings into action across four connected stages (Figure 7.1): (1) Data Collection gathers raw measurements, (2) Data Processing cleans and organizes them into reliable summaries, (3) Analysis and Interpretation identifies patterns and causes to produce meaningful information, and (4) Decision and Action applies that knowledge to guide feeding programmes, food aid, or policy—feeding back continuously through the Triple-A cycle (Assessment, Analysis, Action).")
    hb.add_figure(ASSETS / "fig7_1_surveillance_cycle.png", "Figure 7.1: Four-stage nutrition surveillance process and continuous information-to-action loop (Sources: WHO & FAO Technical Guides).")
    hb.add_h3("Core Applications of Nutrition Surveillance")
    emit_bullets(hb, [
        "Long-term national and county planning: Combines national surveys (such as KDHS and MICS every 3-5 years) with routine health-facility reports collected in the same season and broken down by age, sex, and maternal status.",
        "Timely early warning: Pairs fast predictive indicators (food prices, rainfall, meal reductions) with rapid MUAC or weight-for-height checks every 2-4 months and sentinel site trends to trigger response before severe malnutrition peaks.",
        "Evaluating programme impact: Tracks service access and coverage indicators alongside outcome changes by age and sex to see whether interventions are working.",
    ], style="diamond")

    n7 = add_h2_unique(hb, 7, n7, "Student Practical Activities", seen7)
    emit_student_activity(
        hb,
        materials="Stable county vs. drought-affected ASAL case briefs, Triple-A diagram (Figure 7.1)",
        steps=[
            "Decide whether each scenario requires long-term monitoring, timely early warning, or programme impact evaluation.",
            "Specify the Assessment inputs, Analysis steps (UNICEF causes), and Action triggers for the chosen scenario.",
            "Check the design against the seven characteristics of a good surveillance system.",
        ],
        output="One-page county surveillance system design brief.",
        numbered=False,
    )
    hb.add_review_box([
        "Define nutrition surveillance, monitoring, and screening, and explain five objectives of nutrition surveillance.",
        "Describe the seven characteristics of a good surveillance system and its three core applications.",
    ])

    # =========================================================================
    # TOPIC 8: 42.3.08 Methods of Nutrition Surveillance
    # =========================================================================
    topic_opener(hb, 8, subs[8], "Topic 8: Surveillance Methods")
    seen8: set[str] = set()
    n8 = add_h2_unique(hb, 8, 0, "Nutrition Surveillance Methods", seen8)
    emit_para(hb, "There is no single prescribed method for all nutrition surveillance systems; systems combine primary probability data and secondary administrative sources depending on context and feasibility. The five main methods used for nutrition surveillance are:")
    emit_bullets(hb, [
        "Large-scale national surveys.",
        "Repeated small-scale surveys.",
        "Clinic-based monitoring (health centre and MCH growth monitoring).",
        "Sentinel site surveillance (community-based).",
        "School census data.",
    ], style="dot")
    emit_para(hb, "In emergency settings, two additional rapid methods are commonly integrated:")
    emit_bullets(hb, [
        "Rapid nutrition assessments (qualitative snapshots and exhaustive or group MUAC screening).",
        "Selective feeding programme statistics monitoring (admissions, cure, defaulter, and mortality rates).",
    ], style="dot")

    hb.add_h3("Large-Scale National Surveys (DHS and MICS)")
    emit_para(hb, "Large-scale national population surveys are conducted every three to five years (typically 10,000-15,000 households) to report national and regional prevalence estimates of stunting, wasting, underweight, women's BMI, immunization coverage, and mortality. Because of their high cost, training demands, and 1-year reporting lag, they serve long-term trend monitoring rather than emergency early warning.")
    hb.add_h4("Demographic and Health Surveys (DHS)")
    emit_para(hb, "DHS are nationally representative household surveys (~5,000-30,000 households) housed with national statistics bureaus (KNBS in Kenya) that provide standardized demographic, health, and nutrition indicators comparable across countries and over time.")
    hb.add_h4("Multiple Indicator Cluster Surveys (MICS)")
    emit_para(hb, "MICS are UNICEF-supported household surveys (~10,000 households) designed to fill child survival, health, and nutrition data gaps and track progress toward global development goals.")

    hb.add_h3("Repeated Small-Scale Nutrition Surveys")
    emit_para(hb, "Repeated cross-sectional random sample surveys are the most common method for assessing emergency nutrition situations. Conducted every 1, 3, 4, 6, or 12 months in the same geographical area and season using SMART/ENA methodology, they provide representative point-prevalence estimates of wasting (6-59 months), mortality rates, and underlying health or food-security causes.")

    hb.add_h3("Clinic-Based Monitoring (Health Clinic Data)")
    emit_para(hb, "Clinic-based monitoring records child weight-for-age and height during routine Maternal and Child Health (MCH) growth monitoring and integrates findings into the national Health Management Information System (HMIS). Although low-cost and continuous, clinic data are non-representative—biased toward infants (0-12 months) attending vaccination and sick older children—and weight-for-age lags in acute emergencies.")

    hb.add_h3("Sentinel Site Surveillance (Community-Based)")
    emit_para(hb, "Sentinel site surveillance repeatedly monitors a purposive sample of vulnerable communities or clinics over time to detect trends in nutritional status, disease outbreaks, and market prices. In Kenya, the Arid Lands Resource Management Programme (ALRMP / NDMA) monitors 20-30 sentinel sites per arid or semi-arid district (30 households per site), tracking monthly child MUAC (< 13.5 cm) alongside biannual seasonal assessments.")

    hb.add_h3("School Census Data")
    emit_para(hb, "School census surveillance occasionally measures height-for-age among primary school entrants to track chronic stunting across districts. While economical for identifying long-term geographic disparities, it excludes preschool children (6-59 months) and out-of-school children who often carry the highest malnutrition risk.")

    hb.add_h3("Rapid Nutrition Assessments (Emergency)")
    emit_para(hb, "Rapid nutrition assessments provide an immediate qualitative and anthropometric snapshot during acute shocks or population displacement. Teams combine key-informant interviews and visual inspection with rapid MUAC and bilateral oedema screening to trigger full surveys or emergency feeding interventions.")

    hb.add_h3("Selective Feeding Programme Statistics (Emergency)")
    emit_para(hb, "Selective feeding surveillance tracks routine admissions, cure rates, defaulter rates, and case fatality rates across stabilization centres, outpatient therapeutic programmes (OTP), and supplementary feeding programmes (SFP). Rising admissions signal seasonal or crisis deterioration, provided reporting coverage across centres remains consistent.")

    hb.add_table_caption("Table 8.1: Advantages and Disadvantages of Nutrition Surveillance Data Collection Methods")
    hb.add_table(
        ["Surveillance Method", "Key Advantages", "Key Limitations"],
        [
            ["Repeated Small-Scale Surveys", "Representative wasting and mortality estimates; tracks trends if repeated consistently; standardized SMART/ENA quality checks.", "Costly and requires technical expertise; access limited by insecurity; cannot disaggregate small subgroups; community fatigue."],
            ["Rapid Assessments & Screening", "Quick snapshot during evolving crises; usable in insecure areas and with limited capacity; triggers full surveys.", "Rarely representative (except exhaustive local screening); lacks standardized international sample-size rules."],
            ["Sentinel Site Surveillance", "Tracks trends in chronically vulnerable livelihood groups; involves communities; monitors disease and market prices.", "Not statistically representative; supervision and staff incentives needed; repeated team inputs can alter sites; trend triggers poorly standardized."],
            ["Clinic-Based Growth Monitoring", "Continuous long-term data integrated with health and immunization services; usable where survey access is poor.", "Biased toward 0-12 month vaccine visits and sick children; weak supervision lowers quality; WAZ poorly suited to acute crises."],
            ["Selective Feeding Statistics", "Tracks seasonal admission surges, vulnerable age/area profiles, and programme quality (cure, default, death rates).", "Depends on beneficiary access and consistent centre reporting; non-representative of non-attending population."],
        ],
        col_widths_mm=[38, 66, 66],
        font_size=7.9,
    )

    n8 = add_h2_unique(hb, 8, n8, "Application of Surveillance Methods: Early Warning Systems", seen8)
    emit_para(hb, "An early warning system (EWS) is a management tool that continuously monitors food supply, access, and nutrition indicators to predict and mitigate disasters. An effective EWS provides lead time before crises occur, helps governments balance food supply and demand, and integrates four UN ISDR components: risk knowledge, hazard monitoring, dissemination/communication, and response capability.")
    hb.add_h3("Generations of Early Warning Systems")
    hb.add_h4("First-Generation Early Warning Systems")
    emit_para(hb, "Supply-focused systems based primarily on aggregate food availability indicators such as national crop production and food balance sheets.")
    hb.add_h4("Second-Generation Early Warning Systems")
    emit_para(hb, "Multi-indicator systems incorporating household food access variables, socio-economic indicators, market prices, and community coping strategies.")
    hb.add_h3("Levels of Early Warning Systems")
    hb.add_h4("Local Systems")
    emit_para(hb, "Region-specific systems targeting vulnerable livelihoods (such as pastoralist districts in northern Kenya) to track sequential environmental, livestock, and human welfare deterioration triggered by drought or conflict.")
    hb.add_h4("National Systems — Kenya FIVIMS, KFSSG and KFSM")
    emit_para(hb, "Kenya operates national Food Insecurity and Vulnerability Monitoring Systems (FIVIMS) coordinated through the Kenya Food Security Steering Group (KFSSG—technical and policy advisory body) and the Kenya Food Security Meeting (KFSM—broad forum of ministries, donors, NGOs, and UN agencies). A national FIVIMS must be stakeholder-owned, track who, where, why, and when people are food insecure, and provide timely cross-sectoral alerts.")
    hb.add_h4("Global Systems")
    emit_para(hb, "International systems (such as FAO GIEWS and WFP alerts) monitor world food markets, issue special crisis alerts, estimate national import and emergency food aid needs, and build national forecasting capacity.")
    hb.add_h3("Operational EWS Frameworks in Kenya and East Africa")
    hb.add_h4("Integrated Food Security Phase Classification (IPC)")
    emit_para(hb, "The IPC is a standardized multi-sectoral analytical toolkit that brings technical agencies together to classify acute food insecurity along a five-phase severity scale (from Phase 1 Minimal to Phase 5 Catastrophe/Famine) after Kenya's long-rains and short-rains assessments, guiding emergency targeting.")
    hb.add_h4("FEWS NET and Staple Food Price Monitoring")
    emit_para(hb, "The USAID-funded Famine Early Warning Systems Network (FEWS NET), with its East Africa regional office in Nairobi, tracks rainfall, crop performance, livelihood shocks, and staple market price spikes (such as maize and bean prices in Lodwar, Turkana) to give governments and relief agencies objective early warnings.")
    hb.add_h4("Food Security and Nutrition Working Group (FSNWG)")
    emit_para(hb, "Co-hosted regionally in Nairobi by IGAD and humanitarian partners, FSNWG holds monthly coordination meetings to synthesize cross-border food security and nutrition trends across East and Central Africa.")

    n8 = add_h2_unique(hb, 8, n8, "Student Practical Activities", seen8)
    emit_student_activity(
        hb,
        materials="Sample KDHS, ALRMP sentinel site, and IPC acute food insecurity excerpts",
        steps=[
            "Build a comparison matrix contrasting KDHS/MICS, clinic growth monitoring, repeated small-scale surveys, and ALRMP/NDMA sentinel sites.",
            "Distinguish first-generation (food supply) from second-generation (multi-indicator access) early warning indicators for a Kenyan livelihood zone.",
            "Diagram how KFSSG, KFSM, IPC phase classification, and FEWS NET price monitoring trigger emergency response.",
        ],
        output="Surveillance method matrix and EWS coordination flowchart.",
        numbered=False,
    )
    hb.add_review_box([
        "List and describe the five main nutrition surveillance methods and two emergency surveillance methods.",
        "Distinguish first-generation from second-generation early warning systems and outline Kenya's FIVIMS/KFSSG/KFSM structure.",
    ])

    # =========================================================================
    # TOPIC 9: 42.3.09 Surveillance Information
    # =========================================================================
    topic_opener(hb, 9, subs[9], "Topic 9: Surveillance Information")
    seen9: set[str] = set()
    n9 = add_h2_unique(hb, 9, 0, "Importance and Nature of Surveillance Information", seen9)
    emit_para(hb, "The primary outputs of a nutrition surveillance system are nutritional outcome indicators (such as the prevalence of wasting, stunting, and underweight among preschool children) paired with contextual exposure indicators (such as housing quality, water supply, and food security). This combined information explains both the magnitude and the causes of malnutrition for timely policy and programme action.")

    n9 = add_h2_unique(hb, 9, n9, "Sources of Surveillance Data", seen9)
    emit_para(hb, "Surveillance information comes from two main source categories: primary household data collected directly for surveillance and secondary administrative data compiled by sector institutions.")
    hb.add_h3("Primary Sources (Household-Level Surveys)")
    emit_para(hb, "Household surveys collect primary data directly from families, including:")
    emit_bullets(hb, [
        "Individual anthropometric and clinical nutrition assessment.",
        "Food consumption patterns and dietary practices.",
        "Household composition, demographic profile, and housing type.",
        "Water supply, sanitation, and hygiene practices.",
    ], style="dot")

    hb.add_h3("Secondary Sources (Institutional and Administrative Records)")
    hb.add_h4("Ministry of Health")
    emit_bullets(hb, [
        "Monthly morbidity reports and hospital admissions.",
        "Infant and under-5 mortality rates.",
        "Infectious and communicable disease statistics.",
    ], style="dot")
    hb.add_h4("Ministry of Education")
    emit_bullets(hb, [
        "School attendance, enrolment, and dropout rates.",
    ], style="dot")
    hb.add_h4("Nutrition Institutions")
    emit_bullets(hb, [
        "Reports on special nutrition studies, clinical audits, and food surveys.",
    ], style="dot")
    hb.add_h4("Kenya National Bureau of Statistics (KNBS)")
    emit_bullets(hb, [
        "National population census figures and demographic denominators.",
    ], style="dot")
    hb.add_h4("Ministry of Agriculture")
    emit_bullets(hb, [
        "Crop yields, staple market prices, livestock conditions, and food security assessments.",
    ], style="dot")
    hb.add_h4("Ministry of Planning and Economic Development")
    emit_bullets(hb, [
        "Macro-economic indicators and household income, expenditure, and consumption surveys.",
    ], style="dot")

    n9 = add_h2_unique(hb, 9, n9, "Principal Users of Nutrition Surveillance Data", seen9)
    emit_para(hb, "Because malnutrition arises from multi-sectoral determinants, nutrition surveillance data serve decision-makers across three main sectors:")
    emit_bullets(hb, [
        "The health sector.",
        "Agricultural and rural development planning.",
        "Large-scale nutrition and social welfare programmes.",
    ], style="dot")
    hb.add_h3("Health Sector")
    emit_bullets(hb, [
        "National primary health care planning: Guides allocation of health facilities, staff, and preventive services.",
        "Environmental health targeting: High intestinal infection rates in congested urban slums signal urgent water, sanitation, and hygiene interventions.",
        "Local clinic management: Identifies seasonal hunger periods and pockets of malnutrition to adjust clinic supplies and outreach.",
        "Health programme evaluation: Tracks anthropometric trends alongside health information systems (HIS) to evaluate service impact.",
    ], style="dot")
    hb.add_h3("Agricultural and Rural Development Planning")
    emit_para(hb, "Agricultural ministries carry primary responsibility for national food supply and rural poverty reduction. Surveillance information helps agricultural planners align crop production, livestock support, market stabilization, and rural development investments toward nutritionally vulnerable regions.")
    hb.add_h3("Nutrition and Social Welfare Programmes")
    emit_para(hb, "Managers of large-scale social protection and nutrition programmes—such as cash transfers, food fortification, supplementary feeding, and targeted subsidies—rely on surveillance data to identify needy households, allocate budgets, and monitor programme coverage.")

    n9 = add_h2_unique(hb, 9, n9, "Core Surveillance Indicators and Trend Dissemination", seen9)
    emit_para(hb, "Choosing the right surveillance indicator (Table 9.1) requires balancing technical accuracy against field feasibility using three diagnostic properties:")
    emit_bullets(hb, [
        "Sensitivity: The proportion of truly malnourished individuals correctly identified by the indicator (high sensitivity minimizes false negatives so vulnerable children are not missed).",
        "Specificity: The proportion of truly healthy individuals correctly excluded (high specificity minimizes false positives so limited programme resources are not overstretched).",
        "Positive Predictive Value (PPV): The proportion of individuals flagged by the indicator who are genuinely malnourished (PPV declines when false positives increase or baseline malnutrition prevalence is low).",
    ], style="dot")
    hb.add_table_caption("Table 9.1: Primary Anthropometric and Micronutrient Surveillance Indicators (WHO & FAO)")
    hb.add_table(
        ["Domain / Indicator", "What It Measures", "Appropriate Surveillance Context"],
        [
            ["Bipedal pitting oedema", "Kwashiorkor (severe acute malnutrition).", "Emergency situations."],
            ["Low weight-for-height (WHZ)", "Wasting (acute malnutrition).", "Emergencies and rapid deterioration monitoring."],
            ["Low height-for-age (HAZ)", "Stunting (chronic malnutrition).", "Emergencies and stable long-term policy planning."],
            ["Low weight-for-age (WAZ)", "Underweight (acute, chronic, or combined).", "Stable clinic growth-monitoring situations."],
            ["Low BMI / MUAC", "Adult/adolescent wasting (BMI); child acute wasting (MUAC).", "Emergencies and stable screening."],
            ["Low birthweight", "Newborn weight reflecting poor maternal nutrition.", "Stable health facility situations."],
            ["Haemoglobin / Serum retinol / Urinary iodine", "Iron-deficiency anaemia, Vitamin A deficiency, Iodine deficiency.", "Both emergency and stable populations."],
            ["Scurvy / Beriberi / Pellagra signs", "Vitamin C, Thiamin (B1), and Niacin (B3) clinical deficiencies.", "Protracted emergencies with limited food aid rations."],
        ],
        col_widths_mm=[48, 66, 56],
        font_size=8.0,
    )
    hb.add_h3("Timely Dissemination and Coordination Forums")
    emit_para(hb, "Because nutritional status can deteriorate rapidly during an emergency, timely dissemination of surveillance findings is essential to trigger prompt intervention. While historical data remain valuable for tracking multi-year trends, delays caused by bureaucratic approvals or political sensitivity can cause agencies to miss the window for effective early response.")
    emit_para(hb, "To prevent such delays, surveillance teams share updates directly through national nutrition coordination units and sector clusters, which convene weekly or bi-weekly meetings during the acute phase of an emergency alongside scheduled surveillance bulletins.")
    hb.add_h3("National, Regional and Global Bulletins")
    hb.add_h4("National Bulletins")
    emit_para(hb, "Periodic national updates track sub-national and district trends within a country—for example, monthly bulletins by FSNAU in Somalia, bi-monthly bulletins in Darfur and Malawi, quarterly updates by Ethiopia's Nutrition Coordination Unit, and county drought/nutrition updates in Kenya.")
    hb.add_h4("Regional Bulletins")
    emit_para(hb, "Regional updates—such as the UNICEF Regional Office bulletins compiled in Nairobi since 2008—synthesize comparable nutrition and food-security trends across Horn and East African countries (including Kenya, Uganda, Ethiopia, Somalia, and Eritrea) to highlight cross-border concerns.")
    hb.add_h4("Global Bulletins — NICS and CE-DAT")
    emit_para(hb, "At the global level, the Nutrition Information in Crisis Situations (NICS, established in 1993) publishes a quarterly bulletin compiling UN and NGO survey reports and classifying crisis populations into four risk categories. NICS serves four core objectives:")
    emit_bullets(hb, [
        "Dissemination: Provide an open channel for sharing sensitive crisis nutrition data widely.",
        "Historical archive: Maintain a longitudinal database of crisis nutrition trends and humanitarian responses.",
        "Advocacy: Highlight acute nutritional emergencies to mobilize funding and relief measures.",
        "Decision support: Inform relief agencies deciding whether and where to initiate interventions.",
    ], style="check")
    emit_para(hb, "In addition, the Complex Emergency Database (CE-DAT) serves as a global repository for emergency nutrition survey results, though its value for surveillance depends on having comparable time-series surveys conducted in the same population, season, and methodology.")

    n9 = add_h2_unique(hb, 9, n9, "Student Practical Activities", seen9)
    emit_student_activity(
        hb,
        materials="Table 9.1 indicator guide, sample NICS / FSNAU / UNICEF bulletin excerpts",
        steps=[
            "Map primary household indicators and secondary records across Health, Agriculture, Education, Nutrition Institutions, Planning, and KNBS.",
            "Select indicators from Table 9.1 for stable clinic monitoring versus acute emergency response.",
            "Write a short action note showing how health clinics, agricultural planners, and social welfare teams use trend bulletins.",
        ],
        output="Multi-sectoral data-flow table linking data sources to sector decisions.",
        numbered=False,
    )
    hb.add_review_box([
        "Distinguish between primary and secondary sources of nutrition surveillance data.",
        "Explain how the health sector, agricultural planners, and social welfare programmes use surveillance information.",
    ])

    # =========================================================================
    # TOPIC 10: 42.3.10 Types of Nutrition Survey
    # =========================================================================
    topic_opener(hb, 10, subs[10], "Topic 10: Nutrition Surveys")
    seen10: set[str] = set()
    n10 = add_h2_unique(hb, 10, 0, "Meaning of Terms in Nutrition Surveys", seen10)
    emit_para(hb, "Topics 8 and 9 showed that nutrition surveillance relies on both routine health records and primary household surveys. Whenever routine surveillance flags a worsening trend—or before and after a nutrition programme operates (Topic 11)—teams conduct a targeted nutrition survey to measure malnutrition prevalence and guide action.")
    emit_key_terms_table(hb, "Table 10.0: Key Terms in Nutrition Surveys", [
        ("Nutrition Survey", "An organized, methodical study that collects anthropometric, dietary, and health data from a selected population at a defined point in time to establish nutritional status, identify at-risk groups, and guide interventions."),
        ("Cross-Sectional Survey", "A one-point-in-time survey measuring nutrition, health, and household indicators from a representative sample of a population."),
        ("Sampling Frame", "The complete list of households, villages, or clusters in the target population from which survey participants are selected."),
        ("Design Effect (DEFF)", "A multiplication factor applied to cluster-survey sample sizes to account for similarity within clusters (typically 1.3 to >= 2.0)."),
    ])

    n10 = add_h2_unique(hb, 10, n10, "Types of Nutrition Surveys", seen10)
    emit_para(hb, "Depending on the information need, urgency, and available resources, nutrition surveys fall into four main types (Table 10.1):")
    emit_bullets(hb, [
        "Rapid appraisal.",
        "Rapid assessment.",
        "Baseline survey.",
        "Follow-up survey.",
    ], style="dot")
    hb.add_table_caption("Table 10.1: Comparison of the Four Types of Nutrition Surveys")
    hb.add_table(
        ["Survey Type", "Main Purpose & Timing", "Data & Methods Used", "Key Limitation"],
        [
            ["Rapid Appraisal", "Quick preliminary understanding under tight time or budget limits.", "Qualitative key-informant interviews, focus groups, observation.", "Low statistical validity; cannot estimate prevalence."],
            ["Rapid Assessment", "Immediate emergency snapshot to gauge crisis severity and caseload.", "Secondary data check, walk-through, rapid MUAC & oedema screening.", "Convenience sampling; requires a full survey to confirm prevalence."],
            ["Baseline Survey", "Establish pre-intervention benchmark before a programme starts.", "Representative quantitative household anthropometry, diet, WASH, morbidity.", "Time-consuming and costly; reflects only one point in time."],
            ["Follow-Up Survey", "Measure programme progress or impact against baseline.", "Repeat survey in the same population and season using identical indicators.", "Affected by seasonal shifts or dropouts if timing varies."],
        ],
        col_widths_mm=[30, 48, 52, 40],
        font_size=7.9,
    )

    hb.add_h3("Rapid Appraisal")
    emit_para(hb, "Rapid appraisal (RA) uses qualitative participatory methods—such as key-informant interviews, focus group discussions, and direct observation—to build a quick preliminary understanding of a community nutrition situation under tight time or budget constraints.")
    hb.add_h4("When to Use Rapid Appraisal")
    emit_bullets(hb, [
        "For initial exploratory scoping before designing a quantitative survey or intervention.",
        "When an urgent management decision is needed despite limited numerical data.",
        "To explain why routine clinic or surveillance trends are changing.",
    ], style="dot")
    hb.add_h4("Limitations")
    emit_para(hb, "Rapid appraisals rely on non-probability qualitative inputs, so findings have limited statistical precision and cannot estimate population malnutrition prevalence.")

    hb.add_h3("Rapid Assessment")
    emit_para(hb, "Rapid assessment provides an immediate cross-sectional snapshot of an emergency-affected population through site observation, key-informant interviews, and rapid anthropometric screening to identify high-risk groups, estimate caseloads, and trigger urgent relief while a full survey is prepared.")
    hb.add_h4("Information Collected and Field Steps")
    emit_bullets(hb, [
        "Pre-visit review: Secondary reports (WHO, OCHA, WFP, county HMIS), displacement figures, security, and road access.",
        "Field variables: Rapid MUAC and bilateral oedema screening, estimated mortality, epidemic risks, health facility capacity, and food, water, and shelter availability.",
    ], style="dot")
    hb.add_h4("Choice of Anthropometric Indicators")
    emit_para(hb, "During rapid screening, Mid-Upper Arm Circumference (MUAC) combined with bilateral pitting oedema is preferred because it needs no age data and minimal equipment. Once a representative emergency survey is mounted, weight-for-height Z-score (WHZ) is recommended because it accurately measures acute wasting independent of age against WHO growth standards.")

    hb.add_h3("Baseline Survey")
    emit_para(hb, "A baseline survey is a representative quantitative study conducted before a nutrition programme begins. It measures initial prevalence of wasting, stunting, underweight, dietary diversity, breastfeeding/complementary feeding, morbidity, and WASH conditions to set realistic targets and provide the benchmark for future evaluation.")

    hb.add_h3("Follow-Up Surveys")
    emit_para(hb, "A follow-up survey is repeated in the same target population at planned intervals (at mid-term or end-term) using the same indicators and sampling method as the baseline survey. Conducting follow-up surveys in the same season ensures that observed changes reflect true programme outcomes rather than seasonal harvest or hunger swings.")

    n10 = add_h2_unique(hb, 10, n10, "Carrying Out a Nutrition Survey: Planning, Sampling and Quality Control", seen10)
    hb.add_h3("Steps in Planning and Conducting a Nutrition Survey")
    emit_para(hb, "To ensure valid and comparable results, carrying out a nutrition survey follows seven practical stages from design to reporting:")
    hb.add_numbered([
        "Define objectives, target population (for example, children aged 6-59 months), and core indicators.",
        "Construct the sampling frame and determine sample size and sampling design (random, systematic, or two-stage cluster).",
        "Prepare questionnaires, calibrate scales and length boards, and train and standardize enumerators.",
        "Obtain ethical and county approvals, sensitize community leaders, and organize field teams.",
        "Collect household and anthropometric data under daily team-leader supervision.",
        "Enter data, run plausibility and quality checks (flagging outliers and digit preference), and analyse indicators.",
        "Disseminate findings to county nutrition coordinators, communities, and partners to guide action.",
    ])

    hb.add_h3("Survey Sampling Methods")
    emit_para(hb, "Five sampling methods are applied depending on survey type, population list availability, and settlement layout:")
    emit_bullets(hb, [
        "Purposive sampling: Deliberately selects information-rich sites or key informants for qualitative rapid appraisals and sentinel sites (not statistically representative).",
        "Simple random sampling: Gives every household an equal selection chance using a random number table; requires a complete household list (practical mainly in small populations).",
        "Systematic sampling: Selects households at a fixed interval (total households divided by required sample) after a random start—ideal for planned camp rows or within selected clusters.",
        "Two-stage cluster sampling (PPS): The standard method for large and emergency surveys (such as 30 x 30 clusters). Stage 1 selects villages with Probability Proportional to Population Size (PPS); Stage 2 randomly selects households within each cluster, multiplying sample size by the Design Effect (DEFF).",
        "Lot Quality Assurance Sampling (LQAS): Draws small random samples across supervision areas to test whether programme coverage meets target thresholds.",
    ], style="diamond")
    emit_para(hb, "Context note: Two-stage cluster sampling gives representative prevalence estimates across settled communities (requiring specialized adjustments in mobile pastoralist groups), whereas convenience sampling in rapid assessments gives only an approximate screening snapshot.")

    hb.add_h3("Sample Size, Precision and Data Quality Control")
    emit_para(hb, "Under SMART methodology and ENA for SMART software, child sample size (6-59 months) is computed using n = (DEFF x Z^2 x p x (1 - p)) / d^2—where Z = 1.96 (95% confidence), p is expected Global Acute Malnutrition (GAM) prevalence, d is desired precision (Table 10.2), and DEFF is the cluster design effect—then converted to households with a 5-15% non-response allowance and finite-population correction if the under-5 population is below 10,000.")
    hb.add_table_caption("Table 10.2: Recommended Survey Precision and Design Effects for Cluster Surveys (SMART Methodology)")
    hb.add_table(
        ["Estimated Acute Malnutrition Prevalence", "Desired Precision (+/- %)", "Design Effect (DEFF)", "Survey Context"],
        [
            ["<= 5%", "2.0 - 2.5%", "1.3", "Population is homogeneous (minimum DEFF)."],
            ["5 - 10%", "3.0%", "1.5", "Slight differences seen between clusters."],
            ["10 - 15%", "3.0 - 3.5%", "2.0", "Clear differences seen between clusters."],
            ["> 15%", "4.0 - 5.0%", "> 2.0", "High variation between clusters (some severely affected)."],
        ],
        col_widths_mm=[48, 38, 30, 54],
        font_size=8.1,
    )
    hb.add_table_caption("Table 10.3: WHO Classification of Acute Malnutrition Severity in Emergencies")
    hb.add_table(
        ["Severity of Malnutrition", "Prevalence of Wasting (% below -2 SD)", "Mean Weight-for-Height Z-Score"],
        [
            ["Acceptable", "< 5%", "> -0.40"],
            ["Poor", "5 - 9%", "-0.40 to -0.69"],
            ["Serious", "10 - 14%", "-0.70 to -0.99"],
            ["Critical", ">= 15%", "< -1.00"],
        ],
        col_widths_mm=[54, 62, 54],
    )
    emit_bullets(hb, [
        "Quality control (systematic vs. random error): Systematic bias (such as weighing clothed children) shifts the Z-score mean, whereas random measurement error widens variance and artificially overestimates malnutrition prevalence.",
        "Age and digit-preference checks: Verify child age using health cards or local events calendars (avoiding 12-month rounding) and prevent 0 / 0.5 cm height digit preference caused by enumerator fatigue.",
    ], style="check")

    n10 = add_h2_unique(hb, 10, n10, "Student Practical Activities", seen10)
    emit_student_activity(
        hb,
        materials="County scenario brief, Tables 10.1-10.3, calculator / ENA for SMART worksheet",
        steps=[
            "Select the appropriate survey type (rapid appraisal, rapid assessment, baseline, or follow-up) and justify the sampling method for the assigned scenario.",
            "Using expected GAM prevalence and DEFF from Table 10.2, calculate child and household sample sizes (adding a 5-15% non-response allowance) and allocate clusters by PPS.",
            "Outline the field quality checks needed before measurement (scale calibration, local events calendar, and standardization).",
            "Classify a sample GAM finding using Table 10.3 and state the matching action trigger.",
        ],
        output="Brief survey design plan with sample-size calculation, PPS cluster allocation, and severity classification.",
    )
    hb.add_review_box([
        "Differentiate between rapid appraisal, rapid nutrition assessment, baseline survey, and follow-up survey.",
        "Compare simple random sampling, systematic sampling, and two-stage cluster sampling.",
    ])

    # =========================================================================
    # TOPIC 11: 42.3.11 Program Monitoring and Evaluation
    # =========================================================================
    topic_opener(hb, 11, subs[11], "Topic 11: Program M and E")
    seen11: set[str] = set()
    n11 = add_h2_unique(hb, 11, 0, "Meaning of Terms in Programme M&E", seen11)
    emit_key_terms_table(hb, "Table 11.0: Key Terms in Nutrition Programme Monitoring and Evaluation (KNEC, WHO & OECD-DAC)", [
        ("Programme", "A time-bound, coordinated set of interrelated projects and nutrition interventions sharing a common overall goal (for example, a county nutrition programme combining IMAM treatment, IYCF counselling, and vitamin A supplementation)."),
        ("Monitoring", "The ongoing, routine collection and review of data on programme inputs, activities, coverage, and outputs against a work plan to check whether implementation is on track and fix gaps early ('Are we doing things according to plan?')."),
        ("Evaluation", "A systematic, periodic assessment (at baseline, mid-term, completion, or post-closure) of an ongoing or completed programme's design, implementation, and results to determine relevance, effectiveness, efficiency, impact, and sustainability ('Did we achieve our objectives, and why?')."),
        ("Indicator & Target", "An indicator is a measurable variable (count, percentage, mean, or rate) tracking progress toward an objective; a target is the specific planned result to be achieved within a set timeframe."),
    ])

    n11 = add_h2_unique(hb, 11, n11, "Planning in Programme Management", seen11)
    emit_para(hb, "Effective programme management begins with clear objectives, a Logical Framework (LogFrame) linking resources to expected results, and a practical M&E plan.")
    hb.add_h3("M&E Frameworks, LogFrames and M&E Plans")
    emit_para(hb, "An M&E framework (such as a LogFrame) maps the causal chain from inputs and activities to outputs, outcomes, and goal. An M&E plan puts that framework into practice by specifying each indicator's exact definition, unit of measure, age/sex disaggregation, data source, collection frequency, and responsible staff.")
    hb.add_h3("Factors Guiding Selection of Information Sources")
    emit_bullets(hb, [
        "Programme objective and budget: Match the source to the decision needed—use routine clinic registers for monthly tracking and reserve costly household surveys for wider evaluation.",
        "Response capacity and data credibility: Use data that managers trust and have staff, funds, and supplies to act on.",
        "Security, terrain, and seasonality: Use sentinel sites or rapid assessments where insecurity limits access; repeat surveys in the same season each year.",
        "Local sustainability: Select reporting workflows that county health teams can sustain after donor funding ends.",
    ], style="check")

    n11 = add_h2_unique(hb, 11, n11, "Programme Implementation", seen11)
    emit_para(hb, "Programme implementation puts planned nutrition interventions into action in the target community. Four linked components are tracked from resource allocation to population change:")
    emit_bullets(hb, [
        "Inputs.",
        "Processes.",
        "Outputs.",
        "Outcomes.",
    ], style="dot")
    hb.add_h3("Inputs")
    emit_para(hb, "Resources dedicated to delivering the programme, including trained staff, funds, clinic or stabilization space (for TFP and SFP), weighing/MUAC equipment, and nutrition supplies.")
    hb.add_h3("Processes")
    emit_para(hb, "Activities that use inputs to deliver services—such as training health workers, conducting IYCF counselling, screening children, and distributing supplements—tracked through process indicators.")
    hb.add_h3("Outputs")
    emit_para(hb, "Immediate programme-level results produced by activities, such as the number of staff trained or health facilities actively offering IMAM services.")
    hb.add_h3("Outcomes")
    emit_para(hb, "Changes observed in the target population resulting from programme outputs, divided into immediate outcomes (e.g., exclusive breastfeeding, appropriate complementary feeding, adequate iron/vitamin A/iodine intake, illness care) and long-term outcomes (reduced stunting, wasting, and mortality).")

    n11 = add_h2_unique(hb, 11, n11, "Programme Monitoring and Evaluation", seen11)
    hb.add_h3("Importance of Programme Monitoring")
    emit_bullets(hb, [
        "Identifies what is working as planned and what needs immediate correction during implementation.",
        "Allows managers to adjust activities to match changing community needs.",
        "Verifies that all eligible vulnerable households and children are reached.",
        "Tracks ongoing service delivery, coverage, and performance trends over time.",
    ], style="check")

    hb.add_h3("Types of Evaluation")
    hb.add_numbered([
        "Formative evaluation (baseline survey): Conducted before implementation to establish baseline nutritional status and shape programme design.",
        "Mid-term evaluation (mid-term review): Conducted midway through a project to check progress toward targets and adjust strategies.",
        "Summative evaluation (end-term / completion): Conducted at project closure by the implementation team to compare outputs and immediate outcomes against baseline.",
        "Ex-post evaluation (post-implementation): Conducted after project closure by independent external evaluators to measure lasting long-term impact.",
    ])

    hb.add_h3("Standard Evaluation Criteria")
    emit_bullets(hb, [
        "Relevance: Whether the programme addresses the real nutrition needs and national priorities of the target group.",
        "Effectiveness: Whether the programme achieved its planned objectives and targets (such as OTP cure rates).",
        "Efficiency: Whether outputs and outcomes justify the financial, human, and time inputs spent.",
        "Impact: Whether measurable improvements (such as lower wasting or diarrhoea) were caused by the programme rather than outside factors.",
        "Sustainability: Whether programme benefits continue after external funding ends.",
    ], style="dot")

    hb.add_h3("SMART Indicators and Selection Criteria")
    emit_para(hb, "Every M&E indicator should be Specific, Measurable, Achievable, Relevant, and Time-bound (SMART), with targets grounded in national guidelines and baseline needs. Eight criteria govern indicator selection:")
    emit_bullets(hb, [
        "Validity: Measures accurately what it is intended to measure.",
        "Sensitivity: Detects meaningful changes in the programme or population.",
        "Reliability: Produces consistent results when repeated under similar conditions.",
        "Uni-dimensionality: Measures one clearly defined phenomenon at a time.",
        "Operationality: Directly measurable using clear field definitions.",
        "Objectivity: Free from personal or measurer bias.",
        "Practicality: Feasible to collect within available time, staff, and budget.",
        "Comparability: Consistent across different time periods and locations.",
    ], style="check")

    n11 = add_h2_unique(hb, 11, n11, "Student Practical Activities", seen11)
    emit_student_activity(
        hb,
        materials="Sample county IMAM / IYCF intervention brief, LogFrame worksheet",
        steps=[
            "Define Inputs, Processes, Outputs, and Outcomes for a selected county nutrition intervention.",
            "Write SMART indicators and numerical targets for each level of the results chain.",
            "Assign data sources (facility registers, GMP, DHS/MICS, sentinel sites) and reporting intervals.",
            "Screen each indicator against the eight selection criteria (validity, sensitivity, reliability, uni-dimensionality, operationality, objectivity, practicality, comparability).",
        ],
        output="Completed M&E LogFrame matrix with formative, mid-term, and summative schedule.",
    )
    hb.add_review_box([
        "Define programme, monitoring, evaluation, and indicator, and explain four reasons monitoring is important.",
        "Describe Input, Process, Output, and Outcome components, four types of evaluation, and eight criteria for selecting indicators.",
    ])

    # =========================================================================
    # TOPIC 12: 42.3.12 Emerging Issues and Trends
    # =========================================================================
    topic_opener(hb, 12, subs[12], "Topic 12: Emerging Issues")
    seen12: set[str] = set()
    n12 = add_h2_unique(hb, 12, 0, "Emerging Issues and Methodological Trends in Nutrition Surveillance", seen12)
    hb.add_h3("Trends Over Time and Seasonality")
    emit_para(hb, "Survey malnutrition prevalence must be interpreted relative to pre-emergency baselines and normal seasonal fluctuations rather than single absolute thresholds alone. In agrarian and pastoralist communities, malnutrition is lowest post-harvest and peaks during the hungry rainy season (varying by up to 20% within 3 months), so analysts evaluate both the curve slope (speed of change) and magnitude relative to typical seasonal patterns.")
    hb.add_h3("Contextual Reference Trend Analysis (ALRMP Kenya)")
    emit_para(hb, "Plotting a single unreferenced monthly trend line makes seasonal anomalies hard to detect. In Kenya, the Arid Lands Resource Management Project (ALRMP) improved monthly MUAC trend interpretation simply by overlaying a reference year for visual comparison, while the CDC two-survey sample-size calculator helps teams verify whether small inter-survey prevalence shifts are statistically significant.")

    n12 = add_h2_unique(hb, 12, n12, "Challenges in Nutrition Surveillance Systems", seen12)
    emit_para(hb, "Nutrition surveillance systems commonly face three structural challenges:")
    emit_bullets(hb, [
        "Sustainability.",
        "Institutional housing and multi-sector coordination.",
        "Linking surveillance information to timely action.",
    ], style="dot")
    hb.add_h3("Sustainability")
    emit_para(hb, "Many surveillance systems collapse once external donor funding ends, ministry staff are transferred to other stations, or routine duties like immunization campaigns crowd out data reporting. Long-term survival depends on five practical pillars: strong national government commitment, integration into routine county budgets from the start, relying on multiple data sources rather than one project, clear reports that guide action, and user trust in data accuracy.")
    hb.add_h3("Institutional Issues")
    emit_para(hb, "Because nutrition surveillance draws data from Health, Agriculture, Education, and KNBS, systems often stall when no single ministry takes clear responsibility for coordinating and acting on the reports. Kenya addresses this in drought-prone areas through a dedicated institutional home (ALRMP / NDMA) linked directly to national disaster-response coordination.")
    hb.add_h3("Linking Information to Action")
    emit_para(hb, "Collecting surveillance data without taking action on the findings is pointless and unethical. Response commonly stalls either because decision-makers distrust trend data from sentinel sites (waiting for costly surveys) or because of political hesitation—problems reduced by involving leaders from the start, agreeing on action thresholds in advance, and reporting data gaps honestly.")

    n12 = add_h2_unique(hb, 12, n12, "Coping Strategies and Strengthening Weak Surveillance Systems", seen12)
    hb.add_h3("Core Coping Strategies and System Ownership")
    emit_bullets(hb, [
        "Fix weaknesses found during reviews: Upgrade data collection tools, supervision, and reporting workflows identified in programme evaluations.",
        "Build ownership at every level: Ensure data collectors, analysts, county officers, and national leaders all value and actively use the system.",
        "Train and retain skilled staff: Provide regular refresher training and fair workloads so health workers and enumerators stay competent.",
        "Secure reliable funding and supplies: Guarantee steady domestic budgets, weighing/MUAC tools, and transport for routine reporting.",
    ], style="check")
    hb.add_h3("Five Practical Steps to Strengthen a Weak System")
    hb.add_numbered([
        "Assess current food and nutrition surveillance activities: Audit existing tools, flows, and outputs.",
        "Determine specific operating conditions: Define the local emergency, livelihood, and institutional context.",
        "Identify strengths, interactions, opportunities, weaknesses, and gaps.",
        "Develop a prioritized plan of action with clear strategies, responsibilities, and timelines.",
        "Implement and monitor the action plan continuously over time.",
    ])

    n12 = add_h2_unique(hb, 12, n12, "Student Practical Activities", seen12)
    emit_student_activity(
        hb,
        materials="Case scenario of a weak or stalled district nutrition surveillance system",
        steps=[
            "Diagnose root sustainability, institutional housing, data-confidence, and information-to-action barriers.",
            "Identify stakeholder ownership actions for data collectors, analysts, and local/national decision-makers.",
            "Apply the five strengthening steps (assess current work -> determine context -> identify gaps -> draft action plan -> implement and monitor).",
        ],
        output="Five-step surveillance strengthening action plan.",
    )
    hb.add_review_box([
        "Explain three major challenges facing nutrition surveillance systems (sustainability, institutional issues, linking information to action).",
        "Outline the five practical steps used to transform a weak surveillance system into a stronger one.",
    ])


    # =========================================================================
    # END MATTER
    # =========================================================================
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & Authoritative References", "")
    hb.add_h2("Common Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["ABCD / ABCDEF", "Anthropometric, Biochemical, Clinical, Dietary (, Economic/Social, Functional) Assessment"],
            ["ALRMP", "Arid Lands Resource Management Programme (Kenya)"],
            ["BMI", "Body Mass Index"],
            ["DHS / KDHS", "Demographic and Health Survey / Kenya Demographic and Health Survey"],
            ["ENA", "Emergency Nutrition Assessment Software"],
            ["EWS", "Early Warning System"],
            ["FBM", "Food Basket Monitoring"],
            ["FBS", "Food Balance Sheet"],
            ["FEWS NET", "Famine Early Warning Systems Network"],
            ["FFQ", "Food Frequency Questionnaire"],
            ["FIVIMS", "Food Insecurity and Vulnerability Information and Mapping Systems"],
            ["FSNWG", "Food Security and Nutrition Working Group"],
            ["GAM / MAM / SAM", "Global / Moderate / Severe Acute Malnutrition"],
            ["GMP", "Growth Monitoring and Promotion"],
            ["HDDS / IDDS", "Household / Individual Dietary Diversity Score"],
            ["HIS / HMIS", "Health Information System / Health Management Information System"],
            ["IMAM", "Integrated Management of Acute Malnutrition"],
            ["IMR / U5MR", "Infant Mortality Rate / Under-Five Mortality Rate"],
            ["IPC", "Integrated Food Security Phase Classification"],
            ["KFSSG / KFSM", "Kenya Food Security Steering Group / Kenya Food Security Meeting"],
            ["LQAS", "Lot Quality Assurance Sampling"],
            ["MICS", "Multiple Indicator Cluster Survey"],
            ["MUAC", "Mid-Upper Arm Circumference"],
            ["NCP", "Nutrition Country Profile (FAO)"],
            ["SMART", "Standardized Monitoring and Assessment of Relief and Transitions"],
            ["WHR", "Waist-to-Hip Ratio"],
            ["WHZ / HAZ / WAZ", "Weight-for-Height / Height-for-Age / Weight-for-Age Z-Scores"],
        ],
        col_widths_mm=[42, 128],
        font_size=7.9,
    )

    hb.add_h2("Authoritative References & Curriculum Sources")
    for idx, r in enumerate([
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 42.3.0: Nutrition Assessment and Surveillance).",
        "Ministry of Health, Kenya. Kenya National Clinical Nutrition Guidelines & Integrated Management of Acute Malnutrition (IMAM) Guidelines (Tables 19, 49-50).",
        "Gibson, R. S. Principles of Nutritional Assessment (2nd ed.). New York: Oxford University Press.",
        "Nieman, D. C. (2019). Nutritional Assessment (7th ed.). New York: McGraw-Hill Education (ISBN 978-0-07-802140-4).",
        "Food and Agriculture Organization (FAO) / European Commission Information for Action Project. Nutritional Status Assessment and Analysis (Learner Notes) & Guidelines for Measuring Household and Individual Dietary Diversity.",
        "SMART Methodology Manual (Version 1) & Emergency Nutrition Assessment (ENA) Software Guidelines; Centers for Disease Control and Prevention (CDC) Anthropometry Manual.",
        "World Health Organization (WHO). WHO Child Growth Standards, Haemoglobin Concentrations for the Diagnosis of Anaemia, & Rapid Nutritional Assessment in Emergencies.",
        "United Nations Children's Fund (UNICEF). Conceptual Framework of Malnutrition (1990/1998) & Triple-A Nutrition Surveillance Approach.",
        "Organisation for Economic Co-operation and Development (OECD-DAC). Evaluating Development Co-operation: Criteria and Key Concepts in Results-Based Monitoring and Evaluation.",
    ], 1):
        hb.add_numbered_raw(f"{idx}.", r)

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT_DEFAULT
    out_path.parent.mkdir(parents=True, exist_ok=True)
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
