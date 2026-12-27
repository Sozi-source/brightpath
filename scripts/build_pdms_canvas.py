"""Canvas IMSCC-to-BrightPath compiler for KNEC 43.3.0 Product Development, Marketing and Sales.

Uses all 10 instructional weeks inside `materials/canvas/product-development-export.imscc`
(mapped 1:1 to KNEC 43.3.01–43.3.10) plus 3 crisp BrightPath diagrams on the locked A4 template.
"""

from __future__ import annotations

import html
import json
import re
import sys
import zipfile
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
IMSCC = ROOT / "canvas" / "product-development-export.imscc"
ASSETS_PDMS = ROOT / "POLISHED NOTES" / "_assets" / "pdms"
ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"complications|types|characteristics|principles|functions|uses|limitations|"
    r"sources|examples|benefits|risks|factors|effects|roles|forms|modes|routes|"
    r"methods|goals|aims|objectives|management|precautions|monitoring|prevention|"
    r"classification|procedure|criteria|assessment|evaluation|summary|"
    r"key takeaways|introduction|meaning of key terms|kenyan example)\b",
    re.I,
)


def clean_text(raw: str) -> str:
    s = html.unescape(raw).replace("\xa0", " ")
    s = re.sub(r"\s+", " ", s).strip()
    s = s.replace("Big Four Agenda", "Kenya Bottom-Up Economic Transformation & Vision 2030 priorities")
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    return s.strip()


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
    if re.search(r"\b(disadvantages?|limitations?|challenges?|failures?|barriers?|problems?|risks?)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|goals?|aims?|principles?|strategies?|roles?|importance|solutions?|adapting|opportunities)\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|stages?|steps|components?|characteristics?|methods?|categories|factors?|sources?)\b", ht):
        return "diamond"
    return "dot"


@dataclass
class Node:
    tag: str
    attrs: dict[str, str] = field(default_factory=dict)
    children: list["Node | str"] = field(default_factory=list)


VOID_TAGS = {"br", "hr", "img", "input", "meta", "link"}


class DomBuilder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = Node("root")
        self.stack: list[Node] = [self.root]

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        node = Node(t, {k.lower(): (v or "") for k, v in attrs})
        self.stack[-1].children.append(node)
        if t not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag: str, attrs) -> None:
        t = tag.lower()
        node = Node(t, {k.lower(): (v or "") for k, v in attrs})
        self.stack[-1].children.append(node)

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        for idx in range(len(self.stack) - 1, 0, -1):
            if self.stack[idx].tag == t:
                del self.stack[idx:]
                break

    def handle_data(self, data: str) -> None:
        self.stack[-1].children.append(data)


def node_text(node: Node | str) -> str:
    if isinstance(node, str):
        return node
    if node.tag == "br":
        return "\n"
    return "".join(node_text(ch) for ch in node.children)


def _find_body(node: Node) -> Node | None:
    if node.tag == "body":
        return node
    for ch in node.children:
        if isinstance(ch, Node):
            r = _find_body(ch)
            if r is not None:
                return r
    return None


def _is_pure_bold_node(node: Node) -> bool:
    """True when a <p> or <li> is purely a bold heading (no <br>, short text)."""
    non_ws = [ch for ch in node.children if not (isinstance(ch, str) and not ch.strip())]
    if not non_ws:
        return False
    if any(isinstance(ch, Node) and ch.tag == "br" for ch in non_ws):
        return False
    if all(isinstance(ch, Node) and ch.tag in ("strong", "b") for ch in non_ws):
        txt = clean_text(node_text(node))
        return 2 <= len(txt) <= 95
    return False


def parse_pdms_week(raw_html: str) -> tuple[list[str], list[tuple[str, object]]]:
    """Return (objectives, blocks) from a PDMS Canvas HTML page."""
    p = DomBuilder()
    p.feed(raw_html)
    body = _find_body(p.root) or p.root

    objectives: list[str] = []
    blocks: list[tuple[str, object]] = []
    skip_next_obj_ul = False

    for ch in body.children:
        if isinstance(ch, str):
            continue
        t = ch.tag
        if t == "p":
            raw_nt = node_text(ch)
            txt = clean_text(raw_nt)
            if not txt:
                continue
            tl = txt.lower()
            if tl in {"lesson objectives", "learning objectives", "unit objectives"}:
                skip_next_obj_ul = True
                continue
            if skip_next_obj_ul and tl.startswith("by the end of"):
                continue
            if "\n" in raw_nt:
                parts = [clean_text(x) for x in raw_nt.split("\n") if clean_text(x)]
                if len(parts) >= 2 and len(parts[0].split()) <= 6:
                    blocks.append(("def", (parts[0].rstrip(":"), " ".join(parts[1:]))))
                    continue
            if _is_pure_bold_node(ch) and not txt.endswith((".", "!", "?")):
                blocks.append(("h2_cand", txt.rstrip(":")))
            else:
                blocks.append(("p", txt))

        elif t == "ul":
            items = []
            for li in ch.children:
                if isinstance(li, Node) and li.tag == "li":
                    lt = clean_text(node_text(li))
                    if lt:
                        items.append(lt)
            if skip_next_obj_ul:
                objectives.extend(items)
                skip_next_obj_ul = False
            elif items:
                blocks.append(("ul", items))

        elif t == "ol":
            lis = [li for li in ch.children if isinstance(li, Node) and li.tag == "li"]
            # Check if <ol> was used purely as numbered section headings (e.g. 1. Introduction)
            if lis and all(_is_pure_bold_node(li) for li in lis):
                for li in lis:
                    ht = clean_text(node_text(li)).rstrip(":")
                    # Distinguish sub-heading 'a) ...' vs major '1. ...'
                    if re.match(r"^[a-z]\)\s+", ht, re.I):
                        blocks.append(("h3_cand", ht))
                    else:
                        blocks.append(("h2_cand", ht))
            else:
                items = [clean_text(node_text(li)) for li in lis if clean_text(node_text(li))]
                if items:
                    blocks.append(("ol", items))

    return objectives, blocks


def render_week_blocks(hb: BrightPathHandbook, topic_num: int, blocks: list[tuple[str, object]]) -> int:
    wc = 0
    cur_style = "dot"
    h2_idx = 0
    seen_h2: set[str] = set()

    for kind, val in blocks:
        if kind == "h2_cand":
            ht = re.sub(r"^\d+[\.\)]\s*", "", str(val).strip()).strip()
            if not ht:
                continue
            if ht.lower() in {"meaning of key terms", "introduction", "summary", "review questions", "conclusion"}:
                h2_idx += 1
                lbl = f"{topic_num}.{h2_idx}  {ht}".upper()
            elif re.match(r"^[a-z]\)\s+", ht, re.I):
                hb.add_h3(ht)
                cur_style = _infer_bullet_style(ht)
                wc += len(ht.split())
                continue
            else:
                h2_idx += 1
                lbl = f"{topic_num}.{h2_idx}  {ht}".upper()
            if lbl in seen_h2:
                lbl += " (CONTINUED)"
            seen_h2.add(lbl)
            hb.add_h2(lbl)
            cur_style = _infer_bullet_style(ht)
            wc += len(lbl.split())

        elif kind == "h3_cand":
            ht = str(val).strip()
            hb.add_h3(ht)
            cur_style = _infer_bullet_style(ht)
            wc += len(ht.split())

        elif kind == "def":
            term, defn = val  # type: ignore
            for idx, ch in enumerate(split_long(ensure_period(defn, is_bullet=False), 56)):
                if idx == 0:
                    hb.add_para(ch, bold_lead=f"{term}:")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())

        elif kind == "p":
            txt = str(val).strip()
            if (
                1 <= len(txt.split()) <= 8
                and not txt.endswith((".", "!", "?", ";", ","))
                and HEADING_KW_RE.match(txt)
            ):
                hb.add_h4(txt.rstrip(":"))
                cur_style = _infer_bullet_style(txt)
                wc += len(txt.split())
                continue
            for ch in split_long(txt, 56):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http"):
                    hb.add_para(ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())

        elif kind == "ul":
            for it in val:  # type: ignore
                for p_it in split_long(ensure_period(it, is_bullet=True), 56):
                    hb.add_bullets([p_it], style=cur_style)
                    wc += len(p_it.split())

        elif kind == "ol":
            for idx, it in enumerate(val, 1):  # type: ignore
                it_c = ensure_period(it, is_bullet=True)
                parts = split_long(it_c, 56)
                hb.add_numbered_raw(f"{idx}.", parts[0])
                for extra in parts[1:]:
                    hb.add_para(extra)
                wc += len(it_c.split())

    return wc


def topic_opener(hb: BrightPathHandbook, num: int, title: str, comp: str, objs: list[str], header_label: str | None = None) -> None:
    hb.new_section(header_label or f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {comp.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.rstrip('.')}." for o in objs)
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {ensure_period(x, is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "43.3.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    with zipfile.ZipFile(IMSCC) as z:
        pages = {
            n: z.read(n).decode("utf-8", "ignore")
            for n in z.namelist()
            if n.startswith("wiki_content/") and n.endswith(".html")
        }

    hb = BrightPathHandbook(
        unit_code="43.3.0",
        unit_title="Product Development, Marketing and Sales",
        module_label="Module III",
        subtitle="Complete Digital Lecture Notes",
        hours_text="55 Nominal Hours",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "This unit equips trainees with practical knowledge, skills, and attitudes to conceptualize, prototype, "
        "test, launch, commercialize, market, and sell nutritious food and consumer products within Kenyan and "
        "regional markets — aligned 1:1 with KNEC Diploma Unit 43.3.0."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Explain the product development lifecycle, idea generation, screening, and concept testing.",
        "Execute prototype formulation, sensory and laboratory testing, initial production runs, and market sampling.",
        "Plan successful product launches and scale commercialization through distribution and quality compliance.",
        "Apply the extended marketing mix (7Ps), sales strategies, customer relationship management, and emerging digital commerce trends.",
    ])
    hb.add_h2("KNEC 43.3.0 Curriculum Structure")
    hb.add_table(
        ["Topic", "Syllabus Unit", "Hours"],
        [
            ["Topic 1", "Introduction to Product Development", "4h"],
            ["Topic 2", "Idea Generation and Concept Development", "6h"],
            ["Topic 3", "Prototype Production and Testing", "5h"],
            ["Topic 4", "Initial Product Run", "5h"],
            ["Topic 5", "Market Sampling", "5h"],
            ["Topic 6", "Product Launch", "5h"],
            ["Topic 7", "Product Commercialization", "5h"],
            ["Topic 8", "Marketing Management", "9h"],
            ["Topic 9", "Product Sales", "9h"],
            ["Topic 10", "Emerging Issues and Trends", "2h"],
        ],
        col_widths_mm=[24, 122, 24],
        font_size=7.9,
    )

    TOPICS = [
        (1, "Introduction to Product Development", "wiki_content/week-1-introduction-to-product-development.html",
         "Topic 1: Intro to Product Development",
         "Discuss the stages of the product life cycle and explain why new food products fail or succeed in Kenya.",
         "Differentiate between product development, marketing, and sales.",
         ["Draw and annotate the product life cycle curve for a fortified Kenyan food product."]),
        (2, "Idea Generation and Concept Development", "wiki_content/weeks-2-3-idea-processing-and-concept-development.html",
         "Topic 2: Idea Generation & Concept",
         "Distinguish between internal and external idea sources and explain the purpose of concept testing.",
         "Outline the criteria used to screen new product ideas before committing capital.",
         ["Conduct a structured idea-screening matrix for three value-added nutrition product concepts."]),
        (3, "Prototype Production and Testing", "wiki_content/week-4-prototype-production-and-testing.html",
         "Topic 3: Prototyping & Testing",
         "Compare functional testing, sensory evaluation, and regulatory safety testing for prototypes.",
         "Explain why iterative prototyping reduces commercialization risk.",
         ["Design a 9-point hedonic sensory evaluation scorecard for testing a prototype porridge or snack."]),
        (4, "Initial Product Run", "wiki_content/week-5-initial-product-run.html",
         "Topic 4: Initial Product Run",
         "Describe the objectives of a pilot trial production run and key quality-control checks.",
         "Calculate unit production cost and break-even price for an initial product batch.",
         ["Prepare a pilot batch production checklist covering raw materials, GMP, packaging, and yield."]),
        (5, "Market Sampling", "wiki_content/week-6-market-sampling.html",
         "Topic 5: Market Sampling",
         "Compare different sampling methods (in-store, event, digital, and institutional sampling).",
         "Explain how customer feedback from sampling guides final product refinement.",
         ["Plan a targeted market-sampling exercise for a new nutrition product including feedback questions."]),
        (6, "Product Launch", "wiki_content/week-7-product-launch.html",
         "Topic 6: Product Launch",
         "Outline key pre-launch, launch-day, and post-launch activities for a new product.",
         "Explain pricing and promotional tactics suitable for introducing a product in Kenya.",
         ["Draft a 30-day launch calendar integrating retail placement, local sampling, and WhatsApp/social promotion."]),
        (7, "Product Commercialization", "wiki_content/weeks-9-and-10-product-commercialisation.html",
         "Topic 7: Product Commercialization",
         "Identify key requirements for scaling from pilot production to full commercial distribution.",
         "Discuss regulatory approvals (KEBS, county public health) needed before national distribution.",
         ["Map the distribution channel and shelf-life compliance steps required to commercialize a packaged food."]),
        (8, "Marketing Management", "wiki_content/week-11-marketing-management.html",
         "Topic 8: Marketing Management",
         "Explain each element of the extended marketing mix (7Ps) with Kenyan nutrition examples.",
         "Describe market segmentation, targeting, and positioning (STP).",
         ["Develop a 7Ps marketing-mix plan for a locally fortified complementary food."]),
        (9, "Product Sales", "wiki_content/week-12-product-sales.html",
         "Topic 9: Product Sales",
         "Describe the stages of the personal selling process and common objection-handling techniques.",
         "Explain how after-sales follow-up builds repeat orders and customer retention.",
         ["Role-play a B2B sales pitch of a nutritious food product to a supermarket buyer or school caterer."]),
        (10, "Emerging Issues and Trends in Product Development, Marketing and Sales",
         "wiki_content/week-13-emerging-issues-and-trends-in-product-development-marketing-and-sales.html",
         "Topic 10: Emerging Issues & Trends",
         "Identify three emerging digital or sustainability trends reshaping product marketing in Kenya.",
         "Explain challenges posed by counterfeits and rapid shifts in consumer preference, and propose coping strategies.",
         ["Audit two Kenyan food brands on social commerce and evaluate their packaging, pricing, and customer engagement."]),
    ]

    for num, title, href, h_lbl, q1, q2, prac in TOPICS:
        objs, blocks = parse_pdms_week(pages[href])
        comp = subs[num].get("competence") or f"The trainee should have the ability to execute {title.lower()}"
        topic_opener(hb, num, title, comp, objs or [q1.rstrip("."), q2.rstrip(".")], header_label=h_lbl)
        render_week_blocks(hb, num, blocks)

        if num == 1:
            hb.add_figure(
                ASSETS_PDMS / "fig1_1_stage_gate_pd.png",
                "Figure 1.1: Eight-stage new product development and commercialization pipeline.",
                width_mm=155.0,
            )
            hb.add_figure(
                ASSETS_PDMS / "fig1_2_product_life_cycle.png",
                "Figure 1.2: Product Life Cycle (PLC) showing sales volume and net profit across four stages.",
                width_mm=155.0,
            )
        elif num == 8:
            hb.add_figure(
                ASSETS_PDMS / "fig8_1_marketing_mix_7ps.png",
                "Figure 8.1: The extended 7Ps marketing mix centred on the target customer.",
                width_mm=150.0,
            )

        practical_box(hb, prac)
        hb.add_review_box([q1, q2])

    # End Matter
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & References", "")
    hb.add_h2("Common Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["B2B", "Business-to-Business"],
            ["B2C", "Business-to-Consumer"],
            ["CRM", "Customer Relationship Management"],
            ["GMP", "Good Manufacturing Practice"],
            ["KEBS", "Kenya Bureau of Standards"],
            ["MSME", "Micro, Small, and Medium Enterprise"],
            ["MVP", "Minimum Viable Product"],
            ["NPD", "New Product Development"],
            ["PLC", "Product Life Cycle"],
            ["R&D", "Research and Development"],
            ["ROI", "Return on Investment"],
            ["SEO", "Search Engine Optimization"],
            ["SKU", "Stock Keeping Unit"],
            ["SME", "Small and Medium-Sized Enterprise"],
            ["STP", "Segmentation, Targeting, and Positioning"],
            ["USP", "Unique Selling Proposition"],
        ],
        col_widths_mm=[38, 132],
        font_size=8.0,
    )
    hb.add_h2("Authoritative References & Curriculum Sources")
    for idx, r in enumerate([
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 43.3.0: Product Development, Marketing and Sales).",
        "Kotler, P., & Armstrong, G. Principles of Marketing (18th ed.). Harlow: Pearson Education.",
        "Earle, M., Earle, R., & Anderson, A. Food Product Development: Maximizing Success. Cambridge: Woodhead Publishing.",
        "Kenya Bureau of Standards (KEBS). Standards for Food Labelling, Hygiene, and Product Certification (KS EAS 38).",
    ], 1):
        hb.add_numbered_raw(f"{idx}.", r)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Product Development, Marketing and Sales.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
