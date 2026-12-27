"""Native DOCX-to-BrightPath compiler for KNEC 38.3.0 Diet Therapy III.

Applies ALL locked BrightPath Master Template settings (identical to DT I & DT II v8):
- Minimal centered cover page (Unit 38.3.0 · Module III)
- Clean Page 2 Course Overview (NO Table of Contents)
- Symmetric 20 mm A4 margins -> exact 170.0 mm rail
- Graduated 4-tier hierarchy (L1 Banner -> L2 FULL-CAPS Navy -> L3 Navy ▸ -> L4 Charcoal bold -> L5 Justified)
- Flush 0.0 mm semantic bullet/number variety (•, ✓, ◆, –, 1.2.3.)
- Primary backbone: native COMBINED DIET THERAPY NOTES..docx (preserving ALL 18 real Word tables!)
- Compressed monochrome B&W diagrams + compressed respiratory anatomy illustration (<2 MB total!)
- Large 10.8 mm illustrated callout icons + Key Takeaways summary boxes
- Clean student-facing prose (zero inline citations, expanded shorthand, full References & Abbreviations at end)
"""

from __future__ import annotations

import sys
from pathlib import Path

from docx import Document

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook
import build_dt1_native as dt1

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
SRC_DOCX = ROOT / "LECTURE NOTES" / "Diet Therapy & Clinical Nutrition" / "COMBINED DIET THERAPY NOTES..docx"
ASSETS_DT3 = ROOT / "POLISHED NOTES" / "_assets" / "dt3"

DT3_TYPO_FIXES = [
    ("FEBRIBLE CONDITIONS", "FEBRILE CONDITIONS"),
    ("FEBRIBLE", "FEBRILE"),
    ("MUSCULOSKELETOL", "MUSCULOSKELETAL"),
    ("Musculoskeletol", "Musculoskeletal"),
    ("SERVERE STRESS", "SEVERE STRESS"),
    ("PHARNGITIS", "PHARYNGITIS"),
    ("Pharngitis", "Pharyngitis"),
    ("RHINOPHARYNGIS", "RHINOPHARYNGITIS"),
    ("NASOPHARYNGIS", "NASOPHARYNGITIS"),
    ("G, protein/kg BW/day", "Protein (g/kg/day)"),
    ("Foods to Allow and to Av", "Foods to Allow and to Avoid"),
    ("Third-degree burns: They", "Third-degree burns: They"),
    ("heals 2–3 wks", "heals 2–3 weeks"),
    ("CONDITIONS LEADING TO METABOLIC STRESS: SEPSIS, STARVATION, TRAUMA, BURNS AND SURGERY",
     "METABOLIC STRESS: SEPSIS, STARVATION, TRAUMA, AND SURGERY"),
    ("Growth hormone –Realized from the anterior pituitary gland.",
     "Growth hormone: Released from the anterior pituitary gland."),
    ("If sepsis progress to septic shock",
     "If sepsis progresses to septic shock"),
    ("Sepsis(infection)", "Sepsis (infection)"),
    ("Shock: sudden disturbance of mental equilibrium; characterized by failure of the circulatory system to maintain adequate blood flow to vital organs",
     "Shock: Life-threatening failure of the circulatory system to maintain adequate blood flow and oxygen delivery to vital organs."),
    ("Cytokines: pro-inflammatory proteins released by cells of the immune system that serves to regulate",
     "Cytokines: Pro-inflammatory proteins released by immune cells that regulate"),
    ("Multiple organ dysfunction syndrome (MODS) - organ dysfunction",
     "Multiple organ dysfunction syndrome (MODS): Organ dysfunction"),
    ("Trauma- trauma refers to a massive crush",
     "Trauma: A severe crush, injury, or damage to the body"),
    ("blood stream", "bloodstream"),
    ("result into fever", "result in fever"),
    ("Exogenous factors( infection)", "Exogenous factors (infection)"),
    ("diphtheria ,tetanus", "diphtheria and tetanus"),
    ("diphtheria,tetanus", "diphtheria and tetanus"),
    ("result into fever", "result in fever"),
    ("Trauma;", "Trauma:"),
    ("Small pox, viral hepatitis Influenza", "Smallpox, viral hepatitis, influenza"),
    ("Loss of appetite :May", "Loss of appetite: May"),
    ("When food don’t just taste right/", "Alterations of taste and smell: "),
    ("results into fever", "result in fever"),
    ("heat produce in the body", "heat produced in the body"),
    ("raising the body’s natural metabolic.", "raising the body’s natural metabolic rate."),
    ("Dry mouth/xerostomia: May", "Dry mouth (xerostomia): May"),
    ("mouthwash/rises", "mouthwash/rinses"),
    ("diarrhea: May", "Diarrhea: May"),
    ("Ca should be included", "calcium should be included"),
    ("B6", "Vitamin B6"),
    ("Vitamin Vitamin B6", "Vitamin B6"),
    ("ileus( blockage", "ileus (blockage"),
    ("elective (schedule in advance", "elective (scheduled in advance"),
    ("Causes Conditions that can cause sinus blockage include:", "Conditions that can cause sinus blockage include:"),
    ("N/B.", "Note:"),
    ("N/B:", "Note:"),
    ("N/B", "Note:"),
    ("Note:.", "Note:"),
    ("skil and attitudes", "skills and attitudes"),
    ("prevent diseas", "prevent diseases"),
]

DT3_DROP_PATTERNS = [
    r"^TOPIC\s*[:\.]",
    r"^CAUTION\s*:$",
    r"^Figure\s+\d+\s*(below|shows|illustrates).*$",
    r"^BY\s+OSONGA.*$",
    r"^Page\s+\d+\s+of\s+\d+$",
    r"^pg\.\s*\d+$",
    r"^_{3,}$",
    r"^-{4,}$",
]

dt1.TYPO_FIXES.extend(DT3_TYPO_FIXES)
dt1.DROP_PATTERNS.extend(DT3_DROP_PATTERNS)

dt1.FORCE_L2_BY_TOPIC.update({
    1: {
        "the respiratory system",
        "infections of the respiratory system",
        "upper respiratory tract infections",
        "common cold (nasopharyngitis/ rhinopharyngitis)",
        "common cold (nasopharyngitis/rhinopharyngitis)",
        "sinusitis",
        "pharyngitis (sore throat)",
        "epiglottitis",
        "laryngotracheitis (croup)",
        "lower respiratory tract infections",
        "lower tract infections",
        "bronchitis",
        "pneumonia",
    },
    2: {
        "febrile conditions",
    },
    3: {
        "metabolic response to starvation",
        "metabolic response to severe stress (burns, surgery, critical illness, accidents, sepsis)",
        "nutrition in surgery",
        "nutrition care and support in the intensive care",
        "feeding of low birth weight and preterm infants",
    },
    4: {
        "nutrition in burns",
    },
    5: {
        "medical nutrition therapy for cancer",
    },
    6: {
        "musculoskeletal disorder",
        "musculoskeletal disorders",
    },
})

dt1.FORCE_H3_LABELS.update({
    "stress": "Stress",
    "burn care in the first 24 hours": "Burn Care in the First 24 Hours",
    "burns of special regions: face, hands, feet, perineum": "Burns of Special Regions (Face, Hands, Feet, Perineum)",
    "classification of fevers": "Classification of Fevers",
    "introduction": "Introduction",
    "definition of terms": "Definition of Terms",
    "symptoms of sinusitis include": "Symptoms of Sinusitis",
    "symptoms of a middle ear infection include": "Symptoms of a Middle Ear Infection",
    "symptoms": "Symptoms",
    "causes": "Causes",
    "diagnosis": "Diagnosis",
    "treatment": "Treatment",
    "classification of fever": "Classification of Fever",
    "symptoms of fever": "Symptoms of Fever",
    "benefits of fever": "Benefits of Fever",
    "complications of fever": "Complications of Fever",
    "dietary modification in fevers": "Dietary Modification in Fevers",
    "medical nutrition therapy for metabolically stressed patients": "Medical Nutrition Therapy for Metabolically Stressed Patients",
    "harris-benedict formula": "Harris–Benedict Formula",
    "protein requirements": "Protein Requirements",
    "vitamin/mineral needs": "Vitamin and Mineral Needs",
    "fluid needs": "Fluid Needs",
    "micronutrient supplementation": "Micronutrient Supplementation",
    "mucositis/stomatitis": "Mucositis / Stomatitis",
    "neutropenia": "Neutropenia",
    "hydration and dehydration": "Hydration and Dehydration",
    "dry mouth": "Dry Mouth (Xerostomia)",
    "constipation": "Constipation",
    "malaria": "Malaria",
    "tuberculosis": "Tuberculosis (TB)",
})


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


def render_dt3_slice(hb: BrightPathHandbook, items: list[tuple[str, object]], topic_num: int) -> tuple[int, int]:
    """Render DT III native stream while cleaning merged banner rows & captioning key tables."""
    processed: list[tuple[str, object]] = []
    wc_tot = 0
    tc_tot = 0
    tbl_seq = 0
    _skip_pneu_until_risk = False

    def flush_proc():
        nonlocal processed, wc_tot, tc_tot
        if processed:
            w, t = dt1.render_native_slice(hb, processed, topic_num=topic_num)
            wc_tot += w
            tc_tot += t
            processed = []

    for kind, obj in items:
        if kind == "p" and topic_num == 1:
            pt = dt1.clean_str(obj.text)
            if "pneumonia is classified according to the types of germs" in pt.lower():
                flush_proc()
                hb.add_para("Pneumonia is classified according to the types of germs that cause it and where the infection was acquired:")
                hb.add_h4("1. Community-Acquired Pneumonia")
                hb.add_para(
                    "Community-acquired pneumonia is the most common type of pneumonia. It occurs outside of hospitals or other health care facilities. It may be caused by:"
                )
                hb.add_bullets([
                    "Bacteria: The most common cause of bacterial pneumonia is Streptococcus pneumoniae. It can occur on its own or after a cold or the flu. Mycoplasma pneumoniae can also cause milder pneumonia (often called walking pneumonia, which does not require bed rest).",
                    "Viruses: Some of the viruses that cause colds and the flu can cause pneumonia. Viruses are the most common cause of pneumonia in children younger than 5 years. Viral pneumonia is usually mild, but in some cases it can become very serious.",
                    "Fungi: Most common in people with chronic health problems or weakened immune systems, and in people who have inhaled large doses of the organisms from soil or bird droppings.",
                ], style="diamond")
                hb.add_h4("2. Hospital-Acquired Pneumonia")
                hb.add_para(
                    "Some people catch pneumonia during a hospital stay for another illness. This type of pneumonia can be serious because the bacteria causing it may be more resistant to antibiotics. People on breathing machines (ventilators), often used in intensive care units, are at higher risk."
                )
                hb.add_h4("3. Health Care-Acquired Pneumonia")
                hb.add_para(
                    "A bacterial infection that occurs in people living in long-term care facilities or treated in outpatient clinics, including kidney dialysis centers. Like hospital-acquired pneumonia, it can be caused by bacteria that are more resistant to antibiotics."
                )
                hb.add_h4("4. Aspiration Pneumonia")
                hb.add_para(
                    "Occurs when food, drink, vomit, or saliva is inhaled into the lungs. Aspiration is more likely if something disturbs the normal gag reflex, such as a brain injury, swallowing problem, or excessive use of alcohol or drugs."
                )
                hb.add_h4("Risk Factors")
                # Skip the messy source paragraphs up through "Risk Factors."
                _skip_pneu_until_risk = True
                continue
            if locals().get("_skip_pneu_until_risk"):
                if pt.lower().startswith("pneumonia can affect anyone"):
                    _skip_pneu_until_risk = False
                    processed.append(("p", obj))
                continue
        if kind == "t":
            # Rescue ALL 1-column Word layout/textbox wrapper tables (e.g. Febrile Conditions 19 KB, Stress MNT, 11 Cancer Symptom Cards!)
            # by unwrapping their real inner paragraphs directly into the native rendering stream!
            ncols_raw = max((len(r.cells) for r in obj.rows), default=0)
            if ncols_raw == 1:
                for row in obj.rows:
                    inner_list = row.cells[0].paragraphs
                    skip_until_types = False
                    for inner_p in inner_list:
                        it = dt1.clean_str(inner_p.text)
                        # Reorganize the disjointed Febrile "Causes" sub-block into crisp Exogenous / Endogenous / Other Non-Infectious Causes
                        if topic_num == 2 and it.lower() == "causes":
                            flush_proc()
                            hb.add_h3("Causes of Fever")
                            continue
                        if topic_num == 2 and it.lower() == "a fever might be caused by":
                            flush_proc()
                            hb.add_para("A fever may be caused by either exogenous (infectious) or endogenous factors:")
                            hb.add_numbered_raw("1.", "Exogenous factors (infection): Any infection — bacterial, viral, fungal, or parasitic — can give rise to fever. A fever is a symptom of an underlying disease.")
                            hb.add_numbered_raw("2.", "Endogenous factors: Antigen–antibody reactions can also result in fever.")
                            hb.add_h4("Other Non-Infectious Causes")
                            hb.add_bullets([
                                "Certain inflammatory conditions, such as rheumatoid arthritis (inflammation of the lining of the joints / synovium).",
                                "Some medications, such as antibiotics and drugs used to treat high blood pressure or seizures.",
                                "Some immunizations, such as diphtheria and tetanus vaccines.",
                                "Trauma: A massive crush injury may lead to pyrexia.",
                            ], style="dot")
                            skip_until_types = True
                            continue
                        if skip_until_types:
                            if it.lower().startswith("types of fevers"):
                                skip_until_types = False
                                processed.append(("p", inner_p))
                            continue
                        processed.append(("p", inner_p))
                continue
            parsed = dt1.extract_clean_table(obj)
            if not parsed:
                continue
            hdr, rows = parsed
            h_join = " ".join(hdr).lower()
            # Handle merged top banner rows cleanly
            if "foods to allow" in h_join and len(rows) >= 2:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Foods to Allow and Avoid")
                hb.add_table(rows[0], rows[1:], col_widths_mm=dt1.compute_col_widths(rows[0], rows[1:], 170.0), font_size=7.9)
                tc_tot += 1
                continue
            if "depth of burn" in h_join:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Classification of Burns by Depth")
                hb.add_table(hdr, rows, col_widths_mm=dt1.compute_col_widths(hdr, rows, 170.0), font_size=7.9)
                tc_tot += 1
                continue
            if "author" in h_join and "formula" in h_join:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Energy Prediction Equations for Burn Care")
                hb.add_table(hdr, rows, col_widths_mm=dt1.compute_col_widths(hdr, rows, 170.0), font_size=7.8)
                tc_tot += 1
                continue
            if "target organ" in h_join and "hormonal response" in h_join:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Hormonal and Physiological Stress Responses")
                hb.add_table(hdr, rows, col_widths_mm=dt1.compute_col_widths(hdr, rows, 170.0), font_size=7.4)
                tc_tot += 1
                continue
            if "immune system component" in h_join:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Effects of Malnutrition on Immunity")
                hb.add_table(hdr, rows, col_widths_mm=dt1.compute_col_widths(hdr, rows, 170.0), font_size=7.8)
                tc_tot += 1
                continue
            if "nutrition-related fact" in h_join:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Nutrition-Related Factors and Cancer Sites")
                hb.add_table(hdr, rows, col_widths_mm=dt1.compute_col_widths(hdr, rows, 170.0), font_size=7.8)
                tc_tot += 1
                continue
            if "nutritional requiremen" in h_join:
                flush_proc()
                tbl_seq += 1
                hb.add_table_caption(f"Table {topic_num}.{tbl_seq}: Preterm and Low-Birth-Weight Nutrient Targets")
                hb.add_table(hdr, rows, col_widths_mm=dt1.compute_col_widths(hdr, rows, 170.0), font_size=7.9)
                tc_tot += 1
                continue
        processed.append((kind, obj))

    flush_proc()
    return wc_tot, tc_tot


def add_dt3_overview(hb: BrightPathHandbook) -> None:
    hb.new_section("Course Overview")
    hb.add_topic_banner("MODULE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Diet Therapy III equips trainees with advanced clinical knowledge, practical diet-formulation skills, and professional attitudes "
        "to manage respiratory diseases, febrile illnesses, surgical and burn trauma, critical care, cancer, musculoskeletal disorders, "
        "and neuromuscular conditions using evidence-based diet therapy.",
        bold_lead="Unit Purpose:",
    )
    hb.add_h2("General Objectives")
    hb.add_para("Upon successful completion of this module unit, the trainee should be able to:")
    hb.add_numbered([
        "Describe the role of nutrition in managing acute hypermetabolic, oncological, respiratory, musculoskeletal, and neuromuscular conditions.",
        "Apply individualized dietary modifications and nutrition support formulations for surgical, burn, febrile, and intensive-care patients.",
        "Apply evidence-based diet therapy to prevent malnutrition, muscle wasting, and treatment-related complications.",
        "Counsel patients and caregivers on sustainable dietary and lifestyle practices to support recovery and prevent disease.",
    ])
    hb.add_callout(
        "Delivery Methods, Resources & Assessment",
        [
            "• Learning Resources: Clinical nutrition manuals, Kenya Food Composition Tables, enteral/parenteral formularies, dysphagia texture guides, and burn/stress calculation sheets.",
            "• Learning Activities: Lectures, clinical case calculations, ward-round simulations, therapeutic menu labs, and caregiver counselling role-plays.",
            "• Evaluation Methods: Continuous assessment tests, practical diet-formulation assignments, written examinations, and case presentations.",
        ],
    )


def build_topic_7_neuromuscular(hb: BrightPathHandbook) -> None:
    topic_opener(
        hb,
        7,
        "Neuromuscular Diseases",
        "The trainee should have the ability to recommend appropriate therapeutic diets and feeding strategies for neuromuscular diseases and disorders",
        [
            "Explain key terms used in neuromuscular nutrition care.",
            "Describe common neuromuscular conditions affecting feeding, swallowing, and nutrient status.",
            "Explain the causes, etiology, and clinical signs of neuromuscular disorders.",
            "Discuss dietary modification, texture adaptation, and drug–nutrient management in neuromuscular care.",
        ],
    )
    hb.add_h2("7.1  INTRODUCTION & MEANING OF TERMS")
    hb.add_para(
        "Neuromuscular and neurological diseases disrupt communication between the brain, spinal cord, peripheral nerves, "
        "the neuromuscular junction, and skeletal muscles. They commonly impair chewing, swallowing, posture, hand-to-mouth "
        "coordination, breathing, and gut motility — placing patients at high risk of aspiration pneumonia, dehydration, "
        "constipation, micronutrient deficiencies, and severe malnutrition."
    )
    hb.add_table_caption("Table 7.1: Key Clinical Terms in Neuromuscular Nutrition Care")
    hb.add_table(
        ["Term", "Clinical Definition"],
        [
            ["Dysphagia", "Difficulty or discomfort swallowing liquids, solids, or saliva, increasing the risk of choking and aspiration."],
            ["Aspiration", "Accidental entry of food, liquid, or saliva into the airway below the vocal cords (risking aspiration pneumonia)."],
            ["Dysarthria", "Impaired control of the tongue, lips, or other muscles required for clear speech, often accompanying dysphagia."],
            ["Apraxia", "Inability to carry out a learned movement or follow directions (such as lifting a spoon) despite intact muscle strength."],
            ["Spasticity", "Involuntary muscle tightness and stiffness that raises resting energy needs or hinders independent self-feeding."],
            ["Bradykinesia", "Abnormal slowness of movement seen in Parkinson’s disease, prolonging meal times and reducing total intake."],
            ["Dyskinesia", "Involuntary, erratic movements associated with long-term levodopa therapy in Parkinson’s disease."],
            ["Texture-Modified Diet", "Foods altered to pureed, mechanically altered (ground), or soft-solid consistencies for safe swallowing."],
            ["Ketogenic Diet", "A medically supervised very-high-fat, adequate-protein, very-low-carbohydrate diet used in drug-resistant epilepsy."],
            ["Neurogenic Constipation", "Slowed bowel motility caused by impaired nerve signalling, immobility, medications, and low fluid or fibre intake."],
        ],
        col_widths_mm=[48, 122],
        font_size=7.9,
    )

    hb.add_h2("7.2  TYPES, ETIOLOGY, CAUSES & CLINICAL SIGNS")
    hb.add_h3("Classification of Common Neuromuscular Disorders")
    hb.add_table_caption("Table 7.2: Classification of Major Neuromuscular & Neurological Conditions")
    hb.add_table(
        ["Site / Category", "Examples", "Primary Clinical Pattern"],
        [
            ["Cerebrovascular (Brain Blood Flow)", "Stroke (CVA), Transient Ischaemic Attack (TIA).", "Sudden focal weakness, hemiparesis, speech impairment, and acute oropharyngeal dysphagia."],
            ["Neurodegenerative (Central Nervous System)", "Parkinson’s disease, Amyotrophic Lateral Sclerosis (Motor Neuron Disease).", "Progressive tremor, rigidity, bradykinesia, muscle wasting, fasciculations, and worsening dysphagia."],
            ["Demyelinating / Autoimmune (Central)", "Multiple Sclerosis.", "Relapsing or progressive nerve demyelination causing fatigue, visual changes, spasticity, and neurogenic bowel or bladder."],
            ["Neuromuscular Junction (Autoimmune)", "Myasthenia Gravis.", "Autoantibodies against acetylcholine receptors causing fluctuating muscle weakness that worsens with chewing or fatigue."],
            ["Peripheral Nerve (Immune-Mediated)", "Guillain-Barré Syndrome.", "Acute ascending weakness, potential respiratory failure, and dysphagia following infection or immune trigger."],
            ["Electrical / Developmental (Brain)", "Epilepsy, Cerebral Palsy.", "Recurrent unprovoked seizures (epilepsy) or early-life motor-control disorder affecting posture, tone, and feeding."],
        ],
        col_widths_mm=[46, 52, 72],
        font_size=7.6,
    )

    hb.add_h3("Etiology & Common Causes")
    hb.add_bullets([
        "Vascular Events: Thromboembolic blockage of brain arteries (about 85% of strokes) or intracranial haemorrhage (about 15%), driven by hypertension, smoking, diabetes, obesity, and physical inactivity.",
        "Autoimmune & Immune-Mediated Injury: Antibodies attacking acetylcholine receptors in myasthenia gravis; myelin destruction in multiple sclerosis; and post-infectious nerve inflammation in about 60% of Guillain-Barré syndrome cases (commonly after Campylobacter jejuni or Mycoplasma infection).",
        "Degenerative & Environmental Factors: Progressive loss of motor neurons in motor neuron disease; oxidative stress, ageing, and chronic exposure to certain pesticides or heavy metals (such as manganese) linked to Parkinson’s disease.",
        "Perinatal & Developmental Injury: Cerebral palsy (1.5 to 4 per 1,000 live births) caused by prematurity, birth anoxia, placental insufficiency, neonatal jaundice, blood-type incompatibility, or maternal and infant central nervous system infections.",
        "Genetic, Metabolic & Electrical Factors: Abnormal brain electrical foci causing epilepsy, or rare inherited energy-metabolism disorders such as glucose transporter type I deficiency syndrome and pyruvate dehydrogenase deficiency.",
        "Nutritional Deficiencies & Trauma: Severe vitamin deficiencies affecting nerve tissue, or traumatic brain and spinal cord injury disrupting nerve pathways and swallowing reflexes.",
    ], style="diamond")

    hb.add_h3("Signs & Symptoms Affecting Nutritional Status")
    hb.add_bullets([
        "Swallowing & Oral-Phase Signs: Drooling, inability to seal lips around a cup or suck through a straw, pocketing food inside the cheeks, coughing or choking during or after meals, a gurgly voice quality, absent gag reflex, and recurrent chest infections.",
        "Motor, Chewing & Fatigue Signs: Tremor, rigidity, slowness of movement, jaw spasticity, double vision, progressive weakness during prolonged chewing, and difficulty grasping utensils.",
        "Mealtime & Appetite Barriers: Unusually long mealtimes, embarrassment eating in front of others, reduced sense of smell, dry mouth, nausea, anorexia, and unplanned weight loss.",
        "Bowel, Bladder & Respiratory Signs: Neurogenic constipation or diarrhoea, gastroesophageal reflux, urinary urgency or retention (which may tempt patients to restrict fluids), and weak respiratory muscles.",
    ], style="dot")

    hb.add_h2("7.3  DYSPHAGIA, SWALLOWING PHASES & TEXTURE-MODIFIED DIETS")
    hb.add_para(
        "Dysphagia is the most urgent nutritional complication across neuromuscular diseases. Screening by a trained clinician "
        "or speech-language pathologist is essential before offering oral food, fluids, or tablets after stroke, head injury, "
        "or progressive neuromuscular decline."
    )
    hb.add_h3("Three Phases of Normal Swallowing")
    hb.add_bullets([
        "Oral Phase (Voluntary): Food is mixed with saliva, chewed, formed into a cohesive bolus by the tongue, and squeezed backward toward the throat. Lip or tongue weakness causes drooling and food pocketing in the cheeks.",
        "Pharyngeal Phase (Rapid Reflex): The soft palate closes the nasal passage, the larynx rises, vocal cords close to protect the airway, and the throat contracts to move the bolus downward. Poor coordination causes gagging, choking, or nasal regurgitation.",
        "Esophageal Phase (Involuntary): Rhythmic muscle waves move the bolus down the esophagus into the stomach. Brainstem strokes or nerve disorders can weaken these contractions.",
    ], style="diamond")

    hb.add_h3("Standardized Dysphagia Texture & Fluid Levels")
    hb.add_table_caption("Table 7.3: Standardized Dysphagia Diet Progression with Local Kenyan Examples")
    hb.add_table(
        ["Diet / Fluid Level", "Texture Characteristics", "Kenyan Kitchen Examples", "Foods to Avoid"],
        [
            ["Level 1: Dysphagia Pureed", "Smooth, uniform, cohesive, pudding-like; requires little or no chewing; no lumps.", "Smooth wimbi or maize uji, blended potato or matoke with gravy, pureed sukuma wiki, pureed fish/beef with sauce, plain smooth yogurt.", "Scrambled, fried, or hard-boiled eggs; nuts, seeds, coconut flakes, lumps, or watery soups."],
            ["Level 2: Mechanically Altered (Ground)", "Cohesive, moist, semisolid; requires light chewing; pieces under about 1 cm (½ inch) and fork-mashable.", "Soft ugali moistened with rich stew/gravy, finely minced tender beef or poultry in sauce, well-cooked fork-mashed vegetables, ripe avocado.", "Dry bread, mandazi, crackers, tough meats, whole grains with nuts or seeds, large vegetable chunks."],
            ["Level 3: Dysphagia Advanced (Soft-Solid)", "Soft, tender, bite-sized moist solids; easy to cut with a fork; crusts removed from bread.", "Tender stewed chicken or fish flakes with sauce, soft ripe banana or pawpaw (seeds removed), soft cooked beans/lentils, soft pasta or rice with gravy.", "Hard, crunchy raw vegetables, popcorn, crisps, tough meat, sticky foods, hard rolls, corn on the cob."],
            ["Thin / Nectar / Honey / Pudding Liquids", "Thin pours freely (water, tea, broth); nectar is pourable (thick fruit nectar); honey drizzles slowly; pudding holds its shape on a spoon.", "Adjust porridge, blended fruit juice, mala, or commercial thickener to the exact consistency prescribed after swallow testing.", "Ice cream, jelly, or sherbet counted as solids (they melt into thin liquid in the mouth and raise aspiration risk)."],
        ],
        col_widths_mm=[34, 46, 48, 42],
        font_size=7.4,
    )

    hb.add_h3("Safe Bedside Feeding & Swallowing Practices")
    hb.add_bullets([
        "Upright 90° Posture: Seat the patient bolt upright with the head slightly tucked (chin-down position) during meals, and keep upright for at least 30 minutes afterward to reduce reflux and aspiration.",
        "Calm, Distraction-Free Environment: Minimize television, noise, and conversation during meals so the patient can concentrate on swallowing.",
        "Small, Slow Bites & Moist Lubrication: Offer small spoonfuls, verify the mouth is empty before the next bite, and add smooth sauces or gravies to prevent food crumbling in the throat.",
        "Sensory & Temperature Cues: Cool temperatures and gentle flavours (such as thickened citrus juice) often awaken swallowing sensation better than lukewarm bland foods; avoid alcohol and alcohol-based mouthwashes that dry the mouth.",
        "Hydration & Enteral Backup: Aim for roughly 1 mL of fluid per kcal consumed (or 25–30 mL/kg/day unless restricted). When oral intake is unsafe or insufficient, discuss enteral tube feeding (short-term nasogastric or longer-term gastrostomy) early.",
    ], style="check")

    hb.add_h2("7.4  MEDICAL NUTRITION THERAPY BY CONDITION")
    hb.add_h3("a) Stroke (Cerebrovascular Accident)")
    hb.add_para(
        "A stroke is an acute focal or global neurological deficit lasting over 24 hours, caused by blocked blood flow "
        "(thromboembolic stroke, ~85%) or bleeding (intracranial haemorrhage, ~15%). It may be preceded by transient ischaemic "
        "attacks (TIAs) and shares major modifiable risk factors with cardiovascular disease — especially hypertension, smoking, "
        "diabetes, obesity, and physical inactivity."
    )
    hb.add_bullets([
        "Screen swallowing immediately on admission before offering oral food, water, or medications.",
        "Provide texture-modified meals and prescribed thickened fluids; use adaptive utensils and non-slip mats if one-sided weakness (hemiparesis) limits self-feeding.",
        "Initiate enteral tube feeding early if dysphagia makes oral feeding unsafe or inadequate to meet energy and fluid targets.",
        "Support long-term secondary prevention with reduced sodium, heart-healthy fats, fibre, fluids, and blood-pressure control.",
    ], style="check")

    hb.add_h3("b) Parkinson’s Disease")
    hb.add_para(
        "Parkinson’s disease is a progressive neurodegenerative disorder diagnosed by the classic triad of resting tremor, muscle "
        "rigidity, and bradykinesia. Side effects of therapy commonly include anorexia, nausea, dry mouth, reduced sense of smell, "
        "constipation, and involuntary movements (dyskinesia)."
    )
    hb.add_bullets([
        "Manage Levodopa–Protein Competition: Dietary protein competes with levodopa for absorption and brain transport. When motor fluctuations or dyskinesia occur, limit protein at breakfast and lunch and concentrate protein-rich foods in the evening meal (protein-redistribution plan).",
        "Time Meals & Avoid Natural Levodopa: To reduce nausea, levodopa may be taken with low-protein food or staggered around high-protein meals per physician advice. Avoid broad (fava) beans, which contain natural levodopa.",
        "Watch Vitamin B6 (Pyridoxine): Pyridoxine can reduce the effectiveness of levodopa when taken without carbidopa — review high-dose vitamin B6 supplements carefully.",
        "Preserve Muscle & Relieve Constipation: Serve small, soft, energy-dense meals to prevent unplanned weight loss, paired with generous soluble/insoluble fibre and fluids.",
    ], style="check")

    hb.add_h3("c) Epilepsy & Ketogenic Diet Therapy")
    hb.add_para(
        "Epilepsy involves recurrent seizures from abnormal electrical activity in the brain. Antiepileptic medicines control "
        "seizures in about 70% of patients; when seizures remain uncontrolled after two well-chosen drugs, medically supervised "
        "ketogenic therapy may be considered alongside neurology care."
    )
    hb.add_bullets([
        "Classic Ketogenic Diet: Very high fat, adequate protein, and very low carbohydrate to shift the brain toward ketone fuel; completely controls seizures in roughly 10–15% of children with otherwise refractory epilepsy.",
        "Modified Atkins & Low Glycemic Index Diets: Less restrictive alternatives — modified Atkins limits carbohydrate to 10–20 g/day without strict calorie caps (roughly 1:1 fat to protein-plus-carbohydrate ratio), while low glycemic index treatment targets ~60% fat, ~28% carbohydrate, and ~12% protein.",
        "Medium-Chain Triglyceride (MCT) Option: Provides ~60% of fat as MCT oil (and ~12% long-chain fat) to achieve ketosis more readily and allow slightly more fruits, vegetables, and starches; coconut oil provides ~45–50% MCT.",
        "Strict Hidden-Sugar Watch & Monitoring: Check syrups, pain relievers, cold medicines, toothpastes, and lotions for hidden sugars that can break ketosis. Monitor growth, constipation, blood lipids, hydration (rare kidney-stone risk), and vitamin D/calcium status; weaning occurs gradually over months to a year after 1–3 years of therapy.",
    ], style="diamond")

    hb.add_h3("d) Cerebral Palsy")
    hb.add_para(
        "Cerebral palsy is a non-progressive disorder of posture and motor control caused by early brain injury. Feeding "
        "difficulties, gastroesophageal reflux, constipation, and bone fragility are common across childhood and adulthood."
    )
    hb.add_bullets([
        "Accurate Growth Tracking: Measure standing height if feasible, or use knee height / lower-leg length when contractures or scoliosis prevent standing. Track mid-upper arm circumference, triceps skinfold, head circumference (birth to 36 months), and sequential weight on standard growth curves.",
        "Individualize Energy Needs: Children with high muscle tone or involuntary movements (hypertonic/athetoid) often require extra calories, whereas immobile patients risk excess weight gain on standard estimates.",
        "Bone & Medication Monitoring: Evaluate vitamin D, calcium, carnitine, and vitamin K — especially for patients taking anticonvulsants or at risk of osteopenia and fractures.",
        "Safe Positioning & Tube Support: Ensure supportive upright seating during meals, fortify purees when growth falters, and consider gastrostomy feeding when oral feeding is unsafe or takes excessively long.",
    ], style="check")

    hb.add_h3("e) Amyotrophic Lateral Sclerosis (Motor Neuron Disease)")
    hb.add_para(
        "Amyotrophic lateral sclerosis destroys upper and lower motor neurons, causing progressive limb weakness, muscle "
        "wasting, twitching (fasciculations), jaw spasticity, slurred speech, and worsening dysphagia. Eye movement and bowel or "
        "bladder sphincters are typically spared."
    )
    hb.add_bullets([
        "Early Baseline & Risk Trigger: Screen chewing, swallowing, and weight early; unintentional weight loss of 10% or more indicates significant nutritional risk.",
        "Hydration Target: Encourage at least 2 litres of fluid daily to combat fatigue and keep saliva thin (patients may wrongly restrict fluids because toileting is difficult).",
        "High-Energy Fortified Meals: Adapt textures step by step as dysphagia progresses to protect lean muscle mass and limit choking or aspiration pneumonia.",
        "Proactive Gastrostomy (PEG) Timing: Discuss feeding tube placement early — before severe weight loss or declining respiratory strength raises procedural risk.",
    ], style="check")

    hb.add_h3("f) Multiple Sclerosis")
    hb.add_para(
        "Multiple sclerosis is an immune-mediated demyelinating disease of the central nervous system causing fatigue, visual "
        "impairment, speech difficulty, poor mobility, swallowing changes, and neurogenic bowel or bladder dysfunction."
    )
    hb.add_bullets([
        "Fatigue & Meal Prep: Recommend simple, nutrient-dense, easy-to-prepare meals to support independence when energy or vision is limited.",
        "Neurogenic Bladder & Fluid Balance: Distribute fluids evenly throughout waking hours and taper slightly before bedtime. Warn against severe fluid restriction — it triggers urinary tract infections, which are linked to disease relapse.",
        "Neurogenic Bowel & Bone Health: Provide high-fibre meals (including prunes/fruits) and adequate fluids to reduce constipation or impaction. Ensure adequate calcium, vitamin D, and balanced calories, particularly during corticosteroid therapy.",
    ], style="check")

    hb.add_h3("g) Myasthenia Gravis")
    hb.add_para(
        "Myasthenia gravis is an autoimmune disorder (about 20 per 100,000 people) in which antibodies block acetylcholine "
        "receptors at the neuromuscular junction, often alongside an overactive thymus gland. It causes fluctuating weakness "
        "without loss of sensation — typically double vision, facial weakness, slurred speech, and chewing-fatigue dysphagia."
    )
    hb.add_bullets([
        "Schedule Meals Around Peak Strength: Offer the largest, most nutrient-dense meals earlier in the day or shortly after anticholinesterase medication takes effect, before chewing fatigue sets in.",
        "Choose Soft, Moist, Small Portions: Serve energy-dense foods that require minimal chewing to reduce choking risk later in a meal.",
        "Monitor Respiratory Effort: Severe diaphragm weakness can cause breathing difficulty — coordinate closely with the medical and speech-therapy teams.",
    ], style="check")

    hb.add_h3("h) Guillain-Barré Syndrome")
    hb.add_para(
        "Guillain-Barré syndrome is a rare acute immune-mediated peripheral nerve disorder (about 2 per 100,000 people). "
        "Roughly 60% of cases follow an infection (notably Campylobacter jejuni or Mycoplasma), surgery, or immunization."
    )
    hb.add_bullets([
        "Provide safe enteral nutrition support when ascending weakness affects swallowing or requires mechanical ventilation.",
        "Coordinate texture progression with a speech-language pathologist as oral strength returns.",
        "Reinforce safe food handling, thoroughly cooked poultry, and clean water practices during recovery to prevent future Campylobacter jejuni infection.",
    ], style="check")

    hb.add_h2("7.5  COMMON DRUG–NUTRIENT INTERACTIONS")
    hb.add_table_caption("Table 7.4: Priority Drug–Nutrient Interactions in Neuromuscular Care")
    hb.add_table(
        ["Medication", "Used In", "Key Nutrition Interaction", "Practical Dietetic Action"],
        [
            ["Levodopa", "Parkinson’s disease", "Competes with dietary amino acids for absorption and brain entry; pyridoxine (vitamin B6) can antagonize un-carbidopa'd levodopa; causes nausea and dry mouth.", "Redistribute protein to evening meal if fluctuations occur; avoid broad beans; monitor vitamin B6 supplements."],
            ["Phenytoin", "Epilepsy", "Impairs vitamin D metabolism and calcium absorption (risk of osteomalacia or rickets); folic acid alters phenytoin levels; low albumin raises free drug toxicity.", "Monitor vitamin D, calcium, albumin, and bone health; coordinate folate supplementation with prescriber."],
            ["Phenobarbital", "Epilepsy", "Impairs vitamin D metabolism and calcium absorption; food delays absorption; bound to serum albumin.", "Stagger drug administration around mealtimes if needed; ensure adequate vitamin D and calcium intake."],
            ["Valproate", "Epilepsy", "Interferes with vitamin D/calcium metabolism; bound to serum albumin; may affect weight or carnitine status.", "Monitor vitamin D, calcium, serum albumin, weight trend, and carnitine in high-risk paediatric cases."],
            ["Corticosteroids", "MS flares, MG", "Increase bone loss, blood glucose, fluid retention, and appetite.", "Ensure adequate calcium, vitamin D, and lean protein; moderate sodium and refined sugars."],
        ],
        col_widths_mm=[28, 28, 62, 52],
        font_size=7.4,
    )

    hb.add_h2("7.6  SAMPLE DAY: PROTEIN-REDISTRIBUTION & SOFT-TEXTURE MENU")
    hb.add_para(
        "This illustrative Kenyan meal framework demonstrates daytime protein moderation with evening protein restoration "
        "for a patient with Parkinson’s disease experiencing levodopa-related motor fluctuations. Adapt textures (Levels 1–3) "
        "to the swallow-assessment plan and confirm exact daily targets with the attending physician and dietitian."
    )
    hb.add_table_caption("Table 7.5: Illustrative Kenyan Protein-Redistribution Meal Pattern (Parkinson’s Disease)")
    hb.add_table(
        ["Meal / Time", "Low / High Protein Focus", "Local Kenyan Food Examples", "Practical Rationale"],
        [
            ["Breakfast (Morning)", "Low protein (minimal meat/dairy/eggs)", "Smooth wimbi or maize uji, boiled arrowroot or sweet potato with margarine, ripe banana or pawpaw, herbal tea.", "Supports smooth daytime levodopa absorption and reduces early-day motor stiffness."],
            ["Mid-Morning Snack", "Very low protein", "Diluted mango or passion juice (thickened if prescribed), soft peeled fruit slice.", "Adds energy and hydration without amino-acid competition."],
            ["Lunch (Midday)", "Low protein (plant/starch-focused)", "Soft cooked rice or matoke, lightly sautéed sukuma wiki/spinach with plant oil, vegetable soup or tomato sauce, ripe avocado.", "Provides fibre, potassium, healthy fat, and calories while maintaining medication response."],
            ["Afternoon Snack", "Very low protein", "Soft cooked pumpkin or mashed fruit puree, warm spiced tea (little or no milk).", "Prevents fatigue and unplanned weight loss between meals."],
            ["Dinner (Evening)", "Protein-rich main meal", "Soft ugali or mashed potatoes, generous portion of minced beef, stewed fish flakes, or chicken in smooth gravy, cooked beans/lentils, cooked greens.", "Supplies daily protein requirement overnight to preserve muscle mass and strength."],
            ["Evening Snack", "Moderate protein & hydration", "Plain smooth yogurt or mala, soft biscuit softened in milk (if tolerated safely).", "Supports bone health (calcium) and overnight protein/energy balance."],
        ],
        col_widths_mm=[30, 34, 58, 48],
        font_size=7.4,
    )

    hb.add_summary_box([
        "Screen every acute stroke and progressive neuromuscular patient for dysphagia before giving oral food, liquids, or medicines.",
        "Match food texture (Levels 1–3) and liquid thickness strictly to the swallowing evaluation, and seat patients upright at 90° during and 30 minutes after meals.",
        "In Parkinson’s disease, separate high-protein meals from daytime levodopa doses when fluctuations occur; in epilepsy, monitor hidden sugars and anticonvulsant vitamin D/calcium interactions.",
        "Monitor weight loss (especially ≥ 10% in motor neuron disease), hydration, neurogenic bowel/bladder balance, and discuss gastrostomy proactively before severe decline.",
    ])
    practical_box(hb, [
        "Modify a standard Kenyan meal (ugali, sukuma wiki, and beef stew) into Level 1 Pureed and Level 2 Mechanically Altered textures, justifying each safety adjustment.",
        "Design a complete 1-day protein-redistribution menu and medication-timing schedule for an adult with Parkinson’s disease taking levodopa three times daily.",
        "Create a caregiver bedside checklist covering posture, bite size, safe liquid thickness, red-flag aspiration signs, and when to refer back for swallow review.",
    ])
    hb.add_review_box([
        "Define dysphagia, aspiration, dysarthria, apraxia, spasticity, and bradykinesia.",
        "Describe the three phases of swallowing and state the nutrition risks if each phase fails.",
        "Compare Level 1 Pureed, Level 2 Mechanically Altered, and Level 3 Dysphagia Advanced diets with one local Kenyan food example for each.",
        "Explain why protein timing and vitamin B6 awareness matter in Parkinson’s disease treated with levodopa.",
        "Outline two ketogenic diet options for refractory epilepsy and three anticonvulsant drug–nutrient interactions.",
        "Explain why early gastrostomy (PEG) discussion is recommended in amyotrophic lateral sclerosis.",
    ])


def build_topic_8_emerging(hb: BrightPathHandbook) -> None:
    topic_opener(
        hb,
        8,
        "Emerging Issues and Trends in Diet Therapy III",
        "The trainee should have the ability to identify and cope with emerging issues and trends in acute, oncology, and rehabilitation diet therapy",
        [
            "Explain emerging clinical trends in critical care, oncology, burns, and neuromuscular nutrition.",
            "Discuss practical challenges facing hospitals and patients in Kenya.",
            "Outline sustainable strategies to address emerging challenges.",
        ],
    )
    hb.add_h2("8.1  EMERGING TRENDS & CLINICAL SIGNIFICANCE")
    hb.add_table(
        ["Emerging Trend", "Clinical Significance"],
        [
            ["Enhanced Recovery After Surgery", "Modern ERAS protocols favour shorter pre-operative fasting, carbohydrate loading where appropriate, and early post-operative oral feeding to speed healing and reduce hospital stay."],
            ["Early Enteral Nutrition in ICU & Burns", "Starting safe, trophic or progressive enteral feeds within 24–48 hours of haemodynamic stability preserves gut integrity and reduces infections."],
            ["Oncology Prehabilitation & Survivorship", "Early nutrition optimization before chemotherapy, radiotherapy, or surgery improves treatment tolerance and lowers unplanned weight loss."],
            ["International Dysphagia Standardization", "Unified texture levels (IDDSI framework) prevent dangerous miscommunication between kitchens, nurses, speech therapists, and caregivers."],
            ["Multimodal Sarcopenia Prevention", "Combining adequate protein, leucine-rich foods, and physiotherapy combats muscle wasting in critical care, cancer, and older adults."],
            ["Digital Tools & Tele-Nutrition", "Remote symptom trackers, meal-texture videos, and virtual clinic follow-ups extend specialist dietetic care beyond referral hospitals."],
        ],
        col_widths_mm=[54, 116],
        font_size=8.0,
    )
    hb.add_h2("8.2  CHALLENGES & COPING STRATEGIES")
    hb.add_bullets([
        "High Cost of Commercial Formulas: Train hospital kitchens to prepare hygienic, fortified blenderized feeds and energy-dense Kenyan porridge/soups when specialty commercial products are unavailable.",
        "Unproven Alternative Cancer Diets: Empathetically address fad cleanses, extreme fasting, or unverified herbal remedies that accelerate cachexia or interfere with chemotherapy.",
        "Delayed Nutrition Consultations: Embed simple nutrition screening (MUAC, weight loss, swallow screen) on admission so high-risk surgical, burn, and oncology patients are referred within 24 hours.",
        "Fragmented Multidisciplinary Care: Standardize handover charts between surgeons, nurses, physiotherapists, pharmacists, speech therapists, and dietitians.",
    ], style="dash")
    hb.add_review_box([
        "Explain how Enhanced Recovery After Surgery changes traditional pre- and post-operative feeding practices.",
        "Why is early nutrition intervention vital in burn and oncology care?",
        "Suggest three practical strategies for sustaining high-quality dysphagia and critical-care nutrition in resource-limited Kenyan hospitals.",
    ])


def build_dt3_end_matter(hb: BrightPathHandbook) -> None:
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & References", "")

    hb.add_h2("Common Clinical Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term", "Abbreviation", "Full Term"],
        [
            ["ARDS", "Acute Respiratory Distress Syndrome", "LBW / VLBW", "Low / Very Low Birth Weight"],
            ["BMI", "Body Mass Index (kg/m²)", "MND / ALS", "Motor Neuron Disease / Amyotrophic Lateral Sclerosis"],
            ["COPD", "Chronic Obstructive Pulmonary Disease", "MS", "Multiple Sclerosis"],
            ["CVA", "Cerebrovascular Accident (Stroke)", "MUAC", "Mid-Upper Arm Circumference"],
            ["EN / PN", "Enteral Nutrition / Parenteral Nutrition", "NPO", "Nil Per Os (Nothing by Mouth)"],
            ["ERAS", "Enhanced Recovery After Surgery", "OA / RA", "Osteoarthritis / Rheumatoid Arthritis"],
            ["ICU", "Intensive Care Unit", "ORS", "Oral Rehydration Solution"],
            ["IDDSI", "International Dysphagia Diet Standardisation Initiative", "PEG", "Percutaneous Endoscopic Gastrostomy"],
            ["kcal", "Kilocalorie", "TBSA", "Total Body Surface Area (Burns)"],
            ["MCT / LCT", "Medium- / Long-Chain Triglycerides", "TIA", "Transient Ischaemic Attack"],
            ["GBS / MG", "Guillain-Barré Syndrome / Myasthenia Gravis", "PD", "Parkinson’s Disease"],
        ],
        col_widths_mm=[24, 61, 24, 61],
        font_size=7.7,
    )

    hb.add_h2("Glossary of Essential Diet Therapy III Terms")
    hb.add_table(
        ["Term", "Concise Meaning"],
        [
            ["Cachexia", "Complex wasting syndrome in cancer and chronic illness marked by severe loss of muscle mass with or without fat loss."],
            ["Catabolism", "Metabolic breakdown of complex body tissues (especially skeletal muscle) into simpler molecules to supply energy."],
            ["Dyspnoea", "Laboured, uncomfortable, or difficult breathing that can markedly impair eating."],
            ["Febrile", "Pertaining to or characterized by an elevated body temperature (fever)."],
            ["Hypermetabolism", "Markedly elevated resting energy expenditure seen after major burns, sepsis, severe trauma, or surgery."],
            ["Mucositis", "Painful inflammation and ulceration of the lining of the mouth or gastrointestinal tract, commonly caused by chemotherapy or radiotherapy."],
            ["Osteoporosis", "Systemic skeletal disorder of low bone mineral density and fragile bone architecture, increasing fracture risk."],
            ["Sepsis", "Life-threatening organ dysfunction caused by a dysregulated host response to infection."],
            ["TBSA", "Percentage of total body surface area affected by burns, used to estimate fluid and energy requirements."],
            ["Xerostomia", "Dry mouth resulting from reduced saliva production, making chewing and swallowing difficult."],
        ],
        col_widths_mm=[42, 128],
        font_size=8.1,
    )

    hb.add_h2("Authoritative References & Curriculum Sources")
    hb.add_bullets([
        "KNEC (Kenya National Examinations Council). Diploma in Nutrition and Dietetics Curriculum — Module III, Unit 38.3.0: Diet Therapy III.",
        "Ministry of Medical Services / Ministry of Health, Kenya. Kenya National Manual for Clinical Nutrition and Dietetics.",
        "FAO & Government of Kenya (2018). Kenya Food Composition Tables, 1st Edition. Nairobi: FAO/MoH.",
        "Mahan, L. K., & Raymond, J. L. Krause's Food & the Nutrition Care Process. Elsevier.",
        "Nelms, M., Sucher, K., & Long, S. Nutrition Therapy and Pathophysiology. Thomson / Cengage Learning.",
        "ASPEN / ESPEN Clinical Nutrition Guidelines for Critical Care, Surgery, Burns, and Oncology.",
        "International Dysphagia Diet Standardisation Initiative (IDDSI) Framework.",
    ], strip_citations=False)


def main() -> None:
    print(f"Loading native DOCX source: {SRC_DOCX.name}...")
    src_doc = Document(str(SRC_DOCX))
    stream = dt1.get_body_stream(src_doc)

    hb = BrightPathHandbook(
        unit_code="38.3.0",
        unit_title="Diet Therapy III",
        module_label="Module III",
        subtitle="Complete Digital Lecture Notes",
        hours_text="66 Nominal Hours",
    )

    add_dt3_overview(hb)
    stats = {}

    # Topic 1: Respiratory Diseases
    topic_opener(
        hb, 1, "Respiratory Diseases",
        "The trainee should have the ability to apply nutrition principles in the management of respiratory diseases",
        [
            "Explain key terms associated with respiratory diseases.",
            "Discuss upper and lower respiratory tract infections and disorders.",
            "Describe the etiology, causes, and signs and symptoms of respiratory diseases.",
            "Discuss nutritional and medical management of respiratory diseases.",
        ],
    )
    if (ASSETS_DT3 / "fig1_0_respiratory_anatomy.jpg").exists():
        hb.add_figure(
            ASSETS_DT3 / "fig1_0_respiratory_anatomy.jpg",
            "Figure 1.1: Anatomy of the human respiratory tract showing upper and lower airway structures.",
            width_mm=104,
        )
    # Syllabus 38.3.01T2 (i): Respiratory allergies (allergic rhinitis & asthma) before (ii) URTI and (iii) LRTI
    hb.add_h2("1.1  RESPIRATORY ALLERGIES (ALLERGIC RHINITIS & ASTHMA)")
    hb.add_para(
        "Respiratory allergies occur when the immune system reacts excessively to inhaled allergens (such as dust mites, pollen, mould, "
        "smoke, or animal dander), causing airway inflammation, mucus production, and narrowing."
    )
    hb.add_table(
        ["Condition", "Key Features & Triggers", "Nutritional & Lifestyle Support"],
        [
            ["Allergic Rhinitis", "Sneezing, nasal congestion, itchy/watery eyes, post-nasal drip; often seasonal or dust-triggered.", "Maintain hydration with warm fluids; avoid identified food/environmental triggers; emphasize antioxidant-rich fruits and vegetables."],
            ["Bronchial Asthma", "Recurrent wheezing, chest tightness, coughing, and shortness of breath triggered by allergens, cold air, smoke, or sulphites.", "Avoid food additives that trigger flares (e.g., sulphites in some dried/processed foods); maintain healthy weight; small frequent meals during acute flares; note long-term corticosteroid impact on calcium and vitamin D."],
        ],
        col_widths_mm=[34, 62, 74],
        font_size=7.9,
    )
    wc, tc = render_dt3_slice(hb, stream[3794:4160], topic_num=1)
    stats["T1"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Respiratory illness raises breathing work and energy expenditure — provide small, frequent, high-energy, adequate-protein meals.",
        "Warm fluids help loosen mucus secretions and prevent dehydration during fever and rapid breathing.",
        "Avoid large heavy meals that press on the diaphragm and worsen breathlessness (dyspnoea).",
    ])
    practical_box(hb, [
        "Plan a 1-day soft, high-energy, warm-fluid Kenyan meal plan for an adult recovering from acute pneumonia with poor appetite.",
    ])
    hb.add_review_box([
        "Distinguish between upper and lower respiratory tract infections with two examples of each.",
        "Outline five nutritional priorities for a patient with acute pneumonia.",
        "Why are small, frequent meals recommended for patients with chronic breathlessness?",
    ])

    # Topic 2: Febrile Conditions
    topic_opener(
        hb, 2, "Febrile Conditions",
        "The trainee should have the ability to manage febrile conditions through evidence-based nutrition therapy",
        [
            "Explain the meaning of key terms related to febrile conditions.",
            "Enumerate common causes and classification of fevers.",
            "Discuss the nutritional and metabolic implications of fevers.",
            "Describe dietary management of acute and prolonged fevers.",
        ],
    )
    hb.add_figure(
        ASSETS_DT3 / "fig2_1_febrile_metabolic.png",
        "Figure 2.1: Metabolic effects of fever and core nutrition priorities.",
        width_mm=166,
    )
    wc, tc = render_dt3_slice(hb, stream[4160:4330], topic_num=2)
    stats["T2"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Fever raises basal metabolic rate by roughly 10% per 1°C rise above normal — never withhold food during fever.",
        "Prioritize hydration (2.5–3 L/day for adults as tolerated), high-value protein, easily digested energy foods, and vitamins A, C, and B-complex.",
    ])
    practical_box(hb, [
        "Design a 24-hour liquid-to-soft Kenyan feeding schedule for a febrile patient experiencing anorexia and heavy sweating.",
    ])
    hb.add_review_box([
        "Classify the major types of fever based on pattern and duration.",
        "Explain four metabolic changes caused by prolonged fever.",
        "Outline the dietary management of an adult with persistent typhoid or malarial fever.",
    ])

    # Topic 3: Nutrition in Severe Stress, Surgery and Critical Care
    topic_opener(
        hb, 3, "Nutrition in Surgery and Critical Care",
        "The trainee should have the ability to perform dietary formulations and nutrition support for surgical and critically ill patients",
        [
            "Explain key terms related to metabolic stress, starvation, surgery, and critical care.",
            "Discuss physiological and hormonal responses during starvation, trauma, and surgery.",
            "Explain the nutritional implications of surgical procedures and critical illness.",
            "Discuss pre-operative, post-operative, ICU, and preterm nutrition support.",
        ],
    )
    hb.add_figure(
        ASSETS_DT3 / "fig3_1_ebb_flow_stress.png",
        "Figure 3.1: Ebb, flow, and anabolic recovery phases following severe stress, trauma, or surgery.",
        width_mm=166,
    )
    hb.add_h2("3.1  INTRODUCTION & KEY DEFINITIONS")
    hb.add_para(
        "Major surgery, trauma, sepsis, starvation, and critical illness disturb the body’s normal balance (homeostasis). "
        "In response, the body triggers accelerated breakdown of muscle and energy stores (catabolism), raising the risk of "
        "negative nitrogen balance, poor wound healing, infection, and prolonged hospital stay."
    )
    hb.add_table_caption("Table 3.1: Key Definitions — Metabolic Stress, Trauma, and Surgery")
    hb.add_table(
        ["Term", "Clinical Definition"],
        [
            ["Metabolic Stress", "The body’s physiological reaction to severe illness or injury that disrupts homeostasis, accelerating muscle breakdown and increasing energy and protein needs."],
            ["Trauma", "Severe physical injury or damage to body tissues caused by external events such as road accidents, falls, violence, or crush injuries."],
            ["Surgery", "A medical procedure involving cutting, removing, or repairing body tissue, which triggers a stress response affecting digestion, appetite, and nutrient needs."],
            ["Burns", "Injury to skin or deeper tissues caused by heat, electricity, chemicals, or radiation; covered in full in Topic 4."],
            ["Sepsis", "A life-threatening systemic response to infection in which widespread inflammation damages tissues and organs and can progress to septic shock."],
            ["Shock", "Life-threatening circulatory failure where the body cannot maintain adequate blood flow and oxygen delivery to vital organs."],
            ["Multiple Organ Dysfunction Syndrome (MODS)", "Progressive failure of two or more organ systems following severe trauma, shock, sepsis, or critical illness."],
        ],
        col_widths_mm=[48, 122],
        font_size=8.0,
    )
    hb.add_para(
        "Key mediators such as cytokines, stress hormones (cortisol, growth hormone, glucagon), and conditionally essential fuels (such as glutamine) are discussed below inside the metabolic stress response.",
        bold_lead="Note:",
        space_after=4.5,
    )
    # Strictly KNEC 38.3.03: exclude off-scope Starvation section [4354:4372] and duplicate LBW/Preterm section [4832:4982]
    stress_surgery = stream[4372:4477] + stream[4696:4832]
    wc, tc = render_dt3_slice(hb, stress_surgery, topic_num=3)
    hb.add_h3("Surgery of the Head, Neck, and Gastrointestinal Tract")
    hb.add_bullets([
        "Head and Neck Surgery: Often causes pain, chewing difficulty, dysphagia, or altered taste — progress from enteral tube feeding (if swallowing is unsafe) to soft/pureed, high-energy, moist meals.",
        "Gastrointestinal Tract Surgery: Follow staged advancement (clear liquids → full liquids → soft low-fibre diet → regular balanced diet); monitor for dumping syndrome, malabsorption, and vitamin B12 or iron deficiency after gastric or ileal resection.",
        "Rehabilitation Phase: Maintain high-protein, energy-dense meals with vitamin C, zinc, and hydration until surgical wounds heal and normal weight is restored.",
    ], style="check")
    hb.add_table_caption("Table 3.8: Key Clinical Protocols — Pre-Operative Fasting & Critical-Care Energy Targets")
    hb.add_table(
        ["Clinical Phase", "Recommended Standard", "Key Clinical Note"],
        [
            ["Pre-Operative Fasting (Low Aspiration Risk)", "Clear fluids up to 2 hours before anaesthesia; solid foods up to 6 hours before anaesthesia.", "Avoid prolonged unnecessary fasting; follow anaesthetist orders for emergency or high-risk cases."],
            ["ICU Acute / Initial Phase", "20–25 kcal/kg/day (avoid overfeeding).", "Start early enteral nutrition within 24 hours once haemodynamically stable with a functioning gut."],
            ["ICU Recovery / Anabolic Phase", "25–35 kcal/kg/day.", "Supports lean-mass recovery; add supplemental parenteral nutrition only if enteral targets cannot be met."],
        ],
        col_widths_mm=[46, 56, 68],
        font_size=7.9,
    )
    stats["T3"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Prioritize haemodynamic stability during the ebb phase; initiate safe early enteral feeding once stable in the flow phase.",
        "Avoid overfeeding critically ill patients — monitor blood glucose, electrolytes, and signs of refeeding syndrome closely.",
        "Post-operative progression advances safely from clear liquids to full liquids, soft diet, and balanced high-protein recovery meals.",
    ])
    practical_box(hb, [
        "Calculate daily energy and protein targets for a 70 kg adult 3 days after major abdominal surgery (with stress factor applied).",
        "Design a 3-day progressive post-operative Kenyan menu advancing from liquid to soft high-protein meals.",
    ])
    hb.add_review_box([
        "Contrast the ebb phase and flow phase of the metabolic response to severe stress.",
        "Explain why starvation responses differ from severe stress or sepsis responses.",
        "State four key principles of post-operative nutrition support.",
    ])

    # Topic 4: Nutrition in Burns
    topic_opener(
        hb, 4, "Nutrition in Burns",
        "The trainee should have the ability to manage burn injuries through individualized nutrition therapy",
        [
            "Explain key terms related to burn injury and hypermetabolism.",
            "Explain classification of burns by cause, depth, and surface area.",
            "Discuss the nutritional and metabolic implications of major burns.",
            "Calculate energy and protein needs and plan dietary management for burn patients.",
        ],
    )
    hb.add_figure(
        ASSETS_DT3 / "fig4_0_burn_depth.png",
        "Figure 4.1: Cross-section of skin layers comparing first-, second-, and third-degree burn depths.",
        width_mm=158,
    )
    wc, tc = render_dt3_slice(hb, stream[4477:4696], topic_num=4)
    hb.add_h3("Protein Allocation & Enteral Feeding Initiation in Burns")
    hb.add_table_caption("Table 4.3: Burn Protein Targets and Tube-Feeding Monitoring Protocol")
    hb.add_table(
        ["Category / Step", "Target / Action", "Clinical Caution / Monitoring"],
        [
            ["TBSA 1% to 10%", "15% of total energy as protein.", "Pair with adequate fluid and micronutrients."],
            ["TBSA > 10%", "20% of total energy as protein.", "Reassess weekly as wounds close and stress resolves."],
            ["Infants (< 1 year)", "3–4 g protein/kg/day (conservative).", "Excess risks azotaemia, hyperammonaemia, and acidosis."],
            ["Enteral Feeding Trigger", "Start continuous tube feeding if oral intake meets < 75% of energy and protein needs.", "Also indicated for ventilated patients with intact gut function."],
            ["Adult EN Initiation", "Start 10–40 mL/hour; increase by 20–25 mL every 8, 12, or 24 hours per tolerance.", "Provide intermittent water flushes for free water needs."],
            ["Gastric Residual Check", "Measure residual volume every 4 hours during gastric feeding.", "Hold and review if residual exceeds 1.5× the hourly rate."],
        ],
        col_widths_mm=[42, 66, 62],
        font_size=7.8,
    )
    hb.add_para(
        "Confirm paediatric burn tube-feeding starting rate (mL/kg/hour) against current ward protocol before administration.",
        bold_lead="Note:",
        space_after=4.0,
    )
    stats["T4"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Major burns trigger the highest hypermetabolic state in clinical medicine — rapid wound healing depends on high energy, high protein, and key micronutrients.",
        "Fluid resuscitation dominates the first 24 hours; initiate early enteral feeding once stable to protect the gut and reduce sepsis.",
        "Ensure adequate vitamin C, zinc, and vitamin A to support collagen synthesis, immunity, and epithelial repair.",
    ])
    practical_box(hb, [
        "Using the burn energy prediction equations in Topic 4, calculate daily kcal and protein needs for a 60 kg adult with 30% TBSA burns.",
    ])
    hb.add_review_box([
        "Differentiate between first-, second-, and third-degree burns in depth and clinical features.",
        "Explain five reasons why major burns cause severe negative nitrogen balance.",
        "Outline the nutritional priorities during the first 24 hours versus the recovery phase of burn care.",
    ])

    # Topic 5: Nutrition in Cancer
    topic_opener(
        hb, 5, "Nutrition in Cancer",
        "The trainee should have the ability to apply evidence-based nutrition principles in managing cancer patients",
        [
            "Explain key terms related to cancer, cachexia, and oncology nutrition.",
            "Describe common types of cancer and nutrition-related risk factors.",
            "Discuss etiology, causes, and clinical signs and symptoms of cancer.",
            "Manage nutrition impact symptoms during chemotherapy, radiotherapy, and surgery.",
        ],
    )
    hb.add_figure(
        ASSETS_DT3 / "fig5_1_cancer_symptoms.png",
        "Figure 5.1: Practical dietary strategies for common nutrition impact symptoms in cancer care.",
        width_mm=166,
    )
    wc, tc = render_dt3_slice(hb, stream[4982:5246], topic_num=5)
    stats["T5"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Preventing weight loss and muscle wasting early improves tolerance to chemotherapy, radiotherapy, and surgery.",
        "Tailor meal temperature, texture, flavour, and timing to each patient’s active symptoms (anorexia, nausea, mucositis, diarrhoea).",
        "Practice strict food safety during neutropenia and discourage unproven fad diets or extreme fasting.",
    ])
    practical_box(hb, [
        "Plan a 1-day soft, fortified Kenyan menu for a patient undergoing chemotherapy with mouth sores (mucositis) and mild nausea.",
    ])
    hb.add_review_box([
        "Define cancer cachexia and explain how it differs from simple starvation.",
        "Give three practical dietary strategies each for managing anorexia, nausea, and mucositis.",
        "State four nutrition-related protective factors associated with lower cancer risk.",
    ])

    # Topic 6: Musculoskeletal Diseases
    topic_opener(
        hb, 6, "Musculoskeletal Diseases",
        "The trainee should have the ability to recommend appropriate therapeutic diets for musculoskeletal diseases and disorders",
        [
            "Explain key terms used in musculoskeletal nutrition.",
            "Discuss common musculoskeletal diseases (osteoporosis, osteoarthritis, rheumatoid arthritis).",
            "Describe etiology, causes, and clinical signs and symptoms.",
            "Discuss dietary and lifestyle management of musculoskeletal disorders.",
        ],
    )
    hb.add_figure(
        ASSETS_DT3 / "fig6_0_joint_anatomy.png",
        "Figure 6.1: Schematic cross-section of a healthy synovial joint.",
        width_mm=138,
    )
    wc, tc = render_dt3_slice(hb, stream[5246:], topic_num=6)
    # Syllabus 38.3.06T2 (ii): Ensure Rickets is explicitly covered alongside Osteoporosis, Osteomalacia & Arthritis
    hb.add_h3("Rickets (Childhood Vitamin D Deficiency Bone Disease)")
    hb.add_para(
        "Rickets is a metabolic bone disorder of growing children caused by deficiency of vitamin D, calcium, or phosphate, "
        "leading to poor mineralization and softening of growing bones (its adult counterpart is osteomalacia)."
    )
    hb.add_bullets([
        "Key Signs & Symptoms: Bowed legs or knock-knees, widened wrists/ankles, beaded ribs (rachitic rosary), delayed tooth eruption, bone pain, and poor linear growth.",
        "Common Causes: Inadequate sunlight exposure, exclusive breastfeeding without vitamin D support in high-risk settings, low dietary calcium intake, or fat malabsorption.",
        "Dietary & Clinical Management: Supervised vitamin D and calcium replacement; calcium-rich Kenyan foods (omena, milk, mala, dark green leafy vegetables); safe sunlight exposure; monitor growth and bone recovery.",
    ], style="check")
    stats["T6"] = f"{wc:,}w, {tc} tables"
    hb.add_summary_box([
        "Protect bone health with adequate calcium (omena, dairy, dark leafy greens), vitamin D, protein, and weight-bearing activity.",
        "Gradual weight loss markedly reduces mechanical load and pain in knee and hip osteoarthritis.",
        "Anti-inflammatory whole-food patterns rich in omega-3 fats, fruits, and vegetables support joint health in rheumatoid arthritis.",
    ])
    practical_box(hb, [
        "Design a calcium- and vitamin D-rich Kenyan daily meal plan using affordable local foods (omena, milk, mala, sukuma wiki, beans).",
    ])
    hb.add_review_box([
        "Compare osteoarthritis and rheumatoid arthritis in cause, symptoms, and nutrition priorities.",
        "List five local Kenyan foods high in bioavailable calcium for preventing osteoporosis.",
        "Explain how excess body weight worsens joint degeneration and pain.",
    ])

    # Topic 7: Neuromuscular Diseases
    build_topic_7_neuromuscular(hb)
    stats["T7"] = "Core verified module"

    # Topic 8: Emerging Issues & Trends
    build_topic_8_emerging(hb)
    stats["T8"] = "Core verified module"

    build_dt3_end_matter(hb)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Diet Therapy III.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
