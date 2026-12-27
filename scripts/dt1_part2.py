"""Content module (Topics 7-11 + End Matter) and runner for KNEC 16.1.0 Diet Therapy I."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook
from dt1_part1 import (
    ASSETS,
    _practical_box,
    _topic_header,
    add_overview,
    build_topic_1,
    build_topic_2,
    build_topic_3,
    build_topic_4,
    build_topic_5,
    build_topic_6,
)


def build_topic_7(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("7.1  Meaning of Terms")
    hb.add_table(
        ["Term", "Clinical Definition"],
        [
            ["Energy Balance", "State where total energy intake equals total energy expenditure (weight stable). Positive balance → weight gain; negative balance → weight loss."],
            ["Basal Metabolic Rate (BMR)", "Minimum energy expended at complete physical and mental rest, fasted, in a thermoneutral environment (~60–75% of daily energy expenditure)."],
            ["Thermic Effect of Food (TEF)", "Energy spent digesting, absorbing, transporting, and storing nutrients (~10% of total energy intake)."],
            ["Total Energy Expenditure (TEE)", "BMR/REE + Physical Activity Energy + TEF (+ growth/pregnancy/lactation or illness stress factor where applicable)."],
            ["Body Mass Index (BMI)", "Weight (kg) divided by height squared (m²): BMI = kg / m². Widely used screening indicator for adult body size (interpret cautiously in athletes, oedema, or elderly)."],
            ["Waist Circumference & WHR", "Indicators of central (visceral) adiposity. Independent risk (WC): >102 cm (men) / >88 cm (women) [Krause NCP, PDF p. 136]; WHR >0.90 (men) / >0.85 (women) [WHO cutoff — Lecturer Review]."],
            ["Weight Cycling", "Repeated cycles of intentional weight loss followed by weight regain ('yo-yo dieting'); associated with frustration and unfavourable body composition changes."],
        ],
        col_widths_mm=[48, 118],
        font_size=8.2,
    )

    hb.add_h2("7.2  Underweight, Overweight and Obesity")
    hb.add_h3("WHO Adult BMI Classification")
    hb.add_table(
        ["Classification", "BMI (kg/m²)", "Primary Health Risks"],
        [
            ["Underweight", "< 18.5", "Poor immunity, delayed wound healing, anaemia, amenorrhoea, osteoporosis, ↑ surgical & infection mortality."],
            ["Normal (Healthy) Weight", "18.5 – 24.9", "Lowest overall cardiometabolic and mortality risk."],
            ["Overweight (Pre-obese)", "25.0 – 29.9", "Elevated risk of hypertension, dyslipidaemia, impaired glucose tolerance, osteoarthritis."],
            ["Obesity Class I", "30.0 – 34.9", "Moderate-to-high risk of type 2 diabetes, CVD, sleep apnoea, fatty liver (MASLD), certain cancers."],
            ["Obesity Class II", "35.0 – 39.9", "Severe cardiometabolic risk; consider intensive lifestyle + pharmacotherapy/specialist care."],
            ["Obesity Class III (Severe)", "≥ 40.0", "Very high mortality risk; multidisciplinary medical/surgical evaluation indicated."],
        ],
        col_widths_mm=[44, 30, 92],
        font_size=8.2,
    )
    hb.add_figure(
        ASSETS / "fig5_who_bmi_chart.png",
        "Figure 7.1: WHO adult BMI classification continuum with associated health risks and clinical action bands.",
        width_mm=160,
    )
    hb.add_h3("Etiology & Risk Factors")
    hb.add_bullets([
        "Underweight Causes: Chronic food insecurity, catabolic infections (HIV, TB, cancer), hyperthyroidism, eating disorders (anorexia/bulimia nervosa), malabsorption, depression, ageing/poor dentition.",
        "Overweight & Obesity Causes (Multifactorial): Persistent positive energy balance, ultra-processed high-energy/low-fibre foods, sugary beverages, sedentary lifestyle, genetics/epigenetics, endocrine disorders (hypothyroidism, Cushing's, PCOS), obesogenic medications (insulin, steroids, some antipsychotics/beta-blockers), chronic sleep deprivation, and stress.",
    ])

    hb.add_h2("7.3  Weight Management Strategies")
    hb.add_callout(
        "Worked Example — Estimating Energy Needs (Mifflin–St Jeor; Harris–Benedict Ref.)",
        [
            "Note: Krause NCP (PDF p. 43) confirms Mifflin–St Jeor is more accurate for healthy/obese adults; your raw DT I notes also reference Harris–Benedict (1919). Verify coefficients before exam use.",
            "Mifflin–St Jeor:  Men: REE = (10 × W) + (6.25 × H) − (5 × A) + 5   |   Women: REE = (10 × W) + (6.25 × H) − (5 × A) − 161",
            "Units: W = weight (kg), H = height (cm), A = age (years).  Activity: Minimal +10–20%, Moderate +25–40%, Strenuous +45–60% [Krause NCP, p. 22 / PDF p. 44].",
            "Example: 35-year-old woman, 82 kg, 160 cm, BMI = 32.0 (Obesity Class I), sedentary (×1.2):",
            "• REE = (10 × 82) + (6.25 × 160) − (5 × 35) − 161 = 1,484 kcal/day  →  TEE = 1,484 × 1.2 = 1,781 kcal/day.",
            "• Safe Deficit (500–1,000 kcal/day): ~1,280 kcal/day (never <1,200 kcal/day without supervision [Krause NCP, PDF p. 396]).",
        ],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )
    hb.add_table(
        ["Strategy Pillar", "For Safe Weight Loss (Overweight / Obesity)", "For Safe Weight Gain (Underweight)"],
        [
            ["Dietary Prescription", "500–1,000 kcal/day deficit (loss: 0.5–1.0 kg/week); high fibre & vegetables for satiety; adequate protein (1.0–1.2 g/kg adjusted); cut sugary drinks & deep-fried snacks; plate method & portion control.", "+300–500 kcal/day surplus (gain: ~0.25–0.5 kg/week); energy-dense nutrient-rich foods (avocado, groundnuts, milk, oil fortification, eggs, omena); 5–6 small meals; liquids AFTER meals."],
            ["Physical Activity", "WHO target: ≥150–300 min/week moderate aerobic activity + 2 days/week resistance training to preserve lean muscle mass.", "Light-to-moderate resistance/strength training to stimulate appetite and direct weight gain toward lean muscle."],
            ["Behaviour Modification", "Self-monitoring (food/weight diary), mindful eating (eat slowly, no TV), stimulus control, realistic SMART goals (initial 5–10% weight loss improves BP/HbA1c!), stress & sleep management.", "Regular meal timing, eat with supportive family/friends, treat underlying nausea/depression/dentition problems."],
            ["Medical / Surgical Tier", "Adjunct pharmacotherapy (e.g., orlistat, GLP-1 receptor agonists where available/prescribed) if BMI ≥30 or ≥27 with comorbidities; bariatric surgery evaluated if BMI ≥40 or ≥35 with comorbidities after failed lifestyle trials.", "Treat underlying disease (TB/HIV/GI); short-term ONS if oral intake inadequate; screen for refeeding syndrome if severely depleted."],
        ],
        col_widths_mm=[32, 69, 65],
        font_size=7.9,
    )

    _practical_box(hb, sub, [
        "Using two case scenarios (adult male BMI 16.8 kg/m² recovering from TB; adult female BMI 33.5 kg/m² with hypertension), calculate Mifflin–St Jeor REE, TEE, target calories, and draft a 1-day Kenyan weight-management menu for each.",
    ])
    hb.add_review_box([
        "Define BMR, TEF, TEE, and weight cycling.",
        "Calculate the BMI of a 1.65 m tall adult weighing 84 kg and classify their health risk using WHO cut-offs.",
        "Explain why a realistic initial weight-loss target of 5–10% over 6 months delivers major clinical benefits.",
        "Outline four dietary strategies to safely increase energy intake in an underweight adult with poor appetite.",
    ])


def build_topic_8(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_para(
        "The gastrointestinal tract (GIT) spans from the mouth to the anus and is responsible for mechanical breakdown, enzymatic digestion, "
        "nutrient absorption, fluid balance, and immune defence. Each table below systematically presents the disorder type, "
        "key clinical signs and symptoms, and targeted diet modification and management."
    )
    hb.add_figure(
        ASSETS / "fig8_1_git_clinical_sites.jpg",
        "Figure 8.1: Anatomical overview of the human gastrointestinal tract highlighting major therapeutic disorder sites.",
        width_mm=138,
    )

    hb.add_h2("8.1  Diseases of the Mouth & Oral Cavity")
    hb.add_table(
        ["Disorder", "Key Signs & Symptoms", "Diet Modification & Management"],
        [
            ["Cheilosis / Angular Stomatitis", "Cracks, fissuring, erythema at corners of mouth (often riboflavin/B2, iron, or zinc deficiency).", "Soft, non-acidic, lukewarm foods; address B2/Fe/Zn deficiencies with milk, eggs, liver, green leafy veg."],
            ["Stomatitis & Oral Candidiasis", "Painful mouth ulcers/white plaques, burning on eating, poor oral intake.", "Cool/lukewarm bland soft/pureed foods; use straw if helpful; avoid spicy, salty, acidic (citrus/tomato), and rough/dry foods."],
            ["Gingivitis & Dental Caries", "Bleeding swollen gums, tooth pain, difficulty chewing, loose teeth.", "Limit free/sticky sugars & frequent grazing; adequate Vit C, Ca, Vit D; mechanical soft/minced diet while chewing is painful."],
            ["Dysphagia (Oral/Pharyngeal)", "Coughing/choking during meals, wet/gurgly voice, pocketing food, recurrent pneumonia.", "Speech therapist–guided texture modification (pureed/minced) and thickened liquids; upright 90° posture during + 30 min after meals."],
        ],
        col_widths_mm=[38, 56, 72],
        font_size=8.0,
    )

    hb.add_h2("8.2  Diseases of the Oesophagus")
    hb.add_table(
        ["Disorder", "Key Signs & Symptoms", "Diet Modification & Management"],
        [
            ["GERD & Oesophagitis", "Heartburn, acid regurgitation, retrosternal pain worse lying down, sour taste.", "Small frequent meals; avoid late meals (≥3 h before bed); elevate head of bed; limit triggers (high-fat/fried food, peppermint, chocolate, caffeine, alcohol, spicy/acidic foods); promote healthy weight."],
            ["Hiatal Hernia", "Similar to GERD — reflux, early satiety, belching, chest discomfort.", "Small low-fat meals, avoid tight waistbands, remain upright after eating, avoid bending over post-meal."],
            ["Achalasia", "Progressive dysphagia to both solids & liquids, regurgitation of undigested food, weight loss.", "High-calorie/high-protein soft or liquid meals; sip warm liquids to aid passage; slow eating; refer for medical/surgical dilation."],
        ],
        col_widths_mm=[34, 56, 76],
        font_size=8.0,
    )

    hb.add_h2("8.3  Diseases of the Stomach")
    hb.add_table(
        ["Disorder", "Key Signs & Symptoms", "Diet Modification & Management"],
        [
            ["Dyspepsia (Indigestion)", "Epigastric fullness, bloating, belching, mild nausea, early satiety.", "Small regular meals, eat slowly & chew thoroughly, avoid greasy/spicy foods, excess caffeine, alcohol, and carbonated drinks."],
            ["Gastritis (Acute / Chronic)", "Epigastric burning/pain, nausea, vomiting; chronic autoimmune/H. pylori gastritis impairs B12/Fe absorption.", "Acute: brief clear fluids → soft low-fat meals; avoid NSAIDs, alcohol, smoking, strong spices. Chronic: monitor & replete Vit B12 and iron."],
            ["Peptic Ulcer Disease (PUD)", "Gastric ulcer: pain often worsens WITH food. Duodenal ulcer: pain 2–3 h after meals, often relieved by food. Risk of GI bleed (melaena).", "Individualized balanced diet (milk-only Sippy diets are OBSOLETE!); small frequent meals; avoid alcohol, smoking, NSAIDs, excess caffeine/strong spices; eradicate H. pylori medically; adequate protein, Vit C, Zn for mucosal healing."],
            ["Dumping Syndrome (Post-Gastrectomy)", "Early (15–30 min): cramping, diarrhoea, flushing, tachycardia. Late (1–3 h): reactive hypoglycaemia (sweating, tremor).", "Small dry meals (drink liquids 30–60 min BEFORE/AFTER meals!); limit simple sugars; emphasize protein, healthy fats & soluble fibre; lie down briefly post-meal if symptomatic."],
        ],
        col_widths_mm=[34, 58, 74],
        font_size=7.9,
    )

    hb.add_h2("8.4  Diseases of the Small Intestine")
    hb.add_table(
        ["Disorder", "Key Signs & Symptoms", "Diet Modification & Management"],
        [
            ["Acute Diarrhoea & Malabsorption", "Frequent watery stools, dehydration, electrolyte loss, steatorrhoea (fatty foul stools) if malabsorption.", "Oral rehydration (ORS) first! Resume easily digestible low-fat, low-insoluble-fibre foods (rice, banana, porridge, lean protein); soluble fibre (oats); temporarily lower lactose if secondary deficiency occurs."],
            ["Celiac Disease (Gluten Enteropathy)", "Autoimmune villous atrophy: chronic diarrhoea, bloating, weight loss, iron-deficiency anaemia, failure to thrive in children.", "STRICT lifelong gluten-free diet — eliminate Wheat, Barley, Rye (and contaminated oats) [Krause NCP, PDF pp. 90, 157]. Safe Kenyan staples: maize/ugali, rice, millet, sorghum, cassava, sweet potatoes, beans, meat, fish, fruit & vegetables. Monitor Fe, Ca, Vit D, folate, B12."],
            ["Short Bowel Syndrome (SBS)", "Profuse watery diarrhoea, severe malabsorption, dehydration, weight loss after massive small-bowel resection.", "Often initial PN → gradual EN/oral adaptation; small frequent meals; oral rehydration solution (NOT plain water); MCT oil if fat malabsorption; restrict oxalates if colon intact; monitor B12, Mg, Zn, fat-soluble vitamins."],
        ],
        col_widths_mm=[36, 56, 74],
        font_size=7.9,
    )

    hb.add_h2("8.5  Diseases of the Large Intestine")
    hb.add_table(
        ["Disorder", "Key Signs & Symptoms", "Diet Modification & Management"],
        [
            ["Constipation", "Infrequent (<3/wk), hard, dry stools, straining, incomplete evacuation.", "Gradually increase dietary fibre to 25–38 g/day (whole grains, beans, fruits, vegetables) + fluid ≥2–2.5 L/day + regular physical activity & bowel routine."],
            ["Irritable Bowel Syndrome (IBS)", "Chronic abdominal pain linked to defecation, bloating, alternating diarrhoea/constipation (no structural lesion).", "Regular unhurried meals; adequate hydration; soluble fibre (oats/psyllium); identify personal triggers (caffeine, alcohol, spicy/fatty food); structured low-FODMAP trial if refractory (under dietitian guidance)."],
            ["IBD (Crohn's & Ulcerative Colitis)", "Bloody/mucoid diarrhoea, pain, fever, weight loss, anaemia, strictures (Crohn's).", "Acute flare: low-fibre/low-residue, small high-protein meals (or EEN in paediatric Crohn's); correct Fe/B12/Vit D/Zn. Remission: liberalize balanced varied diet with soluble fibre."],
            ["Diverticular Disease", "Diverticulosis: often asymptomatic. Diverticulitis: LLQ pain, fever, inflammation.", "Acute diverticulitis: clear liquid → low-fibre until resolved. Asymptomatic / recovered: HIGH-fibre diet + fluids (seeds/nuts are NO longer banned!)."],
            ["Haemorrhoids (Piles)", "Rectal bleeding, pain/itching during defecation, prolapse.", "High-fibre diet + ample fluids to soften stool and prevent straining; avoid prolonged sitting on toilet."],
        ],
        col_widths_mm=[36, 54, 76],
        font_size=7.9,
    )

    _practical_box(hb, sub, [
        "Formulate a 1-day Kenyan menu for: (a) an adult with acute peptic ulcer disease & anaemia, (b) a 9-year-old newly diagnosed with celiac disease, and (c) an older adult with chronic functional constipation.",
    ])
    hb.add_review_box([
        "Compare the signs, symptoms, and modern dietary management of gastric vs duodenal peptic ulcer disease.",
        "Explain the dietary measures used to prevent early and late dumping syndrome.",
        "List four gluten-containing grains to avoid and six safe Kenyan staples for a patient with celiac disease.",
        "Distinguish between the diet prescribed during an acute IBD flare and during remission.",
    ])


def build_topic_9(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("9.1  Inborn Errors of Metabolism — IEMs")
    hb.add_para(
        "Inborn errors of metabolism are inherited (mostly autosomal-recessive) genetic disorders causing absence or reduced activity of a "
        "specific enzyme or cofactor in a metabolic pathway. Without early diagnosis and lifelong Medical Nutrition Therapy (MNT), toxic precursors "
        "accumulate causing intellectual disability, organ failure, coma, or death."
    )
    hb.add_para(
        "Four Core MNT Strategies [Krause NCP, p. 890 / PDF p. 912; PNP 2nd Ed., PDF p. 242]:  (1) Restrict the toxic substrate precursor (e.g., phenylalanine in PKU); "
        "(2) Supplement the deficient downstream product (e.g., tyrosine in PKU); "
        "(3) Supplement high-dose cofactors where responsive (e.g., riboflavin, B12, biotin, tetrahydrobiopterin); and "
        "(4) Provide an emergency sick-day regimen (high-glucose/zero-protein) during fever or vomiting to prevent catabolic decompensation.",
        bold_lead="Therapeutic Principles:",
    )
    hb.add_table(
        ["IEM Disorder", "Deficient Enzyme / Pathway", "Key Clinical Features", "Core Medical Nutrition Therapy (MNT)"],
        [
            ["Phenylketonuria (PKU)", "Phenylalanine hydroxylase (PAH) — fails to convert Phe → Tyrosine", "Severe intellectual disability if untreated, musty urine odour, fair skin/hair, eczema, seizures.", "Strict lifelong low-phenylalanine diet + Phe-free amino acid formula + tyrosine supplementation. Avoid meat, eggs, dairy, legumes, aspartame! Monitor blood Phe."],
            ["Maple Syrup Urine Disease (MSUD)", "Branched-chain α-ketoacid dehydrogenase (leucine, isoleucine, valine)", "Sweet burnt-sugar urine odour, lethargy, poor feeding, encephalopathy, seizures in neonate.", "Restrict BCAAs (especially leucine) + BCAA-free metabolic formula; prevent fasting/catabolism during illness."],
            ["Galactosaemia", "Galactose-1-phosphate uridyltransferase (GALT)", "Jaundice, hepatomegaly, cataracts, E. coli sepsis, vomiting, failure to thrive after milk feeds.", "Strict LIFELONG galactose- and lactose-free diet (STOP breastfeeding/cow's milk → switch to soy/elemental formula); supplement calcium & Vit D."],
            ["Hereditary Fructose Intolerance", "Aldolase B", "Severe hypoglycaemia, vomiting, jaundice, liver/renal failure on fructose/sucrose introduction.", "Strict lifelong avoidance of fructose, sucrose, and sorbitol (fruits, table sugar, honey, many syrups)."],
            ["Urea Cycle Disorders (e.g., OTC)", "CPS, OTC, argininosuccinate synthetase — impaired ammonia clearance", "Hyperammonaemia: vomiting, lethargy, seizures, coma, death.", "Low-protein diet (1–2 g/kg/day per tolerance) + L-arginine (except arginase deficiency) + nitrogen-scavenging drugs [Krause NCP, p. 904 / PDF p. 926]."],
            ["Glycogen Storage Disease (Type I)", "Glucose-6-phosphatase", "Severe fasting hypoglycaemia, hepatomegaly, lactic acidosis, hyperlipidaemia.", "Frequent high-CHO meals + uncooked cornstarch at night to maintain steady blood glucose; restrict sucrose/lactose/fructose."],
            ["Cystic Fibrosis (CF)*", "CFTR chloride channel defect (*genetic exocrine disorder)", "Thick pancreatic/lung mucus, steatorrhoea, malabsorption, salty sweat, recurrent lung infections.", "High-energy (120–150% RDA), high-fat, high-protein diet + pancreatic enzyme replacement therapy (PERT) + extra salt & fat-soluble vitamins (ADEK)."],
        ],
        col_widths_mm=[34, 42, 42, 48],
        font_size=7.6,
    )

    hb.add_h2("9.2  Food Allergies")
    hb.add_para(
        "A food allergy is an abnormal, reproducible IMMUNE-MEDIATED adverse reaction to a specific food protein (allergen). "
        "Reactions may be IgE-mediated (rapid onset: minutes to 2 hours — urticaria, angioedema, wheezing, vomiting, life-threatening anaphylaxis), "
        "non-IgE-mediated (delayed hours to days — e.g., FPIES, food protein-induced proctocolitis), or mixed."
    )
    hb.add_bullets([
        "Top Priority Allergens ('Big 8/9'): Cow's milk, eggs, peanuts, tree nuts, soy, wheat, fish, shellfish/crustaceans, and sesame.",
        "Cow's Milk Protein Allergy (CMPA): Most common infant allergy. Breastfed infants stay on breast milk while mother eliminates dairy; formula-fed infants switch to extensively hydrolyzed formula (EHF) or amino-acid (elemental) formula — NOT standard goat's milk (cross-reactivity!).",
        "FPIES (Food Protein–Induced Enterocolitis Syndrome): Non-IgE delayed severe vomiting/diarrhoea leading to dehydration; managed by strict avoidance + EHF/elemental formula.",
        "FDEIA (Food-Dependent Exercise-Induced Anaphylaxis): Anaphylaxis occurring only when eating the trigger food is followed within 2–4 h by exercise.",
        "Diagnosis & Management: Clinical history + skin prick/specific IgE (for IgE-mediated) + supervised elimination & oral food challenge. Treatment = strict avoidance, careful food-label reading, safe nutrient substitution (e.g., Ca/Vit D), and emergency adrenaline auto-injector for anaphylaxis risk.",
    ])

    hb.add_h2("9.3  Food Intolerances")
    hb.add_para(
        "A food intolerance is a NON-IMMUNE adverse reaction to a food component caused by enzyme deficiency, pharmacologic sensitivity, "
        "or chemical/digestive malabsorption. Unlike true allergies, small threshold amounts are often tolerated and reactions are NOT anaphylactic."
    )
    hb.add_table(
        ["Feature", "True Food Allergy", "Food Intolerance"],
        [
            ["Underlying Mechanism", "Immune-mediated (IgE, non-IgE, or mixed).", "Non-immune (enzymatic, pharmacologic, or GI malabsorption)."],
            ["Trigger Component", "Specific food protein (allergen).", "Usually sugar (lactose, fructose), additive (sulphites, MSG), amine (histamine/tyramine), or fat."],
            ["Dose Threshold", "Even trace amounts can trigger severe reaction.", "Usually dose-dependent; small quantities often tolerated."],
            ["Onset & Severity", "Rapid (IgE: min–2 h) or delayed; can cause fatal anaphylaxis.", "Typically delayed (30 min–hours); uncomfortable GI/headache symptoms, rarely life-threatening."],
            ["Key Examples", "Peanut anaphylaxis, CMPA, egg/shellfish allergy, FPIES.", "Lactose intolerance (lactase deficiency), FODMAP/fructose malabsorption, sulphite-triggered asthma, histamine intolerance."],
        ],
        col_widths_mm=[34, 66, 66],
        font_size=8.0,
    )
    hb.add_figure(
        ASSETS / "fig6_allergy_vs_intolerance.png",
        "Figure 9.1: Diagnostic decision pathway distinguishing immune-mediated food allergy from non-immune food intolerance.",
        width_mm=160,
    )
    hb.add_para(
        "Managing Lactose Intolerance: Do NOT unnecessarily eliminate all calcium sources. Most lactose maldigesters tolerate 6–12 g lactose per day "
        "when taken with meals, fermented dairy (yogurt, mala/mursik), or cheeses [Krause NCP, PDF pp. 553, 562]. "
        "Replace calcium & vitamin D using omena, sukuma wiki, fortified plant drinks, or supplements where dairy is avoided.",
        bold_lead="Practical Lactose Intolerance Tip (Kenya):",
    )

    _practical_box(hb, sub, [
        "Compare three infant/child cases (suspected CMPA, classic lactose intolerance post-gastroenteritis, and PKU) and design: (a) a safe allergen/substrate avoidance sheet, and (b) equivalent nutrient substitutions using Kenyan foods/formulas.",
    ])
    hb.add_review_box([
        "Outline the four core principles of Medical Nutrition Therapy in inborn errors of metabolism.",
        "Explain why a mother with a galactosaemic newborn must stop breastfeeding immediately, whereas a mother with a CMPA newborn may continue breastfeeding.",
        "State four key differences between a true food allergy and a food intolerance.",
        "Give four practical, affordable dietary strategies for managing lactose intolerance in a Kenyan adult.",
    ])


def build_topic_10(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("10.1  Hospitalized Children")
    hb.add_para(
        "Hospitalized children are at exceptionally high risk of acute malnutrition because they have lower nutrient reserves, "
        "higher baseline growth demands, and elevated catabolic losses from fever, infection, surgery, or trauma. "
        "Screen every admitted child within 24 hours (weight, length/height, MUAC, WFH/WFH z-score, oedema, intake history)."
    )
    hb.add_bullets([
        "Maintain Growth & Hydration: Calculate maintenance fluids via Holliday–Segar: 0–10 kg = 100 mL/kg; 11–20 kg = 1,000 mL + 50 mL/kg above 10 kg; >20 kg = 1,500 mL + 20 mL/kg above 20 kg [Krause NCP, PDF p. 324].",
        "Protect Breastfeeding: Never interrupt breastfeeding unless medically contraindicated; support mothers to express milk when infants are too weak to suckle.",
        "Make Hospital Meals Child-Friendly: Familiar flavours, colourful soft portions, small frequent energy-dense feeds (6–8×/day), caregiver involvement, and monitoring of daily weight and plate waste.",
    ])

    hb.add_h2("10.2  Low Birth Weight (LBW) & Preterm Infants")
    hb.add_para(
        "Definitions: Low Birth Weight (LBW) = <2,500 g; Very LBW (VLBW) = <1,500 g; Extremely LBW (ELBW) = <1,000 g [Krause NCP, p. 868 / PDF p. 890]. "
        "Preterm = born before 37 completed weeks of gestation. Immature gut motility, limited suck–swallow coordination (<32–34 wks), "
        "low glycogen/fat stores, and risk of necrotizing enterocolitis (NEC) make early, careful nutrition vital for brain growth."
    )
    hb.add_bullets([
        "Preferred Feed: Mother's own breast milk (strongly protective against sepsis and NEC!) — donor milk second; preterm formula if unavailable [PNP 2nd Ed., pp. 214–216 / PDF pp. 230–232].",
        "Human Milk Fortification: For VLBW/preterm infants, breast milk must be fortified to cover protein, mineral, and micronutrient shortfalls [PNP 2nd Ed., PDF pp. 230, 233].",
        "Trophic Feeding (Gut Priming): Start small early breast milk feeds promptly alongside PN to mature the intestinal tract while monitoring gastric emptying [PNP 2nd Ed., PDF pp. 230–232].",
        "Catch-Up Needs: Verify exact preterm kcal/kg & g protein/kg targets against current Kenya Neonatal / NICU protocol (typically ~110–135 kcal/kg, 3.5–4.5 g protein/kg [Lecturer Review]); Kangaroo Mother Care (KMC) supports feeding & thermoregulation.",
    ])

    hb.add_h2("10.3  Failure to Thrive — FTT")
    hb.add_para(
        "Failure to thrive (growth faltering) describes an infant or young child whose weight falls persistently below the 3rd–5th percentile "
        "or crosses ≥2 major growth chart percentile channels downward."
    )
    hb.add_table(
        ["Category", "Common Underlying Causes", "Nutrition Intervention"],
        [
            ["Organic FTT", "Congenital heart disease, CF, celiac disease, renal tubular acidosis, HIV, TB, GERD, cleft palate, metabolic disorders.", "Treat underlying pathology; calculate catch-up energy/protein: Catch-up kcal/kg = [RDA for weight-age × Ideal wt (kg)] ÷ Actual wt (kg)."],
            ["Non-Organic / Environmental FTT", "Poverty/food insecurity, diluted formula, poor complementary feeding, caregiver depression, neglect, feeding-skill difficulties.", "Compassionate family support, counselling on responsive feeding, fortification of porridge (oil, groundnut paste, milk, egg, omena), weekly weight checks, link to social protection."],
        ],
        col_widths_mm=[34, 62, 70],
        font_size=8.0,
    )

    hb.add_h2("10.4  Infantile Colic")
    hb.add_para(
        "Infantile colic is characterized by excessive, inconsolable crying in an otherwise healthy, well-growing infant — classically summarized as crying >3 h/day, >3 days/week, >3 weeks (Wessel's Rule of Threes — verify local guideline [Lecturer Review]; note Krause NCP, PDF p. 327 reports L. reuteri probiotic ineffective in colic trials)."
    )
    hb.add_bullets([
        "Reassure & Rule Out Red Flags: Confirm normal weight gain, absence of fever, bilious vomiting, or bloody stools.",
        "Feeding Technique: Ensure proper latch to reduce air swallowing, feed upright, burp frequently mid- and post-feed, avoid overfeeding.",
        "Targeted Dietary Trial: If severe and accompanied by eczema/bloody stool/family atopy, consider a 2-week maternal dairy-elimination trial (breastfed) or trial of EHF (formula-fed) — do NOT prematurely stop breastfeeding!",
        "Avoid Unsafe Remedies: Discourage unverified gripe waters, herbal concoctions, or honey (<12 months = botulism risk!).",
    ])

    hb.add_h2("10.5  Functional Infant Vomiting / GER vs GERD")
    hb.add_table(
        ["Condition", "Features", "Management"],
        [
            ["Uncomplicated GER ('Happy Spitter')", "Effortless regurgitation/spitting up in a thriving infant; resolves in the vast majority by ~18 months [PNP 2nd Ed., PDF p. 220].", "Reassurance; small frequent feeds; upright positioning 20–30 min post-feed; avoid jostling/tight diapers; thickened feeds only if distressing."],
            ["GERD (Pathologic)", "Poor weight gain, feeding refusal, back-arching, irritability, apnoea, haematemesis, or recurrent aspiration.", "Rule out CMPA (trial dairy elimination/EHF); optimize nutrition density; refer physician (PPI/medical evaluation)."],
            ["Surgical Red Flags", "Forceful projectile non-bilious vomiting at 2–8 wks (pyloric stenosis) OR bilious green vomiting (obstruction).", "URGENT medical/surgical referral — do NOT delay with home dietary remedies."],
        ],
        col_widths_mm=[38, 60, 68],
        font_size=8.0,
    )

    hb.add_h2("10.6  Constipation and Diarrhoea in Childhood")
    hb.add_table(
        ["Condition", "Core WHO / Kenya Paediatric Protocol & Nutrition Therapy"],
        [
            ["Acute Watery Diarrhoea", "1) ORS + Zinc + Continued Breastfeeding/Feeding [PNP 2nd Ed., PDF pp. 185–186; Kenya MoH Manual]. 2) Plan A/B home ORS rules & Plan C IV Ringer's Lactate 100 mL/kg [LN Pediatrics, pp. 131–133 / PDF pp. 143–145]. 3) Verify exact Plan B volume (75 mL/kg/4 h) and Zinc doses (10 mg <6 mo; 20 mg ≥6 mo × 10–14 d) against current Kenya Basic Paediatric Protocols [Lecturer Review]. 4) Avoid antidiarrhoeals & sugary sodas."],
            ["Persistent Diarrhoea (≥14 days)", "Defined as diarrhoea lasting ≥14 days [PNP 2nd Ed., PDF pp. 157, 184]. Screen for HIV, SAM, parasites, secondary lactose intolerance. Continue breastfeeding; consider reduced-lactose feeds + micronutrient support."],
            ["Childhood Constipation", "Review milk excess (>500 mL/d whole milk displaces fibre/iron!), dehydration, and toileting anxiety. Encourage water, whole grains, beans, ripe pawpaw/mango/plum/pear, vegetables, and daily relaxed toilet routine after meals."],
        ],
        col_widths_mm=[42, 124],
        font_size=8.0,
    )
    hb.add_figure(
        ASSETS / "fig7_diarrhoea_plans.png",
        "Figure 10.1: WHO acute childhood diarrhoea rehydration Plans A, B, and C with mandatory zinc and continued feeding.",
        width_mm=160,
    )

    hb.add_h2("10.7  Cleft Lip and Palate")
    hb.add_para(
        "Cleft lip/palate impairs an infant's ability to generate negative intraoral suction, causing weak latch, prolonged exhausting feeds "
        "(>30–40 min), nasal regurgitation, excessive air swallowing, choking, ear infections, and high risk of growth faltering."
    )
    hb.add_bullets([
        "Feeding Position: Hold infant semi-upright (45–60°) to minimize nasal reflux and aspiration; burp every 15–30 mL.",
        "Breastfeeding & Expressing: Isolated cleft lip often succeeds at breast; cleft palate usually needs expressed breast milk via Haberman/squeeze bottle, cross-cut soft nipple, cup, or syringe — keep feeds ≤20–30 minutes to prevent fatigue.",
        "High-Density Support: Monitor weight weekly; fortify expressed milk/complementary feeds if faltering prior to surgical repair.",
        "Peri-Operative Feeding: Follow surgeon's protocol (typically cup/syringe clear fluids → smooth purees post-repair; avoid straws, sharp spoons, and hard/acidic snacks during healing).",
    ])
    hb.add_figure(
        ASSETS / "fig10_2_cleft_feeding.jpg",
        "Figure 10.2: Recommended semi-upright (45°–60°) feeding position and specialty bottle care for infants with cleft palate.",
        width_mm=134,
    )

    _practical_box(hb, sub, [
        "Calculate (a) daily ORS volume (Plan B) + zinc dose for a 9-month-old infant weighing 8 kg with some dehydration, and (b) catch-up energy requirement for an 18-month-old FTT child weighing 7.5 kg (ideal weight for height = 10.5 kg).",
        "Demonstrate upright positioning and specialized cleft-palate bottle feeding technique using a doll/model.",
    ])
    hb.add_review_box([
        "Why is mother's own breast milk preferred over formula for low-birth-weight preterm infants?",
        "Define failure to thrive and write the catch-up energy requirement formula.",
        "State the four pillars of WHO management for acute childhood diarrhoea.",
        "List four practical feeding modifications for an infant born with a cleft palate.",
    ])


def build_topic_11(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("11.1  Emerging Issues and Trends in Diet Therapy")
    hb.add_table(
        ["Emerging Trend", "Clinical Significance in Modern Diet Therapy"],
        [
            ["Precision & Personalized Nutrition (Nutrigenomics)", "Integrating genetics, metabolomics, phenotype, and gut microbiome profiling to tailor dietary prescriptions rather than relying solely on population averages."],
            ["Gut Microbiome Therapeutics", "Growing evidence for targeted probiotics, prebiotics, synbiotics, and postbiotics in antibiotic-associated diarrhoea, IBS, IBD, immunity, and the gut–brain axis."],
            ["Triple Burden of Malnutrition (Kenya)", "Simultaneous coexistence of undernutrition (stunting/wasting), micronutrient deficiencies ('hidden hunger'), and rising overweight/obesity & NCDs — often within the same household."],
            ["Ultra-Processed Foods & NCD Surge", "Rapid urbanization driving consumption of energy-dense, sodium/sugar/trans-fat-rich packaged foods, accelerating hypertension, type 2 diabetes, cancer, and kidney disease."],
            ["Digital Health, Tele-Dietetics & AI Tools", "Mobile apps, electronic health records (EHRs), remote nutrition counselling, continuous glucose monitoring (CGM), and digital food composition calculators expanding reach."],
            ["Plant-Forward & Sustainable Therapeutic Diets", "Climate-resilient, indigenous African foods (wimbi, sorghum, cowpeas, amaranth, managu) integrated into heart-healthy, diabetic, and sustainable hospital menus."],
            ["Food Safety, AMR & Chemical Contaminants", "Aflatoxins, pesticide residues, antimicrobial resistance (AMR) in animal-source foods, and fake/adulterated supplements posing direct clinical safety threats."],
        ],
        col_widths_mm=[48, 118],
        font_size=8.1,
    )

    hb.add_h2("11.2  Challenges Posed by Emerging Issues")
    hb.add_bullets([
        "Evidence Lag & Misinformation: Viral social-media fad diets (extreme keto, detox cleanses, miracle teas) outpace clinical evidence and mislead vulnerable patients.",
        "Cost & Health-System Inequity: Commercial specialized formulas, CGMs, microbiome tests, and genetic panels remain inaccessible for most public-sector Kenyan patients.",
        "Data Privacy & Digital Divide: Tele-dietetics raises confidentiality, internet access, and smartphone literacy barriers in rural counties.",
        "Weak Supplement Regulation & Self-Medication: Aggressive marketing of unverified herbal/nutraceutical cures delays proven medical treatment and causes organ toxicity.",
        "Staffing & Curriculum Gaps: Shortage of specialist clinical dietitians and limited hospital therapeutic-kitchen infrastructure strain MNT delivery.",
    ])

    hb.add_h2("11.3  Coping Strategies & Future-Ready Practice")
    hb.add_numbered([
        "Continuous Professional Development (CPD): Stay current through KNDI-accredited CPDs, peer-reviewed journals, WHO/Kenya MoH guidelines, and critical appraisal skills.",
        "Evidence-Based Public Communication: Counter fad-diet myths proactively via hospital talks, radio, community health promoters (CHPs), and clear digital patient handouts.",
        "Champion Local & Indigenous Functional Foods: Formulate affordable, culturally acceptable therapeutic diets using Kenyan staples (omena, millet, legumes, indigenous leafy greens) rather than relying solely on costly imports.",
        "Integrate Digital Tools Safely: Adopt validated Kenya Food Composition databases, mobile tele-nutrition follow-ups, and strong patient-data privacy practices.",
        "Strengthen Multidisciplinary Advocacy: Partner with county governments, regulators (KEBS, PPB, KNDI), and hospital management to enforce front-of-pack nutrition labelling, hospital menu standards, and adequate clinical staffing.",
    ])

    _practical_box(hb, sub, [
        "Select one current nutrition trend popular on Kenyan social media (e.g., intermittent fasting, 'slimming teas', keto diet, or immune-booster supplements) and prepare a 5-minute evidence-based brief evaluating its benefits, risks, and patient counselling guidance.",
    ])
    hb.add_review_box([
        "Explain the concept of the 'triple burden of malnutrition' as observed in Kenya today.",
        "Discuss three ways digital technology can improve hospital and outpatient diet therapy delivery.",
        "Outline four strategies Kenyan nutritionists can use to counter nutrition misinformation and fad diets.",
    ])


def build_end_matter(hb) -> None:
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner(
        "END MATTER",
        "Abbreviations, Glossary & References",
        "",
    )

    hb.add_h2("Common Clinical Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term", "Abbreviation", "Full Term"],
        [
            ["ADIME", "Assessment, Diagnosis, Intervention, Monitoring & Evaluation", "NG / ND / NJ", "Nasogastric / Nasoduodenal / Nasojejunal Tube"],
            ["BMI", "Body Mass Index (kg/m²)", "ORS", "Oral Rehydration Solution"],
            ["BMR / REE", "Basal Metabolic Rate / Resting Energy Expenditure", "PEG / PEJ", "Percutaneous Endoscopic Gastrostomy / Jejunostomy"],
            ["CPN / TPN", "Central / Total Parenteral Nutrition", "PES", "Problem, Etiology, Signs & Symptoms"],
            ["EHF", "Extensively Hydrolyzed Formula", "PKU", "Phenylketonuria"],
            ["EN / PN", "Enteral Nutrition / Parenteral Nutrition", "PPN", "Peripheral Parenteral Nutrition"],
            ["GERD", "Gastroesophageal Reflux Disease", "SAM", "Severe Acute Malnutrition"],
            ["GI / GIT", "Gastrointestinal / Gastrointestinal Tract", "SOAP", "Subjective, Objective, Assessment, Plan"],
            ["LBW / VLBW", "Low / Very Low Birth Weight", "TEE", "Total Energy Expenditure"],
            ["MSUD", "Maple Syrup Urine Disease", "WHR", "Waist-to-Hip Ratio"],
            ["MUAC", "Mid-Upper Arm Circumference", "WHO", "World Health Organization"],
        ],
        col_widths_mm=[24, 61, 24, 61],
        font_size=7.7,
    )

    hb.add_h2("Glossary of Essential Diet Therapy Terms")
    hb.add_table(
        ["Term", "Concise Meaning"],
        [
            ["ADIME", "Assessment, Diagnosis, Intervention, Monitoring & Evaluation — the 4-step Nutrition Care Process workflow."],
            ["Bioavailability", "Proportion of an ingested nutrient or drug absorbed and available for physiological use."],
            ["Dysphagia", "Difficulty or discomfort in swallowing solids, liquids, or saliva; increases aspiration risk."],
            ["EHF", "Extensively Hydrolyzed Formula — cow's milk proteins broken into tiny peptides for CMPA/malabsorption."],
            ["MCT Oil", "Medium-Chain Triglycerides — absorbed directly via portal vein without bile/pancreatic lipase; useful in malabsorption."],
            ["NEC", "Necrotizing Enterocolitis — severe inflammatory bowel necrosis seen mainly in preterm/VLBW infants."],
            ["ORS", "Oral Rehydration Solution — WHO low-osmolarity glucose-electrolyte solution for treating dehydration."],
            ["PES Statement", "Structured nutrition diagnosis: Problem related to Etiology as evidenced by Signs & Symptoms."],
            ["Refeeding Syndrome", "Dangerous hypophosphataemia, hypokalaemia & hypomagnesaemia triggered by rapid feeding of starved patients."],
            ["Steatorrhoea", "Passage of pale, bulky, greasy, foul-smelling stools indicating fat malabsorption."],
            ["Trophic Feeding", "Minimal early enteral feeds (gut priming) to preserve mucosal health while on parenteral nutrition."],
        ],
        col_widths_mm=[42, 124],
        font_size=8.1,
    )

    hb.add_h2("Authoritative References & Curriculum Sources")
    hb.add_bullets([
        "KNEC (Kenya National Examinations Council). Diploma in Nutrition and Dietetics Curriculum — Module I, Unit 16.1.0: Diet Therapy I (pp. 183–192).",
        "Ministry of Medical Services / Ministry of Health, Kenya. Kenya National Manual for Clinical Nutrition and Dietetics (Division of Clinical Nutrition and Dietetics).",
        "FAO & Government of Kenya (2018). Kenya Food Composition Tables, 1st Edition. Nairobi: FAO/MoH.",
        "Republic of Kenya. Nutritionists and Dieticians Act, No. 18 of 2007 (Kenya Nutritionists and Dieticians Institute — KNDI).",
        "Mahan, L. K., & Raymond, J. L. Krause's Food & the Nutrition Care Process. Elsevier.",
        "Nelms, M., Sucher, K., & Long, S. Nutrition Therapy and Pathophysiology. Thomson / Cengage Learning.",
        "Whitney, E., & Rolfes, S. R. Understanding Normal and Clinical Nutrition (8th Ed.). Wadsworth / Cengage.",
        "Koletzko, B., et al. (Eds.). Pediatric Nutrition in Practice (2nd Rev. Ed.). Karger.",
        "WHO. Pocket Book of Hospital Care for Children & Guidelines on Acute Diarrhoea Management (ORS + Zinc).",
    ], strip_citations=False)


def main() -> None:
    root = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
    syl = json.loads((root / "CURRICULUM/diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "16.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    hb = BrightPathHandbook(
        unit_code=unit["syllabus_code"],
        unit_title=unit["title"],
        module_label="Module I",
        subtitle="Complete Digital Lecture Notes, Clinical Tables, Worked Calculations & Practical Guide",
        hours_text=f"{unit['nominal_hours']} Nominal Hours  ({unit['theory_hours']} Theory  ·  {unit['practical_hours']} Practical)",
    )
    add_overview(hb, unit)
    build_topic_1(hb, subs[1])
    build_topic_2(hb, subs[2])
    build_topic_3(hb, subs[3])
    build_topic_4(hb, subs[4])
    build_topic_5(hb, subs[5])
    build_topic_6(hb, subs[6])
    build_topic_7(hb, subs[7])
    build_topic_8(hb, subs[8])
    build_topic_9(hb, subs[9])
    build_topic_10(hb, subs[10])
    build_topic_11(hb, subs[11])
    build_end_matter(hb)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Diet Therapy I.docx"
    out_path = root / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"Generated: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")


if __name__ == "__main__":
    main()
