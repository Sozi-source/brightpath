"""Content module (Overview + Topics 1-6) for KNEC 16.1.0 Diet Therapy I."""

from __future__ import annotations


from pathlib import Path

ASSETS = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\dt1")


def add_overview(hb, unit: dict) -> None:
    hb.new_section("Course Overview")
    hb.add_topic_banner(
        "MODULE OVERVIEW",
        "Course Overview",
        "",
    )
    hb.add_para(unit["description"], bold_lead="Unit Purpose:")
    hb.add_h2("General Objectives")
    hb.add_para("Upon successful completion of this module unit, the trainee should be able to:")
    hb.add_numbered([obj.capitalize() + "." for obj in unit["general_objectives"]])

    hb.add_callout(
        "Delivery Methods, Resources & Assessment",
        [
            "• Learning Resources: " + ", ".join(unit["suggested_resources"]) + ".",
            "• Learning Activities: " + ", ".join(unit["suggested_activities"]) + ".",
            "• Evaluation Methods: " + ", ".join(unit["suggested_evaluation_methods"]) + ".",
        ],
    )


def _topic_header(hb, sub: dict) -> None:
    hb.new_section(f"Topic {sub['sequence']}: {sub['title']}")
    hb.add_topic_banner(
        f"TOPIC {sub['sequence']}",
        f"Topic {sub['sequence']}: {sub['title']}",
        f"{sub['theory_hours']}H THEORY  ·  {sub['practical_hours']}H PRACTICAL  ·  {sub['total_hours']}H TOTAL",
    )
    obj_lines = [f"Competence: {sub['competence'].rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    obj_lines += [f"• {o.capitalize()}." for o in sub["theory_objectives"]]
    hb.add_callout("Competence & Specific Learning Objectives", obj_lines)


def _practical_box(hb, sub: dict, activities: list[str]) -> None:
    lines = [f"• {act}" for act in activities]
    hb.add_callout("Practical Learning Activities", lines, accent_hex="092B68", fill_hex="E8EEF6")


def build_topic_1(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("1.1  Meaning of Key Terms")
    hb.add_table(
        ["Term", "Clinical Definition"],
        [
            ["Diet Therapy", "The branch of nutrition science concerned with modifying a normal diet to meet altered physiological, metabolic, or pathological needs in order to treat disease, manage symptoms, prevent complications, and promote recovery."],
            ["Medical Nutrition Therapy (MNT)", "Evidence-based nutrition care services delivered by a qualified nutritionist or dietitian, including comprehensive nutrition assessment, diagnosis, individualized intervention, and monitoring for specific medical conditions."],
            ["Therapeutic Diet", "A meal plan derived from the normal diet that alters texture, consistency, nutrient content, energy level, meal frequency, or feeding route to match a patient's clinical condition."],
            ["Normal (Regular) Diet", "An adequate, balanced diet providing all essential macronutrients, micronutrients, fibre, and fluids for a healthy individual with no disease-specific restrictions; it serves as the baseline for every modified diet."],
            ["Nutritional Status", "The condition of the body resulting from the intake, absorption, utilization, and excretion of nutrients, assessed using anthropometric, biochemical, clinical, and dietary (ABCD) methods."],
            ["Malnutrition", "A broad term encompassing both undernutrition (wasting, stunting, underweight, micronutrient deficiencies) and overnutrition (overweight, obesity, and diet-related non-communicable diseases)."],
            ["Nutrition Care Process (NCP)", "A systematic, standardized four-step problem-solving framework used by nutrition and dietetics professionals to deliver consistent, high-quality, individualized patient care."],
            ["Enteral / Parenteral Nutrition", "Enteral nutrition delivers nutrients into a functioning gastrointestinal tract (usually via feeding tube). Parenteral nutrition delivers sterile nutrients directly into a vein when the gut cannot be used."],
        ],
        col_widths_mm=[48, 118],
    )

    hb.add_h2("1.2  Importance of Diet Therapy")
    hb.add_para(
        "Diet therapy bridges medical diagnosis and everyday recovery. While pharmaceuticals target specific pathogens or physiological pathways, "
        "therapeutic nutrition supplies the substrates required for tissue repair, immune defence, metabolic stability, and wound healing."
    )
    hb.add_bullets([
        "Corrects Nutritional Deficiencies: Restores depleted stores of protein, energy, iron, folate, zinc, and vitamins caused by illness, poor intake, or malabsorption.",
        "Maintains or Restores Healthy Body Weight: Prevents hospital-acquired wasting during catabolic illness and supports safe weight reduction in obesity and metabolic syndrome.",
        "Rests or Supports Affected Organs: Reduces digestive or metabolic workload on compromised organs such as the stomach in peptic ulcer disease, liver in cirrhosis, or kidneys in chronic kidney disease.",
        "Manages Symptoms and Improves Comfort: Relieves dysphagia, nausea, diarrhoea, constipation, bloating, and mucositis through targeted texture, temperature, and nutrient adjustments.",
        "Enhances Effectiveness of Medical Treatment: Improves tolerance and response to antibiotics, antiretroviral therapy (ART), chemotherapy, and insulin while reducing drug–nutrient side effects.",
        "Reduces Morbidity, Hospital Stay, and Healthcare Cost: Well-nourished patients heal faster, experience fewer nosocomial infections, and have lower readmission rates.",
    ])

    hb.add_h2("1.3  Relationship Between Nutrition and Infection")
    hb.add_para(
        "Nutrition and infection interact in a bidirectional, synergistic cycle commonly known as the malnutrition–infection cycle. "
        "Inadequate nutrition lowers host resistance, making infection more frequent, severe, and prolonged; conversely, infection triggers "
        "metabolic and behavioural changes that rapidly worsen nutritional status."
    )
    hb.add_table(
        ["Direction of Effect", "Key Biological & Clinical Mechanisms", "Common Clinical Example"],
        [
            ["Malnutrition → Infection", "Impaired cell-mediated and humoral immunity; thinned mucosal barriers (gut, respiratory tract); reduced secretory IgA; delayed wound healing; depleted zinc, vitamin A, and protein needed for immune-cell synthesis.", "Severe acute malnutrition (SAM) predisposing children to pneumonia, persistent diarrhoea, and sepsis."],
            ["Infection → Reduced Intake", "Anorexia driven by pro-inflammatory cytokines (IL-1, IL-6, TNF-α); mouth ulcers, sore throat, nausea, vomiting; fatigue; cultural food withholding during fever.", "HIV/AIDS with oral candidiasis or tuberculosis reducing appetite and meal volume."],
            ["Infection → Malabsorption & Loss", "Villous atrophy, rapid transit/diarrhoea, increased intestinal permeability, helminth blood/nutrient loss, urinary nitrogen loss, and exudate losses.", "Acute watery diarrhoea causing rapid loss of water, sodium, potassium, bicarbonate, and zinc."],
            ["Infection → Increased Demand", "Fever elevates basal metabolic rate (~10% extra energy per 1°C rise above normal [Kenya MoH Manual, p. 159]); hypercatabolism mobilizes skeletal muscle protein to supply amino acids for acute-phase proteins.", "Typhoid fever, malaria, burns, or sepsis increasing resting energy and protein requirements."],
        ],
        col_widths_mm=[38, 78, 50],
    )
    hb.add_para(
        "Breaking this cycle requires simultaneous clinical management of the infection (antimicrobials, antimalarials, ORS, antipyretics) "
        "and proactive nutrition therapy (high-energy/high-protein feeding, targeted micronutrient replacement such as vitamin A and zinc, "
        "and hydration) alongside WASH interventions."
    )
    hb.add_figure(
        ASSETS / "fig1_malnutrition_infection.png",
        "Figure 1.1: The bidirectional malnutrition–infection cycle and key clinical interventions to break it.",
        width_mm=158,
    )

    hb.add_h2("1.4  The Multidisciplinary Nutrition Care Team")
    hb.add_para(
        "Effective clinical nutrition care is delivered by a coordinated multidisciplinary team (MDT) centered on the patient and family. "
        "In Kenyan referral and county hospitals, core team members typically include:"
    )
    hb.add_table(
        ["Team Member", "Primary Role in Patient Nutrition Care"],
        [
            ["Physician / Medical Officer", "Establishes medical diagnosis, prescribes medications, orders nutrition consults/routes (e.g., central line for PN), and oversees overall clinical stabilization."],
            ["Clinical Nutritionist / Dietitian", "Leads nutrition assessment, formulates NCP diagnoses, designs therapeutic diets and EN/PN prescriptions, counsels patients/caregivers, and tracks outcomes."],
            ["Nurse", "Performs initial nutrition screening on admission, monitors vital signs, fluid balance, weights, feeding tolerance, tube patency, and administers feeds at bedside."],
            ["Pharmacist", "Reviews drug–nutrient interactions, evaluates medication excipients, assists in compounding sterile parenteral nutrition (PN) bags, and optimizes electrolyte compatibility."],
            ["Speech & Language Therapist", "Assesses swallowing safety (dysphagia) and recommends safe food textures and liquid thicknesses to prevent aspiration."],
            ["Food Service / Catering Staff", "Procures, prepares, modifies texture, portions, and hygienically delivers prescribed hospital therapeutic meals on schedule."],
            ["Social Worker / Community Health Promoter", "Addresses household food insecurity, psychosocial barriers, economic constraints, discharge support, and community follow-up."],
        ],
        col_widths_mm=[48, 118],
    )

    hb.add_h2("1.5  Roles of a Nutritionist and Dietitian")
    hb.add_para(
        "In Kenya, both nutritionists and dietitians are regulated together under the Nutritionists and Dieticians Act of 2007 "
        "(KNDI) [Kenya MoH Manual, p. 19]. While their training overlaps closely, the simple distinction is that a nutritionist "
        "focuses mainly on promoting good nutrition and preventing disease in healthy people and communities, whereas a dietitian "
        "focuses mainly on using therapeutic diets to treat sick patients in clinical settings."
    )
    hb.add_table(
        ["Role", "Main Focus", "Typical Workplace", "Key Duties"],
        [
            ["Nutritionist", "Prevention & promotion of healthy eating across individuals and populations.", "Communities, county health offices, NGOs, schools, research, and outpatient clinics.", "Growth monitoring, nutrition education, dietary surveys, food security programmes, and public-health screening."],
            ["Dietitian", "Treatment of disease using Medical Nutrition Therapy (MNT) and modified diets.", "Hospitals, inpatient wards, ICU, diabetic, renal & oncology clinics, and hospital catering units.", "Individualized diet prescriptions, therapeutic menu modification, EN/PN tube & IV feeding, and ward rounds."],
        ],
        col_widths_mm=[26, 44, 42, 54],
        font_size=8.3,
    )
    hb.add_bullets([
        "Shared Duties (Both): Nutrition screening and assessment (ABCD), counselling patients and caregivers, documenting care in medical records, and upholding confidentiality and professional ethics.",
    ])

    hb.add_h2("1.6  The Nutrition Care Process — ADIME")
    hb.add_para(
        "The Nutrition Care Process (NCP) is a standardized four-step clinical workflow developed to replace ad-hoc advice with measurable, "
        "documented, evidence-based care. Unlike Medical Nutrition Therapy (MNT), which refers to the specific therapeutic service provided, "
        "NCP is the structured decision-making framework used to deliver MNT."
    )
    hb.add_table(
        ["NCP Step", "Core Purpose & Components", "Documentation Format"],
        [
            ["1. Nutrition Assessment (A)", "Collect, verify, and interpret data across five domains: (a) Food/nutrition-related history, (b) Anthropometric measurements (weight, height, BMI, MUAC, weight change), (c) Biochemical data, medical tests & procedures, (d) Nutrition-focused physical findings (oedema, wasting, glossitis), and (e) Client history (medical, social, medication).", "Baseline findings compared against reference standards (WHO, Kenya guidelines)."],
            ["2. Nutrition Diagnosis (D)", "Identify and label a specific nutrition problem that the nutritionist/dietitian can resolve or improve independently. Categories: Intake (NI), Clinical (NC), and Behavioural–Environmental (NB). Distinct from medical diagnosis.", "PES Statement: [Problem] related to [Etiology] as evidenced by [Signs & Symptoms]."],
            ["3. Nutrition Intervention (I)", "Select and implement purposeful actions targeting the etiology (root cause) of the nutrition diagnosis: (a) Food & nutrient delivery, (b) Nutrition education, (c) Nutrition counselling, and (d) Coordination of nutrition care.", "SMART nutrition goals + exact prescription (kcal, protein, texture, route, schedule)."],
            ["4. Monitoring & Evaluation (M/E)", "Determine whether the patient is meeting expected goals and whether the intervention is effective. Monitor indicators (weight trend, intake %, lab values, GI symptoms), compare to criteria, and adjust the care plan.", "Progress note updating resolved, improved, or ongoing PES diagnoses."],
        ],
        col_widths_mm=[36, 86, 44],
    )
    hb.add_figure(
        ASSETS / "fig2_adime_ncp.png",
        "Figure 1.2: Standardized 4-step ADIME Nutrition Care Process workflow with continuous reassessment loop.",
        width_mm=160,
    )
    hb.add_callout(
        "Worked Example — Writing a PES Statement",
        [
            "Clinical Case: A 54-year-old male admitted with severe pneumonia has eaten <40% of hospital meals for 5 days, lost 4.5 kg in 3 weeks, and shows muscle wasting.",
            "• Medical Diagnosis: Community-acquired pneumonia (treated by physician).",
            "• Nutrition Diagnosis (PES): Inadequate oral intake (NI-2.1) related to fever, anorexia, and dyspnoea as evidenced by consumption of <40% of meals over 5 days and unintentional weight loss of 4.5 kg (7%) in 3 weeks.",
            "• Intervention: High-energy, high-protein soft diet offered in 6 small frequent meals + nutrient-dense oral nutrition supplement (ONS) between meals; aim ≥75% energy goal within 72 hours.",
        ],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )

    _practical_box(hb, sub, [
        "Draw an organogram of a county referral hospital Nutrition Care Team showing reporting and referral lines.",
        "In groups of 5–6, simulate a morning ward round involving a physician, nurse, nutritionist, pharmacist, speech therapist, and caregiver for a malnourished stroke patient.",
        "Using a sample hospital admission chart, complete an ADIME worksheet including one accurate PES statement and two SMART monitoring indicators.",
    ])
    hb.add_review_box([
        "Distinguish clearly between diet therapy, a therapeutic diet, and Medical Nutrition Therapy (MNT).",
        "Using a labelled diagram or table, explain four mechanisms linking undernutrition and infection.",
        "State the roles of any five members of the hospital multidisciplinary nutrition care team.",
        "Write one complete PES statement for an adult patient presenting with poorly controlled type 2 diabetes and skipping meals.",
    ])


def build_topic_2(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("2.1  Principles of Diet Modification")
    hb.add_para(
        "Every therapeutic diet begins with the normal, balanced diet and applies only the minimum changes required by the patient's "
        "pathophysiology. Unnecessary restrictions increase the risk of anorexia, nutrient deficiencies, and poor adherence."
    )
    hb.add_numbered([
        "Start from the Normal Diet: Preserve nutritional adequacy and familiar food patterns whenever clinically safe.",
        "Individualize to the Patient: Tailor texture, nutrient targets, culture, religion, dentition, and socioeconomic reality rather than handing out rigid generic sheets.",
        "Evidence-Based and Condition-Specific: Align energy, macronutrient, micronutrient, and fluid modifications with current clinical guidelines (e.g., Kenya National Clinical Nutrition Guidelines).",
        "Prioritize Palatability and Acceptability: Food only nourishes the patient if it is actually consumed; attention to flavour, aroma, temperature, colour, and portion presentation is essential.",
        "Dynamic Progression: Reassess frequently and advance the diet promptly as the patient recovers (e.g., clear liquid → full liquid → soft → regular).",
        "Minimize Unnecessary Restrictions: Avoid outdated blanket exclusions (such as bland milk-only ulcer diets) that lack evidence and reduce diet quality.",
    ])

    hb.add_h2("2.2  Importance of Diet Modification")
    hb.add_bullets([
        "Safety: Prevents choking and aspiration in dysphagia, hypoglycaemia in diabetes, and fluid overload in renal or heart failure.",
        "Digestive Ease: Matches mechanical and enzymatic capacity during oral trauma, post-surgery recovery, gastritis, or malabsorption.",
        "Therapeutic Control: Directly regulates blood glucose, blood pressure, serum lipids, uric acid, electrolytes, and ammonia.",
        "Recovery & Prevention: Supplies targeted nutrients to support tissue regeneration while preventing secondary hospital malnutrition.",
    ])

    hb.add_h2("2.3  Factors Influencing Diet Modification")
    hb.add_table(
        ["Category", "Key Factors to Evaluate Before Modifying a Diet"],
        [
            ["Clinical & Disease Factors", "Primary diagnosis and comorbidities, disease stage/acuity, organ function (renal, hepatic, GI, cardiac), symptoms (nausea, vomiting, diarrhoea, dysphagia), surgical status, and medication regimen."],
            ["Physiological & Nutritional Factors", "Age, sex, pregnancy/lactation, growth stage, baseline nutritional status (underweight vs obese), chewing/swallowing ability, dentition, and hydration status."],
            ["Personal & Psychosocial Factors", "Food preferences, taste changes, appetite, depression/stress, beliefs, religion (e.g., Halal, vegetarian, fasting), and cultural staple foods (e.g., ugali, githeri, matoke, uji)."],
            ["Economic & Institutional Factors", "Household income and food availability, caregiver support, hospital kitchen equipment and staffing, ingredient costs, and local food seasonality."],
        ],
        col_widths_mm=[48, 118],
    )

    hb.add_h2("2.4  Categories of Diet Modification")
    hb.add_table(
        ["Category", "Meaning", "Examples of Modifications"],
        [
            ["i) Qualitative Modification", "Altering the nature, texture, consistency, preparation method, flavouring, temperature, or inclusion/exclusion of specific foods without primarily changing total calorie quantity.", "Clear liquid, full liquid, pureed, mechanical soft, low-residue, gluten-free, lactose-free, bland/non-irritating, and allergen-free diets."],
            ["ii) Quantitative Modification", "Altering the total amount (quantity) of energy, macronutrients, micronutrients, fibre, or fluid provided per day — either increasing or restricting specific targets.", "High-energy/high-protein (e.g., burns, TB, HIV), energy-restricted (obesity), low-sodium (hypertension, oedema), low-potassium or low-phosphorus (CKD), controlled-carbohydrate (diabetes), and fluid-restricted diets."],
        ],
        col_widths_mm=[38, 62, 66],
    )

    hb.add_h2("2.5  Types of Therapeutic Diets")
    hb.add_table(
        ["Therapeutic Diet", "Key Characteristics & Allowed Foods", "Primary Clinical Indications", "Key Nutritional Cautions"],
        [
            ["Clear Liquid Diet", "Transparent liquids leaving minimal residue: water, weak tea, clear broth, strained fruit juice, oral rehydration solution (ORS), plain gelatin.", "Immediate pre-/post-op GI surgery, acute severe diarrhoea/vomiting, bowel preparation before colonoscopy.", "Nutritionally INADEQUATE in energy, protein, vitamins & minerals; use for ≤24–48 h only unless supplemented."],
            ["Full Liquid Diet", "All liquids pourable at room/body temperature: milk, thin strained uji, cream soups, yogurt, strained fruit juice, milkshakes, oral nutrition supplements.", "Transition from clear liquids to soft food; wired jaw, oral surgery, difficulty chewing/swallowing thin/solid mixes.", "May be low in iron, fibre, and some vitamins if prolonged; monitor lactose tolerance."],
            ["Soft / Semi-Solid Diet", "Tender, moist, easily chewed and digested foods; low in tough connective tissue and coarse fibre (soft ugali, mashed potatoes, minced meat, steamed fish, ripe pawpaw, cooked greens).", "Debilitated patients, convalescence, mild dysphagia, acute infections, dentition issues, transition to normal diet.", "Generally nutritionally adequate when varied; avoid excessively dry, sticky, or crumbly textures."],
            ["Pureed / Blenderized", "Smooth, lump-free pudding-like consistency requiring no chewing; liquids thickened if prescribed by speech therapist.", "Moderate-to-severe dysphagia, stroke, head/neck cancer, advanced neuromuscular disorders.", "High dilution lowers energy density; fortify with oil, milk powder, peanut butter, or egg to prevent weight loss."],
            ["High-Fibre / High-Residue", "25–38 g/day dietary fibre using whole grains, legumes (beans, ndengu), fruits with skin, vegetables, nuts, and generous fluid intake (≥2 L/day).", "Functional constipation, haemorrhoids, uncomplicated diverticular disease, diabetes, hypercholesterolaemia.", "Introduce gradually with adequate fluids to avoid bloating, cramping, or bowel obstruction."],
            ["Low-Fibre / Low-Residue", "≤10–15 g/day fibre; refined grains (white rice, white bread), peeled cooked vegetables, tender meat; low-residue also limits milk/prune juice.", "Acute IBD flare, acute diverticulitis, bowel stricture/partial obstruction, pre-colonoscopy.", "Inadequate for long-term use; advance back to fibre-containing diet once inflammation resolves."],
            ["High-Energy / High-Protein", "1.2–2.0 g protein/kg/day and +300–500 kcal/day via nutrient-dense snacks, eggs, omena, beans, groundnuts, milk, oil fortification.", "Severe infection, TB, HIV wasting, burns, pressure ulcers, cancer cachexia, major surgery, recovery from SAM.", "Monitor renal and hepatic function; avoid pushing protein excessively in uncompensated CKD."],
            ["Energy-Restricted", "Controlled 500–1,000 kcal/day deficit below TEE while maintaining adequate protein (0.8–1.2 g/kg), fibre, and micronutrients.", "Overweight, obesity, metabolic syndrome, knee osteoarthritis, sleep apnoea.", "Avoid crash diets (<1,200 kcal women / <1,500 kcal men) without close medical supervision."],
            ["Low-Sodium (≤2 g Na)", "No added table salt; avoid bouillon cubes, cured meats, crisps, instant noodles, canned brined foods; flavour with herbs, lemon, garlic, ginger.", "Hypertension, congestive heart failure, oedema, ascites/cirrhosis, chronic kidney disease.", "Avoid potassium-based salt substitutes in renal impairment or with K+-sparing diuretics."],
            ["Renal / Controlled K+, P, Fluid", "Tailored protein (pre-dialysis vs dialysis), restricted sodium, potassium, phosphorus, and fluid volume guided by serum labs & urine output.", "Acute kidney injury, chronic kidney disease (stages 3–5), dialysis.", "Strict individualization required — over-restriction causes malnutrition and muscle wasting."],
            ["Controlled Carbohydrate", "Consistent carbohydrate distribution across meals; emphasizes low-GI, high-fibre staples, legumes, vegetables, and limited free sugars.", "Type 1 & Type 2 diabetes mellitus, gestational diabetes, reactive hypoglycaemia.", "Match carbohydrate timing with insulin/secretagogues to prevent hypoglycaemia."],
            ["Fat-Modified / Low-Fat", "≤20–25% of energy from fat (acute severe steatorrhoea/pancreatitis: very low fat); focuses on unsaturated oils, avoids fried/greasy foods.", "Acute cholecystitis, pancreatitis, severe fat malabsorption, hyperchylomicronaemia.", "Monitor essential fatty acids and fat-soluble vitamins (A, D, E, K); MCT oil may be used where indicated."],
        ],
        col_widths_mm=[31, 52, 41, 42],
        font_size=7.9,
    )

    hb.add_h2("2.6  Challenges of Diet Modification")
    hb.add_bullets([
        "Poor Adherence and Diet Fatigue: Restrictive or unfamiliar therapeutic diets feel punitive, especially for chronic conditions such as diabetes or CKD.",
        "Cultural and Social Barriers: Difficulty eating separately during family meals or community gatherings (e.g., weddings, funerals) using shared dishes.",
        "Cost and Food Access: Low-sodium fresh foods, lean proteins, diabetic-friendly whole grains, or specialized commercial formulas may be unaffordable.",
        "Hospital Foodservice Limitations: Limited budgets, unstandardized portion sizes, food arriving cold, or lack of trained therapeutic cooks.",
        "Misinformation and Myths: Conflicting advice from unverified online sources, peers, or herbal sellers undermining evidence-based prescriptions.",
    ])

    _practical_box(hb, sub, [
        "Modify a standard Kenyan hospital meal (ugali, sukuma wiki, beef stew, ripe banana, tea) into four distinct versions: (a) clear liquid, (b) full liquid, (c) soft low-sodium, and (d) high-energy/high-protein.",
        "Evaluate nutritional adequacy of each modified menu and identify any nutrient gaps requiring fortification or short-term supplementation.",
    ])
    hb.add_review_box([
        "Explain six core principles of therapeutic diet modification.",
        "Differentiate between qualitative and quantitative diet modification with two clinical examples of each.",
        "Why should a clear liquid diet never be prescribed as the sole nutrition source for longer than 48 hours?",
        "Discuss four practical strategies a Kenyan dietitian can use to overcome patient non-adherence to low-sodium diets.",
    ])


def build_topic_3(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("3.1  Nutrient Supplements")
    hb.add_para(
        "Nutrient supplements are concentrated products (tablets, capsules, syrups, powders, drops, or injectable preparations) intended to "
        "supplement the normal diet with vitamins, minerals, amino acids, fatty acids, fibre, or combined micronutrients. As emphasized in "
        "clinical dietetics standards (Academy of Nutrition and Dietetics; Kenya National Clinical Nutrition Guidelines), the guiding rule is "
        "\"food first\": supplements complement, but never replace, a varied nutrient-rich diet."
    )
    hb.add_table(
        ["Supplement Category", "Common Forms & Examples", "Evidence-Based Clinical Indications", "Key Safety / Toxicity Risks"],
        [
            ["Single-Nutrient Vitamins", "Vitamin A (retinol capsules), Vit D3, Vit B12 (oral/IM), Folic acid (400 mcg), Pyridoxine (B6), Vit C.", "Confirmed deficiency; pregnancy (folate); TB on isoniazid (B6); national child Vit A campaigns; severe measles.", "Hypervitaminosis A (teratogenic in pregnancy, liver toxicity); Vit D hypercalcaemia; excess B6 neuropathy."],
            ["Single-Nutrient Minerals", "Ferrous sulphate/fumarate, Zinc sulphate/gluconate, Calcium carbonate/citrate, Potassium chloride, Iodine.", "Iron-deficiency anaemia; paediatric acute diarrhoea (zinc 10–20 mg/day × 10–14 d); osteoporosis; loop-diuretic K+ loss.", "Iron overload & GI upset; chronic high zinc depletes copper; excess K+ causes fatal arrhythmias."],
            ["Multivitamin–Minerals (MVM)", "Multiple Micronutrient Supplements (MMS), IFAS tablets, therapeutic micronutrient powders (MNPs).", "Poor oral intake, elderly, post-bariatric surgery, malabsorption, HIV/TB support, pregnant women (MMS/IFAS).", "Cumulative excess if combined with fortified foods and single-nutrient pills."],
            ["Macronutrient / Oral Nutrition Supplements (ONS)", "Ready-to-drink complete feeds (1.0–2.0 kcal/mL), whey/casein powders, MCT oil, glucose polymers.", "Hospital malnutrition, cancer cachexia, COPD, HIV wasting, pre-op optimization, elderly anorexia.", "Expensive; may displace normal meals if served too close to mealtime (best given between meals or at bedtime)."],
            ["Essential Fatty Acids & Fibre", "Omega-3 (EPA/DHA) fish oil; psyllium husk, methylcellulose, inulin.", "Hypertriglyceridaemia (prescription omega-3); constipation, IBS, lipid lowering (soluble fibre).", "High-dose omega-3 may prolong bleeding time with anticoagulants; fibre without fluid causes blockage."],
        ],
        col_widths_mm=[34, 42, 48, 42],
        font_size=8.1,
    )
    hb.add_h3("Safe Administration & Regulation Considerations")
    hb.add_bullets([
        "Verify Clinical Need: Assess dietary intake, symptoms, and lab markers before prescribing; avoid shotgun megadose therapy.",
        "Optimal Timing & Absorption: Give iron with vitamin C (away from tea/coffee/calcium); give fat-soluble vitamins (A, D, E, K) with meals containing fat; separate calcium carbonate (needs stomach acid) from proton pump inhibitors (calcium citrate preferred).",
        "Quality & Regulation: In Kenya, verify registration/safety oversight through the Pharmacy and Poisons Board (PPB) and Kenya Bureau of Standards (KEBS), checking expiry dates, batch numbers, and realistic label claims.",
        "Screen for Drug Interactions: Document every vitamin, mineral, herbal tea, and powder in the patient's medication history.",
    ])

    hb.add_h2("3.2  Functional Foods")
    hb.add_para(
        "Functional foods are whole, fortified, enriched, or enhanced foods that provide physiologically active components offering health benefits "
        "beyond basic energy and essential nutrients when consumed regularly at effective levels as part of a varied diet."
    )
    hb.add_table(
        ["Type of Functional Food", "Description", "Kenyan & Global Examples", "Primary Bioactive / Benefit"],
        [
            ["Conventional (Whole) Foods", "Unmodified natural foods inherently rich in bioactive phytochemicals, fibre, or healthy fats.", "Sukuma wiki, managu, terere, omena, avocado, fermented mursik, sorghum, finger millet (wimbi), garlic, ginger, hibiscus (chaya/rosettes).", "Carotenoids, polyphenols, omega-3 fatty acids, fibre, live cultures, calcium."],
            ["Fortified Foods", "Foods to which nutrients not originally present (or present in tiny amounts) are intentionally added.", "Iodized salt (mandatory in Kenya), vitamin A–fortified cooking oil, fortified maize/wheat flour (Fe, Zn, B-vitamins, folate).", "Prevents goitre, xerophthalmia, neural tube defects, anaemia, and hidden hunger."],
            ["Enriched Foods", "Foods where nutrients lost during milling/processing are restored back to original levels.", "Enriched white bread or refined wheat flour restoring thiamin, riboflavin, niacin, and iron.", "Reduces risk of B-vitamin deficiencies in populations relying on refined staples."],
            ["Enhanced / Microbial Foods", "Foods modified with added probiotics, prebiotics, plant sterols, or altered fatty acid profiles.", "Probiotic yogurt (Lactobacillus/Bifidobacterium), kefir, prebiotic chicory/inulin cereals, sterol-enriched margarine.", "Gut microbiota balance, antibiotic-associated diarrhoea prevention, LDL-cholesterol reduction."],
        ],
        col_widths_mm=[34, 44, 48, 40],
        font_size=8.1,
    )

    hb.add_h2("3.3  Nutraceuticals")
    hb.add_para(
        "Coined from \"nutrition\" and \"pharmaceutical\", the term nutraceutical refers to a food-derived bioactive compound or isolated extract "
        "packaged in medicinal form (capsule, powder, extract, or tonic) marketed for disease prevention or adjunctive physiological benefit. "
        "Unlike prescription drugs, nutraceuticals generally undergo less rigorous pre-market efficacy testing and must NOT replace proven medical therapy."
    )
    hb.add_table(
        ["Comparison Feature", "Functional Food", "Dietary / Nutrient Supplement", "Nutraceutical"],
        [
            ["Physical Form", "Consumed as regular food or beverage (e.g., yogurt, oats, garlic).", "Pill, capsule, tablet, gummy, syrup, drop, or powder.", "Concentrated extract/isolate in capsule, powder, tonic, or functional shot."],
            ["Primary Purpose", "Daily nutrition plus additional health-promoting bioactives.", "Fill dietary nutrient gaps or correct/prevent deficiency.", "Targeted physiological modulation or disease-risk reduction claim."],
            ["Examples", "Mursik, fermented porridge, omena, fortified maize meal.", "Ferrous sulphate, folic acid, vitamin D3, multivitamin.", "Curcumin extract, resveratrol, glucosamine, green tea EGCG, standardized echinacea, spirulina extract."],
            ["Evidence & Safety Caveat", "Strongest safety profile; matrix effects reduce toxicity risk.", "Clear DRI/UL limits; safe at prescribed doses.", "Mixed clinical evidence; check purity, heavy metals, liver toxicity, and drug interactions."],
        ],
        col_widths_mm=[32, 44, 44, 46],
        font_size=8.0,
    )
    hb.add_callout(
        "Critical Caution — Herbal & Nutraceutical Safety in Kenyan Clinical Practice",
        [
            "• Never advise patients to discontinue prescribed ART, antihypertensives, insulin, or TB drugs in favour of herbal tonics or nutraceuticals.",
            "• Screen for hepatotoxic or nephrotoxic herbal products (e.g., unstandardized aloe vera extracts, concentrated green tea extracts, kava, or contaminated street preparations).",
            "• Ask specifically: 'Are you taking any vitamins, herbal teas, powders, tonics, or immune boosters?' — many patients do not consider them medicines.",
        ],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )

    _practical_box(hb, sub, [
        "Inspect labels of five products from a local pharmacy or supermarket (e.g., IFAS, zinc dispersible tablets, probiotic yogurt, fortified maize meal, and an herbal immune booster).",
        "Classify each as a nutrient supplement, functional food, or nutraceutical; verify dosage against DRIs/ULs, registration markings, expiry, and administration advice (timing with food/tea).",
    ])
    hb.add_review_box([
        "State four clinical indications for prescribing nutrient supplements and explain the 'food first' principle.",
        "Differentiate clearly among fortified foods, enriched foods, functional foods, and nutraceuticals using local Kenyan examples.",
        "Explain why iron supplements should be separated from tea or milk during administration.",
        "Identify three regulatory or safety risks clinicians must screen for when a patient uses over-the-counter nutraceuticals.",
    ])


def build_topic_4(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("4.1  Meaning of Terms")
    hb.add_bullets([
        "Nutrition Support (Specialized Nutrition Support, SNS): Provision of nutrients orally, enterally, or parenterally to treat or prevent malnutrition in patients who cannot meet requirements via regular food alone.",
        "Enteral Nutrition (EN): Delivery of nutrients directly into a functioning gastrointestinal tract, typically via a nasoenteric tube or surgical/endoscopic ostomy tube (also used broadly to include oral nutrition supplements).",
        "Parenteral Nutrition (PN): Intravenous delivery of sterile macronutrients, electrolytes, vitamins, trace elements, and water bypassing the gastrointestinal tract entirely.",
        "Peripheral Parenteral Nutrition (PPN): Low-osmolarity PN (up to 800–900 mOsm/kg [Krause NCP, p. 218 / PDF p. 240]) infused via a peripheral vein for short-term support (usually <7–14 days).",
        "Central / Total Parenteral Nutrition (CPN / TPN): High-osmolarity nutrient-dense PN infused into a large central vein (e.g., subclavian or internal jugular with tip in superior vena cava) for prolonged or full nutritional support.",
        "Refeeding Syndrome: Potentially fatal fluid and electrolyte shifts (hypophosphataemia, hypokalaemia, hypomagnesaemia, thiamin depletion) triggered by overly rapid carbohydrate reintroduction in severely malnourished patients.",
    ])

    hb.add_h2("4.2  Rationale for Nutrition Support")
    hb.add_para(
        "The foundational rule of clinical nutrition support is: \"If the gut works, use it.\" Enteral nutrition preserves mucosal integrity, "
        "stimulates splanchnic blood flow, maintains gut-associated lymphoid tissue (GALT), reduces bacterial translocation, costs far less, "
        "and carries lower infectious risk than parenteral nutrition."
    )
    hb.add_table(
        ["Decision Question", "Clinical Criterion", "Preferred Route"],
        [
            ["Can patient swallow safely & eat ≥75% needs?", "Intact swallow, adequate appetite/tolerance", "Fortified regular food + Oral Nutrition Supplements (ONS)"],
            ["Oral intake inadequate (<60–75% for ≥5–7 d) but GI tract works?", "Dysphagia, stroke, burns, intubation, head/neck cancer, severe anorexia", "Enteral Nutrition (Tube Feeding) — NG/ND/NJ/PEG/PEJ"],
            ["Is GI tract non-functional, obstructed, or inaccessible?", "Prolonged paralytic ileus, severe GI bleeding, intractable vomiting/diarrhoea, high-output fistula, bowel ischaemia, short bowel (<100 cm initially)", "Parenteral Nutrition (PPN short-term or CPN long-term)"],
            ["Can patient tolerate minimal enteral feed alongside PN?", "Partially functioning gut (e.g., critically ill, preterm LBW)", "Trophic EN (gut priming) + supplemental PN"],
        ],
        col_widths_mm=[50, 62, 54],
    )
    hb.add_figure(
        ASSETS / "fig3_en_pn_decision.png",
        "Figure 4.1: Clinical decision algorithm for selecting oral, enteral (EN), or parenteral (PN) nutrition support.",
        width_mm=160,
    )

    hb.add_h2("4.3  Special Feeding Methods: Enteral vs Parenteral")
    hb.add_h3("i) Enteral Nutrition Access Routes")
    hb.add_figure(
        ASSETS / "fig4_2_enteral_routes.jpg",
        "Figure 4.2: Anatomical placement of short-term nasoenteric (NG, ND, NJ) and long-term ostomy (PEG, PEJ) feeding tubes.",
        width_mm=120,
    )
    hb.add_table(
        ["Access Device", "Tip Location & Duration", "Indications", "Limitations / Risks"],
        [
            ["Nasogastric (NG) Tube", "Stomach; short-term (≤3–4 weeks)", "Most common route; intact gag reflex, low aspiration risk; allows bolus/intermittent feeding.", "Nasal irritation, accidental dislodgement, higher aspiration risk in supine/unconscious patients."],
            ["Nasoduodenal / Nasojejunal (ND / NJ)", "Small intestine; short-term (≤3–4 weeks)", "Gastroparesis, high aspiration risk, severe acute pancreatitis, delayed gastric emptying.", "Requires continuous pump feeding (no bolus!); prone to clogging; placement confirmation required."],
            ["PEG / Surgical Gastrostomy", "Stomach via abdominal wall; long-term (>3–4 weeks)", "Chronic stroke dysphagia, head/neck cancer, neuromuscular disease, long-term neurologic care.", "Stoma infection, leakage, buried bumper; contraindicated if massive ascites or active peritonitis."],
            ["PEJ / Surgical Jejunostomy", "Jejunum via abdominal wall; long-term (>3–4 weeks)", "Long-term feeding with severe GERD, gastroparesis, gastric resection, or persistent aspiration.", "Continuous feeding only; tube occlusion or displacement; jejunal dumping if too rapid."],
        ],
        col_widths_mm=[34, 34, 52, 46],
        font_size=8.0,
    )

    hb.add_h3("ii) Parenteral Nutrition (PPN vs CPN)")
    hb.add_table(
        ["Feature", "Peripheral PN (PPN)", "Central PN (CPN / TPN)"],
        [
            ["Vein & Catheter", "Large peripheral arm vein (midline / extended-dwell catheter).", "Central vein (subclavian, internal jugular) terminating in superior vena cava (SVC); dedicated lumen!"],
            ["Max Osmolarity", "≤800–900 mOsm/kg (higher osmolarity causes thrombophlebitis).", "Hypertonic (>900–1,800 mOsm/kg) safely diluted by high SVC blood flow."],
            ["Typical Duration", "Short-term (<7–14 days) or supplemental bridge.", "Long-term (>7–14 days) or full nutrition support in fluid-restricted patients."],
            ["Core Constituents", "Dextrose (5–10%), crystalline amino acids, lipid emulsion (10–20%), electrolytes, multivitamins, trace elements.", "Concentrated dextrose (15–35%), amino acids (3–15%), lipids (10–20% or 3-in-1 TNA), electrolytes, vitamins, trace elements."],
        ],
        col_widths_mm=[34, 64, 68],
        font_size=8.1,
    )

    hb.add_h2("4.4  Formulation of Specialized Feeds")
    hb.add_table(
        ["Enteral Formula Type", "Macronutrient Profile", "Typical Energy Density", "Clinical Use"],
        [
            ["Standard Polymeric", "Intact protein (casein/soy), starch/maltodextrin, vegetable oils, ± fibre.", "1.0–1.2 kcal/mL", "First-line for patients with intact digestion & absorption."],
            ["High-Calorie / Fluid-Restricted", "Concentrated intact nutrients with lower free water content.", "1.5–2.0 kcal/mL", "Heart failure, CKD, burns, fluid restriction, high energy needs."],
            ["Oligomeric / Semi-Elemental", "Hydrolysed peptides + MCT oil + simple carbohydrates.", "1.0–1.5 kcal/mL", "Impaired digestion, pancreatitis, IBD, short bowel, malabsorption."],
            ["Elemental (Monomeric)", "Free amino acids, minimal fat/MCT, glucose/maltodextrin.", "1.0 kcal/mL", "Severe malabsorption or multiple food protein allergies."],
            ["Disease-Specific", "Modified for renal (low K/P/fluid), hepatic (high BCAA), diabetic (low GI/MUFA), or pulmonary (higher fat) needs.", "1.0–2.0 kcal/mL", "Use selectively based on evidence and patient lab trends."],
            ["Kitchen / Blenderized (Hospital)", "Hygienically prepared whole foods (milk, egg, oil, sugar, cooked porridge/vegetables, strained) or WHO F-75/F-100.", "0.75–1.2 kcal/mL", "Resource-limited settings / Kenyan wards; strict hygiene & ≤2 h hang-time!"],
        ],
        col_widths_mm=[36, 52, 28, 50],
        font_size=7.9,
    )
    hb.add_callout(
        "Worked Example — Designing an Adult Enteral Feeding Prescription",
        [
            "Patient: 60 kg male, post-stroke dysphagia, normal renal/liver function, functioning stomach (NG tube).",
            "• Targets: Energy = 30 kcal/kg/day = 1,800 kcal/day | Protein = 1.2 g/kg/day = 72 g/day | Fluid = 30 mL/kg/day = 1,800 mL/day.",
            "• Formula Chosen: Standard polymeric 1.0 kcal/mL (40 g protein/L, ~85% free water).",
            "• Volume Required: 1,800 mL/day → provides 1,800 kcal, 72 g protein, and 1,530 mL free water.",
            "• Free Water Flushes: Add 270 mL additional water (e.g., 30 mL flush before & after feeds/medications) to achieve 1,800 mL total fluid.",
            "• Delivery (Intermittent/Bolus): 6 feeds × 300 mL every 3–4 hours during daytime, head of bed elevated ≥30–45° throughout and for 30–60 min after.",
        ],
        accent_hex="F5A000",
        fill_hex="FFFBEB",
    )

    hb.add_h2("4.5  Administration of Specialized Feeds")
    hb.add_table(
        ["Method", "Schedule & Rate", "Advantages", "Key Nursing / Safety Precautions"],
        [
            ["Bolus Feeding", "200–400 mL over 10–15 min via syringe, 4–6×/day.", "Mimics normal meals, low cost, portable, no pump required.", "Stomach ONLY (never jejunum!). Check tube placement; monitor nausea/cramping."],
            ["Intermittent Drip", "240–480 mL by gravity/pump over 30–60 min, 4–6×/day.", "Better tolerated than rapid bolus; allows patient mobility between feeds.", "Elevate head of bed ≥30–45°; flush tube with 20–30 mL water pre/post feed."],
            ["Continuous Drip", "Infused steadily over 16–24 h via pump (start 20–30 mL/h, advance q4–8 h).", "Best tolerance; mandatory for ND/NJ/jejunostomy & critically ill patients.", "Hang time: 4 h (open system) / 24–48 h (closed system) per manufacturer [Krause NCP, p. 215 / PDF p. 237]; blenderized ≤2 h [Lecturer Review]."],
            ["Transitional Feeding", "Gradual step-down: PN → EN → Oral.", "Prevents sudden calorie drop during gut adaptation.", "Taper PN once EN provides 60–75% of goal; stop EN when oral intake ≥75% for 2–3 days."],
        ],
        col_widths_mm=[30, 42, 44, 50],
        font_size=8.0,
    )

    hb.add_h2("4.6  Complications of Supportive Feeding")
    hb.add_table(
        ["Category", "Enteral Nutrition Complications", "Parenteral Nutrition Complications", "Prevention & Management"],
        [
            ["Mechanical", "Tube clogging, displacement, nasal/stomal erosion, sinusitis.", "Pneumothorax, catheter occlusion, venous thrombosis, air embolism.", "Flush EN tubes with warm water (pre/post meds); dedicated PN lumen; strict tip verification."],
            ["Gastrointestinal", "Diarrhoea (often antibiotics/contamination/rapid rate!), nausea, bloating, constipation, aspiration.", "Hepatic steatosis, cholestasis, gallbladder sludge, villous atrophy if zero gut use.", "Elevate HOB 30–45°; slow rate; use fibre formula for constipation; review meds (sorbitol, antibiotics); give trophic EN."],
            ["Metabolic", "Dehydration, hypernatraemia, hyperglycaemia, electrolyte imbalance, refeeding syndrome [Krause NCP, p. 216 / PDF p. 238].", "Hyper-/hypoglycaemia, hypertriglyceridaemia, electrolyte/acid-base shifts, refeeding syndrome, bone disease.", "Monitor weights, I&O, glucose, K+, PO4, Mg2+. In malnourished patients: start initial PN dextrose at 25–50% of goal and advance slowly to prevent hypophosphataemia, hypokalaemia & hypomagnesaemia; supplement thiamin [Krause NCP, p. 223 / PDF p. 245]."],
            ["Infectious", "Formula bacterial contamination, stoma site infection, aspiration pneumonia.", "Catheter-related bloodstream infection (CRBSI / sepsis).", "Strict hand hygiene, sterile compounding, closed systems, oral care, reserve PN line strictly for PN."],
        ],
        col_widths_mm=[24, 46, 46, 50],
        font_size=7.9,
    )

    _practical_box(hb, sub, [
        "Prepare a 500 mL hygienic kitchen blenderized tube feed using locally available Kenyan ingredients; calculate kcal/mL, protein/L, and safe hang-time.",
        "Demonstrate safe NG tube feeding setup (head-of-bed elevation 30–45°, placement verification check, flushing protocol, and intake/output charting) on a simulation mannequin or checklist.",
    ])
    hb.add_review_box([
        "Explain the clinical rationale behind the principle 'if the gut works, use it'.",
        "Compare NG, NJ, PEG, and PEJ enteral access routes by duration, tip location, and feeding method.",
        "A malnourished 50 kg patient begins parenteral nutrition. Describe four steps to prevent refeeding syndrome.",
        "List the four categories of enteral nutrition complications and state two preventive actions for each.",
    ])


def build_topic_5(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("5.1  Meaning of Terms")
    hb.add_bullets([
        "Drug–Nutrient Interaction (DNI): A physical, chemical, physiological, or pathophysiological relationship between a medication and a food, nutrient, or dietary supplement that alters either the drug's action/safety or the body's nutritional status.",
        "Pharmacokinetics (ADME): What the body does to a drug — Absorption, Distribution (including protein binding), Metabolism (e.g., hepatic/intestinal CYP450 enzymes), and Excretion (renal/biliary).",
        "Pharmacodynamics: What the drug does to the body — physiological antagonism or synergy between drug and nutrient at the target receptor/pathway (e.g., warfarin vs vitamin K).",
        "Bioavailability: The fraction of an administered dose of a drug or nutrient that reaches systemic circulation unchanged and available for action.",
        "Therapeutic Window: The range of drug concentration between minimal effective dose and toxic dose; narrow-window drugs (warfarin, phenytoin, theophylline, digoxin) carry the highest interaction risk.",
        "Excipients: Inactive ingredients in drug formulations (e.g., sorbitol causing diarrhoea, lactose, ethanol, soybean oil in propofol contributing calories).",
    ])

    hb.add_h2("5.2  Effects of Drugs on Food and Nutrients")
    hb.add_para(
        "Medications can impair nutritional status via four main mechanisms: (1) altering appetite, taste, smell, or causing GI distress; "
        "(2) reducing nutrient absorption or chelating minerals; (3) accelerating nutrient metabolism or catabolism; and "
        "(4) increasing urinary or faecal nutrient excretion."
    )
    hb.add_table(
        ["Drug / Class", "Nutritional Effect / Mechanism", "Risk / Deficiency", "Dietetic Management"],
        [
            ["Isoniazid (INH — TB)", "Inactivates & increases urinary excretion of pyridoxine (vitamin B6) [Krause NCP, PDF p. 148].", "Peripheral neuropathy, microcytic anaemia.", "Prophylactic vitamin B6 (check MoH TB dosage) + B6-rich foods (beans, banana, meat)."],
            ["Rifampicin (TB)", "Induces hepatic enzymes increasing vitamin D catabolism.", "Osteomalacia / low Vit D status.", "Monitor Vit D/Ca status; sunlight & adequate dietary Ca/Vit D [Lecturer Review]."],
            ["Metformin (Diabetes)", "Long-term use associated with decreased vitamin B12 levels [Krause NCP, PDF pp. 279, 289].", "Vitamin B12 deficiency, neuropathy, megaloblastic anaemia.", "Periodic serum B12 check; supplement B12 if low."],
            ["Loop Diuretics (Furosemide)", "Increases renal excretion of K+, Mg2+, Ca2+, Na+, and Cl- [Krause NCP, PDF pp. 152, 590].", "Hypokalaemia, muscle cramps, arrhythmias.", "Promote K+-rich foods (bananas, oranges, avocado, beans, potatoes); monitor serum K+/Mg2+."],
            ["K+-Sparing Diuretics (Spironolactone)", "Retains potassium in distal renal tubule; blood K+ can rise dangerously [Krause NCP, PDF pp. 152, 590].", "Hyperkalaemia.", "Avoid potassium supplements & K+-based salt substitutes; monitor serum K+."],
            ["Corticosteroids (Prednisolone)", "Impairs intestinal Ca absorption & increases urinary Ca loss; increases risk of osteoporosis [Krause NCP, PDF p. 152].", "Osteoporosis, hyperglycaemia, muscle wasting, weight gain, fluid retention.", "Ensure Ca + Vit D intake, adequate protein, moderate Na & refined sugars."],
            ["PPIs / H2 Blockers (Omeprazole)", "Reduces bioavailability of vitamins C, B12, and non-haeme iron [Krause NCP, PDF p. 290].", "Long-term B12, iron, and fracture risk.", "Monitor B12 and iron on long-term therapy; consider acid-independent calcium citrate."],
            ["Phenytoin (Anticonvulsant)", "Protein-bound (>90%); low albumin raises free toxic drug [Krause NCP, PDF p. 150]; lowers folate.", "Toxicity/seizures if low albumin; megaloblastic anaemia.", "Monitor serum albumin & folate; separate from continuous EN feeds."],
            ["Cisplatin (Oncology)", "Nephrotoxicity causing acute hypomagnesaemia (also ↓ Ca2+, K+, PO4) [Krause NCP, PDF p. 152].", "Severe, persistent hypomagnesaemia.", "Aggressive Mg2+ monitoring and repletion."],
            ["HIV Antiretrovirals (ART)", "Some ARVs cause dyslipidaemia, insulin resistance, GI nausea, lipodystrophy [Kenya MoH Manual].", "Cardiometabolic risk, poor adherence.", "Individualized nutrition counselling; heart-healthy fats, fibre, regular meals."],
            ["Chlorpromazine (Antipsychotic)", "Increases urinary riboflavin excretion [Krause NCP, PDF p. 152].", "Ariboflavinosis (cheilosis, glossitis).", "Ensure riboflavin sources (milk, eggs, dark green leafy vegetables)."],
            ["Broad-Spectrum Antibiotics", "Disrupts gut flora (risk of C. difficile pseudomembranous colitis) [Krause NCP, PDF p. 154].", "Diarrhoea, dehydration, secondary malnutrition.", "ORS/hydration, probiotic foods (if safe), small digestible meals."],
        ],
        col_widths_mm=[34, 46, 36, 50],
        font_size=7.6,
    )

    hb.add_h2("5.3  Effects of Food and Nutrients on Drugs")
    hb.add_table(
        ["Food / Nutrient", "Affected Drug(s)", "Mechanism & Clinical Outcome", "Counselling Advice"],
        [
            ["Vitamin K–rich greens (sukuma wiki, spinach, cabbage)", "Warfarin (anticoagulant)", "Competitive vitamin K antagonism reduces clotting factors II, VII, IX, X [Krause NCP, p. 153; Nelms, p. 337].", "Do NOT ban greens! Maintain a CONSISTENT daily intake of Vit K foods."],
            ["Grapefruit & related citrus (Seville orange, pomelo)", "Statins, CCBs, cyclosporine, some ARVs", "Inhibits intestinal CYP3A4 → elevated drug blood levels & toxicity [Krause NCP, PDF pp. 150, 159; Nelms, p. 993].", "Avoid grapefruit juice/fruit while taking CYP3A4-sensitive drugs."],
            ["Milk, dairy, antacids, Ca/Fe/Zn supplements", "Tetracyclines, fluoroquinolones (ciprofloxacin)", "Chelation with Ca2+/Mg2+/Fe2+/Zn2+ forms insoluble complexes → reduced absorption [Krause NCP, PDF pp. 149–150].", "Separate drug from dairy/minerals (e.g., 1–2 h before or 2 h after per drug insert)."],
            ["High-tyramine foods (aged cheese, cured meats, fermented foods)", "MAOIs (phenelzine, tranylcypromine)", "Pressor-amine surge → risk of hypertensive crisis [Krause NCP, PDF pp. 148, 152].", "Strictly avoid aged, cured, and fermented tyramine-rich foods during therapy."],
            ["High-protein meals", "Levodopa (Parkinson's) / Theophylline (asthma)", "Amino acids compete with levodopa at gut & blood–brain barrier carriers [Nelms, p. 731]; high-protein/low-CHO alters theophylline metabolism [Krause NCP, PDF p. 150].", "Distribute protein carefully with levodopa; keep protein intake steady for theophylline."],
            ["Alcohol (ethanol)", "Metronidazole, chlorpropamide, procarbazine, ER morphine", "Disulfiram-like reaction with metronidazole/chlorpropamide; rapid fatal dose-dumping with ER morphine [Krause NCP, PDF pp. 153–154].", "Complete alcohol abstinence with these medications."],
            ["Fava beans (broad beans)", "Antimalarials, sulphonamides, aspirin (in G6PD deficiency)", "Triggers acute haemolysis & anaemia (favism) in G6PD-deficient individuals [Krause NCP, PDF p. 148].", "Screen risk; educate G6PD-deficient patients to avoid fava beans & trigger drugs."],
            ["Continuous Enteral Nutrition (EN)", "Phenytoin, warfarin, ciprofloxacin, levothyroxine", "Formula/protein binding reduces bioavailability.", "Hold tube feed around dose per hospital protocol; crush only immediate-release tabs; flush with water [Lecturer Review]."],
        ],
        col_widths_mm=[38, 34, 48, 46],
        font_size=7.6,
    )

    _practical_box(hb, sub, [
        "Review three sample patient prescriptions (e.g., TB regimen [RHZE], HIV/hypertension regimen, and elderly warfarin + omeprazole + furosemide patient).",
        "Identify all clinically significant drug–nutrient and food–drug interactions and draft a simple 1-page patient counselling chart showing exact meal-to-medicine timing.",
    ])
    hb.add_review_box([
        "Define pharmacokinetic and pharmacodynamic drug–nutrient interactions, giving one clinical example of each.",
        "Why should a patient on warfarin NOT eliminate sukuma wiki and spinach from their diet completely?",
        "Explain the interaction between grapefruit juice and CYP3A4-metabolized medications.",
        "State three nursing/dietetic rules for administering oral medications via a nasogastric feeding tube.",
    ])


def build_topic_6(hb, sub: dict) -> None:
    _topic_header(hb, sub)

    hb.add_h2("6.1  Meaning of Key Terms")
    hb.add_table(
        ["Term", "Definition"],
        [
            ["DRIs (Dietary Reference Intakes)", "Family of science-based nutrient reference standards used for planning and assessing diets of healthy individuals and groups (EAR, RDA, AI, UL, AMDR)."],
            ["EAR (Estimated Average Requirement)", "Daily nutrient intake estimated to meet the requirement of 50% of healthy individuals in a particular age/sex group."],
            ["RDA (Recommended Dietary Allowance)", "Daily intake sufficient to meet requirements of nearly all (97–98%) healthy individuals (derived from EAR + 2 SD)."],
            ["AI (Adequate Intake)", "Recommended average daily intake used when scientific evidence is insufficient to establish an EAR/RDA."],
            ["UL (Tolerable Upper Intake Level)", "Highest daily intake unlikely to pose adverse health risks to almost all individuals."],
            ["AMDR (Acceptable Macronutrient Distribution Range)", "Healthy % energy ranges: Carbohydrate 45–65%, Fat 20–35%, Protein 10–35% of total daily energy."],
            ["Food Composition Table (FCT)", "Authoritative database listing energy, macronutrients, fibre, minerals, and vitamins per 100 g edible portion of raw and cooked foods."],
            ["Food Exchange List", "Grouping of foods with approximately equal energy, carbohydrate, protein, and fat content per standardized serving size so items within a group can be swapped freely."],
        ],
        col_widths_mm=[48, 118],
        font_size=8.3,
    )

    hb.add_h2("6.2  Principles of Diet Planning")
    hb.add_para("A well-planned healthy or therapeutic diet follows six classic principles — easily remembered by the mnemonic A-B-C-M-V + Nutrient Density:")
    hb.add_numbered([
        "Adequacy: Supplies sufficient energy and all essential nutrients to sustain health, growth, or recovery.",
        "Balance: Provides foods from different food groups in proper proportions without letting one nutrient crowd out another.",
        "Calorie (Energy) Control: Matches total energy intake to expenditure to maintain, lose, or gain weight safely.",
        "Nutrient Density: Maximizes vitamins, minerals, and protein relative to total calories (e.g., whole fruits, omena, legumes vs sugary sodas).",
        "Moderation: Keeps sodium, free sugars, saturated fats, and trans fats within recommended limits.",
        "Variety: Rotates different foods within and across groups daily to diversify bioactives, flavour, and micronutrient coverage.",
    ])

    hb.add_h2("6.3  Food Composition Tables in Diet Planning")
    hb.add_para(
        "Kenya Food Composition Tables (KFCT 2018, FAO/GoK) provide standardized nutrient data per 100 g edible portion for Kenyan staples, "
        "legumes, indigenous vegetables, fish, dairy, and recipes. Note the Edible Conversion Factor (e.g., 0.88 for raw kale reflects 12% stalk waste) "
        "and choose the COOKED entry whenever calculating plate intake directly."
    )
    hb.add_table(
        ["KFCT Code & Food (per 100 g edible)", "kcal", "Protein (g)", "Fat (g)", "Avail. CHO (g)", "Fibre (g)", "Ca (mg)", "Fe (mg)", "Zn (mg)"],
        [
            ["01034 Rice, white, milled, dry, raw", "353", "7.6", "1.0", "78.1", "0.7", "21", "0.9", "1.32"],
            ["03004 Beans, kidney, dry, raw", "305", "20.5", "2.0", "40.6", "21.2", "106", "6.4", "2.78"],
            ["03029 Beans, kidney, boiled, drained*", "117", "7.9", "0.8", "15.5", "8.1", "36", "2.1", "0.96"],
            ["04020 Kale (sukuma wiki), raw", "29", "3.0", "0.3", "1.2", "4.7", "402", "2.8", "0.50"],
            ["04074 Kale (sukuma wiki), boiled*", "28", "2.9", "0.3", "1.2", "4.4", "364", "2.0", "0.34"],
            ["06022 Milk, cow, whole, fresh, raw", "70", "3.3", "3.5", "6.1", "0", "119", "0.1", "0.63"],
            ["06029 Milk, cow, whole, fresh, boiled", "82", "3.9", "4.2", "7.2", "0", "140", "0.1", "0.74"],
            ["08002 Dagaa fish (omena), dried, raw", "333", "59.5", "10.6", "0", "0", "2,790", "6.9", "16.0"],
            ["08018 Dagaa fish (omena), stewed*", "152", "27.0", "4.8", "0", "0", "1,270", "3.1", "7.39"],
        ],
        col_widths_mm=[58, 12, 16, 12, 18, 13, 13, 12, 12],
        font_size=7.6,
    )
    hb.add_para("Source: FAO/Government of Kenya (2018), Kenya Food Composition Tables — printed pages 39 (code 01034), 51 (03004, 03029), 72 (04020, 04074), 99 (06022), 102 (06029), and 117 (08002, 08018). *Prepared without salt. Note how vitamin C in raw kale (62 mg/100 g) falls to 30 mg/100 g when boiled.", space_after=4)

    hb.add_h2("6.4  Food Exchange Lists")
    hb.add_table(
        ["Exchange Group", "Standard Portion Example", "CHO (g)", "Protein (g)", "Fat (g)", "Energy (kcal)"],
        [
            ["Starch / Cereal", "1 slice bread, ⅓ cup cooked rice/pasta, ½ cup cooked ugali/githeri", "15", "0–3", "0–1", "80"],
            ["Fruit", "1 small banana/apple/orange, ½ cup mango cubes, ½ cup unsweetened fruit juice", "15", "0", "0", "60"],
            ["Milk — Fat-free/Low-fat (1%)", "1 cup milk or plain yogurt [2% = 5 g fat / 120 kcal; Whole = 8 g fat / 160 kcal]", "12", "8", "0–3", "100"],
            ["Vegetables (Non-starchy)", "½ cup cooked sukuma wiki/managu/carrots OR 1 cup raw salad vegetables", "5", "2", "0", "25"],
            ["Meat / Protein — Lean / Med / High", "30 g cooked beef/chicken/fish, 1 boiled egg (med), ¼ cup cooked omena", "0", "7", "3 / 5 / 8", "55 / 75 / 100"],
            ["Legumes (Plant Protein)", "½ cup cooked kidney beans/ndengu/lentils (1 starch + 1 lean meat equivalent)", "15", "7", "1", "100"],
            ["Fat / Oil", "1 tsp cooking oil/margarine, 1 tbsp avocado, 6 groundnuts/peanuts", "0", "0", "5", "45"],
        ],
        col_widths_mm=[38, 66, 15, 16, 14, 17],
        font_size=7.9,
    )
    hb.add_para("Macronutrient figures verified against Krause's Food & the Nutrition Care Process, Appendix 27 (printed p. 1018 / PDF p. 1040); Kenyan portion equivalents adapted for local classroom use.", space_after=4)

    hb.add_h2("6.5  Food Guide Pyramid & Dietary Guidelines")
    hb.add_para(
        "Visual food guides translate nutrient numbers into everyday meals. Traditional Food Guide Pyramids stack energy-dense whole grains "
        "and starchy staples at the wide base, followed by abundant vegetables and fruits, then moderate protein foods (legumes, dairy, fish, "
        "eggs, lean meat), and fats/oils/sugars sparingly at the apex. Modern guides — such as the Kenyan National Guidelines for Healthy Diets "
        "and Physical Activity and the Healthy Eating Plate — emphasize making roughly half the plate vegetables and fruits, a quarter whole/high-fibre "
        "staples, and a quarter quality plant or animal proteins, plus clean water and daily physical activity."
    )
    hb.add_figure(
        ASSETS / "fig4_food_plate_pyramid.png",
        "Figure 6.1: Kenyan Healthy Eating Plate compared alongside the classic four-tier Food Guide Pyramid.",
        width_mm=160,
    )

    hb.add_h2("6.6  Diet Formulation — Worked 2,000 kcal Example")
    hb.add_numbered([
        "Determine Total Energy Requirement (e.g., 2,000 kcal/day).",
        "Set Macronutrient Distribution: 55% CHO (275 g), 15% Protein (75 g), 30% Fat (67 g) — note: 1 g CHO = 4 kcal, 1 g Protein = 4 kcal, 1 g Fat = 9 kcal.",
        "Assign Exchanges from Non-Meat Groups First: Start with Milk, Vegetables, and Fruits; calculate remaining CHO and assign Starch/Legume exchanges.",
        "Assign Protein & Fat Exchanges: Match remaining protein grams with Meat/Fish/Egg/Legume exchanges, then balance remaining fat grams using cooking oil/avocado/nuts.",
        "Distribute Across Meals & Snacks: Spread evenly across Breakfast, Mid-morning Snack, Lunch, Afternoon Snack, and Supper using familiar local Kenyan dishes.",
    ])
    hb.add_table(
        ["Exchange Group", "No. Exchanges", "CHO (g)", "Protein (g)", "Fat (g)", "Energy (kcal)"],
        [
            ["Starch / Cereals", "10", "150", "30", "10", "800"],
            ["Fruit", "3", "45", "0", "0", "180"],
            ["Milk (Low-fat, 1%)", "2", "24", "16", "6", "200"],
            ["Non-starchy Vegetables", "4", "20", "8", "0", "100"],
            ["Legumes (e.g., beans/ndengu)", "2", "30", "14", "2", "200"],
            ["Lean Meat / Fish / Eggs", "2", "0", "14", "6", "110"],
            ["Added Fats / Oils / Avocado", "9", "0", "0", "45", "405"],
            ["Calculated Total", "—", "269 g (54%)", "82 g (16%)", "69 g (31%)", "1,995 kcal"],
        ],
        col_widths_mm=[50, 22, 23, 23, 23, 25],
        font_size=8.2,
    )
    hb.add_para(
        "Sample Day Menu Translation (Kenyan Hospital / Home): Breakfast — 1 cup millet uji (2 starch) + 1 boiled egg (1 med meat) + 1 slice brown bread + 1 small orange; "
        "Mid-morning — 1 cup mala/milk (1 milk) + 1 small banana (1 fruit); Lunch — 1 cup githeri (beans + maize, 2 starch + 1 legume) + 1 cup steamed sukuma wiki (2 veg) + ½ avocado; "
        "Afternoon — 1 cup tea with milk + 1 mango; Supper — ugali (2 starch) + omena stew (1 lean meat + oil) + managu/terere (2 veg).",
        bold_lead="Practical Menu Translation:",
    )

    _practical_box(hb, sub, [
        "Using KFCT 2018, calculate exact energy, protein, iron, calcium, and vitamin C for a lunch plate consisting of 200 g boiled kidney beans, 150 g boiled sukuma wiki, and 100 g stewed omena.",
        "Build a 1,800 kcal diabetes-friendly Kenyan exchange plan (50% CHO, 20% protein, 30% fat) spread over 3 main meals and 2 snacks.",
        "Design a balanced 1-day family menu visually mapped to the Food Guide Pyramid / Kenyan Healthy Eating Plate showing serving counts for each food group.",
    ])
    hb.add_review_box([
        "Differentiate between EAR, RDA, AI, and UL in diet planning.",
        "Explain the concept of the 'edible conversion factor' in the Kenya Food Composition Tables (2018).",
        "Why do food exchange lists assign legumes partly to starch and partly to protein?",
        "Calculate the grams of carbohydrate, protein, and fat required for a 2,400 kcal diet with 55% CHO, 15% protein, and 30% fat.",
    ])
