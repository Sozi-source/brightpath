"""Canvas IMSCC-to-BrightPath compiler for KNEC 27.2.0 Nutrition in the Lifespan.

Uses the FULL, authentic, rich Canvas lecture series (`wk01–wk13`, ~42,000 words!)
linked in `course_settings/module_meta.xml` — NOT the condensed `nbn*` summary sheets.
Also embeds all 5 crisp monochrome WHO lactation & infant-reflex diagrams right inside
their matching Topic 5 subsections (4B.3.1, 4B.3.2, 4C.3.1), places the full bibliography
(`ref-references.html`) in End Matter, and strips emojis, inline `(Author, Year)` citations,
`CAT 1`, `Final Exam`, `Instructor Notes`, and per-lecture `Sources cited` blocks.
"""

from __future__ import annotations

import json
import re
import sys
import zipfile
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
IMSCC = ROOT / "canvas" / "nutrition-in-the-lifespan-export (1).imscc"
ASSETS_LS = ROOT / "POLISHED NOTES" / "_assets" / "lifespan"
ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"

EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U00002300-\U000023FF"
    "\U0000FE0F"
    "\U0000200D"
    "\u2139"
    "]+",
    flags=re.UNICODE,
)

INLINE_AUTHOR_YEAR_RE = re.compile(
    r"\s*\((?:(?:de|van|von|la|di|el)\s+)?(?:[A-Z][A-Za-z/&’'–\-.\s]+?(?:\s+et\s+al\.)?,\s*(?:19|20)\d{2}[a-z]?(?:\s*;\s*|\s*,\s*)?)+\)"
)


def strip_emoji(s: str) -> str:
    return re.sub(r"\s+", " ", EMOJI_RE.sub("", s)).strip()


TONE_FIXES = [
    ("This lecture opens the unit. It gives you the vocabulary, the nutrient requirements and the life stages that every later lecture builds on.",
     "This opening topic introduces the key terms, nutrient requirements, and life stages that underpin all subsequent topics."),
    ("In Week 8 you studied the nutrient requirements and development of pre-schoolers. This lecture turns to",
     "Building on the nutrient requirements and development of pre-schoolers, this section examines"),
    ("In Part A you studied the physiological changes and the nutrient requirements of older adults. This lecture turns to",
     "Building on the physiological changes and nutrient requirements of older adults, this section examines"),
    ("This lecture brings the whole unit together by looking at",
     "This concluding topic brings the unit together by examining"),
    ("This lecture explains", "This section explains"),
    ("This lecture introduces", "This section introduces"),
    ("This lecture sets out", "This section sets out"),
    ("This lecture defines", "This section defines"),
    ("This lecture covers", "This section covers"),
    ("follow in Week 4.", "follow in the next section and Topic 5."),
    ("as described in Week 4,", "as described in Topic 5,"),
    ("across the life stages you", "across the life stages covered in this unit."),
    ("the giving of other foods and liquids in addition to breast milk when breast milk alone is no longer enough, which is from six months of age.",
     "the process of introducing other nutritious foods and liquids alongside breast milk when breast milk alone is no longer sufficient to meet the infant’s nutritional requirements (starting at 6 months of age)."),
    ("the giving of other foods and liquids in addition to breast milk when breast milk alone is no longer enough to meet the child’s needs.",
     "the process of introducing other nutritious foods and liquids alongside breast milk when breast milk alone is no longer sufficient to meet the infant’s nutritional requirements (starting at 6 months of age)."),
    ("Geneva: WHO. report on professional responses", "Geneva: WHO."),
    # Standardize informal "carer" -> formal "caregiver"
    ("another carer’s chest", "another caregiver’s chest"),
    ("the carer responds", "the caregiver responds"),
    ("the carer decides", "the caregiver decides"),
    ("a carer", "a caregiver"),
    # Upgrade all 9 flagged 8A.3 definitions to formal WHO / UNICEF / PAHO / FAO textbook standards
    ("the foods and liquids given alongside breast milk during this period.",
     "nutrient- and energy-dense solid, semi-solid, and liquid foods (locally prepared or manufactured) provided alongside breast milk from 6 to 23 months of age as a transition to family foods."),
    ("the feeding of children from birth to 23 months.",
     "the set of recommended feeding practices — including early initiation of breastfeeding, exclusive breastfeeding for the first 6 months, timely and appropriate complementary feeding from 6 months, and continued breastfeeding up to 2 years or beyond — that promote optimal growth, health, and development in children aged 0 to 23 months."),
    ("feeding in which the child signals hunger and fullness and the caregiver responds promptly and appropriately, with patience, encouragement and no force.",
     "a reciprocal feeding practice in which the child communicates hunger and satiety cues and the caregiver responds promptly, supportively, and developmentally appropriately, with patience and encouragement and without coercion or distraction."),
    ("feeding that responds to the infant’s signs of hunger and fullness, with patience, eye contact and talking, and without force.",
     "a reciprocal feeding practice in which the infant communicates hunger and satiety cues and the caregiver responds promptly and supportively, with eye contact, patience, and encouragement and without force."),
    ("the amount of energy in a given weight of food, for example kilocalories per gram.",
     "the amount of metabolizable energy supplied per unit weight or volume of food, typically expressed as kilocalories per gram (kcal/g) or kilojoules per gram (kJ/g)."),
    ("the number of different food groups a child eats.",
     "a qualitative measure of food consumption reflecting access to a variety of foods and serving as a proxy for micronutrient adequacy, assessed by the number of distinct food groups consumed over a reference period (typically the previous 24 hours)."),
    ("eating from at least 5 of 8 food groups during the previous day, for children aged 6 to 23 months.",
     "the proportion of children aged 6 to 23 months who consumed foods and beverages from at least 5 of 8 defined food groups during the previous day (breast milk; grains, white roots, tubers, and plantains; pulses, nuts, and seeds; dairy products; flesh foods; eggs; vitamin A-rich fruits and vegetables; and other fruits and vegetables)."),
    ("an adequate diversity and meal frequency for the child’s age and breastfeeding status, with at least two milk feeds for non-breastfed children.",
     "a composite indicator measuring the proportion of children aged 6 to 23 months who met both minimum dietary diversity and minimum meal frequency during the previous day, with non-breastfed children also receiving at least two milk feeds."),
    ("the slowing of growth so that a child falls below the expected growth curve.",
     "a slower-than-expected rate of gain in weight or length/height for age and sex, reflected by downward crossing of growth-chart centiles or declining z-scores, indicating acute or chronic nutritional inadequacy or illness."),
    ("the period from conception to 24 months, within which growth faltering is greatest and the effects of undernutrition are largely permanent.",
     "the developmental period spanning from conception to 24 months of age (270 days of pregnancy plus 730 days of infancy and early childhood), during which linear growth and brain development are most rapid and the consequences of undernutrition are largely irreversible."),
    # Upgrade other casual/informal definitions across Topics 6, 8B, 9B, 10, 12A
    ("care of a small baby in continuous skin-to-skin contact on the mother’s or another caregiver’s chest, with exclusive breastfeeding and early discharge with support.",
     "a WHO-recommended method of care for preterm and low-birth-weight infants comprising continuous skin-to-skin contact with the mother or caregiver, exclusive breastfeeding, and early discharge with structured follow-up."),
    ("a child aged 25 to 59 months, which is a little over two years to just under five years.",
     "a young child aged 25 to 59 months (between 2 and 5 years of age), characterized by slower linear growth than infancy and developing autonomy in eating."),
    ("the desire to eat, which varies with the child’s growth, activity, health and mood.",
     "the psychological desire to eat, regulated by physiological hunger cues, growth rate, physical activity, health status, and environmental influences."),
    ("a small planned eating occasion between meals.",
     "a small, nutrient-dense eating occasion scheduled between main meals to help meet daily energy and micronutrient requirements."),
    ("foods that a child can pick up and eat without a spoon.",
     "soft, bite-sized foods that a child can grasp independently to practise self-feeding and fine-motor coordination."),
    ("older adolescents and young adults. The definition varies by country and organisation.",
     "persons aged 15 to 24 years under the United Nations definition (Kenya’s Constitution defines youth as ages 18 to 34 years)."),
    ("the gradual decline in the structure and function of the body over time.",
     "a progressive, irreversible biological process characterized by declining physiological reserve and organ function over time."),
    ("the use of many medicines at the same time.",
     "the concurrent use of five or more prescription or over-the-counter medications, increasing the risk of drug–nutrient interactions, anorexia, and adverse effects."),
    ("how a person sees and feels about his or her own body.",
     "a person’s perceptions, thoughts, and feelings regarding their physical appearance, body shape, and size."),
    ("the months before a pregnancy. A woman’s weight, nutrient stores and diet at conception influence the course of pregnancy and the health of the baby.",
     "the reproductive period preceding conception, during which maternal and paternal health, body composition, and nutrient stores influence fertility, embryogenesis, and pregnancy outcomes."),
    ("the period from conception to birth, during which the embryo and foetus grow in the uterus.",
     "the physiological state of carrying a developing embryo or foetus within the uterus from conception (fertilization) until delivery, typically lasting approximately 40 weeks from the first day of the last menstrual period."),
    ("the length of pregnancy. It is counted from the first day of the last menstrual period and lasts about 40 weeks.",
     "the duration of pregnancy, conventionally measured from the first day of the last menstrual period (LMP) to birth (approximately 280 days or 40 completed weeks)."),
    ("pregnancy is divided into three parts. The first trimester lasts to the end of week 13, the second from week 14 to week 27, and the third from week 28 to birth.",
     "the three clinical phases of pregnancy: first trimester (weeks 1–13), second trimester (weeks 14–27), and third trimester (week 28 to delivery)."),
    ("the weight a woman gains during pregnancy.",
     "the total increase in maternal body weight from conception to delivery, reflecting foetal, placental, amniotic, blood-volume, uterine, breast, and maternal fat accretion."),
    ("the regular health care given to a pregnant woman to monitor and protect the health of mother and baby.",
     "systematic medical, nutritional, and educational care provided throughout pregnancy to promote maternal well-being, monitor foetal growth, and prevent or manage complications (WHO recommends at least eight contacts)."),
    ("the time after delivery. The first six weeks, when the mother’s body returns to the non-pregnant state, is called the puerperium.",
     "the period immediately following childbirth through 6 weeks (42 days), during which maternal reproductive and physiological systems return toward the non-pregnant state (also termed the puerperium)."),
    ("a newborn baby, and the first 28 days of life.",
     "a newborn infant from birth through the first 28 completed days of life."),
    ("a baby in the first 28 days of life.",
     "a newborn infant from birth through the first 28 completed days of life."),
    ("a child under one year of age.",
     "a child from birth up to 12 completed months of age (0–11 months)."),
    ("a child from birth to 12 months.",
     "a child from birth through 12 completed months of age."),
    ("a birth weight below 2,500 g, whatever the length of pregnancy.",
     "a birth weight of less than 2,500 g regardless of gestational age (WHO definition)."),
    ("birth before 37 completed weeks of pregnancy.",
     "a live birth occurring before 37 completed weeks of gestation (WHO definition)."),
    ("the period of milk production after birth. It makes a sustained extra demand on the mother’s energy and nutrient supply.",
     "the physiological process of synthesis and secretion of breast milk by the mammary glands following childbirth, stimulated by prolactin and oxytocin."),
    # Standard medical / WHO / Dorland's / Nelson definitions across Topics 1, 2, 3B, 6, 8B, 10, 12A
    ("an increase in the size of the body or its parts, through more cells and larger cells.",
     "an irreversible increase in the physical size and mass of the body or its parts, resulting from cellular proliferation (hyperplasia) and enlargement (hypertrophy), measurable by weight, length or height, and head circumference."),
    ("an increase in the size of the body, measured as weight, length and head circumference.",
     "an irreversible increase in the physical size and mass of the body or its parts, resulting from cellular proliferation (hyperplasia) and enlargement (hypertrophy), measurable by weight, length or height, and head circumference."),
    ("the increase in function and skill as tissues and organs mature.",
     "the progressive acquisition and maturation of physiological, motor, cognitive, emotional, and social functions and skills as tissues, organs, and the nervous system mature."),
    ("a gain in skills and function, such as movement, vision, speech and social response.",
     "the progressive acquisition and maturation of physiological, motor, cognitive, emotional, and social functions and skills as tissues, organs, and the nervous system mature."),
    ("undernutrition and overweight or obesity occurring together in the same population or household.",
     "the coexistence of undernutrition (wasting, stunting, underweight, or micronutrient deficiencies) alongside overweight, obesity, or diet-related non-communicable diseases within the same individual, household, or population across the life course."),
    ("the successive stages of life from conception to old age. Nutrition at one stage affects health at later stages and, through the mother, the health of the next generation.",
     "the sequential biological and developmental stages from conception to death, in which nutritional exposures at each stage influence health outcomes in subsequent stages and across generations."),
    ("a skill that most children reach at about an expected age.",
     "an age-linked functional skill or physical capability (gross motor, fine motor, language, or social-emotional) achieved by the majority of healthy children within a recognized normal age range."),
    ("the death of a woman during pregnancy or within 42 days of the end of pregnancy, from any cause related to or made worse by pregnancy or its management, but not from accidental or incidental causes.",
     "the death of a woman while pregnant or within 42 days of termination of pregnancy, irrespective of duration and site, from any cause related to or aggravated by the pregnancy or its management, excluding accidental or incidental causes (WHO ICD definition)."),
    ("the number of deaths per 1,000 live births before 28 days, before one year and before five years of age.",
     "the probability of dying per 1,000 live births before 28 completed days (neonatal), before 1 year (infant), and before 5 years of age (under-five)."),
    ("the spontaneous loss of a pregnancy before the foetus can survive outside the womb. It is usually defined as loss before 20 weeks, although definitions vary.",
     "the spontaneous loss of a clinical pregnancy before the foetus attains viability (commonly defined as prior to 20 completed weeks of gestation)."),
    ("gravidity is the number of times a woman has been pregnant. Parity is the number of pregnancies that reached a viable gestational age.",
     "gravidity is the total number of confirmed pregnancies a woman has had regardless of outcome; parity is the number of pregnancies carried to viable gestational age."),
    ("an agent such as a drug, chemical, infection or nutrient excess that can cause birth defects.",
     "any physical, chemical, infectious, or nutritional agent capable of disrupting embryonic or foetal development and causing congenital anomalies (birth defects)."),
    ("a birth weight below the 10th percentile for the length of pregnancy.",
     "an infant whose birth weight falls below the 10th percentile for gestational age and sex according to standard intrauterine growth charts."),
    ("the age of a preterm baby counted from the expected date of birth rather than the actual date, used when assessing growth and development.",
     "the chronological age of a preterm infant minus the number of weeks born before 40 completed weeks of gestation, used when assessing growth and developmental milestones."),
    ("an adverse reaction to a food in which the immune system is involved.",
     "an adverse, reproducible immune-mediated reaction to a specific food protein (IgE-mediated, non-IgE-mediated, or mixed), distinct from non-immune food intolerance."),
    ("the time of fastest growth in height. It occurs at about 11 to 12 years in girls and about 13 to 14 years in boys.",
     "the period of maximum rate of linear growth in stature during the adolescent growth spurt (approximately 11–12 years in girls and 13–14 years in boys)."),
    ("the first menstrual period.",
     "the first occurrence of menstruation in an adolescent female, marking the onset of reproductive potential."),
    ("the highest bone mass a person reaches. Most of it is built by the end of adolescence.",
     "the maximum bone mineral content and density accrued during growth and maturation, largely achieved by late adolescence to early adulthood."),
    ("a serious disturbance of eating behaviour and thoughts about body weight and shape, such as anorexia nervosa or bulimia nervosa.",
     "a clinically diagnosable psychiatric condition characterized by persistent, severe disturbance in eating behaviours and distressing thoughts regarding body weight and shape (such as anorexia nervosa, bulimia nervosa, or binge-eating disorder)."),
    ("a muscle disease in which muscle strength is low and is confirmed by low muscle quantity or quality.",
     "a progressive, generalized skeletal muscle disorder characterized by accelerated loss of muscle mass, strength, and physical function, increasing the risk of falls, frailty, and mortality."),
    ("the loss of appetite and food intake that occurs in older age, which may lead to unintended weight loss.",
     "a physiological and pathological reduction in appetite and energy intake associated with advancing age, contributing to unintentional weight loss and protein-energy malnutrition."),
    ("difficulty in swallowing.",
     "difficulty or impairment in swallowing liquids, solids, or saliva during the oral, pharyngeal, or esophageal phases of swallowing, increasing the risk of choking, aspiration pneumonia, dehydration, and malnutrition."),
    ("a state of reduced reserve and resistance to illness and stress. It is commonly recognised by unintended weight loss, exhaustion, weakness, slow walking and low physical activity.",
     "a clinically recognizable state of increased vulnerability resulting from age-associated decline in physiological reserve across multiple organ systems, typically identified by unintended weight loss, exhaustion, weakness, slow gait speed, and low physical activity."),
    # Scientific breast-milk definitions (Krause NCP p. 308 & Egerton FOND 121)
    ("the milk of the first days. It is small in volume and rich in protein, immunoglobulin A, lactoferrin and white blood cells.",
     "the thick, yellowish first secretion produced during the first 2–5 days postpartum (lactogenesis I). Compared with mature milk, colostrum has higher protein, immunoglobulins (notably secretory IgA), lactoferrin, leukocytes, fat-soluble vitamins, antioxidants, sodium, potassium, chloride, and zinc, and lower fat and lactose; it facilitates passage of meconium and provides passive immunity."),
    ("bridges colostrum and mature milk, which is established from about two weeks.",
     "white, creamy milk produced during lactogenesis II (approximately days 2–5 to 10–14 postpartum) as milk volume increases sharply while immunoglobulin and protein concentrations fall and lactose, fat, and water-soluble vitamins rise toward mature-milk levels."),
    ("provides complete nutrition for the first six months. The main sugar is lactose, which the infant’s gut enzyme lactase digests.",
     "human milk established after approximately day 14 postpartum (~87% water, lactose as the predominant carbohydrate, ~50% of energy from lipids rich in essential fatty acids, and whey-predominant protein) that meets the complete nutritional requirements of a healthy full-term infant for the first 6 months."),
    ("foremilk, at the start of a feed, is watery and lower in fat. Hindmilk, at the end of a feed, is richer in fat and energy.",
     "foremilk, released at the onset of a breastfeed, has higher water, lactose, and water-soluble vitamin content to meet infant hydration needs; as breast emptying progresses, hindmilk becomes progressively richer in lipids, fat-soluble vitamins, and energy to promote satiety and weight gain."),
    ("the mother must be severely malnourished before the volume of milk and its fat content fall markedly. Giving other foods or fluids to the infant before six months reduces suckling and so reduces milk supply.",
     "total milk volume, macronutrients, and calcium remain stable across moderate dietary variations (falling markedly only in severe maternal malnutrition), whereas concentrations of water-soluble vitamins, vitamin A, and fatty-acid composition reflect maternal intake; introducing prelacteal feeds or liquids before 6 months decreases suckling stimulation and reduces milk supply."),
    ("the period of transition between childhood and adulthood. WHO defines it as the ages of 10 to 19 years.",
     "the transitional stage of growth and development between childhood and adulthood, accompanied by physiological, physical, biochemical, hormonal, and psychological changes (WHO defines adolescence as ages 10 to 19 years)."),
    ("the biological process of hormonal and physical change by which a child becomes sexually mature. It usually begins between about 8 and 13 years in girls and about 9 and 14 years in boys.",
     "the phase of hormonal secretion, adolescent growth spurt, and appearance of secondary sexual characteristics leading to reproductive maturity (typically averaging 9–13 years in girls and 12–16 years in boys)."),
    ("the organ that develops in the uterus to pass oxygen and nutrients to the foetus, remove its wastes and produce pregnancy hormones.",
     "a specialized organ of exchange comprising maternal and foetal components that develops in the uterus from week 3 of embryonic life to transfer oxygen and nutrients, remove wastes, produce pregnancy hormones, and account for approximately 0.7 kg of full-term weight gain."),
    ("there is no universal definition. The United Nations uses 60 years and above, and many high-income countries use 65 years and above. This unit uses 60 years and above.",
     "the United Nations defines older persons as aged 60 years and above, while many clinical texts use 65 years and above — subdivided into young-old (65–75 years), old-old (75–85 years), and oldest-old (over 85 years)."),
    ("every subsequent topic", "every subsequent topic"),
    ("vocabulary", "key terms"),
]


def clean_prose(s: str, strip_cites: bool = True) -> str:
    s = strip_emoji(s)
    if strip_cites:
        s = INLINE_AUTHOR_YEAR_RE.sub("", s)
    for bad, good in TONE_FIXES:
        if bad in s:
            s = s.replace(bad, good)
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    s = re.sub(r"\(\s*\)", "", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


class FullWeekHTMLParser(HTMLParser):
    def __init__(self, strip_cites: bool = True) -> None:
        super().__init__(convert_charrefs=True)
        self.strip_cites = strip_cites
        self.blocks: list[tuple[str, object]] = []
        self._in_body = False
        self._div_stack: list[bool] = []
        self._skip_depth = 0
        self._cur_tag: str | None = None
        self._buf: list[str] = []
        self._list_stack: list[tuple[str, list[str]]] = []
        self._in_table = False
        self._table_rows: list[list[str]] = []
        self._cur_row: list[str] | None = None
        self._cur_cell: list[str] | None = None

    def _flush(self, tag: str) -> None:
        raw = "".join(self._buf)
        self._buf = []
        txt = clean_prose(raw, strip_cites=self.strip_cites)
        if not txt:
            return
        tl = txt.lower()
        if tl in {
            "outline sub-topics on this page",
            "outline of this page",
            "note",
            "key point",
            "tip",
            "important",
            "clinical note",
            "by the end of this lecture, you should be able to:",
            "by the end of this unit, you should be able to:",
        }:
            return
        if re.match(r"^time:\s*\d+\s*hrs?", tl):
            return
        if "dhn 2302" in tl:
            return
        if re.match(r"^sources?\s*:?\s*$", tl):
            return
        if " • " in txt and not txt.startswith(("•", "UNIT")):
            return
        if tl.startswith("the definitions below are standard formulations used in the core nutrition textbooks"):
            return
        self.blocks.append((tag, txt))

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        ad = dict(attrs)
        if t == "body":
            self._in_body = True
            return
        if not self._in_body:
            return
        if t == "div":
            style = (ad.get("style") or "").lower()
            is_skip = (
                "linear-gradient" in style
                or "border-top:4px solid" in style
                or "background-color:#0284c7" in style
            )
            if is_skip:
                self._skip_depth += 1
            self._div_stack.append(is_skip)
            return
        if self._skip_depth > 0:
            return
        if t == "table":
            self._in_table = True
            self._table_rows = []
            return
        if self._in_table:
            if t == "tr":
                self._cur_row = []
            elif t in ("th", "td"):
                self._cur_cell = []
            return
        if t in ("ul", "ol"):
            self._list_stack.append((t, []))
            return
        if t == "li" and self._list_stack:
            self._cur_tag = "li"
            self._buf = []
            return
        if t in ("h1", "h2", "h3", "h4", "p"):
            self._cur_tag = t
            self._buf = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "body":
            self._in_body = False
            return
        if not self._in_body:
            return
        if t == "div" and self._div_stack:
            was_skip = self._div_stack.pop()
            if was_skip:
                self._skip_depth = max(0, self._skip_depth - 1)
            return
        if self._skip_depth > 0:
            return
        if self._in_table:
            if t in ("th", "td") and self._cur_cell is not None and self._cur_row is not None:
                self._cur_row.append(clean_prose("".join(self._cur_cell), strip_cites=self.strip_cites))
                self._cur_cell = None
            elif t == "tr" and self._cur_row is not None:
                if any(c for c in self._cur_row):
                    self._table_rows.append(self._cur_row)
                self._cur_row = None
            elif t == "table":
                self._in_table = False
                if self._table_rows:
                    self.blocks.append(("table", self._table_rows))
                self._table_rows = []
            return
        if t == "li" and self._list_stack:
            txt = clean_prose("".join(self._buf), strip_cites=self.strip_cites)
            self._buf = []
            if txt:
                self._list_stack[-1][1].append(txt)
            self._cur_tag = None
            return
        if t in ("ul", "ol") and self._list_stack:
            lt, items = self._list_stack.pop()
            if items:
                self.blocks.append((lt, items))
            return
        if t in ("h1", "h2", "h3", "h4", "p") and self._cur_tag == t:
            self._flush(t)
            self._cur_tag = None

    def handle_data(self, data: str) -> None:
        if not self._in_body or self._skip_depth > 0:
            return
        if self._in_table and self._cur_cell is not None:
            self._cur_cell.append(data)
        elif self._cur_tag is not None:
            self._buf.append(data)


def parse_wk_page(raw_html: str, strip_cites: bool = True) -> list[tuple[str, object]]:
    p = FullWeekHTMLParser(strip_cites=strip_cites)
    p.feed(raw_html)
    out: list[tuple[str, object]] = []
    skip_section = False
    for kind, val in p.blocks:
        if kind == "p" and re.search(r"\b(quick check|test yourself)\b", str(val), re.I):
            skip_section = True
            continue
        if kind in ("h2", "h3"):
            hl = str(val).lower()
            # Drop redundant per-lecture boilerplate headers whose content lives in topic_opener, End Matter, or basic Module I units
            if any(k in hl for k in [
                "lecture objectives", "unit objectives", "suggestions for further reading",
                "sources cited", "glossary", "answers to the self-test", "answers to self-test",
                "quick check", "test yourself", "check your understanding",
            ]):
                skip_section = True
                continue
            if "sources cited" in hl:
                break
            skip_section = False
        if skip_section:
            continue
        out.append((kind, val))
    return out


def split_long(txt: str, max_words: int = 62) -> list[str]:
    if len(txt.split()) <= max_words:
        return [txt]
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z])", txt) if s.strip()]
    if len(sents) <= 1:
        return [txt]
    chunks, cur, cw = [], [], 0
    for s in sents:
        sw = len(s.split())
        if cur and cw + sw > max_words:
            chunks.append(" ".join(cur))
            cur, cw = [s], sw
        else:
            cur.append(s)
            cw += sw
    if cur:
        chunks.append(" ".join(cur))
    return chunks


def _infer_style(h: str) -> str:
    ht = h.lower()
    if re.search(r"\b(problems?|risks?|complications?|challenges?|barriers?|limitations?|hazards?|avoid|deficienc|disadvantages?)\b", ht):
        return "dash"
    if re.search(r"\b(benefits?|advantages?|prevention|management|interventions?|counselling|solutions?|coping|tips|strategies?|roles?|practices?|guidelines?|goals?|summary|how to|why breastfeeding)\b", ht):
        return "check"
    if re.search(r"\b(types?|stages?|phases?|categories|sources?|factors?|determinants?|groups?|options?|components?|features?|mechanisms?|requirements?|changes?|functions?|glossary)\b", ht):
        return "diamond"
    return "dot"


def _col_widths(rows: list[list[str]], rail_mm: float = 170.0) -> list[float]:
    ncols = max(len(r) for r in rows)
    scores = [max(14.0, min(88.0, sum(len(r[c]) for r in rows if c < len(r)) / max(1, len(rows)))) for c in range(ncols)]
    tot = sum(scores)
    ws = [round(rail_mm * s / tot, 1) for s in scores]
    ws[-1] = round(ws[-1] + round(rail_mm - sum(ws), 1), 1)
    return ws


# Insert all 12 crisp labelled diagrams right inside their matching subsections!
DIAGRAM_HOOKS = [
    ("importance of nutrition in the lifespan", [
        ("fig1_1_first_1000_days.png", "Figure 1.1: The First 1,000 Days — critical window from conception through 24 months of age.", 166),
    ]),
    ("unicef framework of the causes of malnutrition", [
        ("fig2_1_unicef_framework.png", "Figure 2.1: UNICEF Conceptual Framework of the Determinants of Maternal and Child Malnutrition.", 168),
    ]),
    ("intergenerational nature of malnutrition", [
        ("fig2_2_intergenerational_cycle.png", "Figure 2.2: The intergenerational cycle of malnutrition and key intervention points to break it.", 152),
    ]),
    ("stages of pregnancy", [
        ("fig4_0_pregnancy_anatomy.jpg", "Figure 4.1: Cross-section anatomy of human pregnancy showing uterus, placenta, umbilical cord, amniotic sac, fluid, foetus, and cervix.", 112),
        ("fig4_1_pregnancy_trimesters.png", "Figure 4.2: Pregnancy trimesters and additional daily energy targets (Institute of Medicine, 2005).", 166),
    ]),
    ("anatomy of the breast", [
        ("breast_anatomy.png", "Figure 5.1: Cross-section anatomy of the human breast showing alveoli, ducts, areola, and Montgomery's glands.", 116),
    ]),
    ("physiology of lactation", [
        ("prolactin_reflex.png", "Figure 5.2: The prolactin (milk-production) reflex during suckling.", 114),
        ("oxytocin_reflex.png", "Figure 5.3: The oxytocin (milk-ejection / let-down) reflex.", 114),
    ]),
    ("positioning and attachment", [
        ("baby_reflexes.png", "Figure 5.4: Newborn rooting, sucking, and swallowing reflexes.", 116),
        ("good_poor_attachment.png", "Figure 5.5: Comparison of poor attachment (1) and good attachment (2) at the breast.", 122),
    ]),
    ("complementary feeding", [
        ("fig7_1_complementary_ladder.png", "Figure 7.1: WHO / Kenya IYCF complementary feeding progression from 6 to 24 months.", 166),
    ]),
    ("physiological changes in old age", [
        ("fig12_1_ageing_pathway.png", "Figure 12.1: Pathway linking physiological changes of ageing to malnutrition vulnerability and nutrition care.", 166),
    ]),
]


def extract_nbn_table(pages: dict[str, str], fname: str, tbl_idx: int) -> list[list[str]] | None:
    raw = pages.get(fname, "")
    if not raw:
        return None
    tbls = re.findall(r"<table\b.*?</table>", raw, re.I | re.S)
    if tbl_idx >= len(tbls):
        return None
    rows: list[list[str]] = []
    for tr in re.findall(r"<tr\b[^>]*>(.*?)</tr>", tbls[tbl_idx], re.I | re.S):
        cells = [
            clean_prose(re.sub(r"<[^>]+>", " ", c), strip_cites=True)
            for c in re.findall(r"<t[hd]\b[^>]*>(.*?)</t[hd]>", tr, re.I | re.S)
        ]
        if any(cells):
            rows.append(cells)
    return rows if len(rows) >= 2 else None


# Verified, aligned nutrient-requirement & stage tables extracted directly from the companion nbn* pages in the SAME export!
TABLE_HOOKS: list[tuple[str, list[tuple[str, str, int]]]] = [
    ("lifespan stages", [("Table 1.1: Summary of Lifespan Stages and Nutritional Significance", "nbn03-unit-1-2-life-cycle-stages-vulnerability-and-determinan.html", 0)]),
    ("nutrients that promote fertility", [("Table 3.1: Key Pre-Conception Nutrients and Recommendations", "nbn05-unit-3-pre-conception-nutrition.html", 1)]),
    ("stages of pregnancy", [("Table 4.1: Recommended Total and Weekly Weight Gain in Singleton Pregnancy", "nbn06-unit-4-1-foundations-body-changes-and-weight-gain.html", 3)]),
    ("nutrition requirements in pregnancy", [("Table 4.3: Daily Nutrient Requirements — Non-Pregnant vs. Pregnant Adults", "nbn08-unit-4-3-energy-and-macronutrient-needs-in-pregnancy.html", 1)]),
    ("nutrition requirements in lactation", [("Table 5.1: Daily Nutrient Requirements — Non-Pregnant vs. Lactating Women (19–50 y)", "nbn10-unit-5-1-anatomy-signs-of-enough-milk-and-requirements.html", 4)]),
    ("nutritional requirements from 6 to 24 months", [("Table 7.1: Daily Energy Needed from Complementary Foods (6–23 Months)", "nbn15-unit-7-nutrition-from-six-to-twenty-four-months.html", 2)]),
    ("complementary feeding", [("Table 7.2: Complementary Feeding Texture and Meal Frequency by Age", "nbn15-unit-7-nutrition-from-six-to-twenty-four-months.html", 4)]),
    ("nutritional requirements of pre-schoolers", [("Table 8.1: Key Daily Nutrient Requirements for Pre-Schoolers (1–3 y and 4–8 y)", "nbn16-unit-8-nutrition-of-pre-school-children.html", 1)]),
    ("nutrition requirements of the school-going child", [("Table 9.1: Key Daily Nutrient Requirements for School-Going Children (4–8 y and 9–13 y)", "nbn17-unit-9-nutrition-of-school-aged-children.html", 0)]),
    ("nutrition requirements during adolescence", [("Table 10.1: Key Daily Nutrient Requirements During Adolescence (9–18 y)", "nbn18-unit-10-1-adolescent-growth-and-requirements.html", 2)]),
    ("nutrient requirements for adults", [("Table 11.1: Key Daily Nutrient Requirements for Adults", "nbn20-unit-11-nutrition-in-adulthood.html", 2)]),
    ("nutrient requirements for the elderly", [("Table 12.1: Key Daily Nutrient Recommendations for Older Adults", "nbn22-unit-12-2-older-age-requirements-problems-and-care.html", 0)]),
]


def render_wk_blocks(
    hb: BrightPathHandbook,
    blocks: list[tuple[str, object]],
    seen_l2: set[str],
    all_pages: dict[str, str] | None = None,
    topic_num: int = 1,
    part_idx: int = 1,
    l2_counter: list[int] | None = None,
) -> tuple[int, int]:
    wc = 0
    tc = 0
    if l2_counter is None:
        l2_counter = [0]
    cur_style = "dot"
    in_review = False
    in_activity = False
    in_summary = False
    buf_items: list[str] = []
    placed_figs: set[str] = set()
    placed_tbls: set[str] = set()

    def flush_special() -> None:
        nonlocal in_review, in_activity, in_summary, buf_items
        if in_summary and buf_items:
            hb.add_summary_box([ensure_period(x, False) for x in buf_items[:6]])
        elif in_activity and buf_items:
            hb.add_callout(
                "PRACTICAL LEARNING ACTIVITIES",
                [f"• {ensure_period(x, True)}" for x in buf_items[:5]],
                accent_hex="092B68",
                fill_hex="F1F5F9",
                icon_path=ICON_PRAC,
            )
        elif in_review and buf_items:
            hb.add_review_box([ensure_period(x, False) for x in buf_items[:8]])
        buf_items = []
        in_review = in_activity = in_summary = False

    def maybe_insert_figs(heading_lower: str) -> None:
        nonlocal tc, wc
        for kw, fig_list in DIAGRAM_HOOKS:
            if kw in heading_lower:
                for fname, cap, w_mm in fig_list:
                    if fname not in placed_figs and (ASSETS_LS / fname).exists():
                        hb.add_figure(ASSETS_LS / fname, cap, width_mm=w_mm)
                        placed_figs.add(fname)
        if all_pages:
            for kw, tbl_list in TABLE_HOOKS:
                if kw in heading_lower:
                    for cap, fn, tidx in tbl_list:
                        key = f"{fn}:{tidx}"
                        if key in placed_tbls:
                            continue
                        rows = extract_nbn_table(all_pages, fn, tidx)
                        if rows:
                            ncols = max(len(r) for r in rows)
                            norm = [r + [""] * (ncols - len(r)) for r in rows]
                            hb.add_table_caption(cap)
                            hb.add_table(
                                norm[0],
                                norm[1:],
                                col_widths_mm=_col_widths(norm, 170.0),
                                font_size=7.4 if ncols >= 4 else 7.9,
                            )
                            tc += 1
                            wc += sum(len(c.split()) for r in norm for c in r)
                            placed_tbls.add(key)
                            # Add verified Egerton FOND 121 Table 9.2 right after IOM Pregnancy Weight Gain (Table 4.1)
                            if cap.startswith("Table 4.1:"):
                                hb.add_table_caption("Table 4.2: Typical Component Distribution of Full-Term Pregnancy Weight Gain")
                                hb.add_table(
                                    ["Component of Weight Gained", "Typical Weight (kg)"],
                                    [
                                        ["Infant birth weight", "3.5 kg"],
                                        ["Placenta", "0.7 kg"],
                                        ["Increased maternal blood volume", "1.8 kg"],
                                        ["Increased maternal extracellular fluid", "1.8 kg"],
                                        ["Increased uterine size", "1.0 kg"],
                                        ["Increase in breast size", "1.0–1.5 kg"],
                                        ["Amniotic fluid", "1.0 kg"],
                                        ["Maternal fat stores", "3.0–4.5 kg"],
                                    ],
                                    col_widths_mm=[118.0, 52.0],
                                    font_size=7.9,
                                )
                                tc += 1
                                wc += 40

    for kind, val in blocks:
        if in_summary or in_activity or in_review:
            if kind in ("ul", "ol"):
                buf_items.extend(val)
                continue
            elif kind == "p" and len(str(val)) > 8:
                buf_items.append(str(val))
                continue
            elif kind in ("h1", "h2", "h3", "h4"):
                flush_special()

        if kind in ("h1", "h2"):
            ht = str(val).strip().rstrip(":")
            if not ht:
                continue
            hl = ht.lower()
            if re.search(r"\bself-test questions\b|\breview questions\b", hl) and "answers" not in hl:
                in_review = True
                buf_items = []
                continue
            if re.search(r"\bactivity\b|\bactivities\b", hl) and len(ht.split()) <= 5:
                in_activity = True
                buf_items = []
                continue
            if re.search(r"\bsummary\b", hl) and len(ht.split()) <= 4:
                in_summary = True
                buf_items = []
                continue
            bare_hk = re.sub(r"^\d+[A-Z]?(?:\.\d+)*\s+", "", ht.upper()).strip()
            if bare_hk in seen_l2:
                if bare_hk in {"INTRODUCTION", "MEANING OF TERMS"} and part_idx >= 2:
                    bare_hk = "APPLIED CONCEPTS AND MANAGEMENT" if bare_hk == "INTRODUCTION" else "ADDITIONAL CLINICAL TERMS"
                else:
                    continue
            if bare_hk in seen_l2:
                continue
            seen_l2.add(bare_hk)
            l2_counter[0] += 1
            hb.add_h2(f"{topic_num}.{l2_counter[0]}  {bare_hk}")
            if bare_hk == "MEANING OF TERMS" and topic_num == 1:
                hb.add_para(
                    "Foundational terms (food, nutrient classes, energy, nutritional status, and malnutrition) are covered in Principles of Human Nutrition and Introduction to Nutrition. Key lifespan-specific terms are defined below."
                )
            cur_style = _infer_style(ht)
            wc += len(ht.split())
            maybe_insert_figs(bare_hk.lower())
        elif kind in ("h3", "h4"):
            ht = re.sub(r"^\d+[A-Z]?(?:\.\d+)*\s+", "", str(val).strip().rstrip(":")).strip()
            if not ht:
                continue
            if kind == "h3":
                if str(ht).strip().lower() in {"food and nutrients", "nutrition and nutritional status", "malnutrition"}:
                    continue
                hb.add_h3(ht)
            else:
                hb.add_h4(ht)
            cur_style = _infer_style(ht)
            wc += len(ht.split())
            maybe_insert_figs(ht.lower())
            maybe_insert_figs(ht.lower())
        elif kind == "p":
            txt = str(val).strip()
            if not txt:
                continue
            if re.match(r"^sources?:\s+", txt, re.I):
                continue
            if re.match(r"^(key point|note|tip|clinical note|important)\s*:?$", txt, re.I):
                continue
            if txt.lower() in {
                "food and nutrients",
                "nutrition and nutritional status",
                "malnutrition",
                "growth and the life cycle",
            }:
                continue
            for ch in split_long(txt, 62):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http"):
                    hb.add_para(m_def.group(2), bold_lead=m_def.group(1) + ":")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())
        elif kind == "ul":
            for it in val:
                it_s = str(it).strip()
                # Trim basic Module I repeated definitions inside Topic 1 (1.3 Meaning of Terms)
                if re.match(
                    r"^(Food|Nutrient|Essential nutrient|Classes of nutrients|Macronutrients|Micronutrients|"
                    r"Nutrient density|Bioavailability|Energy|Nutrition|Nutritional status|Nutritional requirement|"
                    r"Recommended intake|Malnutrition|Undernutrition|Overnutrition)\s*:",
                    it_s,
                    re.I,
                ):
                    continue
                # Drop redundant casual 1.5 stage bullets that duplicate Table 1.1 right above them!
                if re.match(
                    r"^(Preconception|Pregnancy|Lactation|Infancy\s*\(0\s*to\s*12|Toddler and pre-school|"
                    r"School age\s*\(6\s*to\s*12|Adolescence\s*\(10\s*to\s*19|Adulthood|Older age)\s*:",
                    it_s,
                    re.I,
                ) and "nbn03-unit-1-2-life-cycle-stages-vulnerability-and-determinan.html:0" in placed_tbls:
                    continue
                for p_it in split_long(ensure_period(it_s, True), 62):
                    hb.add_bullets([p_it], style=cur_style)
                    wc += len(p_it.split())
        elif kind == "ol":
            for idx, it in enumerate(val, 1):
                parts = split_long(ensure_period(it, True), 62)
                hb.add_numbered_raw(f"{idx}.", parts[0])
                for extra in parts[1:]:
                    hb.add_para(extra)
                wc += len(it.split())
        elif kind == "table":
            rows: list[list[str]] = val
            if len(rows) < 2:
                continue
            ncols = max(len(r) for r in rows)
            norm = [r + [""] * (ncols - len(r)) for r in rows]
            hb.add_table(norm[0], norm[1:], col_widths_mm=_col_widths(norm, 170.0), font_size=7.8 if ncols >= 4 else 8.1)
            tc += 1
            wc += sum(len(c.split()) for r in norm for c in r)

    flush_special()
    return wc, tc


def topic_opener(hb: BrightPathHandbook, num: int, title: str, competence: str, objectives: list[str]) -> None:
    hb.new_section(f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {competence.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.rstrip('.')}" + "." for o in objectives)
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "27.2.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    with zipfile.ZipFile(IMSCC) as z:
        pages = {
            Path(n).name: z.read(n).decode("utf-8", errors="ignore")
            for n in z.namelist()
            if n.startswith("wiki_content/") and n.endswith(".html")
        }

    hb = BrightPathHandbook(
        unit_code="27.2.0",
        unit_title="Nutrition in the Lifespan",
        module_label="Module II",
        subtitle="Complete Digital Lecture Notes",
        hours_text="66 Nominal Hours",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("MODULE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Nutrition in the Lifespan provides complete, student-friendly lecture notes covering changing nutritional "
        "requirements from preconception through pregnancy, lactation, infancy, childhood, adolescence, adulthood, "
        "and older age — aligned 1:1 with KNEC Diploma Unit 27.2.0."
    )
    hb.add_h2("General Objectives")
    hb.add_numbered([
        "Define core life-cycle nutrition terms, Dietary Reference Intakes, and drivers of vulnerability.",
        "Explain nutritional requirements and interventions for preconception, pregnancy, lactation, and infancy (0–24 months).",
        "Plan balanced diets for pre-schoolers, school-going children, adolescents, adults, and older persons.",
        "Analyze global and local emerging issues and trends across the human life cycle.",
    ])
    hb.add_h2("KNEC 27.2.0 Curriculum Map")
    hb.add_table(
        ["Topic", "Syllabus Area", "Hours"],
        [
            ["Topic 1", "Introduction to Nutrition in the Lifespan", "4h"],
            ["Topic 2", "Introduction to Maternal and Child Health", "4h"],
            ["Topic 3", "Pre-Conception Nutrition", "6h"],
            ["Topic 4", "Nutrition During Pregnancy", "6h"],
            ["Topic 5", "Lactation and Breastfeeding", "6h"],
            ["Topic 6", "Early Infancy (0–6 Months) & Infant Feeding", "12h"],
            ["Topic 7", "Complementary Feeding (6–24 Months)", "12h"],
            ["Topic 8", "Pre-schoolers (25–59 Months)", "6h"],
            ["Topic 9", "The School-Going Child (6–12 Years)", "4h"],
            ["Topic 10", "Adolescence", "4h"],
            ["Topic 11", "Adulthood", "4h"],
            ["Topic 12", "Geriatric Nutrition (Older Age)", "4h"],
            ["Topic 13", "Emerging Issues and Trends", "2h"],
        ],
        col_widths_mm=[24, 122, 24],
        font_size=7.9,
    )

    TOPIC_MAP = [
        (1, "Introduction to Nutrition in the Lifespan", ["wk01-week-1-introduction-to-nutrition-in-the-lifespan.html"], [
            "Define key terms used in lifespan nutrition.",
            "Describe nutrient requirements for normal function and Dietary Reference Intakes.",
            "Name the stages of the lifespan and explain why nutrition matters at each stage.",
        ]),
        (2, "Introduction to Maternal and Child Health", ["wk02-week-2-nutrition-vulnerability-and-maternal-and-child-health.html"], [
            "Explain nutritional vulnerability and determinants across maternal and child populations.",
            "Describe maternal and child health indicators and safe motherhood programmes in Kenya.",
        ]),
        (3, "Pre-Conception Nutrition", ["wk03a-week-3a-preconception-nutrition.html"], [
            "Explain how preconception nutrition shapes fertility and pregnancy outcomes.",
            "Outline key nutrients (folate, iron, iodine, healthy weight) before conception.",
        ]),
        (4, "Nutrition During Pregnancy", [
            "wk03b-week-3b-nutrition-during-pregnancy-basics-and-complications.html",
            "wk04a-week-4a-nutrition-requirements-in-pregnancy.html",
        ], [
            "Describe physiological changes, recommended weight gain, and complications in pregnancy.",
            "Calculate energy, macronutrient, and micronutrient requirements across trimesters.",
        ]),
        (5, "Lactation and Breastfeeding", [
            "wk04b-week-4b-lactation-and-its-nutrition-requirements.html",
            "wk04c-week-4c-breastfeeding.html",
        ], [
            "Explain breast anatomy, lactation physiology, and breast-milk composition.",
            "Outline maternal nutrient needs during lactation, positioning/attachment, and common breastfeeding challenges.",
        ]),
        (6, "Early Infancy (0–6 Months) and Infant Feeding", [
            "wk06-week-6-early-infancy-0-6-months.html",
            "wk07-week-7-infant-feeding-0-12-months.html",
        ], [
            "Describe infant growth patterns and exclusive breastfeeding for the first 6 months.",
            "Discuss safe infant feeding options and care of small/low-birth-weight infants.",
        ]),
        (7, "Complementary Feeding (6–24 Months)", ["wk08a-week-8a-complementary-feeding-6-24-months.html"], [
            "Explain timely, adequate, safe, and responsive complementary feeding.",
            "Apply age-appropriate meal frequency, consistency, and dietary diversity guidelines.",
        ]),
        (8, "Pre-Schoolers (25–59 Months)", [
            "wk08b-week-8b-pre-schoolers-25-59-months-requirements-and-mileston.html",
            "wk09a-week-9a-pre-schoolers-feeding-habits-and-problems.html",
        ], [
            "Describe growth milestones and nutrient needs of children aged 25–59 months.",
            "Manage picky eating, feeding habits, and common nutritional problems.",
        ]),
        (9, "The School-Going Child (6–12 Years)", ["wk09b-week-9b-the-school-going-child-6-12-years.html"], [
            "Describe nutrient needs and eating patterns of school-going children.",
            "Explain the importance of breakfast, packed lunches, and school feeding programmes.",
        ]),
        (10, "Adolescence", [
            "wk10-week-10-adolescence.html",
            "wk11a-week-11a-adolescents-requirements-influences-and-counselling.html",
        ], [
            "Explain pubertal growth spurts and elevated requirements for energy, protein, iron, and calcium.",
            "Address adolescent eating influences, anaemia, disorders, and effective counselling.",
        ]),
        (11, "Adulthood", ["wk11b-week-11b-adulthood.html"], [
            "Explain nutrient requirements across early and middle adulthood.",
            "Apply healthy dietary and lifestyle strategies to prevent chronic diseases.",
        ]),
        (12, "Geriatric Nutrition (Older Age)", [
            "wk12a-week-12a-geriatric-nutrition-terms-changes-and-requirements.html",
            "wk12b-week-12b-geriatric-nutrition-intake-problems-and-interventio.html",
        ], [
            "Describe physiological changes in ageing and their nutritional impact.",
            "Plan supportive diets and interventions for older adults with chewing, appetite, or chronic-disease challenges.",
        ]),
        (13, "Emerging Issues and Trends in Lifespan Nutrition", ["wk13-week-13-emerging-issues-and-trends.html"], [
            "Describe global trends and emerging issues affecting nutrition across the lifespan.",
            "Discuss policy questions, challenges, and coping strategies.",
        ]),
    ]

    stats = {}
    for num, title, fnames, objs in TOPIC_MAP:
        comp = subs[num].get("competence", f"The trainee should have the ability to apply nutrition principles during {title.lower()}")
        topic_opener(hb, num, title, comp, objs)
        seen_l2: set[str] = set()
        l2_counter = [0]
        tw, tt = 0, 0
        for p_idx, fn in enumerate(fnames, 1):
            if fn not in pages:
                print(f"  [WARN] Missing page {fn}")
                continue
            w, t = render_wk_blocks(
                hb,
                parse_wk_page(pages[fn], strip_cites=True),
                seen_l2,
                all_pages=pages,
                topic_num=num,
                part_idx=p_idx,
                l2_counter=l2_counter,
            )
            tw += w
            tt += t
        stats[f"T{num}"] = f"{tw:,}w, {tt} tables"

    # End Matter: Full bibliography from ref-references.html
    hb.new_section("References")
    hb.add_topic_banner("END MATTER", "References & Further Reading", "")
    ref_fn = "ref-references.html" if "ref-references.html" in pages else "nbn23-references.html"
    if ref_fn in pages:
        hb.add_h2("Verified Source References")
        rblocks = parse_wk_page(pages[ref_fn], strip_cites=False)
        refs = []
        for k, v in rblocks:
            if k in ("ul", "ol"):
                refs.extend(v)
            elif k == "p" and len(str(v)) > 20:
                refs.append(str(v))
        for idx, r in enumerate(refs[:80], 1):
            hb.add_numbered_raw(f"{idx}.", r)
        hb.add_numbered_raw(
            f"{len(refs[:80])+1}.",
            "Waswa, L. & Cheserek, M. Principles of Human Nutrition (FOND 121). Egerton University, College of Open and Distance Learning.",
        )

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Nutrition in the Lifespan.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
