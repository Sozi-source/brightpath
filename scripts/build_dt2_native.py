"""Native DOCX-to-BrightPath compiler for KNEC 23.2.0 Diet Therapy II.

Follows the locked BrightPath Master Notes Standard (materials/CURRICULUM/BRIGHTPATH_NOTES_THEME.md):
- Minimal centered cover page (Unit 23.2.0 · Module II)
- Clean Page 2 Course Overview (NO Table of Contents)
- Symmetric 20 mm A4 margins -> exact 170.0 mm rail
- Graduated 4-tier visual hierarchy (L1 Banner -> L2 FULL-CAPS Navy -> L3 Navy ▸ -> L4 Charcoal bold -> L5 Justified / Uniform Lists)
- Primary backbone: native COMBINED DIET THERAPY NOTES..docx (preserving ALL real Word tables & bulleted cells!)
- 5 minimal-color print-friendly diagrams + 10.8 mm illustrated callout icons
- Clean student-facing prose (zero inline citations, expanded shorthand, full References & Abbreviations at end)
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn
from docx.table import Table
from docx.text.paragraph import Paragraph

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook
import build_dt1_native as dt1

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
SRC_DOCX = ROOT / "LECTURE NOTES" / "Diet Therapy & Clinical Nutrition" / "COMBINED DIET THERAPY NOTES..docx"
ASSETS_DT2 = ROOT / "POLISHED NOTES" / "_assets" / "dt2"

# DT II–specific typo & artifact cleanup (extends DT I base list)
DT2_TYPO_FIXES = [
    ("LIVER CIRROSIS", "LIVER CIRRHOSIS"),
    ("Liver cirrosis", "Liver cirrhosis"),
    ("liver cirrosis", "liver cirrhosis"),
    ("ANEURSYM", "ANEURYSM"),
    ("aneursym", "aneurysm"),
    ("Cholesteral", "Cholesterol"),
    ("cholesteral", "cholesterol"),
    ("Summery", "Summary"),
    ("Some foods to be avoid these foods", "Foods to Avoid"),
    ("Nutrition therapy Nausea", "Nutrition Therapy for Nausea"),
    ("h Types of hemodialysis", "Types of Hemodialysis"),
    ("Types of hemodialysis", "Types of Haemodialysis"),
    ("Other risks factors of high blood pressure", "Other Risk Factors of High Blood Pressure"),
    ("Symptoms that may be develop", "Symptoms That May Develop"),
    ("Blood vessel diseases (vascular diseases. ) such as", "Blood vessel diseases (vascular diseases) such as:"),
    ("N/B 2.Cholesteral, Lipoproteins and Lipids", "Cholesterol, Lipoproteins and Lipids"),
    ("N/B 2.Cholesterol, Lipoproteins and Lipids", "Cholesterol, Lipoproteins and Lipids"),
    ("Uncontrolled high blood pressure can result into", "Uncontrolled high blood pressure can result in:"),
    ("More or equals 160", "≥ 160"),
    ("More or equals 100", "≥ 100"),
    ("1.73m2.", "1.73 m²"),
    ("1.73m2", "1.73 m²"),
    ("60-90 mL/min", "60–89 mL/min"),
    ("30-60 mL/min", "30–59 mL/min"),
    ("15-30 mL/min", "15–29 mL/min"),
    ("KIDNEY STONES(NEPHROLITHIASIS)", "KIDNEY STONES (NEPHROLITHIASIS)"),
    ("NEPHRITIC SYNDROME /GLOMERULONEPHRITIS", "NEPHRITIC SYNDROME (GLOMERULONEPHRITIS)"),
    ("SYNDROME /GLOMERULONEPHRITIS", "SYNDROME (GLOMERULONEPHRITIS)"),
    ("High Purine Foods/risk factors/causes:", "High-Purine Foods (Limit / Avoid)"),
    ("Moderate Purine Foods: Eat Limited", "Moderate-Purine Foods (Eat Limited)"),
    ("Discases", "Diseases"),
    ("preventdlst", "prevent disease"),
    ("distZ%", "diseases"),
    ("Dietary Management in ", "Dietary Management of "),
    ("uneven heat rhythm(beats)", "uneven heart rhythm (beats)"),
    ("livers ability", "liver’s ability"),
    ("Others Kidneys diseases are", "Other kidney diseases include:"),
    ("Gallstones(Cholelithiasis)", "Gallstones (Cholelithiasis)"),
    ("Gallstones(cholelithiasis)", "Gallstones (Cholelithiasis)"),
    ("Liver Diseases (Liver disease is any condition that affects liver function.)", "Liver Diseases"),
    ("High Purine Foods/risk factors/causes", "High-Purine Foods (Limit / Avoid)"),
    ("Acute renal failure (ARF)", "Acute renal failure"),
    ("N/B.", "Note:"),
    ("N/B:", "Note:"),
    ("N/B", "Note:"),
    ("MYOCARDIAL ISCHEMIA/CARDIAC ISCHEMIA/ISCHEMIC HEART DISEASE", "MYOCARDIAL ISCHEMIA / CARDIAC ISCHEMIA / ISCHEMIC HEART DISEASE"),
    ("such as Stroke. Heart failure.", "such as stroke and heart failure."),
    ("Stroke. Heart failure", "stroke and heart failure"),
    ("This result into reduced supply", "This results in a reduced supply"),
    ("Note:.", "Note:"),
    ("2.LIVER CIRRHOSIS/ SCARRING (FIBROSIS)", "2. LIVER CIRRHOSIS / SCARRING (FIBROSIS)"),
    ("3. ALCOHOLIC LIVER DISEASE/ALCOHOLIC HEPATITIS", "3. ALCOHOLIC LIVER DISEASE / ALCOHOLIC HEPATITIS"),
    ("5. LIVER/HEPATIC FAILURE", "5. LIVER / HEPATIC FAILURE"),
    (
        "Much of the salt we eat is added to the table during eating (20%), fifteen percent comes from salt naturally found in foods and  60% comes from salt added to processed foods (hidden salt).",
        "About 60% of dietary salt comes from processed foods (hidden salt), 20% is added at the table, and 15% occurs naturally in foods.",
    ),
    (
        "when sodium is taken in excess more water is drawn into the circulation, increasing the volume of blood to be pumped. In addition, excess salt makes the arterial walls to be more rigid leading to arteriosclerosis.",
        "excess sodium draws water into the circulation, raising blood volume and stiffening arterial walls (arteriosclerosis).",
    ),
    (
        "A diet low in saturated fat, trans-fats, cholesterol, and refined sugars helps to control elevated LDL and VLDL. Dietary measures are usually inadequate for controlling blood lipids, thus a combination of statin therapy (drugs that can lower cholesterol) and the Therapeutic Lifestyle Changes diet lowers serum lipid levels. Fish oil supplementation (12 g/day) may be beneficial for patients who have IgA nephropathy, which is a caused by the deposition of immunoglobin A in the kidneys",
        "A diet low in saturated fat, trans-fats, cholesterol, and refined sugars helps control elevated LDL and VLDL. Because diet alone is often insufficient, combining statin therapy with Therapeutic Lifestyle Changes lowers blood lipids. Fish oil supplementation (12 g/day) may benefit patients with IgA nephropathy (immunoglobulin A deposition in the kidneys)",
    ),
    (
        "The diagnostic criterion for AKI is an abrupt (within 48 hours) reduction in kidney function defined as an absolute increase in the serum creatinine level of at least 0.3 mg/dL(increase serum creatinine-increase creatinine in the blood because the kidney cannot clear the creatinine. creatinine should be cleared completely by glomeruli), a 50% increase in the serum creatinine level, or a documented urine output of less than 0.5 mL/kg per hour for more than 6 hours",
        "Acute kidney injury (AKI) is diagnosed by an abrupt drop in kidney function within 48 hours: a serum creatinine rise of ≥ 0.3 mg/dL (reduced glomerular clearance), a ≥ 50% rise in serum creatinine, or urine output < 0.5 mL/kg per hour for over 6 hours",
    ),
]

DT2_DROP_PATTERNS = [
    r"^1MAGE\s+OF\s+A\s+NORMAL\s+LIVER.*$",
    r"^IMAGE\s+OF\s+A\s+PATIENT\s+WITH\s+LIVER.*$",
    r"^An\s+image\s+of\s+a\s+liver\s+with\s+cystic\s+fibrosis.*$",
    r"^ORGANS\s+AFFECTED\s+BY\s+CYSTIC\s+FIBROSIS$",
    r"^GALLBLADDER\s+DISEASE$",
    r"^DISEASES\s+OF\s+THE\s+LIVER\s+AND\s+THE\s+GALLBLADDER$",
    r"^TOPIC\s*[:\.]",
    r"^Figure\s+\d+\s*(below|shows|illustrates).*$",
    r"^BY\s+OSONGA.*$",
    r"^Page\s+\d+\s+of\s+\d+$",
    r"^pg\.\s*\d+$",
    r"^_{3,}$",
    r"^-{4,}$",
]

# Extend DT I FORCE_H3 / L2 / TYPO dictionaries cleanly
dt1.TYPO_FIXES.extend(DT2_TYPO_FIXES)
dt1.DROP_PATTERNS.extend(DT2_DROP_PATTERNS)

dt1.FORCE_L2_BY_TOPIC.update({
    2: {
        "(a) diseases of the liver",
        "(b) gallbladder diseases",
        "diseases of the liver",
        "gallbladder diseases",
        "hepatitis",
        "1. hepatitis",
        "2. cirrhosis",
        "cirrhosis",
        "3. alcoholic liver disease",
        "4. liver cancer",
        "5. liver/hepatic failure",
        "liver cancer",
        "liver/hepatic failure",
        "gallstones (cholelithiasis)",
        "choledocholithiasis (common bile duct stones)",
        "cholecystitis disease",
    },
    3: {
        "pancreatic disorders",
        "pancreatitis",
        "acute pancreatitis",
        "chronic pancreatitis",
        "cystic fibrosis (cf)",
        "pancreatic cancer",
    },
    4: {
        "cardiovascular and lung diseases",
        "cardiovascular system",
        "cardiovascular diseases",
        "coronary heart disease",
        "atherosclerosis",
        "cardiac arrhythmia",
        "myocardial ischemia / cardiac ischemia / ischemic heart disease",
        "cerebrovascular disease (stroke)",
        "peripheral vascular disease",
        "congestive heart failure",
        "rheumatic heart disease",
        "myocardial infarction",
        "aneurysm",
        "hypertension",
        "dash diet and high blood pressure",
        "hyperlipidemia",
        "hyperlipoproteinemia",
    },
    5: {
        "renal diseases",
        "diseases of the kidney",
        "nephritic syndrome (glomerulonephritis)",
        "nephrotic syndrome",
        "renal failure",
        "acute kidney injury (aki)",
        "chronic kidney disease",
        "end-stage renal disease (esrd)",
        "dialysis",
        "kidney stones (nephrolithiasis)",
        "polycystic kidney disease",
    },
    6: {
        "gout",
        "hyperthyroidism",
        "hypothyroidism",
    },
})

dt1.FORCE_H3_LABELS.update({
    "functions of the liver": "Functions of the Liver",
    "manufacturing functions": "Manufacturing Functions",
    "storage functions": "Storage Functions",
    "what causes cirrhosis": "What Causes Cirrhosis?",
    "types of hepatitis": "Types of Hepatitis",
    "risk factors to liver disease": "Risk Factors for Liver Disease",
    "types of gallstones": "Types of Gallstones",
    "choledocholithiasis (common bile duct stones)": "Choledocholithiasis (Common Bile Duct Stones)",
    "cholecystitis disease": "Cholecystitis Disease",
    "acalculous gallbladder disease": "Acalculous Gallbladder Disease",
    "general risk factors": "General Risk Factors",
    "functions of the pancreas": "Functions of the Pancreas",
    "anatomy of the pancreas": "Anatomy of the Pancreas",
    "complications associated with pancreatitis": "Complications Associated with Pancreatitis",
    "foods to avoid": "Foods to Avoid",
    "pancreatic cancer staging": "Pancreatic Cancer Staging",
    "nutrition therapy for nausea": "Nutrition Therapy for Nausea",
    "risk factors of cvd /causes of cvd": "Risk Factors and Causes of Cardiovascular Disease",
    "modifiable non lipid risk factors": "Modifiable Non-Lipid Risk Factors",
    "non-modifiable non lipid risk factors": "Non-Modifiable Non-Lipid Risk Factors",
    "prevention and nutrition management of cvd": "Prevention and Nutrition Management of Cardiovascular Disease",
    "cholesterol, lipoproteins and lipids": "Cholesterol, Lipoproteins and Lipids",
    "functions of the kidney": "Functions of the Kidney",
    "how do the kidneys work": "How Do the Kidneys Work?",
    "classification of kidney failure": "Classification of Kidney Failure",
    "pre-esrd (pre-dialysis) dietary management": "Pre-Dialysis Dietary Management",
    "haemodialysis": "Haemodialysis",
    "peritoneal dialysis": "Peritoneal Dialysis",
    "hemodialysis-dietary management": "Haemodialysis Dietary Management",
    "peritoneal dialysis-dietary management": "Peritoneal Dialysis Dietary Management",
    "types of kidney stones": "Types of Kidney Stones",
    "calcium oxalate stones": "Calcium Oxalate Stones",
    "purines": "Purines",
})

# Clean topic header helper with Objectives callout & illustrated icon
def topic_opener(hb: BrightPathHandbook, num: int, title: str, competence: str, objectives: list[str]) -> None:
    hb.new_section(f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {competence.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines += [f"• {o.rstrip('.')}." for o in objectives]
    hb.add_callout("Competence & Specific Learning Objectives", lines)


def practical_box(hb: BrightPathHandbook, activities: list[str]) -> None:
    hb.add_callout(
        "Practical Learning Activities",
        [f"• {a}" for a in activities],
        accent_hex="092B68",
        fill_hex="E8EEF6",
    )


def render_dt2_slice(hb: BrightPathHandbook, items: list[tuple[str, object]], topic_num: int) -> tuple[int, int]:
    """Render DT II slice cleanly, fixing merged AKI banner row and labeling native tables cleanly."""
    processed: list[tuple[str, object]] = []
    wc_extra = 0
    tc_extra = 0
    for kind, obj in items:
        if kind == "t":
            parsed = dt1.extract_clean_table(obj)
            if not parsed:
                continue
            hdr, rows = parsed
            h_join = " ".join(hdr).lower()
            # AKI staging table: row 0 is a merged banner row; row 1 holds real headers!
            if "classification/staging system" in h_join and len(rows) >= 2:
                # Flush accumulated items first so ordering stays exact!
                if processed:
                    w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
                    wc_extra += w
                    tc_extra += t
                    processed = []
                hb.add_table_caption(f"Table {topic_num}.1: Acute Kidney Injury (AKI) Staging System")
                real_hdr = rows[0]
                real_rows = rows[1:]
                widths = dt1.compute_col_widths(real_hdr, real_rows, total_mm=170.0)
                hb.add_table(real_hdr, real_rows, col_widths_mm=widths, font_size=7.9)
                tc_extra += 1
                continue
            # Clean CKD stage caption
            if len(hdr) == 2 and "ckd stage" in h_join and "gfr" in h_join:
                if processed:
                    w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
                    wc_extra += w
                    tc_extra += t
                    processed = []
                hb.add_table_caption(f"Table {topic_num}.2: Stages of Chronic Kidney Disease (by GFR)")
                widths = dt1.compute_col_widths(hdr, rows, total_mm=170.0)
                hb.add_table(hdr, rows, col_widths_mm=widths, font_size=8.2)
                tc_extra += 1
                continue
            # Clean Blood Pressure caption
            if "systolic" in h_join and "diastolic" in h_join:
                if processed:
                    w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
                    wc_extra += w
                    tc_extra += t
                    processed = []
                hb.add_table_caption(f"Table {topic_num}.1: Adult Blood Pressure Classification")
                widths = dt1.compute_col_widths(hdr, rows, total_mm=170.0)
                hb.add_table(hdr, rows, col_widths_mm=widths, font_size=8.2)
                tc_extra += 1
                continue
            # Clean High-Oxalate Foods caption
            if len(hdr) == 3 and hdr[0].strip().lower() == "vegetables" and "fruits" in h_join:
                if processed:
                    w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
                    wc_extra += w
                    tc_extra += t
                    processed = []
                hb.add_table_caption(f"Table {topic_num}.3: Examples of Foods High in Oxalates")
                widths = dt1.compute_col_widths(hdr, rows, total_mm=170.0)
                hb.add_table(hdr, rows, col_widths_mm=widths, font_size=7.9)
                tc_extra += 1
                continue
            # Clean Purine Foods caption
            if "purine" in h_join and len(hdr) == 3:
                if processed:
                    w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
                    wc_extra += w
                    tc_extra += t
                    processed = []
                hb.add_table_caption(f"Table {topic_num}.1: Food Sources Classified by Purine Content")
                widths = dt1.compute_col_widths(hdr, rows, total_mm=170.0)
                hb.add_table(hdr, rows, col_widths_mm=widths, font_size=7.8)
                tc_extra += 1
                continue
        processed.append((kind, obj))

    if processed:
        w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
        wc_extra += w
        tc_extra += t
    return wc_extra, tc_extra


def add_dt2_overview(hb: BrightPathHandbook) -> None:
    hb.new_section("Course Overview")
    hb.add_topic_banner("MODULE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Diet Therapy II builds directly on the foundations of Diet Therapy I by applying clinical nutrition assessment, "
        "diet modification, and patient counselling to complex organ-system disorders — liver, gallbladder, pancreatic, "
        "cardiovascular, renal, and metabolic conditions — within the Kenyan healthcare context.",
        bold_lead="Unit Purpose:",
    )
    hb.add_h2("General Objectives")
    hb.add_para("Upon successful completion of this module unit, the trainee should be able to:")
    hb.add_numbered([
        "Apply knowledge of nutrition and dietetics in the clinical management of liver, gallbladder, pancreatic, cardiovascular, renal, and selected metabolic disorders.",
        "Plan therapeutic Kenyan diets that adjust energy, protein, fat, sodium, potassium, phosphorus, purines, and fluids according to organ function.",
        "Counsel patients and caregivers on sustainable dietary and lifestyle modifications to prevent disease progression and complications.",
        "Identify emerging issues and trends in clinical diet therapy and formulate practical strategies to address them.",
    ])
    hb.add_callout(
        "Delivery Methods, Resources & Assessment",
        [
            "• Learning Resources: Clinical nutrition manuals, Kenya Food Composition Tables, renal/cardiac exchange lists, lab case charts, and therapeutic food models.",
            "• Learning Activities: Lectures, clinical case studies, meal-planning workshops, hospital ward observations, and group counselling simulations.",
            "• Evaluation Methods: Continuous assessment tests, practical diet-planning assignments, written examinations, and case presentations.",
        ],
    )


def build_topic_1(hb: BrightPathHandbook) -> None:
    topic_opener(
        hb,
        1,
        "Introduction to Diet Therapy II",
        "The trainee should have the ability to apply diet therapy principles to organ-system disorders and define the scope of clinical nutrition practice",
        [
            "Explain key clinical terms used across organ-system diet therapy.",
            "Explain the importance of specialized diet therapy in chronic and acute organ disease.",
            "Discuss the scope of diet therapy across hospital, dialysis, outpatient, and community settings.",
        ],
    )
    hb.add_h2("1.1  MEANING OF KEY TERMS")
    hb.add_table(
        ["Term", "Clinical Definition"],
        [
            ["Chronic Disease", "A long-term condition that typically progresses slowly and requires ongoing medical and dietary management to prevent complications and preserve organ function."],
            ["Organ-Specific Diet", "A therapeutic meal plan modified in specific nutrients (such as sodium, potassium, phosphorus, protein, fat, or purines) to match the altered physiology of a diseased organ."],
            ["Glomerular Filtration Rate", "The volume of fluid filtered by the kidney glomeruli per minute, expressed in mL/min/1.73 m², used to classify chronic kidney disease severity."],
            ["Portal Hypertension", "Elevated blood pressure within the hepatic portal vein system, commonly caused by liver cirrhosis and leading to ascites and varices."],
            ["Steatorrhoea", "Passage of pale, bulky, greasy, foul-smelling stools resulting from impaired fat digestion or absorption (such as in chronic pancreatitis or cholestasis)."],
            ["Atherosclerosis", "Progressive narrowing and hardening of arteries caused by deposition of lipid-rich plaque within the vessel wall."],
            ["Renal Replacement Therapy", "Life-sustaining treatments that replace lost kidney filtering function, including haemodialysis, peritoneal dialysis, and kidney transplantation."],
        ],
        col_widths_mm=[48, 122],
        font_size=8.2,
    )
    hb.add_h2("1.2  IMPORTANCE & SCOPE OF DIET THERAPY II")
    hb.add_para(
        "Unlike general supportive diets covered in Diet Therapy I, organ-system disorders directly alter how the body digests, "
        "metabolizes, stores, and excretes specific nutrients. Precise dietary adjustments prevent toxic metabolite buildup, "
        "slow organ damage, reduce hospital admissions, and preserve quality of life."
    )
    hb.add_bullets([
        "Inpatient Acute Care: Managing hepatic encephalopathy, acute pancreatitis, decompensated heart failure, hypertensive crisis, and acute kidney injury.",
        "Chronic Outpatient Clinics: Slowing progression of chronic kidney disease, fatty liver disease, hypertension, hyperlipidaemia, and gout through individualized counselling.",
        "Dialysis & Specialized Units: Balancing higher protein needs with strict fluid, sodium, potassium, and phosphorus limits during haemodialysis and peritoneal dialysis.",
        "Community Prevention: Promoting locally available, heart-healthy and kidney-protective Kenyan foods, regular physical activity, tobacco cessation, and alcohol moderation.",
    ])
    hb.add_review_box([
        "Explain four ways Diet Therapy II extends the core principles introduced in Diet Therapy I.",
        "Define portal hypertension, steatorrhoea, atherosclerosis, and glomerular filtration rate.",
        "Outline three clinical settings where specialized organ-system diet therapy is delivered in Kenya.",
    ])


def build_topic_6_emerging(hb: BrightPathHandbook) -> None:
    topic_opener(
        hb,
        6,
        "Emerging Issues and Trends in Diet Therapy II",
        "The trainee should have the ability to identify emerging issues in clinical diet therapy and develop practical strategies to address them",
        [
            "Discuss emerging clinical and nutritional trends affecting liver, cardiac, pancreatic, and renal care.",
            "Identify challenges posed by emerging trends in Kenya and similar healthcare settings.",
            "Explain practical coping and policy strategies for clinicians and patients.",
        ],
    )
    hb.add_h2("6.1  CURRENT EMERGING TRENDS")
    hb.add_table(
        ["Emerging Trend", "Clinical Significance"],
        [
            ["Rising Non-Communicable Diseases", "Rapid urbanization and dietary shifts in Kenya are driving sharp increases in hypertension, obesity, dyslipidaemia, stroke, and diabetic kidney disease."],
            ["Steatotic Liver Disease", "Fatty liver linked to obesity, insulin resistance, and metabolic syndrome is now a leading cause of chronic liver disease alongside viral hepatitis and alcohol."],
            ["Plant-Forward Renal & Cardiac Diets", "Contemporary care emphasizes minimally processed whole plant foods (beans, vegetables, whole grains, nuts) adjusted carefully to individual potassium and phosphorus levels."],
            ["Sodium & Hidden Additives Awareness", "Ultra-processed foods, seasoning cubes, and packaged snacks contain high amounts of hidden sodium and inorganic phosphate additives that rapidly worsen blood pressure and kidney disease."],
            ["Digital Health & Remote Monitoring", "Mobile food trackers, blood pressure logs, telehealth clinics, and continuous glucose monitors improve long-term adherence between clinic visits."],
            ["Early Nutrition Screening in Dialysis & Cardiac Care", "Routine screening prevents protein-energy wasting, which strongly predicts mortality in chronic kidney disease, cirrhosis, and heart failure."],
        ],
        col_widths_mm=[52, 118],
        font_size=8.0,
    )
    hb.add_h2("6.2  CHALLENGES & PRACTICAL STRATEGIES")
    hb.add_bullets([
        "High Cost of Specialized Diets & Dialysis: Counsel patients using affordable Kenyan staples (omena, sukuma wiki, cabbage, rice, beans with soaking/double-boiling where potassium restriction is required) rather than expensive imported products.",
        "Late Presentation to Clinics: Strengthen community screening for blood pressure, fasting glucose, body mass index, and urinalysis at primary healthcare level.",
        "Nutrition Misinformation & Herbal Cures: Empathetically correct dangerous claims about unverified herbal cleanses (which can trigger hepatotoxicity or acute kidney injury) using clear, evidence-based counselling.",
        "Limited Multidisciplinary Staffing: Use structured care checklists, group education sessions, and concise Kenyan meal-planning handouts to maximize impact during short clinic visits.",
    ])
    hb.add_review_box([
        "Explain three emerging trends currently shaping cardiovascular and renal diet therapy in Kenya.",
        "Why are inorganic phosphate additives in ultra-processed foods particularly harmful in chronic kidney disease?",
        "Suggest four practical ways to make a kidney- or heart-healthy diet affordable for a low-income Kenyan household.",
    ])


def build_dt2_end_matter(hb: BrightPathHandbook) -> None:
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & References", "")

    hb.add_h2("Common Clinical Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term", "Abbreviation", "Full Term"],
        [
            ["AKI", "Acute Kidney Injury", "HDL / LDL", "High- / Low-Density Lipoprotein"],
            ["APD / CAPD", "Automated / Continuous Ambulatory Peritoneal Dialysis", "HTN", "Hypertension"],
            ["BP", "Blood Pressure (mm Hg)", "KDIGO", "Kidney Disease: Improving Global Outcomes"],
            ["CHF", "Congestive Heart Failure", "MI", "Myocardial Infarction"],
            ["CKD", "Chronic Kidney Disease", "PERT", "Pancreatic Enzyme Replacement Therapy"],
            ["COPD", "Chronic Obstructive Pulmonary Disease", "PKD", "Polycystic Kidney Disease"],
            ["CVD", "Cardiovascular Disease", "RRT", "Renal Replacement Therapy"],
            ["DASH", "Dietary Approaches to Stop Hypertension", "TSH / T3 / T4", "Thyroid-Stimulating Hormone / Thyroid Hormones"],
            ["ESRD", "End-Stage Renal Disease", "VLDL", "Very-Low-Density Lipoprotein"],
            ["GFR", "Glomerular Filtration Rate (mL/min/1.73 m²)", "VLDL", "Very-Low-Density Lipoprotein"],
            ["HD / PD", "Haemodialysis / Peritoneal Dialysis", "WHO", "World Health Organization"],
        ],
        col_widths_mm=[24, 61, 24, 61],
        font_size=7.7,
    )

    hb.add_h2("Glossary of Essential Diet Therapy II Terms")
    hb.add_table(
        ["Term", "Concise Meaning"],
        [
            ["Ascites", "Abnormal accumulation of fluid inside the peritoneal (abdominal) cavity, commonly seen in cirrhosis."],
            ["Azotaemia", "Elevated blood levels of nitrogenous waste products such as urea and creatinine due to reduced kidney clearance."],
            ["Cholelithiasis", "Presence of hardened stones (gallstones) inside the gallbladder."],
            ["Dyslipidaemia", "Abnormal blood lipid levels, including raised LDL cholesterol, raised triglycerides, or low HDL cholesterol."],
            ["Hepatic Encephalopathy", "Reversible brain dysfunction caused by buildup of toxins such as ammonia when the liver cannot detoxify blood."],
            ["Hyperuricaemia", "Elevated serum uric acid levels that can crystallize inside joints and trigger acute gout."],
            ["Nephrolithiasis", "Formation of mineral or acid crystal stones within the kidneys or urinary tract."],
            ["Oedema", "Swelling caused by excess fluid trapped within body tissues, commonly around ankles, feet, or face."],
            ["Proteinuria", "Presence of excess protein (especially albumin) in the urine, an early marker of kidney damage."],
            ["Uraemia", "Clinical syndrome of nausea, fatigue, confusion, and itching resulting from advanced kidney failure."],
        ],
        col_widths_mm=[42, 128],
        font_size=8.1,
    )

    hb.add_h2("Authoritative References & Curriculum Sources")
    hb.add_bullets([
        "KNEC (Kenya National Examinations Council). Diploma in Nutrition and Dietetics Curriculum — Module II, Unit 23.2.0: Diet Therapy II.",
        "Ministry of Medical Services / Ministry of Health, Kenya. Kenya National Manual for Clinical Nutrition and Dietetics.",
        "FAO & Government of Kenya (2018). Kenya Food Composition Tables, 1st Edition. Nairobi: FAO/MoH.",
        "Mahan, L. K., & Raymond, J. L. Krause's Food & the Nutrition Care Process. Elsevier.",
        "Nelms, M., Sucher, K., & Long, S. Nutrition Therapy and Pathophysiology. Thomson / Cengage Learning.",
        "KDIGO Clinical Practice Guidelines for the Evaluation and Management of Chronic Kidney Disease.",
        "National Heart, Lung, and Blood Institute (NHLBI). Your Guide to Lowering Your Blood Pressure with DASH.",
    ], strip_citations=False)


def main() -> None:
    # Also avoid duplicate "Dialysis" L2 inside Topic 5 + skip garbled orphan lines
    dt1.FORCE_L2_BY_TOPIC[5].discard("dialysis")
    dt1.FORCE_H3_LABELS["dialysis"] = "Dialysis Overview"
    # Keep real ALL-CAPS HEPATITIS as L2 (bullets stay bullets via upper_ratio guard!)
    print(f"Loading native DOCX source: {SRC_DOCX.name}...")
    src_doc = Document(str(SRC_DOCX))
    stream = dt1.get_body_stream(src_doc)

    # Exact verified DT II slices in document order
    slices = {
        "T2": stream[1662:1891],   # Liver & Gallbladder
        "T3": stream[1891:2121],   # Pancreatic Disorders
        "T4": stream[2121:2813],   # Cardiovascular Diseases & Hypertension
        "T5": stream[2813:3712],   # Renal Disorders
        "T6": stream[3712:3794],   # Metabolic & Endocrine (Gout, Thyroid)
    }

    hb = BrightPathHandbook(
        unit_code="23.2.0",
        unit_title="Diet Therapy II",
        module_label="Module II",
        subtitle="Complete Digital Lecture Notes",
        hours_text="66 Nominal Hours",
    )

    add_dt2_overview(hb)
    stats = {}

    # Topic 1: Introduction & Scope
    build_topic_1(hb)
    stats["T1"] = "Core overview module"

    # Topic 2: Liver & Gallbladder
    topic_opener(
        hb, 2, "Diseases of the Liver and Gallbladder",
        "The trainee should have the ability to manage liver and gallbladder diseases using evidence-based dietary modifications",
        [
            "Describe types of liver and gallbladder diseases and disorders.",
            "Explain the etiology and causes of liver and gallbladder diseases.",
            "Describe signs and symptoms of liver and gallbladder diseases.",
            "Discuss medical and dietary management of liver and gallbladder diseases.",
        ],
    )
    hb.add_figure(
        ASSETS_DT2 / "fig2_0_liver_gallbladder_anatomy.jpg",
        "Figure 2.1: Anatomy of the human liver, gallbladder, biliary ducts, and portal vein.",
        width_mm=124,
    )
    hb.add_figure(
        ASSETS_DT2 / "fig2_1_liver_progression.png",
        "Figure 2.2: Progression of chronic liver disease with core nutrition priorities at each stage.",
        width_mm=166,
    )
    wc, tc = render_dt2_slice(hb, slices["T2"], topic_num=2)
    stats["T2"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Avoid alcohol completely in every liver condition — viral hepatitis, fatty liver, cirrhosis, and hepatic failure.",
        "Prevent muscle wasting in cirrhosis with adequate energy, sufficient protein, and small frequent meals including a late-evening snack.",
        "Restrict sodium when ascites or oedema is present; adjust dietary fat according to tolerance and steatorrhoea in gallbladder disease.",
    ])
    practical_box(hb, [
        "Plan a 1-day Kenyan menu for a patient with compensated cirrhosis and mild ascites (adequate energy, adequate protein, low sodium).",
        "Design a low-fat symptomatic-phase meal plan for a patient with acute cholelithiasis using locally available Kenyan foods.",
    ])
    hb.add_review_box([
        "Outline five metabolic functions of the liver and explain how liver disease disrupts them.",
        "Differentiate between viral hepatitis A, B, and C with respect to transmission and prevention.",
        "Explain the dietary management of liver cirrhosis with ascites.",
        "Compare the four main risk factors for gallstones and outline practical dietary prevention.",
    ])

    # Topic 3: Pancreatic Disorders
    topic_opener(
        hb, 3, "Pancreatic Disorders",
        "The trainee should have the ability to plan therapeutic diets for management of pancreatic diseases and disorders",
        [
            "Explain the meaning of key terms related to pancreatic disorders.",
            "Describe the main types of pancreatic disorders and their clinical features.",
            "Discuss nutritional and medical management of acute pancreatitis, chronic pancreatitis, cystic fibrosis, and pancreatic cancer.",
        ],
    )
    hb.add_figure(
        ASSETS_DT2 / "fig3_0_pancreas_anatomy.jpg",
        "Figure 3.1: Anatomy of the pancreas, pancreatic duct, common bile duct, and duodenum.",
        width_mm=120,
    )
    hb.add_figure(
        ASSETS_DT2 / "fig3_1_pancreatitis_nutrition.png",
        "Figure 3.2: Comparison of nutritional management across mild acute, severe acute, and chronic pancreatitis.",
        width_mm=166,
    )
    wc, tc = render_dt2_slice(hb, slices["T3"], topic_num=3)
    stats["T3"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Mild acute pancreatitis advances quickly from brief bowel rest to low-fat oral meals; severe acute cases benefit from early enteral nutrition.",
        "Chronic pancreatitis causes fat malabsorption and diabetes — pair meals with pancreatic enzyme replacement therapy and monitor fat-soluble vitamins.",
        "Maintain lifelong alcohol and smoking cessation to prevent recurrent pancreatic injury.",
    ])
    practical_box(hb, [
        "Formulate a progressive 3-stage feeding plan (clear liquid → soft low-fat → maintenance) for a patient recovering from acute pancreatitis.",
        "Develop a high-energy Kenyan meal plan for an adult with chronic pancreatitis experiencing steatorrhoea and weight loss.",
    ])
    hb.add_review_box([
        "Distinguish between the exocrine and endocrine functions of the pancreas.",
        "Compare the dietary management of acute versus chronic pancreatitis.",
        "Why do patients with cystic fibrosis require higher energy, salt, pancreatic enzymes, and fat-soluble vitamins?",
        "List four common dietary challenges seen in pancreatic cancer and practical solutions for each.",
    ])

    # Topic 4: Cardiovascular Diseases & Hypertension
    topic_opener(
        hb, 4, "Cardiovascular Diseases and Hypertension",
        "The trainee should have the ability to manage cardiovascular diseases and hypertension through therapeutic diet and lifestyle modification",
        [
            "Explain key terms associated with cardiovascular disease and hypertension.",
            "Describe the types, causes, and modifiable versus non-modifiable risk factors of cardiovascular disease.",
            "Describe clinical signs, symptoms, and complications of coronary heart disease, stroke, heart failure, and hypertension.",
            "Apply therapeutic dietary modifications including the DASH diet and lipid-lowering nutrition therapy.",
        ],
    )
    hb.add_figure(
        ASSETS_DT2 / "fig4_0_heart_anatomy.jpg",
        "Figure 4.1: Coronal cutaway anatomy of the human heart and major vessels.",
        width_mm=118,
    )
    hb.add_figure(
        ASSETS_DT2 / "fig4_1_dash_bp_chart.png",
        "Figure 4.2: Adult blood pressure continuum and daily DASH eating plan targets (2,000 kcal/day).",
        width_mm=166,
    )
    wc, tc = render_dt2_slice(hb, slices["T4"], topic_num=4)
    stats["T4"] = f"{wc:,}w, {tc} tables"
    hb.add_h2("4.2  LUNG DISEASES (COPD, EMPHYSEMA & CHRONIC BRONCHITIS)")
    hb.add_para(
        "Chronic lung diseases increase the work of breathing and resting energy expenditure while causing early satiety, "
        "fatigue, and weight loss. Targeted nutrition preserves respiratory muscle strength, eases breathing, and lowers infection risk."
    )
    hb.add_table_caption("Table 4.2: Nutritional Management of Common Chronic Lung Diseases")
    hb.add_table(
        ["Condition", "Key Features & Nutrition Risks", "Core Dietary Modifications"],
        [
            ["Chronic Obstructive Pulmonary Disease (COPD)", "Progressive airflow limitation causing high breathing effort, dyspnoea while eating, muscle wasting, and weight loss.", "Small, frequent, energy-dense meals (5–6/day); adequate protein to preserve diaphragm and respiratory muscles; avoid overfeeding to prevent excess carbon dioxide load."],
            ["Emphysema", "Destruction of lung alveoli with air trapping and flattened diaphragm; rapid fullness and severe lean-mass loss.", "Eat larger meals earlier when energy is highest; avoid gas-forming foods (excess beans, cabbage, carbonated drinks) that press on the diaphragm; rest before meals."],
            ["Chronic Bronchitis", "Persistent productive cough and mucus buildup; risk of dehydration, fatigue, and respiratory infections.", "Warm, adequate fluids (unless restricted for heart failure) to thin mucus; nutrient-dense soft meals; antioxidant-rich fruits and vegetables."],
        ],
        col_widths_mm=[38, 60, 72],
        font_size=7.8,
    )
    hb.add_summary_box([
        "Target modifiable cardiovascular risk factors together: diet, physical activity, healthy weight, zero tobacco, and limited alcohol.",
        "The DASH diet emphasizes vegetables, fruits, whole grains, low-fat dairy, beans, and lean fish/poultry while capping sodium.",
        "In chronic lung diseases (COPD, emphysema, chronic bronchitis), provide small frequent energy-dense meals, adequate protein, and fluids to ease breathing and preserve muscle.",
    ])
    practical_box(hb, [
        "Adapt a standard Kenyan family menu (ugali, beef stew, sukuma wiki, mandazi, tea) to fully comply with DASH and lipid-lowering principles.",
        "Conduct a mock 10-minute lifestyle and sodium-reduction counselling session for a newly diagnosed hypertensive adult.",
    ])
    hb.add_review_box([
        "Classify modifiable and non-modifiable risk factors for cardiovascular disease.",
        "State the blood pressure categories and outline the core daily food-group targets of the DASH diet.",
        "Differentiate between LDL, HDL, and VLDL cholesterol in relation to atherosclerosis risk.",
        "Outline five key dietary modifications for a patient with congestive heart failure.",
    ])

    # Topic 5: Renal Diseases & Disorders
    topic_opener(
        hb, 5, "Renal Diseases and Disorders",
        "The trainee should have the ability to plan individualized therapeutic diets for patients with acute and chronic renal conditions",
        [
            "Explain the normal functions of the kidneys and key renal nutrition terms.",
            "Describe nephritic syndrome, nephrotic syndrome, acute kidney injury, chronic kidney disease, kidney stones, and polycystic kidney disease.",
            "Explain the etiology, causes, stages, and symptoms of renal disorders.",
            "Plan therapeutic diets for pre-dialysis chronic kidney disease, haemodialysis, peritoneal dialysis, and nephrolithiasis.",
        ],
    )
    hb.add_figure(
        ASSETS_DT2 / "fig5_0_kidney_anatomy.jpg",
        "Figure 5.1: Coronal cross-section anatomy of the human kidney and major vessels.",
        width_mm=114,
    )
    hb.add_figure(
        ASSETS_DT2 / "fig5_1_ckd_stages_gfr.png",
        "Figure 5.2: Five stages of chronic kidney disease (CKD) by glomerular filtration rate and key nutrition focus.",
        width_mm=166,
    )
    hb.add_figure(
        ASSETS_DT2 / "fig5_2_hd_vs_pd.png",
        "Figure 5.3: Key nutrient comparison across pre-dialysis CKD, haemodialysis, and peritoneal dialysis.",
        width_mm=166,
    )
    wc, tc = render_dt2_slice(hb, slices["T5"], topic_num=5)
    stats["T5"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Protein needs flip sharply at dialysis: pre-dialysis CKD limits protein to slow progression, while haemodialysis and peritoneal dialysis require HIGHER protein.",
        "Match fluid, sodium, potassium, and phosphorus prescriptions strictly to serum labs, urine output, oedema, and dialysis type.",
        "Replace water-soluble vitamins lost during dialysis and emphasize safe cooking methods (such as leaching vegetables) when potassium is elevated.",
    ])
    practical_box(hb, [
        "Compute daily energy, protein, fluid, and sodium targets for a 65 kg Kenyan adult on haemodialysis with 400 mL/day urine output.",
        "Prepare a Kenyan food-substitution sheet separating high-potassium and low-potassium vegetables and fruits.",
        "Design a kidney-stone prevention sheet covering hydration, sodium moderation, and oxalate awareness.",
    ])
    hb.add_review_box([
        "Contrast nephritic syndrome and nephrotic syndrome in clinical presentation and protein management.",
        "State the five stages of chronic kidney disease using GFR cut-offs.",
        "Explain why haemodialysis and peritoneal dialysis patients require more protein than pre-dialysis patients.",
        "Outline five dietary strategies to prevent recurrent calcium oxalate kidney stones.",
    ])

    # Topic 6: Emerging Issues & Trends (maps strictly 1:1 to KNEC 23.2.06!)
    build_topic_6_emerging(hb)
    stats["T6"] = "Core overview module"

    # Appendix: Metabolic & Endocrine Disorders (Gout & Thyroid — bonus reference from source notes)
    hb.new_section("Appendix: Gout and Thyroid Disorders")
    hb.add_topic_banner("APPENDIX", "Appendix: Metabolic & Endocrine Disorders — Gout & Thyroid", "")
    hb.add_para(
        "The following reference notes on gout, hyperthyroidism, and hypothyroidism are retained as an optional clinical appendix "
        "so Topics 1–6 align strictly with KNEC 23.2.01–23.2.06.",
        bold_lead="Note:",
        space_after=4.5,
    )
    wc, tc = render_dt2_slice(hb, slices["T6"], topic_num=6)
    stats["APP"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "In gout, limit organ meats, shellfish, sugary beverages, and alcohol (especially beer); emphasize hydration, low-fat dairy, and gradual weight management.",
        "Hyperthyroidism raises metabolic rate — provide high-energy, high-protein, nutrient-dense meals to prevent muscle wasting.",
        "Hypothyroidism slows metabolism — support healthy weight with fibre-rich balanced meals and separate levothyroxine from iron or calcium supplements.",
    ])
    practical_box(hb, [
        "Build a 1-day low-purine Kenyan meal plan for an adult recovering from an acute gout flare.",
    ])
    hb.add_review_box([
        "Explain the relationship between purine metabolism, serum uric acid, and acute gout attacks.",
        "Give four examples each of high-purine and low-purine foods commonly eaten in Kenya.",
        "Contrast the energy and protein priorities in hyperthyroidism versus hypothyroidism.",
    ])

    build_dt2_end_matter(hb)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Diet Therapy II.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
