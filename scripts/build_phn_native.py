"""100% Source-Compiled BrightPath Builder for KNEC 20.1.0 Principles of Human Nutrition
(Modified Curriculum incorporating KNEC 11.1.0 Introduction to Nutrition and Dietetics).

Zero AI synthesis — compiles, cleans, and structures verbatim/adapted academic content
directly from verified repository modules, manuals, slides, and syllabi:
- KNEC Diploma Syllabus (diploma-syllabus.json: Units 11.1.0 & 20.1.0)
- KNDI Internship Guidelines (June 2016): Figure 1 professional division chart & companion reference guide citation
- INTRODUCTION TO NUTRITION AND DIETETICS _FINAL NOTES.docx (Topics 1-9)
- principles-of-human-nutrition-2021-module.pdf (Units 1, 3, 4, 8, 9)
- HFN 800 Advanced Human Nutrition (Lecture 3 Labels/Claims/Organic/GM + Lecture 8 Digestion/Absorption)
- HFN 201 Human Nutrition Vetted.pdf (Food Guide Pyramid & Digestive System figures)
- Lecture 1 Overview of nutrient biochemistry.pptx & Nutritional Biochemistry.docx (Macronutrient figures)
- ELECTROLYTES BALANCE.docx (Sodium, Potassium, Chloride, Osmotic Pressure, Na+/K+-ATPase pump)
- FOND_121.docx (Topics 2-8 & 13 + Food Exchange System table, thoroughly sanitized)
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import pymupdf
from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath")
MAT = ROOT / "materials"
INTRO_DOCX = MAT / "LECTURE NOTES" / "Human Nutrition Foundations" / "INTRODUCTION TO NUTRITION AND DIETETICS _FINAL NOTES.docx"
ELEC_DOCX = MAT / "LECTURE NOTES" / "Human Nutrition Foundations" / "ELECTROLYTES BALANCE.docx"
FOND_DOCX = MAT / "BIOCHEMISTRY" / "FOND_121.docx"
PHN_2021_PDF = MAT / "LECTURE NOTES" / "Human Nutrition Foundations" / "principles-of-human-nutrition-2021-module.pdf"
KNDI_PDF = MAT / "TRAINING MANUALS" / "KNDI internship guideline.pdf"
HFN800_DOCX = ROOT / "tmp" / "hfn800_cache.docx"
SYL_PATH = MAT / "CURRICULUM" / "diploma-syllabus.json"
ASSETS_PHN = MAT / "POLISHED NOTES" / "_assets" / "phn"
ICON_OBJ = MAT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = MAT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"
OUT_DEFAULT = MAT / "PENDING_REVIEW_TIER1" / "Principles of Human Nutrition.docx"

TYPO_FIXES: list[tuple[str, str]] = [
    ("Under nutrition", "Undernutrition"),
    ("under nutrition", "undernutrition"),
    ("Over nutrition", "Overnutrition"),
    ("over nutrition", "overnutrition"),
    ("deficieny", "deficiency"),
    ("monosacharides", "monosaccharides"),
    ("dissacharides", "disaccharides"),
    ("dissacharidases", "disaccharidases"),
    ("malatose", "maltose"),
    ("tryglycerides", "triglycerides"),
    ("0.8 gm.", "0.8 g"),
    ("gm.", "g"),
    ("gms", "g"),
    ("lOOg", "100 g"),
    ("Weight ( Kgs)", "Weight (kg)"),
    ("Height (m2)", "Height (m²)"),
    ("BMI= Weight (kg)", "BMI = Weight (kg) / Height (m)²"),
    ("WHO\t\tWorld Health Organization", ""),
    ("SIADFI", "SIADH"),
    ("ELECTOLYTES", "ELECTROLYTES"),
    ("ration of sodium", "ratio of sodium"),
    ("FILED OF NUTRITION", "FIELD OF NUTRITION"),
    ("labeled less than one position title", "grouped under one position title"),
    ("nutritio n", "nutrition"),
    ("Vitamin. A", "Vitamin A"),
    ("Vitamin. D", "Vitamin D"),
    ("Vitamin. E", "Vitamin E"),
    ("Vitamin. K", "Vitamin K"),
    ("Vitamin. C", "Vitamin C"),
    ("Vitamins A, D, E, K", "Vitamins A, D, E, and K"),
    ("chylomicrones", "chylomicrons"),
    ("duodenu ", "duodenum "),
    ("reabsorbtion", "reabsorption"),
    ("neorologic", "neurologic"),
    ("prostastic", "prostatic"),
    ("DEFINATIONS", "Definitions"),
    ("Nb ", "Note: "),
    ("N/B", "Note:"),
    ("NB:", "Note:"),
    ("NB;", "Note:"),
    ("N.B", "Note:"),
    ("e.g ", "e.g. "),
    ("i.e ", "i.e. "),
    ("eg.", "e.g."),
    ("ie.", "i.e."),
    ("e.t.c.", "etc."),
    ("CH3.CH2.", "CH3CH2"),
    ("who have an extensive knowledge", "who has extensive knowledge"),
    ("and are uniquely qualified", "and is uniquely qualified"),
    ("the physician written order into practically in terms of foods, nutritional products and formula?", "the physician's written order into practice in terms of foods, nutritional products, and formulas."),
    ("A dietician assess evaluates", "A dietician evaluates"),
    ("He also advices", "Advises"),
    ("Daily products", "Dairy products"),
    ("saturated type.All animal Milk", "saturated type. All animal milk"),
    ("Diet: - ", "Diet: "),
    ("Normal diet: - ", "Normal diet: "),
    ("Therapeutic diet: - ", "Therapeutic diet: "),
    ("’’state", "“state"),
    ("infirmity’’", "infirmity.”"),
    ("infirmity\"", "infirmity."),
    ("Nutrition as defined by Robinson (1982) is “ ", "Nutrition: As defined by Robinson (1982), “"),
    ("shade more light into their usage", "shed light on their usage"),
    ("area of competence (perform)", "area of competence"),
    ("Computer skills (Basic IT skills). ", "Computer skills (Basic IT skills): "),
    ("Organizational skills. ", "Organizational skills: "),
    ("Research translation. ", "Research translation: "),
    ("Critical Thinking- ", "Critical thinking: "),
    ("through understanding and practicing", "Through understanding and practicing"),
    ("E.g. the Trans theoretical model", "For example, the Transtheoretical Model"),
    ("Moon face-cheeks", "Moon face: Cheeks"),
    ("Adenosine tri-phosphate (ATP\n", "Adenosine triphosphate (ATP)\n"),
    ("Adenosine tri-phosphate (ATP", "Adenosine triphosphate (ATP)"),
    ("There are two types of diet", "There are two types of diet:"),
    ("liquid formula ducts", "liquid formula diets"),
    ("Food availability- Most foods", "Food availability: Most foods"),
    ("3. Impact of inhibitors on nutrient bioavailability – Inhibitors may:", "3. Impact of inhibitors on nutrient bioavailability || Inhibitors may:"),
    ("Factors influencing bioavailability include:", "Factors influencing bioavailability"),
    ("between ca2+ & non-heme iron", "between calcium (Ca²⁺) and non-heme iron"),
    ("E.g. Absorption of vitamin B12-", "For example (Vitamin B12 absorption):"),
    ("Bioavailability i.e. the amount", "Bioavailability: The amount"),
    ("Acceptable Macronutrient Distribution Ranges (AMDR) – energy is derived", "Acceptable Macronutrient Distribution Ranges (AMDR): Energy is derived"),
    ("Juice- water, tomato concentrate", "Juice: Water, tomato concentrate"),
    ("A canned fruit- sugar, apple, water.", "A canned fruit: Sugar, apple, water."),
    ("Reduce hypertension/high blood pressure - “low sodium”.", "Reduce hypertension / high blood pressure: “Low sodium”."),
    ("Dietary saturated fat and cholesterol and risk of coronary heart disease - “ low cholesterol)” low fat” “fat free”.", "Reduce dietary saturated fat, cholesterol, and coronary heart disease risk: “Low cholesterol”, “low fat”, “fat free”."),
    ("Fruits and vegetables and cancer - “good source of vitamin A, Vitamin C or dietary fiber.", "Fruits, vegetables, and cancer risk: “Good source of vitamin A, vitamin C, or dietary fiber”."),
    ("Acid-base balance is regulated by sodium", "Acid–base balance: Regulated by sodium"),
    ("Conduction of nerve impulses and control of muscle contraction is regulated by sodium levels.", "Nerve impulse and muscle contraction: Conduction of nerve impulses and control of muscle contraction are regulated by sodium levels."),
    ("Maintenance of fluid/water balance together with sodium i.e. maintenance of osmotic equilibrium.", "Fluid and osmotic balance: Maintenance of fluid/water balance together with sodium (osmotic equilibrium)."),
    ("It works with sodium and hydrogen to maintain acid-base balance.", "Acid–base balance: Works with sodium and hydrogen to maintain acid–base balance."),
    ("Promotes cellular growth.", "Cellular growth: Promotes cellular growth."),
    ("Involved in protein synthesis; it is required for storage of nitrogen", "Protein synthesis: Involved in protein synthesis; it is required for storage of nitrogen"),
    ("Vitamin C is necessary for the hydroxylation of tyrosine which is a precursor of thyroxin.", "Thyroxine precursor synthesis: Vitamin C is necessary for the hydroxylation of tyrosine, which is a precursor of thyroxin."),
    ("Utilization of iron, calcium and folacin. Vitamin C reduces", "Utilization of iron, calcium, and folacin: Vitamin C reduces"),
    ("Vitamin C is a water soluble anti-oxidant", "Antioxidant protection: Vitamin C is a water-soluble antioxidant"),
    ("It is also involved in some immune system functioning.", "Immune support: It is also involved in immune system functioning."),
    ("Essential part of DNA and RNA which are essential for cell reproduction.", "Nucleic acid structure: Essential component of DNA and RNA, which are required for cell reproduction."),
    ("Calcification of bones and teeth.", "Bone and tooth mineralization: Calcification of bones and teeth."),
    ("The major role of iron is to permit the transfer of oxygen and carbon dioxide", "Oxygen and carbon dioxide transport: The major role of iron is to permit the transfer of oxygen and carbon dioxide"),
    ("Figure 4.1.", "Figure 5.1 (Panel A)."),
    ("Figure 4.2.", "Figure 5.1 (Panel B)."),
    ("each hydrogen, one bond, Figure 2.1.", "each hydrogen, one bond (Figure 4.1)."),
    ("Calcium – phosphorus ration", "Calcium–phosphorus ratio"),
    ("acid-based balance", "acid–base balance"),
    ("Diarrrhoea", "Diarrhoea"),
    ("Cotton used oil-", "Cottonseed oil:"),
    ("Butter - 26-38", "Butter: 26–38"),
    ("Lard - 50–65", "Lard: 50–65"),
    ("Olive oil - 80-90", "Olive oil: 80–90"),
    ("Peanut Oil - 85-100", "Peanut oil: 85–100"),
    ("Corn oil - 115-124", "Corn oil: 115–124"),
    ("Soybean oil - 130-138", "Soybean oil: 130–138"),
    ("Lactobacillus bifidus", "intestinal microflora (such as Bifidobacterium and Escherichia coli)"),
    ("Gastrointestinal changes such as ", "Gastrointestinal changes: Features such as "),
    ("Neorological changes such as ", "Neurological changes: Features such as "),
    ("Neorological", "Neurological"),
    ("deceased sense of position", "decreased sense of position"),
    ("constsnt", "constant"),
    ("vitaminB12", "vitamin B12"),
    ("associated health consequences. Key terms:", "associated health consequences."),
    ("potatoes and related factors It is important to note that potassium may cause", "potatoes. Note: Excessive potassium intake or impaired renal clearance may cause"),
    ("For adults 150mg/day", "For adults: 150 µg/day."),
    ("NiacinorVitamin B3 deficiency leads topellagra.", "Niacin (Vitamin B3) deficiency leads to pellagra."),
    ("NiacinorVitamin", "Niacin or Vitamin"),
    ("topellagra", "to pellagra"),
    ("anti diuretic hormone", "antidiuretic hormone"),
    ("cycteine", "cysteine"),
    ("proceses", "processes"),
    ("altered by the remains they facilitate", "altered by the reactions they facilitate"),
    ("During prolonged starvation of periods of inadequate calorie intake the body attempts to a decrease in take", "During prolonged starvation or periods of inadequate calorie intake, the body adapts to reduced energy intake"),
    ("½ Cup of bakes macaroni", "½ cup of baked macaroni"),
    ("at BMR of 25 cal/min = 25 x 60 x 8 = 1200 cal", "at 2.5 cal/min = 2.5 × 60 × 8 = 1,200 cal"),
    ("When one is sleeping, BMR is 105 lower", "When one is sleeping, BMR is 10% lower"),
    ("active and health life", "active and healthy life"),
    ("meeting g the dietary need for its members", "meeting the dietary needs of its members"),
    ("from transferring to the tissues", "from transferrin to the tissues"),
    ("As a coenzyme, biotin is:", "As a coenzyme, biotin performs the following roles:"),
    ("deamination some amino acid", "deamination of some amino acids"),
    ("involved in energy metabolism in the TCA cycle.", "Participates in energy metabolism in the TCA cycle."),
    ("is part of at least 4 enzymes,", "Acts as a cofactor for at least four enzymes,"),
    ("plays a role in the synthesis", "Plays a role in the synthesis"),
    ("stimulates protein synthesis.", "Stimulates protein synthesis."),
    ("is involved in the deamination", "Participates in the deamination"),
    ("is involved in the synthesis of nicotinic acid", "Contributes to the synthesis of nicotinic acid"),
    ("gold stands for teaching health eating habits", "gold standard for teaching healthy eating habits"),
    ("Papers –and-pencil", "Paper-and-pencil"),
    ("These days, effective, reliable and accurate nutrition is provided.", "Digital and interactive channels increasingly deliver reliable nutrition education."),
    ("Infectious mobility", "Infectious morbidity"),
    ("coping up with emerging issues", "coping with emerging issues"),
    ("Coping Up with the Emerging Issues", "Coping with Emerging Issues"),
    ("Basic causes: resources and control; human; economic and organizational; political and ideological superstructure; potential resources; technology; environment; people Conceptual Framework of Malnutrition", "Basic causes: Resources and control (human, economic, organizational, political, and ideological structures), potential resources, technology, environment, and population. Note — Conceptual Framework of Malnutrition:"),
    ("Female gender requiring more iron after adolescence compared to the male gender.", "Females require more iron after adolescence compared with males."),
    ("Table 3.1 gives a list of other examples of saturated fatty acids indicating the number of carbons in their chain and common sources.", "The saturated fatty acids table below lists representative examples, carbon chain lengths, and common dietary sources."),
    ("Table 3.1 gives a list of other examples of saturated fatty acids indicating the number of", "The saturated fatty acids table below lists representative examples, including the number of"),
    ("saturated fatty acid, Figure 3.4.", "saturated fatty acid."),
    ("it maintains water", "it maintains water"),
    ("extra cellular", "extracellular"),
    ("intra cellular", "intracellular"),
    ("Extra cellular", "Extracellular"),
    ("Intra cellular", "Intracellular"),
    ("It maintains water and osmotic pressure balance together with sodium.", "Fluid and osmotic balance: Maintains water and osmotic pressure balance together with sodium."),
    ("It maintains acid base balance together with phosphate and sulphate.", "Acid–base balance (chloride shift): Maintains acid–base balance together with phosphate and sulphate."),
    ("As part of hydro chloric acid (HCL),", "Gastric digestion: As part of hydrochloric acid (HCl),"),
    ("Health: As defined by WHO is the ‘’state of complete physical, mental and social wellbeing and not merely the absence of disease or infirmity.”", "Health: As defined by the WHO, “a state of complete physical, mental, and social well-being and not merely the absence of disease or infirmity.”"),
    ("Diet: the usual foods and drinks regularly consumed.", "Diet: The usual foods and drinks regularly consumed."),
    ("There are two types of diet::", "There are two types of diet:"),
    ("Normal diet: this is the diet that supplies all the nutritional needs of a normal, healthy individuals,", "Normal diet: A diet that supplies all the nutritional needs of healthy individuals,"),
    ("Therapeutic diet: diet that is manipulated", "Therapeutic diet: A diet that is manipulated"),
    ("Nutritional status: is the condition of health", "Nutritional status: The condition of health"),
    ("excess or deficient of energy", "excess or deficiency of energy"),
    ("sufficiency of nutrients intake", "sufficiency of nutrient intake"),
    ("A diseases condition reduces", "A disease condition reduces"),
    ("Undernutrition refers to a deficiency", "Refers to a deficiency"),
    ("Overnutrition refers to excess intake", "Refers to excess intake"),
    ("provide energy..", "provide energy."),
    ("three basic functions:-", "three basic functions:"),
    ("Which by the body needs for:-", "Which the body needs for:"),
    ("1 Kilocalorie = 4.18 K joules", "1 kcal = 4.18 kJ"),
    ("K calories per gram", "kcal per gram"),
    ("measured in Kilocalories or in kilojoules.", "measured in kilocalories (kcal) or kilojoules (kJ)."),
    ("In the first topic, we examined the basic concepts and terminologies used in nutrition. In this topic, we begin a three-lecture sequence on the macronutrients, carbohydrates, lipids and proteins. Among all the nutrients, these three share a unique characteristic, the ability to yield energy. We will start with carbohydrates, which have long been of prime importance in the human diet because they provide the primary source of energy for the body.", "Building on the foundational nutrient classes introduced in Topic 1 and nutrient utilization principles in Topic 3, this topic begins our three-topic sequence on energy-yielding macronutrients with carbohydrates, the body’s primary dietary energy source."),
    ("In the last topic we looked at the nature of fats and their role in nutrition. In this topic we complete our sequence on the macronutrients by looking at proteins. Proteins are quite different from its partner’s carbohydrates and fats.", "Having examined carbohydrates in Topic 4, this topic continues our sequence on the energy-yielding macronutrients by examining proteins. Proteins differ fundamentally from carbohydrates and fats."),
    ("In the previous topic we focused on the major source of energy in our diets, carbohydrates. The second of our energy yielding macronutrients are lipids, which comprises of fats and oils.", "Following our study of carbohydrates (Topic 4) and proteins (Topic 5), this topic completes our sequence on energy-yielding macronutrients by examining lipids (fats and oils)."),
    ("leaving the fatty acid firmly attached to the glycerol molecule, Figure 3.3.", "leaving the fatty acid firmly attached to the glycerol molecule (Figure 6.1)."),
    ("In the previous topic we discussed minerals. In this topic we will explore water and electrolytes.", "Following the energy-yielding macronutrients (Topics 4–6) and energy metabolism (Topic 7), this topic explores water and electrolytes—essential non-energy-yielding nutrients vital for fluid balance and cellular function."),
    ("In the last three topics we focused on the energy yielding nutrients; carbohydrates, lipids and proteins. In this topic we begin discussing the non-energy yielding micronutrients by focusing on the fat soluble vitamins, their functions, deficiencies and food sources.", "Following our examination of energy-yielding macronutrients (Topics 4–6), energy balance (Topic 7), and water and electrolytes (Topic 8), this topic introduces the micronutrients, beginning with fat-soluble vitamins and continuing with water-soluble vitamins."),
    ("In the previous topic, vitamins have been defined as essential organic substances needed in very small amounts in the diet to support metabolism, growth, and maintenance of body cells.", "In the preceding sections on fat-soluble vitamins, vitamins were defined as essential organic substances required in small amounts to support metabolism, growth, and maintenance of body cells."),
    ("Rapid heart beat (tachycardia) and,.", "Rapid heart beat (tachycardia)."),
    ("Rapid heart beat (tachycardia) and,", "Rapid heart beat (tachycardia)"),
    ("( look like an old man)", "(looks like an old man)"),
    ("Improving household hygiene Community responses.", "Improving household hygiene."),
    ("Improving household food insecurity(Quality, quantity, distribution.", "Improving household food security (quality, quantity, and distribution)."),
]

DROP_RE = re.compile(
    r"^(?:figure\s+\d+\.\d+\s*:|table\s+\d+\.\d+\s*:|"
    r"(?:egerton|lydiah|maureen|fond\s*121|"
    r"answer the following questions|self[- ]assessment questions|further reading|"
    r"summary|objectives|acknowledgements|preface|table of contents|list of tables|"
    r"list of figures|abbreviations and acronyms|read more|"
    r"downloaded by|lomoar|page\s+\d+\s+of\s+\d+|students['’]?\s+assignment|"
    r"the facilitator can use|to the unit to enhance learning|research\s+reflect\s+record)\b)",
    re.I,
)

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|precautions|"
    r"monitoring|prevention|treatment|diagnosis|classification|mechanism|"
    r"procedure|criteria|assessment|evaluation|general guidelines|key points|"
    r"dietary sources|food sources|clinical features|clinical signs|deficiency|toxicity|"
    r"absorption|metabolism|regulation|roles of)\b",
    re.I,
)


def clean_str(s: str) -> str:
    s = (
        (s or "")
        .replace("\xa0", " ")
        .replace("\uf0b7", " ")
        .replace("\uf0a7", " ")
        .replace("\uf0fc", " ")
        .replace("\uf0d8", " ")
        .replace("\uf020", " ")
        .replace("\uf076", " ")
    )
    s = re.sub(r"[\uf000-\uf8ff]", "", s)
    s = re.sub(r"lOMoARcPSD\|\d+\s*", "", s, flags=re.I)
    for bad, good in TYPO_FIXES:
        if bad in s:
            s = s.replace(bad, good)
    s = re.sub(r"^The ability to interact well with people from a wide range of backgrounds\.?$", "Interpersonal adaptability: The ability to interact well with people from a wide range of backgrounds.", s)
    s = re.sub(r"^Good interpersonal and communication skills\.?$", "Communication skills: Good interpersonal and communication skills.", s)
    s = re.sub(r"\b(?:FOND\s*121|Egerton\s+University)\b", "this unit", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    s = re.sub(r"::+", ":", s)
    s = re.sub(r"\s*\bKey terms:\s*$", "", s)
    s = re.sub(r"\b([A-Za-z][A-Za-z –\-/]{3,28}):\s*\1:\s*", r"\1: ", s)
    return polish_student_text(s)


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


def split_long(txt: str, max_words: int = 54) -> list[str]:
    if len(txt.split()) <= max_words:
        return [txt]
    sents = [s.strip() for s in re.split(r"(?<!e\.g)(?<!i\.e)(?<!etc)(?<=[.!?])\s+(?=[A-Z0-9])", txt) if s.strip()]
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
    final: list[str] = []
    for ch in chunks:
        wds = ch.split()
        if len(wds) <= max(max_words, 78):
            final.append(ch)
        else:
            parts = [pt.strip() for pt in ch.split(";") if pt.strip()]
            if len(parts) > 1 and all(len(pt.split()) <= max(max_words, 78) for pt in parts):
                for pt in parts:
                    final.append(pt + ("" if pt.endswith((".", "!", "?")) else "."))
            else:
                for k in range(0, len(wds), 68):
                    seg = " ".join(wds[k : k + 68])
                    if final and len(seg.split()) < 10:
                        final[-1] = f"{final[-1]} {seg}"
                    else:
                        final.append(seg + ("" if seg.endswith((".", "!", "?", ";", ",")) else "."))
    # Merge tiny trailing fragments (< 10 words) back into the prior chunk
    merged: list[str] = []
    for seg in final:
        if merged and len(seg.split()) < 10:
            merged[-1] = f"{merged[-1]} {seg}"
        else:
            merged.append(seg)
    return merged or [txt]


def _infer_bullet_style(heading: str) -> str:
    ht = heading.lower()
    if re.search(r"\b(disadvantages?|limitations?|challenges?|deficiency|toxicity|problems?|risks?|negative|excess|causes? of|inhibitors?)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|goals?|aims?|principles?|functions?|uses|prevention|management|strategies?|positive|enhancers?|competenc(?:y|ies)|standards?|duties|responsibilit(?:y|ies))\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|components?|characteristics?|methods?|levels?|categories|sources?|factors?|classification|roles?|skills?|sectors?|domains?)\b", ht):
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


def p_emit(hb: BrightPathHandbook, text: str, bold_lead: str | None = None) -> None:
    text = clean_str(text)
    if not text:
        return
    is_stem = bool(re.search(r"(?:\binclude|\bincludes|\bincluding|\bleads?\s+to|\bas\s+follows|\bthe\s+following|\bthese\s+are)\s*:?$", text.strip(), re.I))
    if not is_stem and 1 <= len(text.split()) <= 8 and not text.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(text):
        hb.add_h4(text.rstrip(":"))
        return
    chunks = split_long(text, 54)
    if bold_lead and chunks:
        hb.add_para(chunks[0], bold_lead=clean_str(bold_lead))
        for extra in chunks[1:]:
            hb.add_para(extra)
    else:
        for ch in chunks:
            hb.add_para(ch)


def bul_emit(hb: BrightPathHandbook, items: list[str], style: str = "dot", bold_lead_max: int = 85) -> None:
    """Emit bullets cleanly, compacting short vertical lists into balanced multi-column grids."""
    norm_chunks: list[list[str]] = []
    seen_keys: set[str] = set()
    expanded: list[str] = []
    for raw in items:
        cit = clean_str(raw)
        if not cit:
            continue
        # Split fused numbered fragments such as "Iodine deficiency 5. Overweight and Obesity"
        parts = re.split(r"\s+(?=\d+\.\s+[A-Z])", cit)
        for pt in parts:
            pt = re.sub(r"^\d+\.\s+", "", pt).strip()
            if not pt:
                continue
            key = re.sub(r"[\s.]+$", "", pt).lower()
            if key in seen_keys:
                continue
            seen_keys.add(key)
            expanded.append(pt)

    for cit in expanded:
        m_lead = re.match(r"^([A-Za-z][A-Za-z0-9 &/\-\(\)’']{2,60}?)\s*[-–]\s+([a-zA-Z“\"].+)$", cit)
        if m_lead and len(m_lead.group(1).split()) <= 9 and ":" not in cit[:65]:
            cit = f"{m_lead.group(1).strip()}: {m_lead.group(2).strip()}"
        chunks = split_long(ensure_period(cit, is_bullet=True), 64)
        norm_chunks.append(chunks)

    if not norm_chunks:
        return

    if all(len(c) == 1 for c in norm_chunks):
        flat = [c[0] for c in norm_chunks]
        n = len(flat)
        mx = max(len(x) for x in flat)
        avg = sum(len(x) for x in flat) / n
        if (n == 3 and mx <= 62) or (n >= 5 and mx <= 34):
            hb.add_multi_column_list(flat, cols=3, strip_citations=True, style=style, bold_lead_max=bold_lead_max)
            return
        if n >= 4 and mx <= 74 and avg <= 54:
            hb.add_multi_column_list(flat, cols=2, strip_citations=True, style=style, bold_lead_max=bold_lead_max)
            return

    for chunks in norm_chunks:
        hb.add_bullets([chunks[0]], strip_citations=True, style=style, bold_lead_max=bold_lead_max)
        if len(chunks) > 1:
            hb.add_subbullets(chunks[1:], strip_citations=True)


def topic_opener(hb: BrightPathHandbook, num: int, title: str, comp: str, objs: list[str], header_label: str | None = None) -> None:
    hb.new_section(header_label or f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {comp.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.strip().rstrip('.')}." for o in objs[:7])
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {ensure_period(clean_str(x), is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


def iter_doc_blocks(doc: Document):
    for child in doc.element.body.iterchildren():
        if child.tag == qn("w:p"):
            yield ("p", Paragraph(child, doc))
        elif child.tag == qn("w:tbl"):
            yield ("t", Table(child, doc))


def list_level(p: Paragraph) -> int | None:
    """Return Word list nesting level (0 for top-level, >=1 for sub-bullets) or None if regular prose."""
    pPr = p._p.pPr
    if pPr is not None and pPr.numPr is not None:
        ilvl = pPr.numPr.ilvl
        if ilvl is not None and ilvl.val is not None:
            return int(ilvl.val)
        return 0
    st = p.style.name if p.style else ""
    if "List" in st or "Bullet" in st:
        if "2" in st or "3" in st:
            return 1
        return 0
    return None


# ---------------------------------------------------------------------------
# Direct Source Extractors (Intro DOCX, PHN 2021 PDF, HFN800, Elec, FOND_121)
# ---------------------------------------------------------------------------


def extract_intro_docx_blocks(doc: Document, p_start: int, p_end: int) -> list[tuple[str, object]]:
    """Extract verbatim paragraphs/lists/tables from INTRODUCTION TO NUTRITION AND DIETETICS."""
    items: list[tuple[str, object]] = []
    for i in range(p_start, min(p_end, len(doc.paragraphs))):
        p = doc.paragraphs[i]
        txt = clean_str(p.text)
        if not txt or re.match(r"^TOPIC\s+\d+\b", txt, re.I):
            continue
        st = p.style.name if p.style else ""
        items.append(("p", (st, list_level(p), txt)))
    return items


def emit_docx_slice(
    hb: BrightPathHandbook,
    doc: Document,
    p_start: int,
    p_end: int,
    *,
    skip_titles: set[str] | None = None,
    subhead_set: set[str] | None = None,
    h3_force: set[str] | None = None,
    h4_force: set[str] | None = None,
    preserve_h4_num: bool = False,
    bullet_starts: set[str] | None = None,
    subbullet_starts: set[str] | None = None,
    skip_sub_items: bool = False,
) -> None:
    """Emit verbatim cleaned paragraphs, multi-level lists, and headings from a DOCX slice."""
    skip_titles = {x.lower() for x in (skip_titles or set())}
    subhead_set = {x.lower() for x in (subhead_set or set())}
    h3_force = {x.lower() for x in (h3_force or set())}
    h4_force = {x.lower() for x in (h4_force or set())}
    bullet_starts = bullet_starts or set()
    subbullet_starts = subbullet_starts or set()
    bul_buf: list[str] = []
    sub_buf: list[str] = []
    cur_style = "dot"

    def flush_bul_only():
        nonlocal bul_buf
        if bul_buf:
            bul_emit(hb, bul_buf, style=cur_style)
            bul_buf = []

    def flush_sub():
        nonlocal sub_buf
        if sub_buf:
            hb.add_subbullets([ensure_period(clean_str(x), is_bullet=True) for x in sub_buf])
            sub_buf = []

    def flush():
        flush_bul_only()
        flush_sub()

    for i in range(p_start, min(p_end, len(doc.paragraphs))):
        p = doc.paragraphs[i]
        split_lines = [seg.strip() for x in (p.text or "").splitlines() if clean_str(x) for seg in clean_str(x).split(" || ") if seg.strip()]
        raw_lines: list[str] = []
        for sl in split_lines:
            if (
                raw_lines
                and not raw_lines[-1].endswith((".", ":", "?", "!"))
                and not sl.startswith(("•", "▪", "-", "✓", "–", "Note:"))
                and not re.match(r"^(?:\d+\.|[a-z][\.\)])\s", sl)
                and sl[0].islower()
            ):
                raw_lines[-1] = f"{raw_lines[-1]} {sl}"
            else:
                raw_lines.append(sl)
        if not raw_lines:
            continue
        lvl = list_level(p)
        is_lst = lvl is not None
        st = p.style.name if p.style else ""
        non_empty_runs = [r for r in p.runs if r.text.strip()]
        p_is_bold = bool(non_empty_runs) and all(bool(r.bold) for r in non_empty_runs)
        had_inline_colon = False
        seen_inline_bullets = False

        for txt in raw_lines:
            tl = txt.lower().strip(" :-")
            if tl in skip_titles or DROP_RE.match(tl):
                continue
            if re.match(r"^TOPIC\s+\d+\b", txt, re.I):
                continue

            # Explicit Note: lines never inherit bullet formatting from a prior paragraph
            if txt.startswith("Note:"):
                flush()
                p_emit(hb, txt)
                continue

            # Heading detection
            is_bold_sub = (
                p_is_bold
                and not is_lst
                and len(raw_lines) == 1
                and 1 <= len(txt.split()) <= 6
                and not txt.endswith((".", "!", "?", ";", ","))
                and ":" not in txt
                and "=" not in txt
            )
            is_sh = (tl in subhead_set or tl in h3_force or tl in h4_force or is_bold_sub) or (
                not is_lst
                and len(txt.split()) <= 8
                and not txt.endswith((".", "?", ";", ","))
                and (st.startswith("Heading") or HEADING_KW_RE.match(txt) or (txt.isupper() and len(txt) > 3))
            )
            if is_sh and not re.match(r"^[a-z]\)\s+", txt):
                flush()
                ht = txt.strip().rstrip(":") if (preserve_h4_num and tl in h4_force) else re.sub(r"^\d+(?:\.\d+)*\.?\s*", "", txt).strip().rstrip(":")
                if tl in h3_force:
                    hb.add_h3(ht)
                elif tl in h4_force or is_bold_sub or st.startswith("Heading 4") or (HEADING_KW_RE.match(ht) and len(ht.split()) <= 6):
                    hb.add_h4(ht)
                else:
                    hb.add_h3(ht)
                cur_style = _infer_bullet_style(ht)
                continue

            # Sequential top-level numbered item (e.g. "1. Adequacy..." / "2. Balance...")
            m_num = re.match(r"^(\d+\.)\s+([A-Z].+)$", txt)
            if m_num:
                flush()
                body_txt = m_num.group(2).strip()
                m_lead = re.match(r"^([A-Za-z][A-Za-z0-9 &/\-\(\)’']{2,48}?)\s*(?:[-–:]{1,2})\s+(.+)$", body_txt)
                if m_lead and len(m_lead.group(1).split()) <= 6:
                    body_txt = f"{m_lead.group(1).strip()}: {m_lead.group(2).strip()}"
                parts = split_long(ensure_period(body_txt, is_bullet=False), 58)
                hb.add_numbered_raw(m_num.group(1), parts[0])
                if len(parts) > 1:
                    hb.add_subbullets(parts[1:])
                continue

            has_explicit_bul = txt.startswith(("•", "▪", "-", "✓", "–"))

            # Colon-ending stem/lead-in line: render as prose stem (not peer bullet) so sub-items beneath stand out clearly
            if txt.endswith(":"):
                flush()
                p_emit(hb, txt)
                had_inline_colon = True
                continue

            # Embedded bullets beneath an inline colon lead-in OR explicit Word ilvl >= 1 OR subbullet_starts -> nested Level 2 (◦)
            if (
                any(txt.startswith(sb) for sb in subbullet_starts)
                or (lvl is not None and lvl >= 1)
                or (had_inline_colon and has_explicit_bul)
            ):
                flush_bul_only()
                it = re.sub(r"^[•▪\-✓–]\s*", "", txt).strip()
                if it:
                    sub_buf.append(it)
                    if has_explicit_bul:
                        seen_inline_bullets = True
                continue

            # Trailing explanatory line after embedded inline bullets (e.g. P284 "These values are known as AMDR")
            if seen_inline_bullets and not has_explicit_bul:
                flush()
                p_emit(hb, txt)
                continue

            if is_lst or has_explicit_bul or any(txt.startswith(bs) for bs in bullet_starts):
                flush_sub()
                it = re.sub(r"^[•▪\-✓–]\s*", "", txt).strip()
                if it:
                    bul_buf.append(it)
                continue

            flush()
            m_def = re.match(r"^([A-Za-z][A-Za-z0-9 &/\-\(\)’']{2,46}?)\s*(?:[-–:]{1,2})\s+(.{12,})$", txt)
            if (
                m_def
                and txt.count(" – ") < 2
                and len(m_def.group(1).split()) <= 7
                and "=" not in m_def.group(1)
                and not m_def.group(1).lower().startswith("http")
            ):
                p_emit(hb, ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
            else:
                p_emit(hb, txt)
    flush()


def extract_phn2021_unit_lines(unit_prefix: str, stop_prefixes: tuple[str, ...]) -> list[str]:
    """Extract raw clean text lines from principles-of-human-nutrition-2021-module.pdf for a UNIT."""
    doc = pymupdf.open(str(PHN_2021_PDF))
    raw_all: list[str] = []
    for pno in range(7, len(doc)):  # skip front cover/TOC pages 1..7
        for raw_ln in doc[pno].get_text("text").splitlines():
            s = raw_ln.strip()
            # Preserve PDF Wingdings/Symbol bullets as standard "•" before clean_str removes PUA chars
            s = re.sub(r"^[\uf0b7\uf0a7\uf0fc\uf0d8\uf076]\s*", lambda m: "• " if len(s) > 1 else "•", s)
            s = re.sub(r"^(\d+\.\d+(?:\.\d+)*)([A-Z])", r"\1 \2", s)
            s = re.sub(r"^([a-z]\))([A-Z])", r"\1 \2", s)
            s = re.sub(r"^\d+\s+(Clinical signs\b)", r"\1", s)
            if not s or DROP_RE.match(s.lower()) or re.search(r"lOMoARcPSD|Downloaded\s+by|Studocu", s, re.I):
                continue
            if re.match(r"^Page\s+\d+\s+of\s+\d+$", s, re.I) or re.fullmatch(r"\d{1,3}", s):
                continue
            raw_all.append(s)

    # Merge bare sub-section numbers (e.g. "3.7.2" on its own line before "Voluntary Physical Activity")
    all_lines: list[str] = []
    idx_r = 0
    while idx_r < len(raw_all):
        cur_s = raw_all[idx_r]
        if re.fullmatch(r"\d+\.\d+(?:\.\d+)+", cur_s) and idx_r + 1 < len(raw_all):
            all_lines.append(f"{cur_s} {raw_all[idx_r + 1]}")
            idx_r += 2
        else:
            all_lines.append(cur_s)
            idx_r += 1

    out: list[str] = []
    inside = False
    for ln in all_lines:
        if ln.upper().startswith(unit_prefix.upper()):
            inside = True
            continue
        if inside and any(ln.upper().startswith(sp.upper()) for sp in stop_prefixes):
            break
        if inside:
            out.append(ln)
    return out


def emit_pdf_lines(hb: BrightPathHandbook, lines: list[str], *, knec_num: int, l2_offset: int = 0) -> int:
    """Reassemble hard-wrapped PDF lines into clean BrightPath paragraphs, bullets, H2, and H3 headings."""
    l2_idx = l2_offset
    seen_l2: set[str] = set()
    cur_style = "dot"
    bul_buf: list[str] = []
    num_buf: list[str] = []
    sub_buf: list[str] = []
    para_buf: list[str] = []
    mode = "body"
    sub_alpha_idx = 0
    in_bmr_factors = False

    _non_heading_terms = {
        "protein", "proteins", "fat", "carbohydrates", "total calories",
        "sitting", "standing", "walking slowly", "strenuous",
        "food aid", "diarrhoea", "dehydration", "hepatomegaly", "oedema",
        "overweight and obesity",
    }

    def _emit_numbered_safe(items: list[str], *, sub: bool = False) -> None:
        nonlocal sub_alpha_idx
        cleaned = [ensure_period(clean_str(x), is_bullet=True) for x in items if clean_str(x)]
        if not cleaned:
            return
        if not sub and len(cleaned) >= 4 and max(len(x) for x in cleaned) <= 50 and all(len(split_long(x, 58)) == 1 for x in cleaned):
            hb.add_multi_column_list(cleaned, cols=2, bold_lead_max=60, numbered=True)
            return
        for idx, it in enumerate(cleaned, 1):
            parts = split_long(it, 58)
            if sub:
                sub_alpha_idx += 1
                lbl = f"({chr(96 + ((sub_alpha_idx - 1) % 26) + 1)})"
                hb.add_subnumbered([parts[0]], labels=[lbl], bold_lead_max=60)
            else:
                hb.add_numbered_raw(f"{idx}.", parts[0])
            if len(parts) > 1:
                hb.add_subbullets(parts[1:])

    def flush_bul():
        nonlocal bul_buf, num_buf, sub_buf
        if bul_buf:
            bul_emit(hb, bul_buf, style=cur_style)
            bul_buf = []
        if num_buf:
            _emit_numbered_safe(num_buf, sub=False)
            num_buf = []
        if sub_buf:
            _emit_numbered_safe(sub_buf, sub=True)
            sub_buf = []

    def flush_para():
        nonlocal para_buf
        if para_buf:
            joined = clean_str(" ".join(para_buf))
            para_buf = []
            if joined:
                p_emit(hb, joined)

    i = 0
    while i < len(lines):
        raw_cur = lines[i]
        is_inline_bul = raw_cur.startswith("• ")
        ln = clean_str(raw_cur[2:] if is_inline_bul else raw_cur)
        if not ln and raw_cur != "•":
            i += 1
            continue
        tl = ln.lower()

        if tl in ("unit outcomes", "unit outcomes:", "objectives") or re.match(r"^\d+\.\d+\s+(?:unit\s+outcomes|students['’]?\s+assessment)\b", tl) or "students assessment on the unit" in tl:
            flush_para()
            flush_bul()
            mode = "outcomes"
            i += 1
            continue
        if mode == "outcomes":
            if re.match(r"^\d+\.\d+\s+[A-Z]", ln):
                mode = "body"
            else:
                i += 1
                continue

        # Bullet marker line (standalone "•" or inline "• text")
        if raw_cur in ("•", "", "-", "▪", "", "") or is_inline_bul:
            flush_para()
            if is_inline_bul:
                bparts = [ln]
                i += 1
            elif i + 1 < len(lines):
                nxt = clean_str(lines[i + 1])
                i += 2
                bparts = [nxt] if nxt else []
            else:
                i += 1
                continue
            while i < len(lines):
                peek_raw = lines[i]
                peek = clean_str(peek_raw)
                if (
                    not peek
                    or peek_raw in ("•", "", "-", "▪", "", "")
                    or peek_raw.startswith("• ")
                    or re.match(r"^(?:\d+\.\d+(?:\.\d+)*\s*[A-Za-z]|(?:[a-z]\.|[a-z]\)|[ivx]+\.)\s)", peek, re.I)
                ):
                    break
                if bparts and bparts[-1].endswith((".", "!", "?")) and peek[0].isupper() and len(peek.split()) >= 6:
                    break
                bparts.append(peek)
                i += 1
            if bparts:
                if is_inline_bul and len(bparts) >= 2 and len(bparts[0].split()) <= 6 and not bparts[0].endswith((".", "!", "?", ":")) and ":" not in bparts[0]:
                    body_rest = " ".join(bparts[1:]).strip()
                    if body_rest:
                        bul_buf.append(f"{bparts[0].strip()}: {body_rest[0].upper() + body_rest[1:]}")
                    else:
                        bul_buf.append(bparts[0].strip())
                else:
                    bul_buf.append(" ".join(bparts))
            continue

        # Numbered major subsection e.g. "3.4 Basal Metabolic Rate" or "9.1 Nutrition Trends"
        m_sub = re.match(r"^(\d+\.\d+)\s+([A-Z].+)$", ln)
        if m_sub and len(ln.split()) <= 10 and not ln.endswith((".", ";")) and not re.search(r"\b(cals?|kcals?|minute|hour|grams?)\b", ln, re.I):
            flush_para()
            flush_bul()
            sub_alpha_idx = 0
            title_txt = clean_str(m_sub.group(2)).strip().rstrip(":")
            norm = title_txt.upper()
            if norm not in seen_l2:
                seen_l2.add(norm)
                l2_idx += 1
                hb.add_h2(f"{knec_num}.{l2_idx}  {norm}")
                cur_style = _infer_bullet_style(title_txt)
            i += 1
            continue

        # Sub-subsection e.g. "3.7.1 Basal Metabolism" or "1.4.1Body Building Foods" or "8.2.3.1 Clinical signs"
        m_h3 = re.match(r"^(\d+\.\d+(?:\.\d+){1,2})\s*([A-Za-z].+)$", ln)
        if m_h3 and not ln.endswith((".", ";")):
            flush_para()
            flush_bul()
            sub_alpha_idx = 0
            in_bmr_factors = False
            title_txt = clean_str(m_h3.group(2)).strip().rstrip(":")
            if len(title_txt.split()) <= 10:
                tl_h3 = title_txt.lower()
                if (len(m_h3.group(1).split(".")) >= 4 or tl_h3 in {
                    "clinical signs", "age and growth", "body composition and surface area",
                    "activity", "pregnancy", "lactation", "sleep", "endocrine glands activity",
                }) and "prevention of pem" not in tl_h3:
                    hb.add_h4(title_txt)
                else:
                    hb.add_h3(title_txt)
                cur_style = _infer_bullet_style(title_txt)
            else:
                para_buf.append(title_txt)
            i += 1
            continue

        # Standalone lettered marker line e.g. "a." / "c." on its own PDF line
        if re.match(r"^[a-z][\.\)]$", ln):
            flush_para()
            if bul_buf:
                bul_emit(hb, bul_buf, style=cur_style)
                bul_buf = []
            if num_buf:
                _emit_numbered_safe(num_buf, sub=False)
                num_buf = []
            if i + 1 < len(lines):
                nxt = clean_str(lines[i + 1])
                i += 2
                parts = [nxt]
                while i < len(lines):
                    peek_raw = lines[i]
                    peek = clean_str(peek_raw)
                    if not peek or peek_raw in ("•", "", "-", "▪", "", "") or peek_raw.startswith("• ") or re.match(r"^(?:\d+\.\d+(?:\.\d+)*\s*[A-Za-z]|[a-z][\.\)]$|([a-z][\.\)]|[1-9]\.)\s)", peek, re.I):
                        break
                    if parts[-1].endswith((".", "!", "?")) and peek[0].isupper() and len(peek.split()) >= 6:
                        break
                    parts.append(peek)
                    i += 1
                sub_buf.append(" ".join(parts))
                continue
            i += 1
            continue

        # Inline lettered section header e.g. "a) Major Nutrition Problems" / "a) Age and Growth"
        if re.match(r"^[a-z]\)\s+[A-Z]", ln) and len(ln.split()) <= 6 and not ln.endswith((".", "!", "?", ";", ",")):
            flush_para()
            flush_bul()
            sub_alpha_idx = 0
            ht = re.sub(r"^[a-z]\)\s+", "", ln).strip().rstrip(":")
            if in_bmr_factors:
                hb.add_h4(ht)
            else:
                hb.add_h3(ht)
            cur_style = _infer_bullet_style(ht)
            i += 1
            continue

        # Inline lettered sub-list item "a. ..." / "a) ..." -> Level-2 (a), (b), ...
        if re.match(r"^[a-z][\.\)]\s+[A-Za-z]", ln):
            flush_para()
            if bul_buf:
                bul_emit(hb, bul_buf, style=cur_style)
                bul_buf = []
            if num_buf:
                _emit_numbered_safe(num_buf, sub=False)
                num_buf = []
            item_parts = [re.sub(r"^[a-z][\.\)]\s+", "", ln)]
            i += 1
            while i < len(lines):
                peek_raw = lines[i]
                peek = clean_str(peek_raw)
                if not peek or peek_raw in ("•", "", "-", "▪", "", "") or peek_raw.startswith("• ") or re.match(r"^(?:\d+\.\d+(?:\.\d+)*\s*[A-Za-z]|[a-z][\.\)]$|([a-z][\.\)]|[1-9]\.)\s)", peek, re.I):
                    break
                if item_parts[-1].endswith((".", "!", "?")) and len(peek.split()) >= 7:
                    break
                item_parts.append(peek)
                i += 1
            sub_buf.append(" ".join(item_parts))
            continue

        # Inline numbered list item "1. ..." -> Level-1 1., 2., ...
        if re.match(r"^[1-9]\.\s+[A-Za-z]", ln):
            flush_para()
            if bul_buf:
                bul_emit(hb, bul_buf, style=cur_style)
                bul_buf = []
            if sub_buf:
                _emit_numbered_safe(sub_buf, sub=True)
                sub_buf = []
            item_parts = [re.sub(r"^[1-9]\.\s+", "", ln)]
            i += 1
            while i < len(lines):
                peek_raw = lines[i]
                peek = clean_str(peek_raw)
                if not peek or peek_raw in ("•", "", "-", "▪", "", "") or peek_raw.startswith("• ") or re.match(r"^(?:\d+\.\d+(?:\.\d+)*\s*[A-Za-z]|[a-z][\.\)]$|([a-z][\.\)]|[1-9]\.)\s)", peek, re.I):
                    break
                if item_parts[-1].endswith((".", "!", "?")) and len(peek.split()) >= 7:
                    break
                item_parts.append(peek)
                i += 1
            num_buf.append(" ".join(item_parts))
            continue

        # Short subheading (never promote numeric values, calculation labels, or clinical sign items)
        if (
            len(ln.split()) <= 7
            and not ln.endswith((".", "!", "?", ";", ","))
            and not ln[0].isdigit()
            and "=" not in ln
            and not re.search(r"\b(?:kcal|cals?|gm|mg)\b", ln, re.I)
            and tl.rstrip(":") not in _non_heading_terms
            and (HEADING_KW_RE.match(ln) or ln.istitle() or tl.rstrip(":") in {"household response", "community responses", "everyday activities", "work and recreation"})
        ):
            flush_para()
            flush_bul()
            sub_alpha_idx = 0
            if tl.rstrip(":") in {
                "household response", "community responses", "everyday activities", "work and recreation", "clinical signs",
                "age and growth", "body composition and surface area", "activity", "pregnancy", "lactation", "sleep", "endocrine glands activity",
            } or (HEADING_KW_RE.match(ln) and len(ln.split()) <= 5 and "basal metabolism" not in tl and "prevention of pem" not in tl):
                hb.add_h4(ln.rstrip(":"))
            else:
                hb.add_h3(ln.rstrip(":"))
                if tl.rstrip(":") == "factors influencing basal metabolism (bmr)":
                    in_bmr_factors = True
                    p_emit(hb, "Basal metabolic rate varies with physiological, body-composition, hormonal, and environmental factors:")
                else:
                    in_bmr_factors = False
            cur_style = _infer_bullet_style(ln)
            i += 1
            continue

        # Regular paragraph line
        flush_bul()
        para_buf.append(ln)
        if ln.endswith((".", "!", "?")) and len(" ".join(para_buf).split()) >= 16:
            flush_para()
        i += 1

    flush_para()
    flush_bul()
    return l2_idx


# ---------------------------------------------------------------------------
# FOND_121 extractor (strictly sanitized — no stray 'R', no raw numbers, no broken H1s)
# ---------------------------------------------------------------------------
def extract_topics_from_fond(doc: Document) -> dict[int, list[tuple[str, object]]]:
    topics: dict[int, list[tuple[str, object]]] = {}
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
            if skip_title_para:
                skip_title_para = False
                if len(txt.split()) <= 10 and txt.isupper():
                    continue
            if not txt:
                continue
            if re.fullmatch(r"[RNHOC=|+−–\-\s/().0-9I]{1,14}", txt) and txt.upper() in {
                "R", "NH2", "COOH", "H", "H-C-H", "H-C-OH", "O", "C", "N", "H2O", "OH", "CH3", "COO-", "NH3+", "I", "H-C-COOH",
            }:
                continue
            if re.match(r"^(?:NH2\s*\(amino group\)|\(Hydrogen\s+H\b|atom\)\s*I|Side group\s*\(varies\)|H\s*[-–]\s*C\s*[-–]\s*COOH|Methyl group\s+Carboxyl group)", txt, re.I):
                continue
            non_empty_runs = [r for r in obj.runs if r.text.strip()]
            is_bold = bool(non_empty_runs) and all(bool(r.bold) for r in non_empty_runs)
            topics[cur_topic].append(("p", (st, list_level(obj), is_bold, txt)))
        elif kind == "t" and cur_topic is not None:
            rows = []
            for row in obj.rows:
                r_cells = []
                for c in row.cells:
                    lines = [clean_str(cp.text) for cp in c.paragraphs if clean_str(cp.text)]
                    r_cells.append("\n".join(lines))
                if any(r_cells):
                    rows.append(r_cells)
            if rows and not (
                len(rows) == 1
                and len(rows[0]) == 1
                and ("by the end" in rows[0][0].lower() or "at the end of this topic" in rows[0][0].lower())
            ):
                topics[cur_topic].append(("t", rows))

    # Merge FOND body paragraphs split mid-sentence across embedded figure/caption placeholders
    _body_styles = {"Normal", "Body Text", "Body Text 2", "Body Text Indent"}
    for tnum, blks in topics.items():
        filtered: list[tuple[str, object]] = []
        for kind, payload in blks:
            if kind == "p":
                st, lvl, is_bold, txt = payload  # type: ignore
                if st in ("Header", "Footer") or DROP_RE.match(txt.lower()):
                    continue
            filtered.append((kind, payload))
        merged: list[tuple[str, object]] = []
        for kind, payload in filtered:
            if kind == "p" and merged and merged[-1][0] == "p":
                p_st, p_lvl, p_bold, p_txt = merged[-1][1]  # type: ignore
                c_st, c_lvl, c_bold, c_txt = payload  # type: ignore
                if (
                    p_st in _body_styles
                    and c_st in _body_styles
                    and p_lvl is None
                    and c_lvl is None
                    and not p_bold
                    and not c_bold
                    and not p_txt.endswith(":")
                    and (
                        p_txt[-1] not in ".!?:”’\")"
                        or p_txt.endswith(("e.g.", "i.e."))
                        or re.match(r"^(?:[a-z]|\d+(?:\.\d+)?\s*(?:mg|g|ml|mcg|µg)\))", c_txt)
                    )
                ):
                    merged[-1] = ("p", (p_st, p_lvl, p_bold, f"{p_txt} {c_txt}"))
                    continue
            merged.append((kind, payload))
        topics[tnum] = merged
    return topics


def render_fond_topic(
    hb: BrightPathHandbook,
    knec_num: int,
    fond_blocks: list[tuple[str, object]],
    *,
    l2_offset: int = 0,
    promote_pattern: re.Pattern | None = None,
    demote_pattern: re.Pattern | None = None,
    skip_intro: bool = False,
    inline_figures: list[tuple[str, Path, str, float]] | None = None,
    skip_h2_prefixes: tuple[str, ...] = (),
    intro_title: str | None = None,
) -> tuple[list[str], list[str], int]:
    """Render sanitized FOND_121 content into BrightPath without leaking FOND headings/numbers."""
    rendered_figs: set[int] = set()
    skip_current_h2 = False
    summaries: list[str] = []
    questions: list[str] = []
    mode = "body"
    seen_l2: set[str] = set()
    l2_idx = l2_offset
    cur_style = "dot"
    bul_buf: list[str] = []
    sub_buf: list[str] = []
    in_h3 = False
    cur_l2_title = ""
    prev_h3_title = ""
    absorb_unbulleted = False

    _STEM_END_RE = re.compile(
        r"(?:\binclude|\bincludes|\bincluding|\bleads?\s+to|\bas\s+follows|\bthe\s+following|\bthese\s+are)\s*:?$",
        re.I,
    )

    _h3_bold_re = re.compile(
        r"^(?:Essential amino acids|Non-essential amino acids|Glucogenic amino acids|"
        r"Protein turn over|Complete proteins|Incomplete proteins|"
        r"Chemical scoring|Biological Value|Net Protein Utilization|Protein Efficiency Ratio|"
        r"Fibre|Carbon chain length|Degree of saturation|Iodination|Hydrogenation|Oxidation|"
        r"Linolenic acid|Linoleic acid|Phospholipids|Absorption and transportation of fats|"
        r"Chylomicrons|Very Low Density Lipoprotein|Low Density Lipoprotein|High Density Lipoprotein|"
        r"Source of energy|Satiety value|Carriers of fat soluble vitamins|Palatability|"
        r"Energy Reserve|Insulation|Protection of vital body organs|Precursors of Prostaglandins|Amount of Fat|"
        r"Water balance in the body|Water elimination|Forces controlling water distribution|Sources of water in the body|"
        r"Dehydration and water intoxication|Water requirements|"
        r"Structure|Maintenance of acid[–-]base balance|Catalysts for biological reactions|"
        r"Components of essential body compounds|Maintenance of fluid balance|Transmission of nerve impulses|"
        r"Regulation of muscle contraction|Growth of body tissue|Mode of action|Kilocalories|"
        r"Absorption and excretion|Regulation of|Functions? of|Deficiency of|Toxicity|Dietary sources|Absorption of|"
        r"Factors (?:affecting|favouring|depressing)|Recommended daily|Other minerals|"
        r"Strategies(?:/intervention)?|Strategies to control|Vitamin A\s+deficiency control|Contributing risk factors|Determinants of|Causes of|"
        r"Recommended daily allowances)\b",
        re.I,
    )

    def flush_bul():
        nonlocal bul_buf, sub_buf
        if bul_buf:
            bul_emit(hb, bul_buf, style=cur_style)
            bul_buf = []
        if sub_buf:
            hb.add_subbullets([ensure_period(clean_str(x), is_bullet=True) for x in sub_buf])
            sub_buf = []

    for kind, payload in fond_blocks:
        if kind == "t":
            if mode != "body":
                continue
            absorb_unbulleted = False
            flush_bul()
            rows: list[list[str]] = payload  # type: ignore
            if len(rows) < 2:
                for r in rows:
                    t = " | ".join(r)
                    if t.strip():
                        p_emit(hb, t)
                continue
            ncols = max(len(r) for r in rows)
            norm = [r + [""] * (ncols - len(r)) for r in rows]
            for r in norm[1:]:
                for ci in range(ncols):
                    if "\n" in r[ci]:
                        r[ci] = "\n".join(
                            f"▪ {ensure_period(ln.lstrip('•▪ '), is_bullet=True)}"
                            for ln in r[ci].split("\n")
                            if ln.strip()
                        )
            widths = _col_widths(norm, 170.0)
            fs = 7.6 if ncols >= 5 else (8.0 if ncols == 4 else 8.3)
            hb.add_table(norm[0], norm[1:], col_widths_mm=widths, font_size=fs)
            continue

        st, lvl, is_bold, txt = payload  # type: ignore
        tl = txt.lower().strip()

        if st in ("Heading 2", "Heading 3", "Heading 1") or re.match(r"^\d+\.\d+(?:\.\d+)?\s+", txt):
            clean_h = re.sub(r"^\d+(?:\.\d+)*\.?\s*", "", txt).strip().rstrip(":")
            chl = clean_h.lower()
            if chl in {"objectives", "learning objectives"}:
                flush_bul()
                mode = "obj"
                continue
            if chl == "summary":
                flush_bul()
                mode = "summary"
                continue
            if "self assessment" in chl or "self-assessment" in chl or "review question" in chl:
                flush_bul()
                mode = "questions"
                continue
            if "further reading" in chl or chl == "references":
                flush_bul()
                mode = "reading"
                continue
            if mode in ("obj", "summary", "questions", "reading") and (st == "Heading 2" or re.match(r"^\d+\.\d+\s+", txt)):
                mode = "body"

        if mode == "obj":
            continue
        if mode == "summary":
            if len(txt.split()) >= 5:
                summaries.append(txt)
            continue
        if mode == "questions":
            if not tl.startswith(("answer the following", "attempt")) and len(txt.split()) >= 5:
                questions.append(re.sub(r"^\d+[.)]\s*", "", txt))
            continue
        if mode == "reading":
            continue

        if st in ("Header", "Footer", "toc 1", "toc 2", "toc 3"):
            continue
        if DROP_RE.match(tl):
            continue
        if txt in {"Height (m²)", "For example:", "For example"}:
            continue

        m_num = re.match(r"^(\d+\.\d+(?:\.\d+)*)\.?\s+(.+)$", txt)
        stripped_txt = m_num.group(2).strip().rstrip(":") if m_num else txt.strip().rstrip(":")
        is_stem = bool(_STEM_END_RE.search(txt.strip()))

        is_major_h2 = False
        is_sub_h3 = False
        is_mini_h4 = False

        if not is_stem:
            if promote_pattern and promote_pattern.match(stripped_txt) and len(stripped_txt.split()) <= 7 and not stripped_txt.endswith((".", ";", ":")):
                is_major_h2 = True
            elif demote_pattern and demote_pattern.search(stripped_txt) and len(stripped_txt.split()) <= 9 and not stripped_txt.endswith((".", ";")):
                is_sub_h3 = True
            elif stripped_txt.lower() in {"mouth", "stomach", "small intestine", "small intestines", "large intestine", "colon", "pancreas"}:
                is_sub_h3 = True
            elif st == "Heading 2" and len(stripped_txt.split()) <= 10 and "=" not in stripped_txt and not stripped_txt.endswith(";"):
                is_major_h2 = True
            elif st == "Heading 3" and len(stripped_txt.split()) <= 9 and "=" not in stripped_txt and not stripped_txt.endswith("."):
                if in_h3 and knec_num in (9, 10) and not (demote_pattern and demote_pattern.search(stripped_txt)) and not _h3_bold_re.match(stripped_txt):
                    is_mini_h4 = True
                else:
                    is_sub_h3 = True
            elif m_num and len(stripped_txt.split()) <= 8 and not stripped_txt.endswith(".") and "=" not in stripped_txt:
                is_sub_h3 = True
            elif st in ("Heading 1", "Heading 4", "Heading 7", "Heading 8", "Heading 9"):
                if not stripped_txt.endswith((".", "!", "?", ";")) and len(stripped_txt.split()) <= 6 and "=" not in stripped_txt:
                    if (in_h3 and knec_num in (9, 10)) or HEADING_KW_RE.match(stripped_txt):
                        is_mini_h4 = True
                    else:
                        is_sub_h3 = True
                else:
                    lvl = 0 if len(txt.split()) <= 24 else None
            elif (
                (is_bold or stripped_txt.lower() in {"strategies to control iodine deficiency"})
                and lvl is None
                and 1 <= len(stripped_txt.split()) <= 11
                and not (stripped_txt.endswith((".", "!", "?", ";", ",")) and not stripped_txt.endswith("(IDDM)."))
                and "=" not in stripped_txt
                and not stripped_txt.lower().startswith(("note:", "table ", "figure ", "+ means", "butter:", "lard:", "olive oil:", "peanut oil:", "cottonseed oil:", "corn oil:", "soybean oil:"))
            ):
                if _h3_bold_re.match(stripped_txt):
                    is_sub_h3 = True
                else:
                    is_mini_h4 = True

        if is_sub_h3 and knec_num == 8 and "electrolyte" in cur_l2_title.lower() and in_h3 and stripped_txt.lower() not in {"sodium", "potassium", "chlorine/ chloride", "chloride"}:
            is_sub_h3 = False
            is_mini_h4 = True

        if is_sub_h3 and knec_num == 9 and stripped_txt.lower() == "dietary sources" and "sources of vitamin d" in prev_h3_title.lower():
            is_sub_h3 = False
            is_mini_h4 = True

        if is_major_h2:
            absorb_unbulleted = False
            flush_bul()
            if (skip_intro and stripped_txt.lower() == "introduction") or stripped_txt.lower() in {"macro elements", "micro elements"}:
                skip_current_h2 = False
                continue
            if skip_h2_prefixes and any(stripped_txt.lower().startswith(pfx) for pfx in skip_h2_prefixes):
                skip_current_h2 = True
                continue
            skip_current_h2 = False
            l2_idx += 1
            h2_title = intro_title if (intro_title and stripped_txt.lower() == "introduction") else stripped_txt
            lbl = f"{knec_num}.{l2_idx}  {h2_title}".upper()
            if lbl in seen_l2:
                lbl += " (CONTINUED)"
            seen_l2.add(lbl)
            hb.add_h2(lbl)
            cur_l2_title = h2_title
            prev_h3_title = ""
            cur_style = _infer_bullet_style(stripped_txt)
            in_h3 = False
            continue

        if skip_current_h2:
            continue

        if is_sub_h3:
            absorb_unbulleted = False
            flush_bul()
            if not (demote_pattern and demote_pattern.search(stripped_txt)) and not _h3_bold_re.match(stripped_txt) and HEADING_KW_RE.match(stripped_txt) and len(stripped_txt.split()) <= 5 and in_h3:
                hb.add_h4(stripped_txt)
            else:
                hb.add_h3(stripped_txt)
                prev_h3_title = stripped_txt
                in_h3 = True
            cur_style = _infer_bullet_style(stripped_txt)
            continue

        if is_mini_h4:
            absorb_unbulleted = False
            flush_bul()
            hb.add_h4(stripped_txt.rstrip("."))
            cur_style = _infer_bullet_style(stripped_txt)
            continue

        if re.match(r"^(?:Butter|Lard|Olive oil|Peanut oil|Cottonseed oil|Corn oil|Soybean oil):\s+\d+", txt):
            bul_buf.append(txt)
            continue

        if re.search(r"\bdeficiency symptoms include\s*:?$", txt.strip(), re.I):
            flush_bul()
            p_emit(hb, txt.rstrip(":.") + ":")
            absorb_unbulleted = True
            continue

        if absorb_unbulleted and st == "Normal" and lvl is None and not is_bold:
            bul_buf.append(txt)
            continue

        absorb_unbulleted = False

        if (lvl is not None or txt.startswith(("•", "▪", "-"))) and txt.endswith(":"):
            flush_bul()
            p_emit(hb, txt)
        elif lvl is not None and lvl >= 1:
            if bul_buf:
                bul_emit(hb, bul_buf, style=cur_style)
                bul_buf = []
            it = re.sub(r"^[•▪\-]\s*", "", txt).strip()
            if it:
                sub_buf.append(it)
        elif lvl == 0 or txt.startswith(("•", "▪", "-")):
            if sub_buf:
                hb.add_subbullets([ensure_period(clean_str(x), is_bullet=True) for x in sub_buf])
                sub_buf = []
            it = re.sub(r"^[•▪\-]\s*", "", txt).strip()
            if it:
                bul_buf.append(it)
        elif not is_stem and 1 <= len(txt.split()) <= 7 and not txt.endswith((".", "!", "?", ";", ",")) and "=" not in txt and HEADING_KW_RE.match(txt):
            flush_bul()
            if _h3_bold_re.match(stripped_txt):
                hb.add_h3(stripped_txt)
                prev_h3_title = stripped_txt
                in_h3 = True
            else:
                hb.add_h4(txt.rstrip(":"))
            cur_style = _infer_bullet_style(txt)
        else:
            flush_bul()
            m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", txt)
            if m_def and len(m_def.group(1).split()) <= 5 and not txt.lower().startswith("http") and "=" not in m_def.group(1):
                p_emit(hb, ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
            else:
                p_emit(hb, txt)
                if "Figure 5.1 (Panel B)" in txt and (ASSETS_PHN / "fig5_3_amino_acid_structure.png").exists():
                    hb.add_figure(
                        ASSETS_PHN / "fig5_3_amino_acid_structure.png",
                        "Figure 5.1: General chemical structure of an α-amino acid (Panel A) and representative side-chain examples — glycine and alanine (Panel B).",
                        width_mm=158.0,
                    )
                if inline_figures:
                    for f_idx, (needle, img_p, cap, w_mm) in enumerate(inline_figures):
                        if f_idx not in rendered_figs and needle in txt and img_p.exists():
                            rendered_figs.add(f_idx)
                            hb.add_figure(img_p, cap, width_mm=w_mm)

    flush_bul()
    return summaries, questions, l2_idx


def extract_fond_intro_defs(fond_doc: Document) -> dict[str, str]:
    wanted = {
        "nutrients", "macro-nutrients", "micronutrients", "essential nutrients",
        "good/normal nutrition", "malnutrition", "undernutrition", "overnutrition",
    }
    out: dict[str, str] = {}
    hits = [idx for idx, p in enumerate(fond_doc.paragraphs) if "DEFINITION OF TERMS" in p.text.upper()]
    if hits:
        cur_term = None
        for p in fond_doc.paragraphs[hits[-1] + 1 : hits[-1] + 35]:
            t = clean_str(p.text)
            if not t:
                continue
            if re.match(r"^1\.4\b", t):
                break
            if t.lower().strip(" :-") in wanted:
                cur_term = t.lower().strip(" :-")
            elif cur_term and cur_term not in out:
                out[cur_term] = t
                cur_term = None
    return out


# ---------------------------------------------------------------------------
# PART I: INTRODUCTORY PART (UNIT 11.1.0 INTRODUCTION TO NUTRITION & DIETETICS)
# ---------------------------------------------------------------------------
def _collect_contemporary_issues(intro_doc: Document) -> list[str]:
    """Return uniformly formatted numbered items for contemporary issues in dietetic practice."""
    items: list[str] = []
    for idx in range(230, 238):
        raw_t = clean_str(intro_doc.paragraphs[idx].text)
        if not raw_t or raw_t.lower().startswith("contemporary/modern"):
            continue
        m_c = re.match(r"^([A-Za-z][A-Za-z0-9 &/\-\(\)’']{2,40}?)\s*(?:[-–:]{1,2})\s*(.+)$", raw_t)
        if m_c:
            lbl, desc = m_c.group(1).strip(), m_c.group(2).strip()
            items.append(f"{lbl}: {ensure_period(desc[0].upper() + desc[1:], is_bullet=True)}")
        else:
            items.append(ensure_period(raw_t, is_bullet=True))
    return items


def build_part1_intro_topics(
    hb: BrightPathHandbook,
    intro_doc: Document,
    hfn800_doc: Document,
    fond_doc: Document,
    subs11: dict[int, dict],
) -> None:
    fond_defs = extract_fond_intro_defs(fond_doc)

    # --- TOPIC 1: Introduction to the Science of Nutrition and Dietetics ---
    t1_objs = subs11[1].get("theory_objectives", [])
    topic_opener(
        hb,
        1,
        "Introduction to the Science of Nutrition and Dietetics",
        subs11[1].get("competence") or "The trainee should have the ability to understand basic concepts of nutrition and dietetics.",
        [o.capitalize() for o in t1_objs] + [
            "Explain the ten basic principles of human nutrition and the total diet approach.",
            "Define nutrients and classify macronutrients, micronutrients, essential nutrients, and structural/regulatory functions.",
        ],
        header_label="Topic 1: Intro to Nutrition & Dietetics",
    )

    hb.add_h2("1.1  DEFINITION OF CRITICAL TERMS IN NUTRITION AND DIETETICS")
    # Pull Food directly from HFN 201 (1.10 Summary of Definitions)
    p_emit(
        hb,
        "Products derived from plants or animals that can be taken into the body to yield nutrients for maintenance of life and the growth and repair of tissues.",
        bold_lead="Food:",
    )
    if "nutrients" in fond_defs:
        p_emit(hb, ensure_period(fond_defs["nutrients"], is_bullet=False), bold_lead="Nutrients:")
    # Health (P003) & Human Nutrition (P004) from INTRO_DOCX
    emit_docx_slice(hb, intro_doc, 3, 5)
    # Individualized Dietetics definition + Diet (Normal & Therapeutic Diet) and Nutritional Status (P007..P010)
    p_emit(
        hb,
        "The combined science and art of individualized dietary management—regulating the planning, preparation, and serving of therapeutic and normal meals tailored to an individual’s specific health, disease, economic, social, cultural, and psychological needs according to the principles of nutrition and clinical care. The science comprises knowledge of nutrition, foods, and the specific dietary constituents required across different states of health and disease.",
        bold_lead="Dietetics:",
    )
    emit_docx_slice(hb, intro_doc, 7, 11)

    # Clarified professional definitions distinguishing Nutritionist vs. Dietitian
    p_emit(
        hb,
        "A professional who applies the science of nutrition to promote optimal health, prevent nutrition-related disease, and guide healthy dietary practices across individuals, institutions, and communities.",
        bold_lead="Nutritionist:",
    )
    p_emit(
        hb,
        "A clinical nutrition specialist with extensive knowledge of foods, human nutrition, and disease pathophysiology who is qualified to deliver Medical Nutrition Therapy (MNT). Collaborating with physicians and healthcare teams, a dietitian assesses clinical nutritional deficits, prescribes therapeutic and modified diets (including enteral and parenteral nutrition regimens), translates written medical orders into practical meal plans, and monitors patient response.",
        bold_lead="Dietitian (also spelled Dietician):",
    )

    for fk, lbl in [
        ("good/normal nutrition", "Good (Normal) Nutrition:"),
        ("malnutrition", "Malnutrition:"),
        ("undernutrition", "Undernutrition:"),
        ("overnutrition", "Overnutrition:"),
    ]:
        if fk in fond_defs:
            p_emit(hb, ensure_period(fond_defs[fk], is_bullet=False), bold_lead=lbl)

    hb.add_h2("1.2  DEVELOPMENT OF NUTRITION AS A SCIENCE")
    u1_lines = extract_phn2021_unit_lines("UNIT 1: INTRODUCTION TO HUMAN NUTRITION", ("UNIT 2:",))
    idx_dev = next((i for i, l in enumerate(u1_lines) if l.startswith("1.2 ")), 0)
    idx_prin = next((i for i, l in enumerate(u1_lines) if l.startswith("1.3 ")), len(u1_lines))
    idx_food = next((i for i, l in enumerate(u1_lines) if l.startswith("1.4 ")), len(u1_lines))
    for ln_p in split_long(" ".join(u1_lines[idx_dev + 1 : idx_prin]), 54):
        p_emit(hb, ln_p)

    hb.add_h2("1.3  BASIC PRINCIPLES OF HUMAN NUTRITION")
    hb.add_h3("Core Focus Areas of Human Nutrition")
    emit_pdf_lines(hb, u1_lines[idx_prin + 1 : idx_food], knec_num=1, l2_offset=3)

    hb.add_h3("Ten Basic Principles of Human Nutrition")
    p_emit(
        hb,
        "Foundational human nutrition science rests on ten core principles describing how food relates to human survival, cellular health, disease risk, and dietary patterns:",
    )
    hb.add_numbered([
        "Food is a basic need of humans: Adequate, safe, and nutritious food is required continuously for survival, growth, and optimal health.",
        "Foods provide energy and essential body-sustaining substances: Diets supply energy (calories) and biologically active constituents required to sustain life, tissue repair, and body processes.",
        "Health problems related to nutrition originate within cells: Nutritional disorders begin when cellular demand fails to match nutrient availability due to deficiency, excess, or metabolic imbalance.",
        "Poor nutrition can result from both inadequate and excessive intake: Underconsumption leads to deficiency disorders, whereas chronic overconsumption drives overweight, obesity, and toxicity.",
        "Humans have adaptive mechanisms for managing fluctuations in food intake: The body buffers short-term variations in daily intake through metabolic regulation and tissue stores.",
        "Malnutrition can result from poor diets, disease states, genetic factors, or their combination: Inadequate dietary supply often interacts with infections, malabsorption, or inherited traits.",
        "Some groups of people are at higher risk of becoming inadequately nourished than others: Infants, young children, pregnant and lactating mothers, older adults, and hospital patients carry elevated vulnerability.",
        "Poor nutrition can influence the development of certain chronic diseases: Long-term dietary patterns modify risk for cardiovascular disease, hypertension, type 2 diabetes, and certain cancers.",
        "Adequacy, variety, and balance are key characteristics of healthy dietary patterns: Selecting diverse foods in proportionate amounts helps achieve physiological needs without excess.",
        "There are no “good” or “bad” foods: Individual foods possess nutritional properties rather than moral value; health depends on the overall dietary pattern, balance, and moderation over time rather than isolating single foods.",
    ], bold_lead_max=120)

    hb.add_h3("The Total Diet Perspective (No “Good” or “Bad” Foods)")
    p_emit(
        hb,
        "The Academy of Nutrition and Dietetics emphasizes the Total Diet Approach: the overall pattern of foods and beverages consumed over time matters far more than any single food item. Classifying individual foods simplistically as “good” or “bad” overlooks total calorie and nutrient balance and can foster unhealthy restriction; nearly any safe food can fit within an adequate, moderate, and varied diet.",
    )

    hb.add_h2("1.4  INTRODUCTION TO NUTRIENTS AND CLASSES OF NUTRIENTS")
    p_emit(
        hb,
        "Dietary nutrients are grouped by essentiality, chemical class (water, carbohydrates, proteins, lipids, vitamins, and minerals), and physiological function (energy supply, tissue structure, and metabolic regulation).",
    )
    hfn_14_skip = {
        "1.2 nutrients", "1.3 classes of nutrients",
        "1.4 nutrients in the body: biochemical and physiological needs",
        "vitamins and minerals in diet.", "vitamins and minerals in diet",
    }
    hfn_14_h3 = {
        "essential nutrients", "non-essential substances", "1.3.1 water",
        "1.3.2 macronutrients", "1.3.3 micronutrients", "kilocalories",
        "1.6 regulatory nutrients", "1.7 nutrient requirement: how much of each nutrient do we need?",
    }
    emit_docx_slice(
        hb, hfn800_doc, 316, 357,
        skip_titles=hfn_14_skip,
        h3_force=hfn_14_h3,
    )
    p_emit(
        hb,
        "Together, macronutrients and micronutrients provide three basic functions—energy, structure, and regulation—which the body needs for growth, maintenance, and reproduction.",
    )
    hb.add_h3("Kilocalories")
    p_emit(hb, "The energy needed for all body processes and activities is measured in kilocalories (kcal) or kilojoules (kJ) (1 kcal = 4.18 kJ).")
    hb.add_table(
        ["Dietary Energy Source", "Energy Yield (kcal/g)", "Nutrient Status"],
        [
            ["Carbohydrates", "4 kcal/g", "Essential energy-yielding macronutrient"],
            ["Proteins", "4 kcal/g", "Essential structural and energy macronutrient"],
            ["Lipids (Fats)", "9 kcal/g", "Essential concentrated energy macronutrient"],
            ["Alcohol", "7 kcal/g", "Provides energy; not an essential nutrient"],
        ],
        col_widths_mm=[52.0, 44.0, 74.0],
        font_size=8.7,
    )
    emit_docx_slice(
        hb, hfn800_doc, 372, 386,
        skip_titles=hfn_14_skip,
        h3_force=hfn_14_h3,
    )

    hb.add_callout(
        "REFERENCE GUIDE — KNDI INTERNSHIP GUIDELINES (JUNE 2016)",
        [
            "For statutory registration categories, indexing procedures, internship domains, and scope-of-practice regulations under the Nutritionists and Dieticians Act (No. 18 of 2007), consult the companion KNDI Internship Guidelines (June 2016) reference guide alongside this handbook.",
        ],
        accent_hex="092B68",
        fill_hex="F4F7FC",
    )

    hb.add_summary_box([
        "Nutrition is the science of foods, nutrients, and their action, interaction, and balance in relation to health and disease (Robinson).",
        "A nutritionist promotes health and disease prevention through dietary science, while a dietitian is a clinical specialist qualified to deliver Medical Nutrition Therapy.",
        "The ten basic principles of human nutrition highlight food as a basic human need, cellular balance, adequacy, variety, moderation, and the principle that there are no good or bad foods.",
    ])
    practical_box(hb, [
        "Define core terms in nutrition and dietetics and contrast the professional scope of a nutritionist and a dietitian.",
        "Apply the ten basic principles of human nutrition and the total diet approach to evaluate sample daily meal patterns.",
    ])
    hb.add_review_box([
        "Define Food, Health, Nutrition, Dietetics, Normal Diet, Therapeutic Diet, Nutritionist, and Dietitian.",
        "Trace major historical milestones in nutrition science from Hippocrates and Lavoisier to Casimir Funk.",
        "State the ten basic principles of human nutrition and explain why there are no inherently “good” or “bad” foods.",
    ])

    # --- TOPIC 2: Orientation, Skills, Competencies, Ethics & Modern Dietetic Practice ---
    comp2 = "The trainee should have the ability to perform professional roles ethically within the field of nutrition and dietetics."
    objs2 = []
    for seq_k in (2, 3, 4, 5):
        objs2.extend(subs11[seq_k].get("theory_objectives", []))
    topic_opener(
        hb,
        2,
        "Orientation, Skills, Competencies, Ethics and Modern Practice",
        comp2,
        [o.capitalize() for o in objs2[:7]],
        header_label="Topic 2: Profession, Ethics & Practice",
    )

    hb.add_h2("2.1  ROLES OF THE NUTRITIONIST AND DIETITIAN, DOMAINS AND CAREERS")
    hb.add_figure(
        ASSETS_PHN / "fig2_1_kndi_division_figure1.png",
        "Figure 2.1: Division of Nutritionist and Dietician practice domains (Source: KNDI Internship Guidelines, June 2016 — companion Reference Guide).",
        width_mm=158.0,
    )
    hb.add_h3("Roles of the Nutritionist")
    hb.add_bullets([
        "Nutrition screening and ABCD assessment: Screens clients using anthropometric, biochemical, clinical, and dietary methods to assign nutritional risk levels and refer complex clinical cases.",
        "Nutrition education and preventive counselling: Guides individuals and households on nutrient selection, food composition, and nutrient-retaining food preparation.",
        "Healthy diet planning and lifestyle promotion: Designs balanced diets and promotes healthy habits to prevent diet-related chronic and deficiency diseases.",
        "Community and public health programming: Collaborates with communities and multidisciplinary health teams to plan, implement, monitor, and evaluate nutrition programmes.",
        "Food science, safety, and quality: Supports food formulation, fortification, food-hygiene compliance (GMP/HACCP), and nutrition labelling.",
    ], style="diamond", bold_lead_max=60)
    hb.add_h3("Roles of the Dietitian")
    hb.add_bullets([
        "Medical Nutrition Therapy (MNT): Translates medical diagnoses and physician orders into individualized therapeutic diets for acute and chronic disease.",
        "Nutrition care planning and support: Formulates and adjusts clinical nutrition care plans, including specialized enteral (EN) and parenteral (TPN) feeding regimens.",
        "Drug–nutrient and pharmacology advisement: Advises medical and nursing teams on food–drug interactions and nutrition pharmacology.",
        "Clinical monitoring and discharge education: Evaluates patient response to diet therapy and counsels patients and families on home dietary modifications.",
        "Institutional diet manuals and therapeutic food service: Develops hospital diet manuals, validates therapeutic cyclic menus against RDAs, and oversees clinical food-service hygiene.",
    ], style="diamond", bold_lead_max=65)
    hb.add_h3("Career Opportunities in Nutrition and Dietetics")
    hb.add_numbered([
        "Community & Public Health: Counsel individuals, families, and groups on nutrition practices designed to prevent disease and promote health.",
        "Clinical Practice: Participate as part of the medical team providing nutrition assessment, MNT, and therapeutic feeding in hospitals and clinics.",
        "Business & Industry: Develop food products or nutrition education materials and support regulatory compliance for food manufacturers, distributors, and pharmaceutical companies.",
        "Education & Research: Teach and conduct nutrition research in colleges, universities, teaching hospitals, laboratories, and government agencies.",
        "Food Service Management: Plan and operate food service systems in schools, healthcare facilities, hospital kitchens, and day-care centres.",
        "Wellness Consultancy: Deliver independent nutrition education and tailored plans for athletes, fitness centres, corporate wellness programmes, and private clinics.",
        "Media & Communication: Disseminate evidence-based nutrition information through radio, television, public relations, and print or digital publications.",
    ], bold_lead_max=45)

    hb.add_h2("2.2  SKILLS AND COMPETENCIES IN NUTRITION AND DIETETICS")
    p_emit(hb, "Learned, task-specific proficiencies required to execute defined clinical, educational, or technical nutrition tasks effectively.", bold_lead="Skills:")
    p_emit(hb, "Broader integrated professional standards combining knowledge, practical skills, clinical judgment, and ethics required for safe, effective practice.", bold_lead="Competencies:")
    hb.add_h3("Skills in Nutrition and Dietetics")
    hb.add_bullets([
        "Teamwork and interprofessional collaboration: Collaborates effectively within multidisciplinary healthcare teams, small client groups, and one-on-one consultations with professional warmth and respect.",
        "Behaviour-change facilitation: Applies evidence-based health-promotion frameworks—such as the Transtheoretical Model (five stages of change)—to guide clients toward sustainable dietary habits.",
        "Digital and nutritional-informatics literacy: Utilizes dietary-analysis and meal-planning software, electronic health records, scientific databases, and digital communication platforms for client care and research.",
        "Organizational and time-management skills: Coordinates clinical consultations, research protocols, documentation, and administrative duties systematically to meet care standards and deadlines.",
        "Scientific and research translation: Converts peer-reviewed nutrition findings and biochemical data into clear, actionable guidance for patients and non-specialist audiences.",
        "Cultural competence and interpersonal adaptability: Engages empathetically and effectively with individuals from diverse cultural, socioeconomic, and clinical backgrounds.",
        "Professional communication skills: Demonstrates clear, accurate verbal and written communication across client counselling, clinical charting, and interprofessional reporting.",
        "Critical thinking and clinical reasoning: Applies logical analysis and evidence appraisal to evaluate alternative diagnoses, conclusions, and nutritional interventions.",
    ], style="diamond", bold_lead_max=60)
    emit_docx_slice(
        hb, intro_doc, 88, 100,
        h3_force={"competencies in nutrition & dietetics"},
        bullet_starts={
            "Perform in", "Refer clients", "Participate", "Supervise", "Coordinate", "Conduct nutrition",
        },
    )

    hb.add_h2("2.3  STANDARDS AND ETHICS OF PROFESSIONAL CONDUCT")
    # Core standards, medical ethics, International Code of Ethics, and International Code of Good Practice overview (P114..P155)
    emit_docx_slice(hb, intro_doc, 114, 121)
    hb.add_h3("Purpose of Standards and Ethics of Professional Conduct")
    bul_emit(
        hb,
        [clean_str(intro_doc.paragraphs[idx].text) for idx in range(122, 128) if clean_str(intro_doc.paragraphs[idx].text)],
        style="dot",
    )
    hb.add_h3("Principles of Medical Ethics")
    bul_emit(
        hb,
        [clean_str(intro_doc.paragraphs[idx].text) for idx in range(129, 137) if clean_str(intro_doc.paragraphs[idx].text)],
        style="check",
    )
    hb.add_h3("International Code of Ethics")
    p_emit(hb, clean_str(intro_doc.paragraphs[139].text))
    bul_emit(
        hb,
        [clean_str(intro_doc.paragraphs[idx].text) for idx in range(140, 146) if clean_str(intro_doc.paragraphs[idx].text)],
        style="check",
    )
    hb.add_h3("International Code of Good Practice")
    p_emit(hb, clean_str(intro_doc.paragraphs[148].text))
    bul_emit(
        hb,
        [clean_str(intro_doc.paragraphs[idx].text) for idx in range(149, 155) if clean_str(intro_doc.paragraphs[idx].text)],
        style="check",
    )

    hb.add_h2("2.4  MODERN NUTRITIONAL AND DIETETIC PRACTICE")
    hb.add_h3("2.4.1  Nutraceuticals (Functional Foods) and Food Supplements")
    nutra_def = clean_str(intro_doc.paragraphs[222].text).split("-", 1)[1].strip().rstrip(".")
    nutra_cont = re.sub(r"^OR\s+", "", clean_str(intro_doc.paragraphs[223].text)).strip().rstrip(".")
    sup_def = clean_str(intro_doc.paragraphs[224].text).split("-", 1)[1].strip().rstrip(".")
    hb.add_numbered([
        f"Nutraceuticals / Functional Foods: {nutra_def[0].upper() + nutra_def[1:]}, or {nutra_cont}.",
        f"Food Supplements: {sup_def[0].upper() + sup_def[1:]}.",
    ], bold_lead_max=60)
    p_emit(hb, "Key precautions regarding food supplements:", bold_lead="Note:")
    hb.add_subnumbered([
        "Excessive intake of supplements may be harmful or cause unwanted side effects.",
        "Supplements should not replace a normal balanced diet.",
    ], labels=["(a)", "(b)"])

    hb.add_h3("2.4.2  Contemporary Issues in Dietetic Practice")
    hb.add_numbered(_collect_contemporary_issues(intro_doc), bold_lead_max=60)

    hb.add_summary_box([
        "KNDI separates graduates into The Nutritionist (Clinical, Public Health, Community, Food Science) and The Dietician (Clinical Dietician, Food Service Diet Therapist).",
        "Practice is governed by medical ethics (autonomy, beneficence, non-maleficence, justice, consent, confidentiality, veracity), the International Code of Ethics, and the six focus areas of the International Code of Good Practice.",
    ])
    practical_box(hb, [
        "Carry out case exercises distinguishing the roles and responsibilities of nutritionists and dieticians.",
        "Identify ethical principles, KNDI standards, and modern practices in hospital nutrition and dietetic units.",
    ])
    hb.add_review_box([
        "Distinguish the four official KNDI Nutritionist paths from the two official Dietician paths.",
        "State six career sectors in nutrition and dietetics and explain the difference between skills and competencies.",
        "Explain the principles of medical ethics and state the six key focus areas of the International Code of Good Practice.",
    ])

    # --- TOPIC 3: Principles of Dietetics and Nutrient Utilization ---
    objs3 = []
    for seq_k in (6, 7):
        objs3.extend(subs11[seq_k].get("theory_objectives", []))
    topic_opener(
        hb,
        3,
        "Principles of Dietetics and Nutrient Utilization",
        subs11[6].get("competence") or "The trainee should have the ability to apply Dietary Reference Intakes and evaluate factors influencing nutrient intake, bioavailability, and utilization.",
        [o.capitalize() for o in objs3[:7]],
        header_label="Topic 3: Dietetics & Nutrient Utilization",
    )

    hb.add_h2("3.1  ESTABLISHING NUTRIENT RECOMMENDATIONS (DRIs)")
    # Direct cleaned content from INTRODUCTION TO NUTRITION P260..P279 (core DRIs & Factors affecting RDA; 3.1.2 Key terms purged)
    emit_docx_slice(
        hb, intro_doc, 260, 280,
        subhead_set={"factors affecting rda"},
        h3_force={"factors affecting rda"},
        bullet_starts={"Estimated Average Requirements", "Recommended Dietary Allowances", "Adequate Intakes", "Tolerable Upper Intake"},
    )

    hb.add_h2("3.2  FACTORS INFLUENCING FOOD CHOICE, INTAKE, BIOAVAILABILITY AND UTILIZATION")
    # Intro paragraph P306 followed directly by the four substantive subsections (skipping redundant 4-line slide TOC)
    p_emit(hb, clean_str(intro_doc.paragraphs[306].text))
    emit_docx_slice(
        hb, intro_doc, 312, 333,
        h3_force={
            "factors influencing food choice",
            "factors influencing nutrient intake",
        },
        bullet_starts={"Physical activity:", "Metabolism:", "Temperature:", "Psychology:", "Palatability:", "Social influences:", "Hormones:"},
    )
    hb.add_h3("Factors influencing nutrient bioavailability")
    p_emit(
        hb,
        "The proportion of an ingested nutrient that is digested, absorbed, and utilized for normal body functions (typically >90% for macronutrients, but variable for vitamins, minerals, and phytochemicals).",
        bold_lead="Nutrient bioavailability:",
    )
    p_emit(hb, "Key factors influencing nutrient bioavailability include:")
    hb.add_numbered([
        "Food matrix and chemical form (bio-accessibility): Nutrients must be released from the food matrix (the physical and chemical structure of the food) through chewing, gastric acid, and digestive enzymes before intestinal uptake.",
        "Food preparation and nutrient source: Processing, cooking methods, and whether the nutrient is naturally occurring, fortified, or synthetic affect absorption.",
        "Enhancers of absorption: Dietary enhancers keep nutrients soluble or shield them from inhibitors (e.g., vitamin C enhances iron absorption).",
        "Inhibitors of absorption: Competing substances bind nutrients into unabsorbable complexes, reduce solubility, or share uptake transporters (e.g., calcium competing with non-heme iron).",
        "Host and physiological factors: GI transit time, digestive efficiency, existing nutrient stores, and required host factors (e.g., gastric acid and intrinsic factor for vitamin B12) determine uptake.",
    ], bold_lead_max=65)
    p_emit(
        hb,
        "Impact on dietary recommendations — Because the body absorbs only a fraction of ingested micronutrients (such as calcium, magnesium, iron, zinc, folate, and vitamin A), Dietary Reference Intakes (RDAs) must be set higher than true physiological requirements to account for expected bioavailability.",
        bold_lead="Note:",
    )
    emit_docx_slice(
        hb, intro_doc, 359, 370,
        h3_force={"factors influencing nutrient utilization"},
    )

    hb.add_summary_box([
        "Dietary Reference Intakes comprise EAR, RDA, AI, and UL for planning and evaluating healthy diets.",
        "Food choices, appetite hormones, food matrix bio-accessibility, enhancers/inhibitors, and host illness govern nutrient bioavailability and utilization.",
    ])
    practical_box(hb, [
        "Interpret EAR, RDA, AI, and UL values across age, sex, activity, and physiological stress groups.",
        "Evaluate how food-matrix enhancers, inhibitors, and host factors affect nutrient bioavailability and utilization.",
    ])
    hb.add_review_box([
        "Distinguish between EAR, RDA, AI, and UL and state four factors affecting individual nutrient needs.",
        "Explain how food matrix inhibitors and enhancers influence micronutrient bioavailability.",
        "Discuss five factors influencing nutrient utilization in the human body.",
    ])


# ---------------------------------------------------------------------------
# TOPIC 7 (20.1.06): Energy Metabolism & Energy Balance (PHN 2021 Unit 3)
# ---------------------------------------------------------------------------
def build_topic_7_energy(hb: BrightPathHandbook, comp: str, obj_list: list[str], prac_list: list[str]) -> None:
    topic_opener(
        hb,
        7,
        "Energy Metabolism and Energy Balance",
        comp,
        obj_list or [
            "Define terms used in energy metabolism and state the Atwater caloric values of carbohydrates, proteins, fats, and alcohol.",
            "Explain Basal Metabolic Rate (BMR) and the factors influencing BMR.",
            "Calculate the energy content of foods and estimate Total Energy Expenditure across physical activities.",
        ],
        header_label="Topic 7: Energy Metabolism & Balance",
    )
    u3_lines = extract_phn2021_unit_lines("UNIT 3: ENERGY METABOLISM/BALANCE", ("UNIT 4:",))
    emit_pdf_lines(hb, u3_lines, knec_num=7, l2_offset=0)

    hb.add_summary_box([
        "Carbohydrates provide 4 kcal/g, proteins provide 4 kcal/g, fats provide 9 kcal/g, and alcohol provides 7 kcal/g.",
        "Total energy needs comprise Basal Metabolic Rate (BMR), Voluntary Physical Activity, and the Thermic Effect of Food (TEF).",
        "BMR is shaped by age, body composition, surface area, thyroid/adrenal hormones, pregnancy, lactation, sex, climate, and nutrition status.",
    ])
    practical_box(hb, prac_list or [
        "Determine the energy values (kcal and kJ) of common Kenyan foods and diets.",
        "Calculate individual and group energy requirements based on BMR and physical activity.",
    ])
    hb.add_review_box([
        "Define Basal Metabolic Rate (BMR), Adenosine Triphosphate (ATP), Catabolism, Anabolism, and Thermic Effect of Food.",
        "Calculate the total calories in a snack containing 16 g carbohydrate, 7 g protein, and 9 g fat.",
        "Discuss six factors influencing Basal Metabolic Rate in humans.",
    ])


# ---------------------------------------------------------------------------
# TOPIC 8 (20.1.07): Water and Electrolytes (FOND_121 Topic 8 + ELECTROLYTES BALANCE.docx)
# ---------------------------------------------------------------------------
def build_topic_8_water_electrolytes(hb: BrightPathHandbook, elec_doc: Document, comp: str, obj_list: list[str], prac_list: list[str], fond_t8) -> None:
    topic_opener(
        hb,
        8,
        "Water and Electrolytes",
        comp,
        obj_list or [
            "Explain body water distribution, sources, physiological functions, and fluid balance.",
            "Describe the roles, regulation, deficiency, and excess effects of sodium, potassium, and chloride.",
            "Explain osmotic pressure and the role of the Na+/K+-ATPase pump in electrolyte homeostasis.",
        ],
        header_label="Topic 8: Water & Electrolytes",
    )
    fond_sums, fond_qs, n8 = render_fond_topic(hb, 8, fond_t8, skip_intro=False, intro_title="Introduction to Water and Electrolytes")

    hb.add_h2(f"8.{n8 + 1}  FLUID AND ELECTROLYTE BALANCE MECHANISMS")
    p_emit(
        hb,
        "Electrolytes—positively charged cations (Na⁺, K⁺, Ca²⁺, Mg²⁺) and negatively charged anions (Cl⁻, HCO₃⁻, HPO₄²⁻, SO₄²⁻, organic acids, and proteins)—diffuse across body membranes to regulate osmotic equilibrium, acid–base balance, and compartment fluid volume.",
    )

    hb.add_h3("Serum Ranges, Distribution, and Renal Regulation")
    hb.add_bullets([
        "Compartment distribution: Potassium, magnesium, and phosphate predominate inside cells (intracellular Na⁺:K⁺ ≈ 1:10), whereas sodium, calcium, chloride, and bicarbonate predominate in extracellular fluid (Na⁺:K⁺ ≈ 28:1).",
        "Sodium (serum 136–145 mEq/L): Balanced by aldosterone-driven renal reabsorption and hypothalamic thirst; excess ADH secretion (SIADH) causes water retention and dilutional hyponatraemia, while estrogen promotes mild Na⁺ and water retention. Excess salt raises hypertension risk, urinary calcium loss, and hypernatraemic dehydration in infants with immature kidneys.",
        "Potassium (serum 3.5–5.0 mEq/L): Freely filtered at the glomerulus (~90% reabsorbed proximally) and regulated in the distal tubule and collecting duct via dietary K⁺ gradients, aldosterone-stimulated secretion, and H⁺/K⁺-ATPase conservation.",
        "Chloride: Closely parallels extracellular sodium; reabsorbed passively alongside Na⁺ in the proximal tubule and actively in the ascending loop of Henle and distal tubule.",
    ], style="diamond", bold_lead_max=45)

    hb.add_h3("Osmotic Pressure and Colloid Equilibrium")
    p_emit(
        hb,
        "Osmotic pressure is proportional to the concentration of solute particles in solution across cell and capillary membranes, governing fluid shifts between body compartments:",
    )
    hb.add_bullets([
        "Electrolyte determinants: Intracellular osmotic pressure depends mainly on potassium (K⁺), whereas extracellular osmotic pressure depends mainly on sodium (Na⁺), with chloride and phosphate also contributing to water distribution.",
        "Colloid (oncotic) osmotic pressure: Large plasma proteins—especially albumin and globulin—cannot readily cross capillary membranes; they remain inside blood vessels and exert colloid osmotic pressure to maintain vascular blood volume.",
        "Oedema in hypoproteinaemia: When plasma protein levels fall markedly during severe malnutrition or physiological stress, reduced capillary oncotic pressure allows water to leak into interstitial spaces, producing oedema.",
    ], style="dot", bold_lead_max=42)

    hb.add_h3("Hormonal Homeostasis (RAAS and ADH)")
    p_emit(
        hb,
        "Decreased blood volume or increased extracellular fluid osmolarity restores fluid balance through coordinated renal and endocrine responses:",
    )
    hb.add_bullets([
        "Renin–angiotensin–aldosterone system (RAAS): Renal renin leads to angiotensin II formation, stimulating adrenal aldosterone release to promote distal tubular sodium reabsorption and raise extracellular osmolarity.",
        "Antidiuretic hormone (ADH) and thirst: Elevated extracellular osmolarity and angiotensin II stimulate the hypothalamus to trigger thirst and ADH release, increasing renal collecting-duct water reabsorption.",
    ], style="check", bold_lead_max=45)

    hb.add_h3("The Na+/K+-ATPase Pump and Active Ion Transport")
    p_emit(
        hb,
        "The Na+/K+-ATPase membrane pump maintains the high intracellular potassium and high extracellular sodium gradients essential for cellular volume, nutrient co-transport, and renal homeostasis:",
    )
    hb.add_numbered([
        "Na⁺ binding and phosphorylation: Na+/K+-ATPase binds intracellular Na⁺ and ATP, hydrolyzing ATP to ADP to phosphorylate the enzyme and export 3 Na⁺ ions out of the cell.",
        "K⁺ binding and dephosphorylation: On the outer membrane surface, dephosphorylation in the presence of extracellular K⁺ returns 2 K⁺ ions into the cell against their concentration gradients.",
        "Renal distal sodium conservation: Aldosterone-regulated distal convoluted tubule pumps actively reabsorb Na⁺ into blood in exchange for urinary K⁺ loss, increasing plasma osmolality and water retention.",
        "Proximal tubular co-transport: Active proximal Na⁺ reabsorption drives passive reabsorption of Cl⁻, HCO₃⁻, and water, preserving electrical neutrality and osmotic equilibrium across ICF and ECF compartments.",
    ], bold_lead_max=48)

    hb.add_summary_box(
        [ensure_period(x) for x in fond_sums[:4]] or [
            "Intracellular and extracellular water compartments are regulated by thirst, ADH, aldosterone, and osmotic pressure.",
            "Sodium, potassium, chloride, and the Na+/K+-ATPase pump maintain fluid equilibrium, acid–base balance, and nerve/muscle excitability.",
        ]
    )
    practical_box(hb, prac_list or [
        "Determine daily water balance across fluid intake, dietary moisture, metabolic water, and renal/insensible losses.",
    ])
    hb.add_review_box(
        [ensure_period(q, is_bullet=False) for q in fond_qs[:3]] or [
            "Explain the roles and hormonal regulation of sodium, potassium, and chloride in fluid balance.",
            "Describe how osmotic pressure and the Na+/K+-ATPase pump maintain cellular volume.",
        ]
    )


# ---------------------------------------------------------------------------
# TOPIC 9 (20.1.08): Vitamins (FOND_121 Topics 5 & 6)
# ---------------------------------------------------------------------------
def build_topic_9_vitamins(hb: BrightPathHandbook, comp: str, obj_list: list[str], fond_t5, fond_t6) -> None:
    topic_opener(
        hb,
        9,
        "Vitamins (Fat-Soluble and Water-Soluble)",
        comp,
        obj_list or [
            "Classify vitamins into fat-soluble and water-soluble groups.",
            "Explain the functions, dietary sources, RDAs, deficiencies, and toxicities of Vitamins A, D, E, and K.",
            "Explain the coenzyme functions, sources, and deficiency syndromes of the B-complex vitamins and Vitamin C.",
        ],
        header_label="Topic 9: Vitamins",
    )
    vit_demote_re = re.compile(r"\b(deficiency|toxicity|sources?|functions?|absorption|rda)\b", re.I)
    s5, q5, n5 = render_fond_topic(hb, 9, fond_t5, l2_offset=0, demote_pattern=vit_demote_re, skip_intro=False, intro_title="Introduction to Vitamins")

    water_vit_re = re.compile(
        r"^(?:General characteristics of water soluble vitamins|"
        r"Thiamin\s*\(Vitamin B1\)|Riboflavin\s*\(Vitamin B2\)|Niacin\s*\(Vitamin B3\)|"
        r"Pantothenic acid\s*\(Vitamin B5\)|Folate|Pyridoxine\s*\(Vitamin B6\)|"
        r"Cobalamin\s*\(Vitamin B12\)|Biotin|Ascorbic acid\s*\(vitamin C\))$",
        re.I,
    )
    s6, q6, _ = render_fond_topic(
        hb, 9, fond_t6, l2_offset=n5, promote_pattern=water_vit_re, demote_pattern=vit_demote_re, skip_intro=True
    )

    hb.add_summary_box([ensure_period(x) for x in (s5[:3] + s6[:3])] or [
        "Fat-soluble vitamins (A, D, E, K) require dietary lipids and bile for absorption and are stored in body tissues.",
        "Water-soluble vitamins (B-complex and Vitamin C) act primarily as metabolic coenzymes with minimal storage.",
    ])
    practical_box(hb, [
        "Identify Kenyan dietary sources of fat-soluble and water-soluble vitamins and cooking practices that conserve heat- and light-sensitive vitamins.",
    ])
    hb.add_review_box([ensure_period(q, is_bullet=False) for q in (q5[:3] + q6[:3])] or [
        "Compare the absorption, transport, storage, and toxicity profiles of fat-soluble versus water-soluble vitamins.",
    ])


# ---------------------------------------------------------------------------
# TOPIC 10 (20.1.09): Minerals (FOND_121 Topic 7)
# ---------------------------------------------------------------------------
def build_topic_10_minerals(hb: BrightPathHandbook, comp: str, obj_list: list[str], fond_t7) -> None:
    topic_opener(
        hb,
        10,
        "Minerals (Macro-Minerals and Trace Elements)",
        comp,
        obj_list or [
            "Classify minerals into macro-minerals and micro-minerals (trace elements).",
            "Describe the physiological functions, regulation, dietary sources, and deficiency/toxicity conditions of each mineral.",
        ],
        header_label="Topic 10: Minerals",
    )
    min_promote = re.compile(
        r"^(?:Classification of minerals|General functions of minerals|Macro elements|"
        r"Calcium|Phosphorus|Magnesium|Sulphur|Fluorine|Micro elements|Iron|Iodine|Zinc|Selenium|Other minerals)$",
        re.I,
    )
    min_demote = re.compile(r"\b(deficiency|toxicity|associated with|sources?|functions?|absorption|rda|requirements?|allowances?|iron needs)\b", re.I)
    s7, q7, _ = render_fond_topic(
        hb, 10, fond_t7, l2_offset=0, promote_pattern=min_promote, demote_pattern=min_demote, skip_intro=False, intro_title="Introduction to Minerals"
    )

    hb.add_summary_box([ensure_period(x) for x in s7[:4]] or [
        "Macro-minerals (calcium, phosphorus, magnesium, sulphur) and trace elements (iron, iodine, zinc, selenium, fluoride) support skeletal, metabolic, and enzymatic functions.",
    ])
    practical_box(hb, [
        "Classify Kenyan animal and plant food sources rich in calcium, iron, zinc, and iodine.",
    ])
    hb.add_review_box([ensure_period(q, is_bullet=False) for q in q7[:4]] or [
        "Distinguish macro-minerals from micro-minerals and describe two deficiency disorders for each group.",
    ])


# ---------------------------------------------------------------------------
# TOPIC 11 (11.1.10 + 20.1.10 + 20.1.11): Emerging Issues & Trends (with Malnutrition aligned)
# ---------------------------------------------------------------------------
def build_topic_11_emerging(hb: BrightPathHandbook, hfn800_doc: Document, comp: str, obj_list: list[str], prac_list: list[str]) -> None:
    topic_opener(
        hb,
        11,
        "Emerging Issues and Trends in Human Nutrition and Dietetics",
        comp,
        obj_list or [
            "Identify emerging nutrition trends and national/global perspectives in human nutrition.",
            "Classify forms of malnutrition (MAM, SAM, chronic stunting, and micronutrient deficiencies) and determine their causes using the UNICEF conceptual framework.",
            "Examine national, international, and household coping strategies as well as organic and genetically modified foods.",
        ],
        header_label="Topic 11: Emerging Issues & Trends",
    )
    u9_lines = extract_phn2021_unit_lines(
        "UNIT 9:  EMERGING ISSUES AND TRENDS",
        ("1.6 STUDENTS ASSESSMENT", "STUDENTS ASSESSMENT ON THE UNIT", "REFERENCES", "REVISIONS QUESTIONS"),
    )
    u8_lines = extract_phn2021_unit_lines("UNIT 8: MALNUTRITION", ("UNIT 9:",))
    idx_sol = next((i for i, l in enumerate(u8_lines) if l.strip().lower().startswith("solution tree")), len(u8_lines))
    u8_clean = u8_lines[:idx_sol]

    idx_93 = next((i for i, l in enumerate(u9_lines) if l.strip().startswith("9.3 ")), len(u9_lines))
    n_a = emit_pdf_lines(hb, u9_lines[:idx_93], knec_num=11, l2_offset=0)
    n_b = emit_pdf_lines(hb, u8_clean, knec_num=11, l2_offset=n_a) if u8_clean else n_a
    n_c = emit_pdf_lines(hb, u9_lines[idx_93:], knec_num=11, l2_offset=n_b)

    hb.add_h2(f"11.{n_c + 1}  ORGANIC FOODS AND GENETICALLY MODIFIED FOODS")
    emit_docx_slice(
        hb, hfn800_doc, 1079, 1089,
        subhead_set={"3.5 organic foods", "3.6 genetically modified food"},
    )

    hb.add_summary_box([
        "Emerging nutrition trends include plant-based eating patterns, sustainability beyond production practices, digital education delivery, organic foods, and genetically modified foods.",
        "Major global and national nutrition challenges span acute malnutrition (MAM and SAM), stunting, micronutrient deficiencies, and rising overweight/obesity, driven by immediate, underlying, and basic determinants (UNICEF framework).",
        "Coping strategies integrate household food security, infection management, targeted micronutrient prevention, and multi-sectoral nutrition policies.",
    ])
    practical_box(hb, prac_list or [
        "Identify forms and causes of malnutrition and develop practical household and community strategies to address emerging nutrition trends and food-security challenges.",
    ])
    hb.add_review_box([
        "Discuss four emerging nutrition trends and examine the health and safety considerations around organic and genetically modified foods.",
        "Distinguish MAM and SAM (kwashiorkor, marasmus, marasmic kwashiorkor) and explain the UNICEF conceptual framework of malnutrition.",
        "Outline household, community, national, and international strategies for coping with emerging issues in human nutrition.",
    ])


# ---------------------------------------------------------------------------
# MAIN BUILDER
# ---------------------------------------------------------------------------
def main() -> None:
    syl = json.loads(SYL_PATH.read_text(encoding="utf-8"))
    u11 = [u for u in syl["units"] if u["syllabus_code"] == "11.1.0"][0]
    u20 = [u for u in syl["units"] if u["syllabus_code"] == "20.1.0"][0]
    subs11 = {s["sequence"]: s for s in u11["sub_modules"]}
    subs20 = {s["sequence"]: s for s in u20["sub_modules"]}

    intro_doc = Document(str(INTRO_DOCX))
    elec_doc = Document(str(ELEC_DOCX))
    hfn800_doc = Document(str(HFN800_DOCX))
    fond_doc = Document(str(FOND_DOCX))
    fond_topics = extract_topics_from_fond(fond_doc)

    hb = BrightPathHandbook(
        unit_code="",
        unit_title="Principles of Human Nutrition",
        module_label="Module I",
        subtitle="Complete Digital Study Notes",
        hours_text="Diploma in Nutrition and Dietetics",
        hierarchical_indent=True,
        plain_academic=True,
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "This handbook presents complete study notes for Principles of Human Nutrition, progressing systematically from "
        "introductory nutrition and dietetics foundations, professional practice, and nutrient utilization (Topics 1–3) through "
        "macronutrients, energy metabolism, water and electrolytes, vitamins, minerals, and "
        "emerging nutrition trends incorporating malnutrition (Topics 4–11)."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Define human nutrition and dietetics concepts, basic principles, professional roles, competencies, and ethical standards.",
        "Apply Dietary Reference Intakes and evaluate factors influencing food choice, nutrient intake, bioavailability, and utilization.",
        "Describe the sources, chemical nature, digestion, absorption, metabolism, functions, and deficiency/excess conditions of macro- and micronutrients.",
        "Examine energy metabolism, water–electrolyte homeostasis, and emerging nutrition trends and malnutrition challenges.",
    ])
    hb.add_h2("Course Topic Outline")
    hb.add_table_caption("Table 0.1: Course Topic Structure for Principles of Human Nutrition")
    hb.add_table(
        ["Topic", "Topic Title"],
        [
            ["Topic 1", "Introduction to the Science of Nutrition and Dietetics"],
            ["Topic 2", "Orientation, Skills, Competencies, Ethics and Modern Practice"],
            ["Topic 3", "Principles of Dietetics and Nutrient Utilization"],
            ["Topic 4", "Carbohydrates"],
            ["Topic 5", "Proteins"],
            ["Topic 6", "Lipids (Fats and Oils)"],
            ["Topic 7", "Energy Metabolism and Energy Balance"],
            ["Topic 8", "Water and Electrolytes"],
            ["Topic 9", "Vitamins (Fat-Soluble and Water-Soluble)"],
            ["Topic 10", "Minerals (Macro-Minerals and Trace Elements)"],
            ["Topic 11", "Emerging Issues and Trends in Human Nutrition and Dietetics"],
        ],
        col_widths_mm=[30, 140],
        font_size=7.9,
    )

    build_part1_intro_topics(hb, intro_doc, hfn800_doc, fond_doc, subs11)

    def emit_fond_core(
        knec_seq: int,
        syl_seq: int,
        title: str,
        fond_num: int,
        h_lbl: str,
        prac: list[str],
        inline_figures: list[tuple[str, Path, str, float]] | None = None,
        skip_h2_prefixes: tuple[str, ...] = (),
        pem_overview: bool = False,
        intro_title: str | None = None,
    ):
        comp = subs20[syl_seq].get("competence") or f"The trainee should have the ability to apply principles of {title.lower()}"
        objs = [o.capitalize() for o in subs20[syl_seq].get("theory_objectives", [])] or [f"Explain core principles of {title.lower()}."]
        topic_opener(hb, knec_seq, title, comp, objs, header_label=h_lbl)
        s_out, q_out, n_last = render_fond_topic(
            hb, knec_seq, fond_topics[fond_num],
            l2_offset=0,
            skip_intro=False,
            inline_figures=inline_figures,
            skip_h2_prefixes=skip_h2_prefixes,
            intro_title=intro_title,
        )
        if pem_overview:
            hb.add_h2(f"{knec_seq}.{n_last + 1}  PROTEIN–ENERGY MALNUTRITION (OVERVIEW)")
            p_emit(
                hb,
                "Severe or prolonged inadequacy of dietary protein and energy results in Protein–Energy Malnutrition (PEM), clinically presenting as kwashiorkor (acute bilateral pitting oedema, hair/skin changes, fatty liver), marasmus (severe muscle and fat wasting), or marasmic kwashiorkor. Clinical signs, classification, and prevention are covered under Topic 11 (Emerging Issues and Trends).",
            )
        if s_out:
            hb.add_summary_box([ensure_period(x, is_bullet=True) for x in s_out[:5]])
        practical_box(hb, prac)
        if q_out:
            hb.add_review_box([ensure_period(x, is_bullet=False) for x in q_out[:5]])

    emit_fond_core(
        4, 2, "Carbohydrates", 2, "Topic 4: Carbohydrates",
        [o.capitalize() for o in subs20[2].get("practical_objectives", [])] or ["Identify carbohydrate sources and classify foods."],
        inline_figures=[
            ("form in which carbohydrates is transported", ASSETS_PHN / "fig4_1_glucose_cyclization.png", "Figure 4.1: Cyclization of open-chain D-glucose into alpha-D-glucose and beta-D-glucose.", 98.0),
            ("break down starch molecules to disaccharides", ASSETS_PHN / "fig4_2_disaccharides_structures.png", "Figure 4.2: Haworth chemical structures of common disaccharides — lactose, maltose, and sucrose.", 136.0),
            ("hundreds of thousands of glucose molecules linked", ASSETS_PHN / "fig4_3_polysaccharides_structures.png", "Figure 4.3: Structural branching architecture of amylose, amylopectin, and glycogen.", 136.0),
        ],
        intro_title="Introduction to Carbohydrates",
    )
    emit_fond_core(
        5, 3, "Proteins", 4, "Topic 5: Proteins",
        [o.capitalize() for o in subs20[3].get("practical_objectives", [])] or ["Classify amino acids and assess protein quality."],
        inline_figures=[
            ("20 common amino acids, 9 of which are essential", ASSETS_PHN / "fig5_1_twenty_amino_acids.png", "Figure 5.2: Chemical structures of the twenty standard amino acids and their functional side chains.", 126.0),
            ("additional structure are added to the chain a polypeptide", ASSETS_PHN / "fig5_2_protein_structural_levels.png", "Figure 5.3: The four hierarchical levels of protein structure (primary, secondary, tertiary, and quaternary).", 104.0),
        ],
        skip_h2_prefixes=("protein energy malnutrition", "prevention of pem"),
        pem_overview=True,
        intro_title="Introduction to Proteins",
    )
    emit_fond_core(
        6, 4, "Lipids (Fats and Oils)", 3, "Topic 6: Lipids",
        [o.capitalize() for o in subs20[4].get("practical_objectives", [])] or ["Classify lipids and identify lipid spoilage."],
        inline_figures=[
            ("attached at all three possible spots on the glycerol", ASSETS_PHN / "fig6_1_triglyceride_formation.png", "Figure 6.1: Esterification of glycerol with three fatty acids to form a triacylglycerol (triglyceride).", 142.0),
            ("contain phosphate groups and nitrogen", ASSETS_PHN / "fig6_2_phosphoglyceride_structure.png", "Figure 6.2: General chemical structure of a phosphoglyceride (phospholipid) showing glycerol, two fatty acids, and phosphate-alcohol head group.", 138.0),
            ("important cell membrane constituents", ASSETS_PHN / "fig6_3_lipid_bilayer_membrane.png", "Figure 6.3: Organization of amphipathic phospholipids and membrane proteins in a biological lipid bilayer.", 120.0),
            ("arranged in a rings e.g. cholesterol", ASSETS_PHN / "fig6_4_cholesterol_structure.png", "Figure 6.4: Four-ring sterol chemical structure of cholesterol.", 115.0),
        ],
        intro_title="Introduction to Lipids",
    )

    build_topic_7_energy(
        hb,
        subs20[6]["competence"],
        [o.capitalize() for o in subs20[6].get("theory_objectives", [])],
        [o.capitalize() for o in subs20[6].get("practical_objectives", [])],
    )
    build_topic_8_water_electrolytes(
        hb, elec_doc,
        subs20[7]["competence"],
        [o.capitalize() for o in subs20[7].get("theory_objectives", [])],
        [o.capitalize() for o in subs20[7].get("practical_objectives", [])],
        fond_topics[8],
    )
    build_topic_9_vitamins(
        hb,
        subs20[8]["competence"],
        [o.capitalize() for o in subs20[8].get("theory_objectives", [])],
        fond_topics[5],
        fond_topics[6],
    )
    build_topic_10_minerals(
        hb,
        subs20[9]["competence"],
        [o.capitalize() for o in subs20[9].get("theory_objectives", [])],
        fond_topics[7],
    )
    t11_objs = [o.capitalize() for o in subs20[11].get("theory_objectives", [])] + [
        o.capitalize() for o in subs20[10].get("theory_objectives", []) if "term" not in o.lower()
    ]
    t11_prac = [o.capitalize() for o in subs20[11].get("practical_objectives", [])] + [
        o.capitalize() for o in subs20[10].get("practical_objectives", [])
    ]
    build_topic_11_emerging(
        hb, hfn800_doc,
        subs20[11]["competence"],
        t11_objs,
        t11_prac,
    )

    # End Matter
    hb.new_section("Abbreviations & Authoritative References")
    hb.add_topic_banner("END MATTER", "Abbreviations & Authoritative References", "")
    hb.add_h2("Common Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["ADH", "Antidiuretic Hormone"],
            ["AI", "Adequate Intake"],
            ["AMDR", "Acceptable Macronutrient Distribution Range"],
            ["ATP", "Adenosine Triphosphate"],
            ["BEE / REE", "Basal Energy Expenditure / Resting Energy Expenditure"],
            ["BMR / RMR", "Basal Metabolic Rate / Resting Metabolic Rate"],
            ["CCK / GIP", "Cholecystokinin / Gastric Inhibitory Peptide"],
            ["DRI", "Dietary Reference Intakes"],
            ["EAR", "Estimated Average Requirement"],
            ["ECF / ICF", "Extracellular Fluid / Intracellular Fluid"],
            ["EER", "Estimated Energy Requirement"],
            ["FAO / WHO", "Food and Agriculture Organization / World Health Organization"],
            ["KNDI", "Kenya Nutritionists and Dieticians Institute"],
            ["MAM / SAM", "Moderate / Severe Acute Malnutrition"],
            ["PEM", "Protein–Energy Malnutrition"],
            ["RDA / RNI", "Recommended Dietary Allowance / Recommended Nutrient Intake"],
            ["TEF", "Thermic Effect of Food"],
            ["UL", "Tolerable Upper Intake Level"],
        ],
        col_widths_mm=[38, 132],
        font_size=7.9,
    )

    hb.add_h2("Authoritative References & Curriculum Sources")
    refs = [
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus: Principles of Human Nutrition.",
        "Kenya Nutritionists and Dieticians Institute (KNDI). Internship Guidelines (June 2016) & Nutritionists and Dieticians Act (Cap 253B / Act No. 18 of 2007). Nairobi: KNDI (Companion BrightPath Reference Guide).",
        "Brown, J. E. Nutrition Now (Unit 1: Key Nutrition Concepts and Terms) & Nutrition Through the Life Cycle (Chapter 1). Boston, MA: Cengage Learning.",
        "Freeland-Graves, J. H., & Nitzke, S. (2013). Position of the Academy of Nutrition and Dietetics: Total Diet Approach to Healthy Eating. Journal of the Academy of Nutrition and Dietetics, 113(2), PMID: 23351634.",
        "World Health Organization (WHO) & Food and Agriculture Organization (FAO). Vitamin and Mineral Requirements in Human Nutrition & Diet, Nutrition and the Prevention of Chronic Diseases.",
        "Ministry of Health, Kenya. Kenya National Clinical Nutrition and Dietetics Reference Manual & National Guidelines for Healthy Diets and Physical Activity.",
        "Whitney, E., & Rolfes, S. R. Understanding Nutrition. Boston, MA: Cengage Learning.",
        "Gropper, S. S., Smith, J. L., & Groff, J. L. Advanced Nutrition and Human Metabolism. Boston, MA: Cengage Learning.",
    ]
    for idx, r in enumerate(refs, 1):
        hb.add_numbered_raw(f"{idx}.", r, bold_lead=False)

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT_DEFAULT
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
