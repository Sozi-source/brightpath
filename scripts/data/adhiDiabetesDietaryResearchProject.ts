import type { GeneratedSectionPayload } from "../../src/lib/studio/business-plan/businessPlanBuilder";

export interface ResearchIdentity {
  candidateName: string;
  admissionNumber: string;
  institutionName: string;
  supervisorName: string;
  submissionDate?: string;
}

export const ADHI_RESEARCH_IDENTITY: ResearchIdentity = {
  candidateName: "Adhi Malicha Galma",
  admissionNumber: "2071330094",
  institutionName: "Imperial College of Medical and Health Sciences",
  supervisorName: "Martin Wanjohi",
  submissionDate: "November 2026",
};

export const PREVIEW_DIABETES_RESEARCH_IDENTITY: ResearchIdentity = {
  candidateName: "Sample Candidate",
  admissionNumber: "DND/2026/001",
  institutionName: "Imperial College of Medical and Health Sciences",
  supervisorName: "Designated Research Supervisor",
  submissionDate: "November 2026",
};

export const MARKETPLACE_DIABETES_RESEARCH_IDENTITY: ResearchIdentity = {
  candidateName: "{{CANDIDATE_NAME}}",
  admissionNumber: "{{ADMISSION_NUMBER}}",
  institutionName: "{{INSTITUTION_NAME}}",
  supervisorName: "{{SUPERVISOR_NAME}}",
  submissionDate: "2026",
};

export function buildDiabetesDietaryResearchSections(
  identity: ResearchIdentity
): GeneratedSectionPayload[] {
  const { candidateName, admissionNumber, institutionName, supervisorName } = identity;
  const sections: GeneratedSectionPayload[] = [];
  const add = (section_key: string, title: string, content: string) => {
    const trimmed = content.trim();
    sections.push({
      section_key,
      title,
      content: trimmed,
      wordCount: trimmed.split(/\s+/).filter(Boolean).length,
    });
  };

  // ==================== PRELIMINARY PAGES ====================
  add(
    "prelim.dedication",
    "Dedication",
    `This research project is dedicated first to Almighty God for granting me good health, resilience, wisdom, and grace throughout my academic training in Nutrition and Dietetics.

I dedicate this work with deep affection to my parents and family members, whose prayers, financial sacrifices, encouragement, and unwavering belief in education sustained me every step of the way. It is likewise dedicated to all persons living with Type 2 Diabetes Mellitus in Isiolo County and across northern Kenya who navigate daily dietary, economic, and clinical challenges with quiet courage.`
  );

  add(
    "prelim.declaration",
    "Declaration and Approval",
    `### STUDENT DECLARATION

I declare that this research project titled **Knowledge and Practice of Dietary Recommendations Among Type 2 Diabetic Patients Attending the Diabetic Clinic at Isiolo County Referral Hospital, Isiolo County, Kenya** is my original scholarly work and has not been submitted, in whole or in part, for examination or the award of a certificate, diploma, or degree in any other college, university, or examining body.

All empirical field findings, clinical indicators, theoretical models, published literature, and national or international dietary guidelines cited in this report have been duly acknowledged in accordance with academic integrity standards.

**Candidate Name:** ${candidateName}  
**Index / Admission Number:** ${admissionNumber}  
**Department:** Nutrition and Dietetics  
**Institution:** ${institutionName}  
**Signature:** ______________________________ **Date:** ______________________

---

### SUPERVISOR APPROVAL

This research project report has been developed under my academic supervision and is hereby approved for submission for departmental assessment and external examination by the Kenya National Examinations Council (KNEC).

**Supervisor Name:** ${supervisorName}  
**Designation:** Research Supervisor, Department of Nutrition and Dietetics  
**Institution:** ${institutionName}  
**Signature:** ______________________________ **Date:** ______________________`
  );

  add(
    "prelim.acknowledgements",
    "Acknowledgements",
    `I sincerely express my profound gratitude to Almighty God for His guidance, protection, and strength throughout the design, fieldwork, data analysis, and completion of this research study.

My special appreciation goes to my research supervisor, **${supervisorName}**, for constructive academic critique, methodological guidance, clinical nutrition insights, and continuous encouragement from proposal formulation to final report compilation. I also extend sincere thanks to the lecturers and administrative leadership of the Department of Nutrition and Dietetics at **${institutionName}** for equipping me with the professional competencies required to undertake this clinical nutrition investigation.

I am deeply grateful to the management, medical officers, nutritionists, nurses, pharmacists, and diabetic clinic staff of **Isiolo County Referral Hospital** for granting institutional access and facilitating data collection. Above all, I thank all **141 participating Type 2 diabetic patients**, the **Focus Group Discussion (FGD)** participants, and the **15 clinical key informants** for their generosity, openness, and valuable time, as well as my classmates and friends for their moral support.`
  );

  add(
    "prelim.acronyms",
    "Abbreviations and Acronyms",
    `| Abbreviation / Acronym | Full Meaning |
| :--- | :--- |
| **ADA** | American Diabetes Association |
| **AHEI** | Alternative Healthy Eating Index |
| **ASAL** | Arid and Semi-Arid Lands |
| **BMI** | Body Mass Index |
| **BP** | Blood Pressure |
| **CDA** | Canadian Diabetes Association (Diabetes Canada) |
| **CHP** | Community Health Promoter |
| **DALYs** | Disability-Adjusted Life Years |
| **DASH** | Dietary Approaches to Stop Hypertension |
| **DNSG-EASD** | Diabetes and Nutrition Study Group of the European Association for the Study of Diabetes |
| **DPP-4** | Dipeptidyl Peptidase-4 |
| **FBG** | Fasting Blood Glucose |
| **FGD** | Focus Group Discussion |
| **GI** | Glycaemic Index |
| **GIP** | Glucose-Dependent Insulinotropic Polypeptide |
| **GLP-1** | Glucagon-Like Peptide-1 |
| **GWAS** | Genome-Wide Association Study |
| **HbA1c** | Glycated Haemoglobin |
| **ICMHS** | Imperial College of Medical and Health Sciences |
| **ICRH** | Isiolo County Referral Hospital |
| **IDF** | International Diabetes Federation |
| **KAP** | Knowledge, Attitudes, and Practices |
| **KDHS** | Kenya Demographic and Health Survey |
| **KES / KSHs** | Kenya Shillings |
| **KII** | Key Informant Interview |
| **KNBS** | Kenya National Bureau of Statistics |
| **KNDEM** | Kenya National Diabetes Educators Manual |
| **KNDI** | Kenya Nutritionists and Dieticians Institute |
| **KNDRM** | Kenya National Clinical Nutrition and Dietetics Reference Manual |
| **KNEC** | Kenya National Examinations Council |
| **LDL** | Low-Density Lipoprotein |
| **MD** | Mediterranean Diet |
| **MNT** | Medical Nutrition Therapy |
| **MOH** | Ministry of Health (Republic of Kenya) |
| **MTRH** | Moi Teaching and Referral Hospital |
| **MUFA** | Monounsaturated Fatty Acid |
| **NACOSTI** | National Commission for Science, Technology and Innovation |
| **NCD** | Non-Communicable Disease |
| **PDAQ** | Perceived Dietary Adherence Questionnaire |
| **PUFA** | Polyunsaturated Fatty Acid |
| **RDA** | Recommended Dietary Allowance |
| **SEMDSA** | Society for Endocrinology, Metabolism and Diabetes of South Africa |
| **SMBG** | Self-Monitoring of Blood Glucose |
| **SPSS** | Statistical Package for the Social Sciences |
| **T2DM** | Type 2 Diabetes Mellitus |
| **WHO** | World Health Organization |`
  );

  add(
    "prelim.abstract",
    "Executive Synopsis / Abstract",
    `Type 2 Diabetes Mellitus (T2DM) is a rapidly escalating non-communicable disease worldwide and a leading driver of preventable morbidity, premature mortality, and healthcare expenditure, particularly in developing nations experiencing dietary transition. Although there is currently no definitive cure for T2DM, Medical Nutrition Therapy (MNT) and sustained adherence to evidence-based dietary recommendations constitute the cornerstone of glycaemic control and complication prevention. In Kenya, however, adherence to diabetic dietary advice remains low (estimated at 22.3% nationally), while Isiolo County carries a disproportionate estimated diabetes burden of 10.8% compared with the national adult prevalence of 3.3%. This study assessed the knowledge and practice of dietary recommendations, nutritional status, blood glucose control, and associated determinants among adult T2DM patients attending the Diabetic Clinic at Isiolo County Referral Hospital.

A hospital-based descriptive cross-sectional analytical mixed-methods design was employed. Using Fisher's formula at 95% confidence and 5% precision with a 10% non-response allowance, a sample of 152 adult T2DM patients attending the clinic for at least six months was recruited via systematic random sampling (every third registered patient), complemented by five homogeneous Focus Group Discussions (FGDs) and 15 purposively selected Key Informant Interviews (3 nutritionists, 4 doctors, 6 nurses, and 2 pharmacists). Quantitative data from 141 completed structured questionnaires incorporating the Perceived Dietary Adherence Questionnaire (PDAQ), 24-hour/7-day dietary recall, anthropometry, and fasting blood glucose records (92.8% response rate) were analysed using IBM SPSS Statistics version 26 via descriptive statistics and Chi-Square tests (alpha = 0.05), while qualitative narratives underwent thematic content analysis.

Results revealed high dietary awareness (>80% aware; 94.3% received prior nutrition counselling; 97.2% believed diet controls blood glucose), yet overall self-reported dietary adherence was moderate at 60.3% and glycaemic control remained poor, with 91.5% recording elevated blood glucose (>7.0 mmol/L; mean 12.28 ± 5.50 mmol/L, range 4.0–28.0 mmol/L). Participants consumed a mean of 3.7 meals/day (mean energy 2,291 kcal for males and 2,194 kcal for females), but 75.2% consumed high-sugar foods regularly, 62.4% reported zero fish/omega-3 intake in the preceding week, fruits/vegetables averaged only 3 days/week, and carbohydrate spacing averaged just 1 day/week. Anthropometrically, 55.3% had normal BMI, 35.5% were overweight/obese, and 9.2% were underweight; hypertension affected 48.2% of patients. Key adherence barriers included cooking time constraints (63.1%), seasonal scarcity and high cost of prescribed foods, household meal resistance, and conflicting guidance from health workers on fruit portions. The study recommends standardized multidisciplinary nutrition counselling, culturally tailored ASAL meal plans, structured carbohydrate-spacing education, and integrated comorbidity management at Isiolo County Referral Hospital.`
  );

  // ==================== CHAPTER ONE: INTRODUCTION ====================
  add(
    "ch1.background",
    "1.1 Background to the Study",
    `Type 2 Diabetes Mellitus (T2DM) is a chronic, progressive metabolic disorder characterized by persistent hyperglycaemia arising from defects in insulin secretion, peripheral insulin action (insulin resistance), or both. Globally, diabetes represents one of the fastest-growing public health emergencies of the twenty-first century. According to the **World Health Organization (WHO, 2016)** and **International Diabetes Federation (IDF, 2012, 2021)**, global adult diabetes prevalence has risen steadily over the past three decades driven by demographic ageing, rapid urbanization, reduced physical activity, and nutritional shifts toward energy-dense, refined carbohydrates and sugary beverages. Whereas earlier projections anticipated 438 million cases by 2030 (Guariguata et al., 2014; Shaw et al., 2010), recent global estimates indicate more than half a billion adults are already living with diabetes, with **Type 2 diabetes accounting for approximately 90% of all diabetes diagnoses** (Gayol et al., 2022; IDF, 2021). Poorly controlled hyperglycaemia precipitates debilitating microvascular and macrovascular complications—including diabetic nephropathy, retinopathy and blindness, peripheral neuropathy, hyperosmolar hyperglycaemic states, coronary heart disease, stroke, and non-traumatic lower-limb amputations (Olokoba et al., 2012).

The burden of T2DM is expanding disproportionately across low- and middle-income countries, particularly in Sub-Saharan Africa, where health systems traditionally structured around acute infectious diseases now confront a dual burden of communicable and non-communicable diseases (NCDs). Shaw et al. (2010) and IDF (2021) observe that African countries face the steepest projected percentage growth in adult diabetes cases over the coming two decades, compounded by late clinical presentation, limited laboratory monitoring (such as routine glycated haemoglobin [HbA1c] testing), out-of-pocket medication costs, and erratic availability of nutrient-dense therapeutic foods.

In Kenya, non-communicable diseases account for a rising share of outpatient visits, hospital admissions, and premature adult mortality. National Ministry of Health estimates place Kenya's adult diabetes prevalence at **3.3%** overall (MOH, 2013; MOH, 2018), though regional pockets exhibit substantially higher vulnerability due to lifestyle shifts, genetic predisposition, and inequitable preventive care. **Isiolo County**, situated in northern Kenya north of Mount Kenya and serving as a critical commercial and pastoral-agricultural gateway to northern Kenya, exhibits a notably elevated estimated diabetes prevalence of **10.8%**, more than triple the national baseline (MOH, 2013). At **Isiolo County Referral Hospital (ICRH)**—the largest public referral facility serving Isiolo Town and surrounding arid and semi-arid (ASAL) sub-counties—the outpatient diabetic clinic manages a growing cohort of adult T2DM patients whose dietary habits are shaped by pastoralist meat-and-milk traditions, reliance on refined maize or wheat staples, seasonal droughts affecting fresh produce prices, and household food-sharing norms.

Across global and national clinical guidelines—including the **American Diabetes Association (ADA, 2019)**, **Diabetes Canada (CDA, 2013)**, and the **Kenya National Clinical Nutrition and Dietetics Reference Manual (MOH, 2010)**—**Medical Nutrition Therapy (MNT)** and sustained lifestyle modification form the indispensable foundation of diabetes care. Registered nutritionists and dietitians emphasize individualized meal planning adapted to cultural foodways and household budgets, prioritizing controlled total caloric intake, high dietary fibre (whole grains, legumes, non-starchy vegetables), low glycaemic index (GI) staples, moderated fruit portions, reduced saturated/trans fats and sodium, and consistent meal timing (Evert et al., 2013). Crucially, dietary management operates across all three tiers of care: **primary prevention** targeting weight control and insulin sensitivity in at-risk adults; **secondary prevention** stabilizing glycaemia and preventing organ damage among diagnosed T2DM patients; and **tertiary care** mitigating progression of established cardiovascular, renal, or neuropathic complications. Where patients consistently apply recommended dietary principles, fasting glycaemia, lipid profiles, blood pressure, and quality of life improve markedly; conversely, poor dietary adherence accelerates metabolic decompensation and imposes severe socioeconomic strain on households and county health facilities.`
  );

  add(
    "ch1.problem",
    "1.2 Statement of the Problem",
    `Diabetes mellitus has emerged as a major contributor to preventable morbidity, disability, and mortality among non-communicable diseases globally and across Kenya. Robust clinical trials and systematic reviews confirm that structured lifestyle modification, Medical Nutrition Therapy, and targeted nutrition education—including Mediterranean, DASH, and locally adapted high-fibre prudent dietary patterns—substantially improve insulin sensitivity, optimize postprandial glucose utilization, and lower the incidence of microvascular and macrovascular complications (Ajala et al., 2013; Albright, 2012; Estruch et al., 2019). However, the clinical efficacy of any therapeutic diet depends entirely on sustained day-to-day patient adherence outside the hospital consultation room.

Across Kenya, empirical studies indicate that adherence to prescribed diabetic dietary recommendations remains alarmingly low, with national estimates reporting compliance rates as low as **22.3%** (Muga, 2018; Kathomi, 2018; MOH, 2018). In northern and semi-arid counties such as **Isiolo County**—where the estimated T2DM prevalence of **10.8%** substantially exceeds the national average of **3.3%**—maintaining consistent glycaemic control is particularly challenging. Clinical records and routine observations at the **Isiolo County Referral Hospital Diabetic Clinic** reflect recurring patterns of persistently elevated fasting blood glucose, recurrent hyperglycaemic episodes, hypertension comorbidity, and variable nutritional status even among patients enrolled in regular pharmacological follow-up and clinic health talks.

Previous East African and international studies suggest that dietary non-adherence among T2DM patients is rarely explained by ignorance alone; rather, it stems from a complex interplay of socio-demographic constraints (household income, education level, marital support, and occupation), technical confusion over specific food portions and glycaemic spacing, behavioural factors (physical inactivity, alcohol, smoking), seasonal availability and affordability of healthy foods, and household resistance to separate meal preparation (Ayele et al., 2018; Mohammed & Sharew, 2019). Yet localized, clinic-specific empirical evidence simultaneously measuring **dietary knowledge, actual 24-hour/7-day dietary practices, Perceived Dietary Adherence Questionnaire (PDAQ) scores, BMI nutritional status, fasting blood glucose levels, and qualitative barriers** among T2DM patients in Isiolo County has remained scarce. Without rigorous local data identifying where awareness fails to translate into practice and how multidisciplinary clinic counselling can address cultural and economic barriers, targeted nutrition interventions at Isiolo County Referral Hospital remain suboptimal. This study directly addresses that clinical and research gap.`
  );

  add(
    "ch1.objectives",
    "1.3 Research Objectives",
    `#### 1.3.1 General Objective
To assess the level of knowledge and practice of dietary recommendations, nutritional status, blood glucose control, and associated determinants among Type 2 diabetic patients attending the Diabetic Clinic at Isiolo County Referral Hospital, Isiolo County, Kenya.

#### 1.3.2 Specific Objectives
1. To determine the socio-demographic characteristics of adult Type 2 diabetic patients attending the Diabetic Clinic at Isiolo County Referral Hospital.
2. To assess patients' level of awareness and understanding of recommended diabetic dietary guidelines and counselling messages.
3. To evaluate actual dietary practices—including meal frequency, energy intake, food group consumption, carbohydrate spacing, and perceived dietary adherence—among the diabetic patients.
4. To assess the nutritional status (Body Mass Index) and blood glucose control levels of Type 2 diabetic patients attending the clinic.
5. To identify behavioural characteristics, comorbidities, self-care practices, and perceived barriers influencing adherence to dietary recommendations.
6. To evaluate the relationship between socio-demographic characteristics, dietary awareness, behavioural/comorbidity factors, and adherence to dietary recommendations and glycaemic outcomes.`
  );

  add(
    "ch1.questions",
    "1.4 Research Questions",
    `To achieve the stated objectives, the study sought to answer the following six research questions:
1. What are the socio-demographic profiles (gender, age, marital status, education, monthly income, occupation, and household size) of Type 2 diabetic patients attending the Diabetic Clinic at Isiolo County Referral Hospital?
2. What is the level of awareness and accuracy of understanding regarding recommended diabetic diets among patients attending the clinic?
3. What are the actual dietary practices—specifically meal frequency, daily caloric intake, consumption of high-fibre, low-GI, high-sugar, and omega-3-rich foods, and dietary adherence levels—among the patients?
4. What is the nutritional status (BMI distribution) and blood glucose profile of Type 2 diabetic patients attending the clinic?
5. Which behavioural characteristics, comorbid conditions, self-care habits, and structural/household barriers influence patients' adherence to dietary recommendations?
6. How do socio-demographic characteristics, dietary awareness, and behavioural factors relate to dietary adherence and glycaemic control among T2DM patients at Isiolo County Referral Hospital?`
  );

  add(
    "ch1.justification",
    "1.5 Justification of the Study",
    `Conducting this investigation at Isiolo County Referral Hospital is justified on clinical, public health, socioeconomic, and academic grounds. First, with diabetes prevalence in Isiolo County (10.8%) exceeding the national estimate (3.3%) more than threefold, preventing acute hyperglycaemic crises and irreversible microvascular complications through effective dietary self-management is an urgent county health priority. Because medications alone fail to normalize glycaemia when patients consume excessive calories, refined sugars, or unevenly spaced carbohydrates, diagnosing the exact gaps between dietary knowledge and daily food intake provides actionable leverage for clinical nutritionists.

Second, Isiolo County's ASAL geography, agro-pastoral livelihoods, and seasonal price fluctuations in fresh vegetables, fruits, and fish create distinct nutritional realities that cannot be addressed by generic metropolitan diet sheets copied from Nairobi or Western guidelines. Generating empirical evidence from Isiolo patients and clinicians equips county health planners to design practical, affordable, culturally acceptable meal plans using locally available foods such as whole-milled maize, sorghum, beans, green leafy vegetables, arrowroots, and sweet potatoes.

Third, integrating quantitative clinical measures (PDAQ scores, energy recall, BMI, and blood glucose) with Focus Group Discussions and multidisciplinary Key Informant Interviews (nutritionists, medical officers, nurses, and pharmacists) strengthens health-service delivery by uncovering avoidable inconsistencies in patient counselling across clinical cadres.`
  );

  add(
    "ch1.scope",
    "1.6 Significance, Scope, and Delimitations",
    `#### 1.6.1 Significance of the Study
1. **Clinical Nutritionists, Doctors, and Nurses at ICRH:** Supplies direct empirical evidence on where patients struggle—such as conflicting messages regarding fruit consumption, poor carbohydrate spacing, and excessive caloric/sugar intake—enabling standardized, unified multidisciplinary diabetes education.
2. **County Health Policy and Community Nutrition Programs:** Informs the Isiolo County Department of Health and Community Health Promoters (CHPs) in designing household-inclusive nutrition outreach and seasonal food-substitution guides suitable for ASAL communities.
3. **Type 2 Diabetic Patients and Caregivers:** Promotes clearer, realistic meal planning and family support strategies that improve blood glucose stability, reduce medication escalation, and enhance overall quality of life.
4. **Academic & Dietetics Literature:** Contributes a documented primary mixed-methods clinical dataset from northern Kenya to the Department of Nutrition and Dietetics at ${institutionName} and establishes a baseline for future interventional studies in comparable resource-constrained referral hospitals.

#### 1.6.2 Scope and Delimitations
Geographically and institutionally, the study was delimited to the **Outpatient Diabetic Clinic at Isiolo County Referral Hospital** in Isiolo County, Kenya. Substantively, the investigation focused exclusively on **adult patients (>=18 years) diagnosed with Type 2 Diabetes Mellitus** who had attended the clinic continuously for **at least six months**, alongside **15 hospital clinical key informants** (3 nutritionists, 4 doctors, 6 nurses, and 2 pharmacists). Patients with Type 1 diabetes, gestational diabetes, paediatric cases (<18 years), and newly enrolled patients (<6 months attendance) were excluded. Variables examined were delimited to socio-demographic profile, dietary awareness, 24-hour/7-day dietary practices, PDAQ adherence, BMI nutritional status, blood glucose levels, behavioural/comorbidity factors, and self-care routines.`
  );

  add(
    "ch1.limitations",
    "1.7 Limitations and Assumptions",
    `#### 1.7.1 Study Limitations and Mitigations
1. **Cross-Sectional Analytical Design:** Collecting exposure, dietary intake, and glycaemic data at a single point in time captures statistical associations rather than longitudinal causal trajectories. Extended clinic data collection across multiple clinic days and triangulation with clinical blood glucose logs improved representativeness.
2. **Recall Bias and Social Desirability Bias:** Reliance on participant memory for 24-hour/7-day food recall and self-reported PDAQ adherence carries risks of under-reporting high-sugar foods or overstating compliance. These biases were mitigated through simplified, non-judgemental interviewer questioning in locally understood languages, guided multiple-pass dietary recall supported by household portion visual aids (cups, spoons, food models), and verification against objective BMI and blood glucose measurements.
3. **Single-Facility Referral Setting:** Findings primarily reflect outpatients seeking care at Isiolo County Referral Hospital and should be generalized cautiously to private clinics or remote nomadic populations not attending hospital clinics.

#### 1.7.2 Study Assumptions
1. Participating patients would provide truthful, accurate accounts of their household income, daily food intake, self-care habits, and perceived barriers once assured of clinical confidentiality.
2. Selected independent factors (socio-demographic traits, dietary awareness, dietary practices, behavioural habits, and nutritional status) bear measurable linear and categorical associations with dietary adherence and blood glucose control.
3. Clinical anthropometric measurements and fasting/random blood glucose readings recorded during clinic visits accurately reflected patients' prevailing metabolic status.`
  );

  add(
    "ch1.terms",
    "1.8 Definition of Operational Terms",
    `| Operational Term | Operational Definition in This Study |
| :--- | :--- |
| **Type 2 Diabetes Mellitus (T2DM)** | A chronic metabolic disorder characterized by persistent hyperglycaemia (>7.0 mmol/L fasting) due to insulin resistance and/or progressive pancreatic beta-cell dysfunction, clinically diagnosed in adult clinic attendees. |
| **Dietary Recommendations** | Evidence-based nutrition guidance provided by clinicians/nutritionists—rooted in KNDEM, KNDRM, and ADA standards—covering calorie balance, low-GI complex carbohydrates, high dietary fibre, limited simple sugars, healthy unsaturated fats, sodium moderation, and even carbohydrate spacing. |
| **Dietary Adherence** | The extent to which a T2DM patient follows prescribed diabetic meal plans, portion limits, and food-group recommendations over a 7-day period, measured via the Perceived Dietary Adherence Questionnaire (PDAQ). |
| **Dietary Awareness** | Patients' self-reported familiarity with and factual comprehension of recommended diabetic food choices, restricted items, and meal-spacing principles acquired through health counselling or external media. |
| **Dietary Practices** | Actual reported daily and weekly eating behaviours, including number of meals per day, total energy intake (kcal), consumption frequency of fruits, vegetables, low-GI carbohydrates, high-sugar items, omega-3-rich fish, and cooking oils. |
| **Glycaemic Index (GI)** | A ranking scale (0–100) indicating how rapidly a carbohydrate-containing food elevates postprandial blood glucose relative to pure glucose; low-GI foods (<=55) produce slower, steadier glycaemic responses. |
| **Nutritional Status (BMI)** | Anthropometric classification computed as weight (kg) divided by height squared (m²): underweight (<18.5 kg/m²), normal (18.5–24.9 kg/m²), overweight (25.0–29.9 kg/m²), and obese (>=30.0 kg/m²). |
| **Elevated Blood Glucose** | Fasting blood glucose >7.0 mmol/L (or hyperglycaemic clinic reading indicating suboptimal glycaemic control) recorded from patient clinic measurements. |`
  );

  // ==================== CHAPTER TWO: LITERATURE REVIEW ====================
  add(
    "ch2.intro",
    "2.1 Introduction to Literature Review",
    `This chapter synthesizes theoretical perspectives and empirical scientific evidence underpinning the nutritional management of Type 2 Diabetes Mellitus. It examines the pathophysiology of T2DM, integrated medical and pharmacological approaches, evidence-based dietary patterns and quantitative nutrient recommendations, determinants of dietary adherence (awareness, socio-demographic profile, behavioural traits, and structural barriers), and the theoretical and conceptual frameworks guiding this investigation at Isiolo County Referral Hospital. Finally, existing empirical gaps justifying the present mixed-methods study are articulated.`
  );

  add(
    "ch2.theoretical",
    "2.2 Theoretical Framework",
    `Explaining why patients diagnosed with a chronic life-threatening condition frequently struggle to translate clinic nutrition education into consistent everyday eating habits requires behavioural and ecological theory. Three complementary theoretical models anchored this study.

#### 2.2.1 The Health Belief Model (Rosenstock, 1974)
Originally developed to explain preventive health behaviour, the **Health Belief Model (HBM)** posits that an individual's adoption of recommended dietary practices depends on five cognitive appraisals: **perceived susceptibility** to diabetic complications, **perceived severity** of outcomes (such as blindness, renal failure, or amputation), **perceived benefits** of dietary adherence, **perceived barriers** (food cost, preparation time, family conflict), and **cues to action** (clinic counselling, blood glucose readings, or peer advice), reinforced by **self-efficacy**.

Applied to Isiolo T2DM patients, virtually all patients recognize diabetes as serious and believe diet matters (high perceived severity and benefit), yet high perceived barriers—such as 63.1% reporting time constraints for separate cooking, seasonal unavailability of vegetables and root crops, and household preference for conventional high-starch meals—directly impede sustained behavioural action unless clinic counselling builds practical problem-solving self-efficacy.

#### 2.2.2 Social Cognitive Theory (Bandura, 1986)
Albert Bandura's **Social Cognitive Theory** emphasizes **reciprocal determinism**, wherein personal cognitive factors (nutrition knowledge, outcome expectations), observable behaviours (meal spacing, sugar avoidance, glucose monitoring), and environmental contexts (household kitchen dynamics, market food supply, clinic support) continuously interact. Patients acquire dietary habits through **observational modeling** within families and communities and sustain changes only when equipped with **behavioural capability** (practical skills to substitute white bread with arrowroots or portion ugali) and **social support**. Where spouses or extended household members resist separate diabetic menus or conflicting guidance emerges across health cadres, self-efficacy declines and adherence erodes.

#### 2.2.3 Socio-Ecological Model of Health Behaviour (McLeroy et al., 1988)
The **Socio-Ecological Model** situates individual eating choices within nested spheres of influence: **intrapersonal** (age, education, income, comorbidities, taste preferences), **interpersonal** (household size, marital support, family meal sharing), **institutional/organizational** (clarity and consistency of ICRH nutritionists, doctors, nurses, and pharmacists), and **community/macro-environmental** (ASAL agricultural supply in Isiolo, food prices, and Ministry of Health NCD policy). Integrating HBM, Social Cognitive Theory, and the Socio-Ecological Model explains why effective T2DM care demands both individualized patient counselling and supportive household and clinical-system alignment.`
  );

  add(
    "ch2.conceptual",
    "2.3 Conceptual Framework",
    `Grounded in the Health Belief Model, Social Cognitive Theory, and Socio-Ecological Theory, Figure 2.1 illustrates the conceptualized interrelationships among independent determinants, intervening/mediating factors, and the dependent outcomes (**Adherence to Dietary Recommendations and Blood Glucose Control**) among T2DM patients at Isiolo County Referral Hospital.

\`\`\`flow
Independent Variables: Socio-Demographic Characteristics (Age, gender, education, monthly income, occupation, marital status, household size)
Independent Variables: Dietary Awareness & Behavioural/Clinical Factors (Nutrition counselling exposure, diet beliefs, exercise, smoking, alcohol, comorbidities, self-care)
Mediating / Contextual Factors: Household & Environmental Context (Cooking time constraints, family meal resistance, ASAL food availability, consistency of clinic messaging)
Dependent Outcomes: Dietary Practices, Nutritional Status (BMI) & Glycaemic Control (PDAQ adherence, meal frequency/energy/fibre/sugar intake, BMI, fasting blood glucose <=7.0 mmol/L)
\`\`\`

#### 2.3.1 Operational Interrelationships Within the Conceptual Model
Within Figure 2.1, **socio-demographic characteristics**—such as educational attainment, monthly household income, agro-pastoral or farming occupation, gender, and marital support—govern both financial access to diverse low-GI foods, fruits, vegetables, and omega-3-rich fish and cognitive comprehension of portion rules. Concurrently, **dietary awareness, behavioural habits, and comorbidities** (physical activity, alcohol/smoking abstention, hypertension management, and clinic attendance) shape patients' readiness and metabolic baseline.

However, these independent factors do not operate in a vacuum; they are filtered through **mediating household and clinical-system conditions**, notably domestic cooking time demands, whether relatives support tailored meal preparation, seasonal ASAL produce availability, and whether doctors, nurses, and nutritionists deliver unified dietary messages. Together, these pathways determine actual **dietary practices and PDAQ adherence** (meal spacing, caloric control, sugar restriction, fibre intake), which directly influence **nutritional status (BMI)** and **blood glucose control**, ultimately dictating T2DM clinical outcomes at Isiolo County Referral Hospital.`
  );

  add(
    "ch2.empirical",
    "2.4 Empirical Literature Review",
    `#### 2.4.1 Physiology and Pathogenesis of Type 2 Diabetes Mellitus
Globally, rising obesity and sedentary living have accelerated the prevalence of T2DM, which affected over 370 million people in 2012 and was projected to surpass 438–550 million globally, with the steepest relative expansion occurring in low- and middle-income nations (Guariguata et al., 2014; IDF, 2012; Shaw et al., 2010). Accounting for approximately 90% of all diabetes cases (Gayol et al., 2022), T2DM is characterized by chronic hyperglycaemia resulting from impaired insulin secretion, peripheral insulin resistance in skeletal muscle, adipose tissue, and liver, or a combination of both (Olokoba et al., 2012). Under normal physiology, pancreatic beta-cell insulin facilitates GLUT-4 mediated cellular glucose uptake; in T2DM, impaired insulin signalling and progressive beta-cell dysfunction allow circulating glucose to remain elevated.

Classic clinical manifestations include polyuria, polydipsia, polyphagia, unexplained weight fluctuations, peripheral numbness, blurred vision, and delayed wound healing. Approximately 55% of T2DM cases are attributable to excess adiposity—with central visceral obesity exerting potent lipotoxic and inflammatory effects—while genetic predisposition and family history account for roughly 25% of cases alongside advancing age, physical inactivity, smoking, and alcohol consumption (Bell et al., 2014; Kaku, 2010; Olokoba et al., 2012; Powell et al., 2012). Uncontrolled T2DM carries an approximately twofold increase in all-cause mortality, driven predominantly by macrovascular complications such as coronary artery disease and ischaemic stroke (Klisiewicz & Huddle, 2011).

#### 2.4.2 Multifaceted Management and Pharmacotherapy of Type 2 Diabetes
Optimal T2DM care is multifaceted, targeting tight glycaemic, lipid, and blood pressure control via lifestyle modification, stepwise pharmacotherapy, structured self-monitoring, and continuing patient education (ADA, 2019). Clinical guidelines recommend comprehensive baseline and periodic evaluation encompassing anthropometry (BMI, waist circumference), blood pressure, fasting/random blood glucose, HbA1c, fasting lipid profile, urine microalbumin, and serum creatinine (ADA, 2018; Chen et al., 2022). Evidence demonstrates that intensive lifestyle modification can reduce progression to overt diabetes by up to **58%** (Albright, 2012), while regular aerobic and resistance physical activity—at least **150 minutes of moderate-intensity exercise weekly**—enhances peripheral insulin sensitivity and glucose disposal (Colberg et al., 2016). Self-monitoring of blood glucose (SMBG) and structured diabetes self-management education empower timely treatment titration (ADA, 2020; Powers et al., 2017).

When lifestyle interventions alone fail to maintain glycaemic targets, stepwise pharmacotherapy is initiated alongside ongoing Medical Nutrition Therapy (Inzucchi et al., 2015). Major oral and injectable classes include:
1. **Biguanides (e.g., Metformin):** First-line therapy reducing hepatic gluconeogenesis and improving peripheral insulin sensitivity with minimal hypoglycaemia risk (Memon et al., 2021).
2. **Sulfonylureas (e.g., Glibenclamide, Glimepiride):** Stimulate pancreatic beta-cell insulin secretion but carry hypoglycaemia and weight-gain risks (Chiniwala & Jabbour, 2011).
3. **Meglitinides (e.g., Repaglinide):** Short-acting prandial insulin secretagogues with lower prolonged hypoglycaemia risk (Memon et al., 2021).
4. **Thiazolidinediones (e.g., Pioglitazone):** PPAR-gamma agonists enhancing adipose and muscle insulin sensitivity (Eggleton & Jialal, 2022).
5. **Alpha-Glucosidase Inhibitors (e.g., Acarbose):** Delay intestinal carbohydrate digestion to blunt postprandial glucose excursions, though gastrointestinal flatulence limits tolerability (Chiniwala & Jabbour, 2011).
6. **Incretin-Based Therapies (GLP-1 Receptor Agonists and DPP-4 Inhibitors):** Enhance glucose-dependent insulin secretion via GLP-1 and GIP pathways with favourable weight and safety profiles (Deacon, 2020; Stonehouse et al., 2011).
7. **Insulin Therapy:** Approximately **40% of T2DM patients** eventually require basal or basal-bolus insulin analogues due to progressive beta-cell exhaustion (Cunningham, 2022; Olokoba et al., 2012; Seaquist et al., 2016).

At the Kenyan policy level, the Ministry of Health has issued the **Kenya National Diabetes Educators Manual (KNDEM)** and **National Clinical Guidelines for Management of Diabetes** emphasizing standardized nutrition counselling and Community Health Promoter outreach (MOH, 2010, 2018). Nevertheless, sustained dietary adherence gaps persist at county referral hospitals such as ICRH, underscoring the need to evaluate patient-level barriers.

#### 2.4.3 Evidence-Based Dietary Patterns and Recommended Nutrient Quantities
High-quality dietary patterns reliably lower diabetes complications and improve metabolic control (Ley et al., 2014). Five major evidence-based patterns are widely endorsed across ADA, Diabetes Canada, DNSG-EASD, and SEMDSA guidelines:
1. **Mediterranean Diet (MD):** Rich in vegetables, legumes, whole grains, nuts, fish, and monounsaturated oils (olive/canola); consistently improves insulin sensitivity, HbA1c, and cardiovascular survival (Esposito et al., 2010; Estruch et al., 2019; Salas-Salvadó et al., 2011).
2. **Dietary Approaches to Stop Hypertension (DASH) Diet:** Emphasizes fruits, vegetables, low-fat dairy, whole grains, and sodium restriction (<2,300 mg/day), reducing both blood pressure and T2DM risk (De Koning et al., 2011).
3. **Alternative Healthy Eating Index (AHEI) Pattern:** Prioritizes high cereal fibre, polyunsaturated-to-saturated fat ratios, and low trans-fat/sugar-sweetened beverage intake.
4. **Vegetarian and Plant-Forward Diets:** Associated with reduced diabetes incidence and lower body weight, though careful protein and micronutrient balancing is required for optimal glycaemia (Ajala et al., 2013; Tonstad et al., 2014).
5. **Prudent High-Fibre Diet:** High consumption of minimally refined staples, pulses, and green vegetables lowers all-cause and cardiovascular mortality among adults with diabetes (Reynolds et al., 2020).

Table 2.1 summarizes quantitative therapeutic dietary targets recommended for adult T2DM management across international and Kenyan guidelines.

#### Table 2.1: Recommended Quantitative Dietary Guidelines for Adult T2DM Management
| Dietary Component | Recommended Target / Standard | Clinical Rationale & Source(s) |
| :--- | :--- | :--- |
| **Energy Balance** | ~2,000 kcal/day (females); ~2,500 kcal/day (males); modest 500 kcal deficit for overweight/obese | Supports healthy BMI (18.5–24.9 kg/m²) and improves insulin sensitivity (ADA, 2014; CDA, 2013; Masuda, 2013; KNDEM) |
| **Carbohydrate Quality & Spacing** | Low-GI complex carbohydrates (<=55 GI); evenly spaced across 3 main meals +/- healthy snacks | Prevents sharp postprandial hyperglycaemic spikes and reduces hypoglycaemia risk (ADA, 2019; Asaad et al., 2015; KNDEM) |
| **Dietary Fibre** | >=14 g/1,000 kcal (25–38 g/day) from whole grains, legumes, non-starchy vegetables | Slows glucose absorption, improves satiety, and lowers LDL cholesterol (ADA, 2019; CDA, 2013; Reynolds et al., 2020) |
| **Dietary Fats & Oils** | Prioritize MUFAs & PUFAs (olive, canola, sunflower, omega-3 fish); saturated fat <10% kcal; avoid trans fats | Protects against macrovascular cardiovascular disease in T2DM (Evert et al., 2013; Bray, 2018) |
| **Added Sugars & Sodium** | Strictly limit refined sugars/sweetened beverages; sodium <2,300 mg/day (<1,500 mg if hypertensive); alcohol moderation | Prevents rapid glycaemic excursions and controls comorbid hypertension (ADA, 2019; Memon et al., 2021) |

Despite consensus on core nutrition principles, real-world implementation is hindered by evolving dietary debates, diverse cultural staples, and occasional contradictory messaging across clinical staff (Gray et al., 2015). Optimal glycaemic outcomes require tight synergy between nutrition therapy, physical activity, and pharmacotherapy (Bray, 2018; Evert et al., 2013; Memon et al., 2021).

#### 2.4.4 Adherence to Dietary Recommendations, Awareness, and Determinants
Long-term adherence to dietary recommendations is universally recognized as central to diabetes control (Mohammed & Sharew, 2019), yet non-adherence remains pervasive across Sub-Saharan Africa, including Kenyan clinics (Jepkemoi et al., 2018; Kathomi, 2018; Muga, 2018). Literature shows nuanced relationships across four determinant clusters:
1. **Dietary Awareness and Nutrition Education:** Structured nutrition counselling generally increases adherence likelihood (Mohammed & Sharew, 2019; Parajuli et al., 2014). However, several hospital studies—including Wijitcharoen et al. (2016) and Ayele et al. (2018)—document a persistent **knowledge-to-practice gap** where patients possess high general awareness of forbidden sugary foods yet fail to adhere due to mediating socioeconomic, household, and environmental constraints.
2. **Socio-Economic and Demographic Factors:** Age, gender, education, income, and marital support significantly shape compliance. Lower educational attainment and financial constraints are consistently linked with poorer dietary adherence (Bonger et al., 2018; Mirahmadizadeh et al., 2017; Parajuli et al., 2014), whereas higher monthly income improves steady access to vegetables, whole grains, and lean proteins (Ayele et al., 2018; Harris-Fry et al., 2015; Mohammed & Sharew, 2019). Married patients frequently benefit from spousal meal support (Tientcheu, 2018), while gender and age patterns vary across cultural settings (Ewers et al., 2021; Jaworski et al., 2018; Parajuli et al., 2015).
3. **Behavioural Factors and Comorbidities:** Physical activity, disease duration, regular SMBG, smoking cessation, and alcohol moderation closely track dietary compliance (Alhariri et al., 2017; Rezaei et al., 2019). Longer disease duration and consistent blood glucose monitoring reinforce adherence (Marinho et al., 2018; Mirahmadizadeh et al., 2020), whereas exercise barriers—poor self-discipline, joint illness, and harsh weather—and alcohol or tobacco use undermine glycaemic stability and medication efficacy (Ganiyu et al., 2013; Maddatu et al., 2017; Mekonnen et al., 2021; Mujuni, 2014). Comorbid hypertension is highly prevalent, requiring integrated DASH-aligned dietary control (Petrie et al., 2018; Zaki et al., 2020).
4. **Perceived Barriers:** Patients across East Africa and South Asia repeatedly report high cost of prescribed diabetic foods, time burden of cooking separate meals, family resistance, social gatherings/feasts, long clinic waiting queues, and conflicting dietary instructions as primary obstacles (Dehdari & Dehdari, 2019; Ebrahim et al., 2014; Ghimire, 2017; Joshi, 2015; Vijayan et al., 2018).`
  );

  add(
    "ch2.gap",
    "2.5 Summary and Gaps in Literature",
    `The reviewed global, African, and Kenyan literature establishes three core realities: (1) Medical Nutrition Therapy and dietary patterns rich in fibre, low-GI carbohydrates, vegetables, and unsaturated fats substantially improve glycaemic control and reduce T2DM complications; (2) dietary adherence across Kenya and Sub-Saharan Africa remains suboptimal despite widespread clinic attendance; and (3) awareness alone rarely guarantees compliance when socioeconomic constraints, cooking time burdens, family meal resistance, and seasonal food scarcity intervene.

Nevertheless, three concrete research gaps necessitated this investigation at **Isiolo County Referral Hospital**:
1. **Regional & ASAL Context Gap:** Most Kenyan T2DM dietary adherence studies have been conducted in Nairobi, Kiambu, Eldoret (MTRH), or central highland counties, leaving northern ASAL referral hubs such as Isiolo County—where estimated T2DM prevalence (10.8%) is over triple the national average—under-investigated despite unique pastoral-agricultural diets and seasonal produce constraints.
2. **Comprehensive Practice-and-Glycaemia Linkage Gap:** Earlier hospital surveys frequently assessed general awareness without concurrently quantifying **energy intake (kcal), 7-day PDAQ food-group frequencies, carbohydrate spacing, BMI status, and objective blood glucose levels** in the same patient cohort.
3. **Multidisciplinary Qualitative Triangulation Gap:** Few diploma-level Kenyan nutrition studies triangulate patient questionnaires with both patient **Focus Group Discussions (FGDs)** and **Key Informant Interviews (KIIs)** spanning nutritionists, doctors, nurses, and pharmacists to pinpoint clinical counselling inconsistencies.`
  );

  // ==================== CHAPTER THREE: METHODOLOGY ====================
  add(
    "ch3.design",
    "3.1 Research Design",
    `This study employed a **hospital-based cross-sectional analytical mixed-methods research design**. A cross-sectional analytical design permits simultaneous quantitative measurement of socio-demographic factors, dietary awareness, 24-hour/7-day dietary practices, Perceived Dietary Adherence Questionnaire (PDAQ) scores, Body Mass Index, and blood glucose levels at a single point in time without manipulating patient care or relying solely on incomplete retrospective charts (Mugenda & Mugenda, 2008).

To enhance depth and explanatory validity, quantitative survey measurements were integrated with qualitative data from **Focus Group Discussions (FGDs)** and **Key Informant Interviews (KIIs)** through **convergent triangulation**. While quantitative data quantified compliance percentages, caloric intake, and statistical associations in SPSS, qualitative narratives explained *why* patients struggled with specific recommendations—such as conflicting staff advice on fruits, cooking time constraints, and seasonal food shortages.`
  );

  add(
    "ch3.sources",
    "3.2 Study Area, Target Population, and Eligibility Criteria",
    `#### 3.2.1 Study Area Profile
The study was conducted at the **Diabetic Clinic of Isiolo County Referral Hospital (ICRH)** in **Isiolo Town, Isiolo County, Kenya**. Positioned north of Mount Kenya and functioning as the commercial, administrative, and healthcare gateway to northern Kenya, Isiolo County exhibits a distinctive agro-pastoral and urban-peri-urban food environment characterized by seasonal fluctuations in fresh horticultural produce, reliance on maize, wheat, milk, and meat staples, and an estimated T2DM prevalence of **10.8%** compared with **3.3%** nationally (MOH, 2013). As the largest public Level 4/5 referral facility in the county, ICRH receives diverse T2DM patients from urban estates, farming belts, and surrounding pastoral settlements.

#### 3.2.2 Target Population and Eligibility Criteria
The quantitative target population comprised all adult patients clinically diagnosed with Type 2 Diabetes Mellitus attending outpatient follow-up at the ICRH Diabetic Clinic (Mutz & Pemantle, 2015). For qualitative triangulation, the target population additionally included clinic patients eligible for FGDs and **15 multidisciplinary hospital key informants**: **3 clinical nutritionists**, **4 medical doctors**, **6 nurses**, and **2 pharmacists**.

- **Inclusion Criteria:** Adult patients aged >=18 years with confirmed Type 2 Diabetes Mellitus who had attended the ICRH Diabetic Clinic for **at least six months** (ensuring prior exposure to clinic nutrition counselling) and who provided voluntary informed consent.
- **Exclusion Criteria:** Patients aged below 18 years, pregnant women with gestational diabetes, patients with Type 1 diabetes, patients enrolled at the clinic for **less than six months**, and acutely ill or non-consenting patients.`
  );

  add(
    "ch3.variables",
    "3.3 Sampling Technique, Sample Size, and Study Variables",
    `#### 3.3.1 Sample Size Determination
Sample size was calculated using **Fisher's formula** for estimating proportions in cross-sectional health surveys:

**n = (Z² × p × q) / e²**

Where:
- *Z* = 1.96 (standard normal deviate at 95% confidence interval)
- *p* = 0.10 (estimated regional T2DM prevalence of ~10% in Isiolo County)
- *q* = 1 − *p* = 0.90
- *e* = 0.05 (desired margin of precision)

Substituting into the formula:

**n = [(1.96)² × 0.10 × 0.90] / (0.05)² = (3.8416 × 0.09) / 0.0025 = 0.345744 / 0.0025 = 138.3 ≈ 138 respondents**

To cushion against potential non-response or incomplete dietary records, an additional **10% allowance (+14 respondents)** was added (Otiato et al., 2016), yielding a final target sample size of **152 Type 2 diabetic patients**.

#### 3.3.2 Sampling Techniques
In accordance with Mugenda and Mugenda (2003), both **purposive sampling** and **systematic random sampling** were utilized (Table 3.1):
1. **Purposive Sampling:** Used to select Isiolo County Referral Hospital (accessibility, dedicated diabetic clinic, high county prevalence, and absence of prior comprehensive dietary adherence studies), to constitute **5 Focus Group Discussions** (each with up to 10 participants stratified by gender, age, socioeconomic status, education, and religion to encourage candid discussion), and to select **15 Key Informants** (3 nutritionists, 4 doctors, 6 nurses, and 2 pharmacists).
2. **Systematic Random Sampling:** Used to recruit quantitative patient respondents from the daily diabetic clinic appointment register. Dividing the active clinic register population (~456 regular quarterly attendees) by the target sample size (152) produced a sampling interval of **k = 3**. After selecting a random starting number between 1 and 3, **every third eligible patient** on the clinic attendance list was invited until the target sample of 152 patients was achieved.

#### Table 3.1: Study Sampling Matrix Across Quantitative and Qualitative Arms
| Study Arm / Cadre | Sampling Method | Target Sample | Completed / Participated | Effective Rate (%) |
| :--- | :--- | :---: | :---: | :---: |
| **T2DM Clinic Outpatients (Survey)** | Systematic Random Sampling (k = 3) | 152 | 141 | 92.8% |
| **Patient Focus Group Discussions (5 FGDs)** | Purposive (Homogeneous Groups <=10) | 5 groups (<=50) | 5 groups | 100.0% |
| **Clinical Nutritionists (KII)** | Purposive | 3 | 3 | 100.0% |
| **Medical Doctors (KII)** | Purposive | 4 | 4 | 100.0% |
| **Clinic Nurses (KII)** | Purposive | 6 | 6 | 100.0% |
| **Hospital Pharmacists (KII)** | Purposive | 2 | 2 | 100.0% |

#### 3.3.3 Study Variables and Operationalization
Table 3.2 defines the independent and dependent variables measured across the investigation.

#### Table 3.2: Operationalization and Measurement Framework of Study Variables
| Variable Classification | Variable Name | Operational Indicators & Measurement Scale | Analytical Classification / Cut-off |
| :--- | :--- | :--- | :--- |
| **Dependent Variable** | Dietary Adherence & Blood Glucose Control | 7-day Perceived Dietary Adherence Questionnaire (PDAQ) score; fasting/random clinic blood glucose (mmol/L) | Adherent (>=50% / >=4 days/wk across PDAQ domains) vs. Non-adherent; Elevated glucose (>7.0 mmol/L) vs. Controlled (<=7.0 mmol/L) |
| **Independent Cluster A** | Socio-Demographic Characteristics | Gender, age bracket, marital status, monthly income (KES), highest education, occupation, household size | Categorical frequencies (%), means/SD, and Chi-Square (χ²) predictors |
| **Independent Cluster B** | Dietary Awareness & Counselling | Knowledge of recommended diabetic staples, vegetables, sugar/fat limits; prior nutrition education; belief in diet efficacy | Binary (Aware / Unaware) & source of nutrition education |
| **Independent Cluster C** | Dietary Practices & Energy Intake | Meals/day, 24-hr energy recall vs. British/WHO standards (2,000 kcal F / 2,500 kcal M), 7-day fruit/veg, low-GI, sugar, fibre, fish/omega-3 & oil frequencies | Mean (kcal, days/week) and % compliance across food groups |
| **Independent Cluster D** | Nutritional Status, Behaviours & Comorbidities | BMI (kg/m²), physical exercise, smoking, alcohol use, diabetes duration, family history, hypertension comorbidity, SMBG, medication & clinic attendance | Underweight (<18.5), Normal (18.5–24.9), Overweight/Obese (>=25.0); % behavioural prevalence |`
  );

  add(
    "ch3.verification",
    "3.4 Data Collection Instruments, Pilot Testing, Validity, and Reliability",
    `#### 3.4.1 Data Collection Instruments
Three complementary instruments were deployed over the clinic data-collection period (November–January):
1. **Structured Interviewer-Administered Patient Questionnaire:** Adapted partly from the validated **Perceived Dietary Adherence Questionnaire (PDAQ)** (Asaad et al., 2015; Ayele et al., 2018; Mahmood et al., 2020) and structured into four modules: (a) Socio-demographic characteristics; (b) Awareness of diabetic dietary recommendations and counselling history; (c) 24-hour quantitative dietary recall (evaluated against British/WHO energy benchmarks of ~2,000 kcal/day for females and ~2,500 kcal/day for males) and 7-day PDAQ food-group frequency (fruits/vegetables, low-GI carbohydrates, high-sugar foods, high-fibre foods, omega-3-rich fish, healthy cooking oils, and even carbohydrate spacing); and (d) Behavioural traits, comorbidities, self-care practices, anthropometric BMI (calibrated stadiometer and digital scale), and clinic blood glucose recording.
2. **Focus Group Discussion (FGD) Guide:** Guided five semi-structured sessions (up to 10 T2DM patients per group, separated by gender, age, education, socioeconomic status, and religion) exploring lived experiences managing blood glucose, local food preferences, barriers to recommended diets, and desired improvements in clinic guidance. Sessions were audio-recorded with consent and documented by a trained rapporteur.
3. **Key Informant Interview (KII) Guide:** Conducted with 15 hospital professionals—nutritionists (dietary management challenges and food availability), doctors (diagnosis, glycaemic control, and complication trends), nurses (routine outpatient follow-up and education barriers), and pharmacists (medication adherence and drug-nutrient/lifestyle interactions).

#### 3.4.2 Pilot Testing, Validity, and Reliability
Prior to full deployment, the questionnaire was pre-tested among **15 non-sampled T2DM patients** (approximately 10% of the sample) to verify clarity, local language translation, skip logic, and portion-size estimation accuracy. Content and construct validity were reviewed and approved by the departmental supervisor (**${supervisorName}**) at **${institutionName}** against KNEC Diploma and Kenya National Clinical Nutrition and Dietetics Reference Manual standards. Internal consistency reliability of the PDAQ and dietary awareness scales during pre-testing achieved an acceptable Cronbach's alpha (>=0.75), confirming instrument suitability.`
  );

  add(
    "ch3.analysis",
    "3.5 Data Analysis and Presentation",
    `Returned questionnaires were inspected daily after clinic sessions for completeness, coded numerically, and entered into **IBM SPSS Statistics version 26**. Out of 152 administered instruments, 11 records had incomplete dietary recall or missing clinical readings and were excluded during data cleaning, leaving **141 complete patient datasets** (92.8% effective response rate) for statistical analysis.

Quantitative analysis comprised:
1. **Descriptive Statistics:** Frequencies, percentages, means, ranges, and standard deviations summarized socio-demographic characteristics, dietary awareness, meal frequency, daily caloric intake (kcal), 7-day food-group adherence, BMI classifications, blood glucose levels (mmol/L), behavioural traits, comorbidities, and self-care habits. Results were tabulated for clear clinical comparison.
2. **Inferential Statistics (at α = 0.05):** **Pearson Chi-Square tests of independence (χ²)** assessed relationships between socio-demographic factors (gender, monthly income, educational level, marital status, age), behavioural characteristics, and adherence to dietary recommendations.
3. **Qualitative Thematic Analysis:** Audio recordings and rapporteur notes from the 5 FGDs and 15 KIIs were transcribed verbatim, coded inductively and deductively around awareness confusion, seasonal food access, household meal dynamics, and multidisciplinary counselling gaps, and triangulated directly with quantitative survey findings (Kothari, 2017).`
  );

  add(
    "ch3.ethics",
    "3.6 Ethical Considerations",
    `All ethical safeguards governing clinical human-subject research in Kenya were strictly upheld:
1. **Institutional & Hospital Approval:** Research clearance was granted by the Department of Nutrition and Dietetics at **${institutionName}**, alongside formal administrative permission from the **Isiolo County Referral Hospital** Medical Superintendent and Diabetic Clinic leadership, aligned with national ethical research standards (NACOSTI principles).
2. **Voluntary Informed Consent:** Study objectives, procedures, expected 15–20 minute duration, and voluntary right to decline or withdraw at any time without affecting clinical care were explained clearly in English, Kiswahili, or local languages prior to obtaining written or thumbprint informed consent.
3. **Confidentiality and Anonymity:** Patient names and hospital file numbers were omitted from questionnaires and electronic databases; participants were assigned anonymous study codes (e.g., ICRH-001 to ICRH-141), and FGD participants agreed to mutual group confidentiality.
4. **Beneficence and Clinical Referral:** Patients identified with severely elevated blood glucose (>15.0 mmol/L) or acute dietary confusion during interviews were respectfully referred immediately to the clinic nutritionist and attending medical officer for individualized review.`
  );

  // ==================== CHAPTER FOUR: RESULTS AND DISCUSSION ====================
  add(
    "ch4.results",
    "4.1 Response Rate and Socio-Demographic Characteristics",
    `#### 4.1.1 Survey and Qualitative Response Rate
Out of 152 structured questionnaires distributed at the Isiolo County Referral Hospital Diabetic Clinic, **141 were fully completed with valid anthropometric and blood glucose measurements**, representing a robust response rate of **92.8%**. This exceeds the 50%–70% methodological adequacy threshold recommended for clinical cross-sectional surveys (Kothari, 2017), ensuring reliable statistical inference. All **5 scheduled Focus Group Discussions** and **15 Key Informant Interviews** (3 nutritionists, 4 doctors, 6 nurses, and 2 pharmacists) achieved 100% participation.

#### 4.1.2 Socio-Demographic Profile of Respondents
Table 4.1 summarizes the socio-demographic distribution of the 141 participating Type 2 diabetic patients.

#### Table 4.1: Socio-Demographic Characteristics of T2DM Clinic Respondents (n = 141)
| Socio-Demographic Variable | Category | Frequency (n) | Percentage (%) | Clinical / Field Observation |
| :--- | :--- | :---: | :---: | :--- |
| **Gender** | Female | 72 | 51.1% | Slightly higher female outpatient clinic attendance |
| | Male | 69 | 48.9% | Nearly balanced male representation |
| **Age Group (Years)** | 21–40 years | 38 | 27.0% | Early-onset adult T2DM cohort |
| | 41–60 years | 49 | 34.8% | Largest modal middle-aged cohort |
| | Above 60 years | 54 | 38.2% | Older adult patients with longer care needs |
| **Marital Status** | Single | 54 | 38.3% | Often independent or living in extended family |
| | Married | 52 | 36.9% | Supported by spousal meal planning |
| | Separated / Widowed / Divorced | 35 | 24.8% | At risk of social/dietary isolation |
| **Monthly Income (KES)** | Below KES 20,000 | 73 | 51.8% | Low-income households facing food-cost strain |
| | KES 20,001 – 40,000 | 68 | 48.2% | Moderate-income bracket |
| **Highest Education Level** | Primary or No Formal Schooling | 50 | 35.5% | Requires visual/oral dietary counselling aids |
| | Secondary School | 69 | 48.9% | Largest educational group; basic literacy |
| | Tertiary / Post-Secondary | 22 | 15.6% | Higher comprehension of nutrition labels |
| **Primary Occupation** | Farming / Agro-pastoralism | 108 | 76.6% | Reflects rural/peri-urban Isiolo livelihoods |
| | Trading / Salaried / Informal | 33 | 23.4% | Diverse urban & market occupations |
| **Household Size** | 1–6 members (Mean = 2.65 persons) | 141 | 100.0% | Relatively compact household structures |

Females comprised **51.1% (*n* = 72)** and males **48.9% (*n* = 69)** of respondents, indicating balanced clinic utilization across genders. Most participants fell within the 21–60 and >60 adult age spectrum, with the **41–60-year middle-aged bracket accounting for 34.8% (*n* = 49)** alongside older adults >60 years (38.2%, *n* = 54) and younger adults 21–40 years (27.0%, *n* = 38). Single patients accounted for **38.3% (*n* = 54)**, married patients **36.9% (*n* = 52)**, and separated/widowed/divorced patients **24.8% (*n* = 35)**.

Socioeconomically, **51.8% (*n* = 73)** earned below KES 20,000 per month while **48.2% (*n* = 68)** earned between KES 20,001 and 40,000, underscoring widespread vulnerability to seasonal price spikes in recommended vegetables, fruits, and protein sources. **Secondary education (48.9%, *n* = 69)** represented the modal educational attainment, indicating basic literacy sufficient to grasp visual food-plate counselling if delivered clearly. Notably, **76.6% (*n* = 108)** were farmers or agro-pastoralists living in relatively small households (**mean size 2.65 persons**, range 1–6), closely mirroring rural and semi-urban Kenyan diabetic cohorts where income, education, and agricultural seasonality govern dietary adherence (Weickert, 2012).`
  );

  add(
    "ch4.subgroup",
    "4.2 Awareness, Dietary Practices, Nutritional Status, Glycaemic Control, and Determinants",
    `#### 4.2.1 Awareness of Dietary Recommendations and Counselling Exposure
Overall dietary awareness among respondents was high, with **83.7% (*n* = 118)** (well over 80%) reporting familiarity with recommended diabetic diets, **94.3% (*n* = 133)** having received prior nutrition education at the health facility, and **97.2% (*n* = 137)** expressing strong belief that dietary control is critical for regulating blood glucose (Table 4.2). Focus Group Discussions confirmed that clinic staff routinely advised patients to replace refined sifted maize flour with locally milled whole maize flour, increase dark green leafy vegetables, substitute white bread with boiled arrowroots or sweet potatoes, and moderate fruit intake due to natural fructose content.

Crucially, however, FGD participants revealed **conflicting guidance from different healthcare workers**—particularly concerning whether and how much fruit patients could safely eat—generating confusion and inconsistent meal choices (FGDs, 2021). This confirms that while general health-facility counselling raises broad awareness (Gurmu & Teni, 2014), unstandardized messaging across clinical cadres undermines technical precision.

#### Table 4.2: Dietary Awareness, Meal Frequency, Energy Intake & 7-Day Food Practices (n = 141)
| Dietary Awareness / Practice Indicator | Observed Metric / Category | Result (n / Mean) | Percentage / Benchmark |
| :--- | :--- | :---: | :---: |
| **Awareness & Education** | Aware of recommended diabetic diet | 118 / 141 | 83.7% |
| | Received prior clinic nutrition education | 133 / 141 | 94.3% |
| | Believes diet is essential for glucose control | 137 / 141 | 97.2% |
| **Meal Frequency** | Mean meals consumed per day | 3.7 meals/day | — |
| | Consuming 3 main meals daily | 87 / 141 | 61.7% |
| **Daily Energy Intake (24-hr Recall)** | Male mean energy intake | 2,291 kcal/day | vs. 2,500 kcal/day RDA |
| | Female mean energy intake | 2,194 kcal/day | Exceeds 2,000 kcal/day RDA |
| **7-Day PDAQ Food Patterns** | Low-GI carbohydrate consumption | Mean 5.0 days/wk | Moderate consistency |
| | Fruit & vegetable consumption | Mean 3.0 days/wk | Suboptimal (<daily goal) |
| | High-fibre food consumption | Mean 2.5 days/wk | Low weekly fibre density |
| | Even carbohydrate spacing across the day | Mean 1.0 day/wk | Severe meal-timing deficit |
| | High-sugar food consumption (daily/frequent) | 106 / 141 | 75.2% (non-compliant) |
| | Zero intake of fish / omega-3 foods (past 7 days) | 88 / 141 | 62.4% (zero intake) |
| | Use of healthy vegetable oils (canola/olive/sunflower) | 116 / 141 | 82.3% |

#### 4.2.2 Actual Dietary Practices, Energy Balance, and Food Group Intake
Participants consumed a mean of **3.7 meals per day**, with **61.7% (*n* = 87)** consuming three structured meals daily. However, 24-hour energy analysis revealed excess caloric intake among female respondents (**mean 2,194 kcal/day** against the 2,000 kcal/day reference) alongside **2,291 kcal/day among males** (Table 4.2). Despite reasonable intake of low-GI staples (mean **5 days/week**) and healthy cooking oils (**82.3%, *n* = 116**), four major dietary practice deficits emerged:
1. **Frequent High-Sugar Consumption:** **75.2% (*n* = 106)** reported consuming sugar-sweetened foods or sweetened tea within the 24-hour/weekly recall window.
2. **Inadequate Fruit, Vegetable, and Fibre Frequency:** Fruits and vegetables were consumed on average only **3 days/week**, and high-fibre whole foods averaged fewer than 3 days/week.
3. **Near-Absence of Omega-3 Fish Intake:** **62.4% (*n* = 88)** reported **no intake of fish or omega-3-rich foods** in the preceding seven days, reflecting local ASAL market scarcity and cost.
4. **Poor Carbohydrate Spacing:** Respondents spaced carbohydrates evenly across meals on an average of just **1 day per week**, driving wide postprandial glycaemic swings.

#### 4.2.3 Perceived Dietary Adherence, Barriers, Nutritional Status, and Blood Glucose Control
Table 4.3 synthesizes overall PDAQ adherence, reported barriers, BMI classification, fasting blood glucose control, behavioural habits, comorbidities, and self-care practices across the 141 respondents.

#### Table 4.3: Adherence, Perceived Barriers, BMI Status, Blood Glucose, Behaviours & Self-Care (n = 141)
| Clinical / Behavioural Domain | Indicator / Category | Frequency (n) / Mean | Percentage (%) / Range |
| :--- | :--- | :---: | :---: |
| **Overall Dietary Adherence (PDAQ)** | Adherent / Compliant to recommended diet | 85 | 60.3% |
| | Non-adherent / Non-compliant | 56 | 39.7% |
| **Key Adherence Barriers** | Time constraints for separate meal cooking | 89 | 63.1% |
| | Seasonal scarcity, high cost & family meal resistance | Qualitative (FGDs) | Major structural barrier |
| **Nutritional Status (BMI)** | Underweight (<18.5 kg/m²) | 13 | 9.2% |
| | Normal weight (18.5–24.9 kg/m²) | 78 | 55.3% |
| | Overweight / Obese (>=25.0 kg/m²) | 50 | 35.5% |
| **Blood Glucose Control** | Elevated blood glucose (>7.0 mmol/L) | 129 | 91.5% |
| | Controlled blood glucose (<=7.0 mmol/L) | 12 | 8.5% |
| | Mean blood glucose (± SD) & range | 12.28 ± 5.50 mmol/L | Range: 4.0–28.0 mmol/L |
| **Behavioural & Clinical Profile** | Engages in regular physical exercise | 73 | 51.8% |
| | Does not exercise regularly | 68 | 48.2% |
| | Current/recent tobacco smoking | 56 | 39.7% |
| | Alcohol consumption | 53 | 37.6% |
| | Positive family history of diabetes | 89 | 63.1% |
| | Comorbid hypertension | 68 | 48.2% |
| **Diabetes Self-Care Practices** | Self-monitoring of blood glucose (SMBG) | 90 | 63.8% |
| | Adherence to prescribed diabetes medications | 126 | 89.4% |
| | Regular attendance at periodic clinic check-ups | 126 | 89.4% |

Overall self-reported adherence to the recommended diabetic diet was **moderate at 60.3% (*n* = 85)**, anchored strongly by prior nutrition education (94.3%) and belief in dietary efficacy (97.2%). Yet **63.1% (*n* = 89)** cited time constraints for preparing separate therapeutic meals, compounded in FGDs by household resistance from family members who refused "diabetic-style" dishes, social occasions where declining sugary tea or refined staples was culturally awkward, and dry-season scarcity of vegetables and root crops (Elmadfa & Meyer, 2014).

Anthropometrically, **55.3% (*n* = 78)** maintained normal BMI (18.5–24.9 kg/m²), **35.5% (*n* = 50)** were overweight or obese (>=25.0 kg/m²), and **9.2% (*n* = 13)** were underweight (<18.5 kg/m²). Most alarmingly, despite 89.4% medication adherence and 60.3% self-reported dietary compliance, **91.5% (*n* = 129)** recorded **elevated blood glucose (>7.0 mmol/L)**, with a mean fasting/clinic glucose of **12.28 ± 5.50 mmol/L** (range 4.0–28.0 mmol/L). Furthermore, **48.2% (*n* = 68)** suffered comorbid hypertension, **48.2%** lacked regular exercise, **39.7%** smoked, **37.6%** consumed alcohol, and **63.1%** reported a family history of diabetes (modal duration 4–6 years).

#### 4.2.4 Inferential Associations Between Determinants and Dietary Adherence
Chi-Square cross-tabulation (α = 0.05) evaluated how socio-demographic and behavioural factors related to PDAQ dietary adherence (Table 4.4).

#### Table 4.4: Bivariate Associations Between Patient Characteristics and Dietary Adherence (n = 141)
| Predictor Variable | Analytical Finding / Direction | Statistical Result (χ² / *p*) | Inference (α = 0.05) |
| :--- | :--- | :---: | :--- |
| **Monthly Household Income** | Higher income (KES 20,001–40,000) associated with better adherence | Significant positive link | Significant (*p* < 0.05) |
| **Educational Attainment** | Secondary/tertiary schooling outperformed primary/no schooling | Significant positive link | Significant (*p* < 0.05) |
| **Marital Status** | Married respondents showed stronger adherence via spousal meal support | Significant positive link | Significant (*p* < 0.05) |
| **Gender** | Significant gender variation in meal preparation & adherence patterns | Significant difference | Significant (*p* < 0.05) |
| **Age Bracket** | No statistically significant independent effect on dietary adherence | Non-significant | Not significant (*p* > 0.05) |

Consistent with Objective 6, **gender, monthly income, educational attainment, and marital status** demonstrated statistically significant associations with dietary adherence, whereas **age** showed no independent statistical effect—highlighting how economic purchasing power, literacy, and supportive household partnerships govern whether patients sustain diabetic diets in Isiolo.`
  );

  add(
    "ch4.discussion",
    "4.3 Qualitative Triangulation and Discussion of Findings",
    `#### 4.3.1 Qualitative Insights from FGDs and Multidisciplinary Key Informants
Triangulating the **5 Focus Group Discussions** and **15 Key Informant Interviews** (3 nutritionists, 4 doctors, 6 nurses, and 2 pharmacists) illuminated the stark paradox observed in the quantitative data: **83.7% dietary awareness and 89.4% medication adherence coexisting with 91.5% elevated blood glucose (>7.0 mmol/L)**. Four overarching themes emerged:
1. **Conflicting Clinical Dietary Messaging:** FGD participants reported receiving contradictory instructions on fruit intake—with some staff advising total fruit avoidance while nutritionists recommended measured whole-fruit portions—causing uncertainty and sporadic adherence. Nutritionists and doctors in KIIs acknowledged that heavy outpatient queues limited individualized follow-up time.
2. **Seasonal ASAL Produce Scarcity and Household Resistance:** Because 76.6% of respondents were farmers/agro-pastoralists and 51.8% earned under KES 20,000 monthly, dry-season spikes in dark leafy greens, avocados, and fish pushed households back onto affordable maize meal, sweetened tea, and refined starches. Furthermore, spouses and children frequently resisted separate unsweetened or whole-grain cooking, forcing patients—especially women—to cook twice (63.1% time barrier) or eat the same family meal.
3. **Hidden Carbohydrate Surges and Poor Meal Spacing:** Nutritionists and nurses observed that even patients who avoided table sugar often consumed oversized portions of *ugali*, *chapati*, or tea without spacing carbohydrates evenly across the day (averaging only 1 day/week of even spacing), directly explaining the 12.28 mmol/L mean blood glucose alongside high female caloric intake (2,194 kcal/day).
4. **Comorbidity and Lifestyle Compounding:** Pharmacists and doctors emphasized that concurrent hypertension (48.2%), alcohol consumption (37.6%), smoking (39.7%), and physical inactivity (48.2%) blunted pharmacological efficacy and worsened insulin resistance even among patients collecting prescriptions faithfully.

#### 4.3.2 Discussion in Relation to Empirical Literature
The Isiolo findings align strongly with regional and international diabetes research while highlighting critical local nuances:
- **Socio-Demographic Profile:** The predominance of secondary-educated patients (48.9%), modest monthly incomes (<KES 40,001), and significant links between income, education, marital support, and adherence corroborate **Mirahmadizadeh et al. (2017)**, **Tientcheu (2018)**, and **Jaworski et al. (2018)**, confirming that literacy and spousal support enhance dietary compliance while financial strain narrows healthy food choices (Harris-Fry et al., 2015). Unlike **Ewers et al. (2021)**, age did not independently predict adherence in Isiolo, indicating that household and economic realities outweigh chronological age in ASAL settings.
- **Awareness vs. Dietary Practices:** High awareness (>80%, aided by 94.3% clinic education) mirrors **Mahmood et al. (2022)** and **Gurmu and Teni (2014)**, yet contrasts with low-awareness settings in Ethiopia and Poland (Ayele et al., 2020; Ruszkiewicz et al., 2020). Nevertheless, high awareness failed to prevent **75.2% frequent sugar intake**, **62.4% zero fish/omega-3 intake**, and **1 day/week carbohydrate spacing**—confirming **Asaad et al. (2015)**, **Habte and Krawinkel (2016)**, and **Kumar et al. (2016)** that local agricultural supply and affordability constrain dietary diversity, contrasting sharply with **Ha et al. (2019)** where over 90% avoided high-sugar foods.
- **Adherence Barriers, BMI, and Glycaemic Control:** Cooking time (63.1%), food costs, and social gatherings echo **Vijayan et al. (2018)** and **Joshi (2015)**. Although **55.3%** had normal BMI and **35.5%** were overweight/obese—aligning with **Taylor and Holman (2015)**, **Bae et al. (2016)**, and **Al-Rasheedi (2015)** on insulin resistance—the **91.5% prevalence of elevated blood glucose (>7.0 mmol/L; mean 12.28 mmol/L)** mirrors suboptimal Kenyan glycaemic outcomes reported by **Muga (2018)**, **Kathomi (2018)**, and **Musee et al. (2018)**, proving that intensive, unified dietary counselling must accompany pharmacotherapy.
- **Behaviours, Comorbidities, and Self-Care:** Nearly half (48.2%) did not exercise regularly (echoing Kathomi, 2018), while alcohol use (37.6%) and smoking (39.7%) threaten both dietary discipline and drug efficacy (ADA, 2019; Maddatu et al., 2017; Mekonnen et al., 2021). High hypertension comorbidity (48.2%) aligns with **Petrie et al. (2018)** and **Zaki et al. (2020)**, while strong SMBG (63.8%), medication adherence (89.4%), and clinic attendance (89.4%) echo **Bukhsh et al. (2020)**, **Chiwanga and Njelekela (2015)**, **Tiruneh et al. (2019)**, and **Dedefa et al. (2019)**—yet as **Ji et al. (2020)** caution, medication and clinic attendance alone cannot normalize glycaemia without precise day-to-day dietary execution.`
  );

  // ==================== CHAPTER FIVE: SUMMARY, CONCLUSIONS & RECOMMENDATIONS ====================
  add(
    "ch5.summary",
    "5.1 Summary of Key Findings",
    `This mixed-methods study assessed dietary knowledge, practices, nutritional status, blood glucose control, and adherence determinants among 141 adult Type 2 diabetic patients (92.8% response rate), 5 FGDs, and 15 clinical key informants at Isiolo County Referral Hospital. Key findings aligned with the six study objectives are summarized below:
1. **Socio-Demographic Profile (Objective 1):** Respondents were 51.1% female and 48.9% male, concentrated in middle and older adulthood (34.8% aged 41–60; 38.2% >60 years), predominantly secondary-educated (48.9%), farmers/agro-pastoralists (76.6%), earning <=KES 40,000 monthly (51.8% below KES 20,000), and living in compact households averaging 2.65 members.
2. **Awareness of Dietary Recommendations (Objective 2):** Over 80% (83.7%) demonstrated awareness of diabetic dietary principles, with 94.3% having received clinic nutrition counselling and 97.2% endorsing diet's importance—though conflicting health-worker advice regarding fruit portions created confusion.
3. **Dietary Practices and Adherence (Objective 3):** Patients averaged 3.7 meals/day (61.7% taking 3 meals), with mean caloric intake of 2,291 kcal (males) and 2,194 kcal (females). Although 60.3% reported moderate overall PDAQ adherence and 82.3% used healthy cooking oils, 75.2% consumed high-sugar items regularly, 62.4% ate no fish/omega-3 foods in the prior week, fruit/vegetable intake averaged 3 days/week, and carbohydrates were evenly spaced only 1 day/week.
4. **Nutritional Status and Blood Glucose Control (Objective 4):** Over half (55.3%) had normal BMI, 35.5% were overweight/obese, and 9.2% were underweight. However, **91.5%** recorded elevated blood glucose (>7.0 mmol/L), with a mean of **12.28 ± 5.50 mmol/L** (range 4.0–28.0 mmol/L).
5. **Behaviours, Comorbidities, Self-Care & Barriers (Objective 5):** Regular exercise stood at 51.8% (48.2% inactive), smoking at 39.7%, alcohol use at 37.6%, family diabetes history at 63.1%, and comorbid hypertension at 48.2%. Self-care was high for medication adherence (89.4%), clinic attendance (89.4%), and SMBG (63.8%). Major adherence barriers included cooking time constraints (63.1%), seasonal food scarcity, cost, social events, and family meal resistance.
6. **Relationships Among Determinants (Objective 6):** Gender, monthly income, educational level, and marital status significantly influenced dietary adherence, whereas chronological age showed no statistically significant independent effect.`
  );

  add(
    "ch5.conclusions",
    "5.2 Conclusions",
    `Based on the empirical evidence from Isiolo County Referral Hospital, five overarching conclusions are drawn:
1. **High General Awareness Does Not Guarantee Technical Dietary Execution:** Although over 80% of T2DM patients understand broad dietary advice and believe diet controls diabetes, practical deficits—including frequent sugar consumption (75.2%), excess female caloric intake (2,194 kcal/day), minimal carbohydrate spacing (1 day/week), and zero weekly omega-3 fish intake (62.4%)—persist due to conflicting clinical advice and limited practical meal-planning skills.
2. **Severe Glycaemic Uncontrol Coexists with High Medication Adherence:** Despite 89.4% medication compliance and clinic attendance, **91.5%** of patients remain hyperglycaemic (>7.0 mmol/L; mean 12.28 mmol/L), proving that pharmacotherapy cannot compensate for unspaced carbohydrates, hidden sugars, excess calories, and physical inactivity.
3. **Socioeconomic and Household Realities Mediate Adherence:** Monthly income, education, gender roles, and marital support significantly shape dietary compliance, whereas time constraints for double cooking (63.1%), family resistance, and seasonal ASAL produce shortages constrain consistent execution.
4. **Dual Metabolic-Cardiovascular Risk Demands Integrated Care:** With 35.5% overweight/obese, 48.2% hypertensive, 48.2% physically inactive, and substantial alcohol/smoking exposure, T2DM management in Isiolo requires integrated cardiovascular-nutrition intervention rather than isolated glucose prescriptions.`
  );

  add(
    "ch5.recommendations",
    "5.3 Policy, Clinical, and Practice Recommendations",
    `To bridge the dietary knowledge-to-practice gap and improve glycaemic control at Isiolo County Referral Hospital, the following targeted interventions are recommended:

#### 5.3.1 Isiolo County Referral Hospital Diabetic Clinic & Multidisciplinary Team
1. **Standardize Multidisciplinary Nutrition Protocols:** Establish unified, written diabetic dietary guidelines jointly used by nutritionists, medical officers, nurses, and pharmacists—specifically clarifying safe daily whole-fruit portions, low-GI local cereal substitutions (whole maize, sorghum, millet, arrowroots), and carbohydrate spacing across three main meals—to eliminate conflicting staff advice.
2. **Visual Plate-Method & Portion-Control Workshops:** Conduct group clinic demonstrations using standard Kenyan household utensils (*sufuria* ladles, teacups, and visual plate models) to curb excess female caloric intake (>2,000 kcal) and high-sugar tea/snack habits.
3. **Integrated Hypertension, Exercise & Cessation Counselling:** Pair DASH sodium-reduction counselling and structured 150-minute/week walking plans with routine smoking and alcohol cessation support during every diabetic clinic visit.

#### 5.3.2 Isiolo County Department of Health & Community Health Promoters (CHPs)
1. **Seasonal ASAL Food-Substitution Guides:** Develop county nutrition leaflets highlighting affordable, drought-resilient local sources of fibre and omega-3/plant protein (indigenous greens, beans, pigeon peas, groundnuts, chia/flax/sunflower oils, and dried *omena* fish where available) to counter dry-season shortages.
2. **Family-Inclusive Home Nutrition Outreach:** Engage CHPs to counsel spouses and household cooks during home visits so entire families adopt healthier shared whole-grain, low-sugar, low-oil cooking—eliminating the 63.1% burden of separate meal preparation.

#### 5.3.3 T2DM Patients and Peer Support Groups
1. **Clinic-Based Diabetes Peer Support Circles:** Establish patient-led peer support groups at ICRH to share practical budgeting tips, batch-cooking strategies, and strategies for navigating social gatherings without glycaemic relapse.`
  );

  add(
    "ch5.further_research",
    "5.4 Recommendations for Further Studies",
    `Future clinical nutrition and public health researchers in Isiolo County and similar Kenyan ASAL settings should explore three priority areas:
1. **HbA1c-Anchored Longitudinal Intervention Studies:** Evaluate 6-month changes in glycated haemoglobin (HbA1c) and PDAQ adherence following standardized multidisciplinary plate-method counselling and family engagement at ICRH.
2. **Quantitative Micronutrient & Glycaemic Load Profiling:** Conduct multi-day weighed food records across wet and dry seasons in Isiolo to quantify exact seasonal shifts in fibre, sodium, and glycaemic load among agro-pastoral T2DM households.
3. **Community-Based Screening of Undiagnosed Diabetes:** Investigate undiagnosed T2DM and pre-diabetes prevalence across rural Isiolo sub-counties to complement hospital-clinic findings.`
  );

  // ==================== REFERENCES (APA 7TH EDITION) ====================
  add(
    "references",
    "References (APA 7th Edition)",
    `Agrawal, S. (2015). Frequency of food consumption and self-reported diabetes among adult men and women in India: A large scale nationally representative cross-sectional study. *Journal of Diabetes & Metabolism*, *6*(1), Article 1000474. https://doi.org/10.4172/2155-6156.1000474

Ajala, O., English, P., & Pinkney, J. (2013). Systematic review and meta-analysis of different dietary approaches to the management of type 2 diabetes. *The American Journal of Clinical Nutrition*, *97*(3), 505–516.

Albright, A. (2012). The National Diabetes Prevention Program: From research to reality. *Diabetes Care and Education Newsletter*, *33*(4), 4–7.

Alhariri, A., Daud, F., Almaiman, A., Ayesh, S., & Saghir, M. (2017). Factors associated with adherence to diet and exercise among type 2 diabetes patients in Hodeidah City, Yemen. *Diabetes Management*, *7*(3), 264–271.

Al-Rasheedi, A. A. (2015). Glycemic control among patients with type 2 diabetes mellitus in countries of Arabic Gulf. *International Journal of Health Sciences*, *9*(3), 345–350. https://doi.org/10.12816/0024701

American Diabetes Association [ADA]. (2011). Standards of medical care in diabetes—2011. *Diabetes Care*, *34*(Suppl. 1), S11–S61. https://doi.org/10.2337/dc11-S011

American Diabetes Association [ADA]. (2014). Standards of medical care in diabetes—2014. *Diabetes Care*, *37*(Suppl. 1), S14–S80.

American Diabetes Association [ADA]. (2018). Standards of medical care in diabetes—2018. *Diabetes Care*, *41*(Suppl. 1), S1–S159.

American Diabetes Association [ADA]. (2019). 5. Lifestyle management: Standards of medical care in diabetes—2019. *Diabetes Care*, *42*(Suppl. 1), S46–S60.

American Diabetes Association [ADA]. (2020). 7. Diabetes technology: Standards of medical care in diabetes—2020. *Diabetes Care*, *43*(Suppl. 1), S77–S88.

Asaad, G., Sadegian, M., Lau, R., Xu, Y., Soria-Contreras, D. C., Bell, R. C., & Chan, C. B. (2015). The reliability and validity of the Perceived Dietary Adherence Questionnaire for people with type 2 diabetes. *Nutrients*, *7*(7), 5484–5496. https://doi.org/10.3390/nu7075231

Ayele, A. A., Emiru, Y. K., Tiruneh, S. A., Ayele, B. A., Gebremariam, A. D., & Tegegn, H. G. (2018). Level of adherence to dietary recommendations and barriers among type 2 diabetic patients: A cross-sectional study in an Ethiopian hospital. *Clinical Diabetes and Endocrinology*, *4*, Article 21. https://doi.org/10.1186/s40842-018-0070-7

Bae, J. P., Lage, M. J., Mo, D., Nelson, D. R., & Hoogwerf, B. J. (2016). Obesity and glycemic control in patients with diabetes mellitus: Analysis of physician electronic health records in the US from 2009–2011. *Journal of Diabetes and Its Complications*, *30*(2), 212–220. https://doi.org/10.1016/j.jdiacomp.2015.11.016

Bandura, A. (1986). *Social foundations of thought and action: A social cognitive theory*. Prentice-Hall.

Bekele, H., Asefa, A., Getachew, B., & Belete, A. M. (2020). Barriers and strategies to lifestyle and dietary pattern interventions for prevention and management of type-2 diabetes in Africa: Systematic review. *Journal of Diabetes Research*, *2020*, Article 7948712. https://doi.org/10.1155/2020/7948712

Bell, J. A., Kivimäki, M., & Hamer, M. (2014). Metabolically healthy obesity and risk of incident type 2 diabetes: A meta-analysis of prospective cohort studies. *Obesity Reviews*, *15*(6), 504–515.

Bonger, Z., Shiferaw, S., & Tariku, E. Z. (2018). Adherence to diabetic self-care practices and its associated factors among patients with type 2 diabetes in Addis Ababa, Ethiopia. *Patient Preference and Adherence*, *12*, 963–970.

Bray, G. A. (2018). Medical nutrition therapy and lifestyle interventions in type 2 diabetes mellitus. *Endocrinology and Metabolism Clinics of North America*, *47*(1), 1–16.

Bukhsh, A., Khan, T. M., Lee, S. W. H., Lee, L. H., Chan, K. G., & Goh, B. H. (2020). Efficacy of pharmacist-based diabetes educational interventions on clinical outcomes of adults with type 2 diabetes mellitus: A network meta-analysis. *Therapeutic Advances in Endocrinology and Metabolism*, *11*, 1–16.

Canadian Diabetes Association [CDA]. (2013). Clinical practice guidelines for the prevention and management of diabetes in Canada: Nutrition therapy. *Canadian Journal of Diabetes*, *37*(Suppl. 1), S45–S55.

Chen, L., Magliano, D. J., & Zimmet, P. Z. (2022). The worldwide epidemiology of type 2 diabetes mellitus—Present and future perspectives. *Nature Reviews Endocrinology*, *8*(4), 228–236.

Chiniwala, N., & Jabbour, S. (2011). Management of diabetes mellitus in the elderly. *Current Opinion in Endocrinology, Diabetes and Obesity*, *18*(2), 148–152.

Chiwanga, F. S., & Njelekela, M. A. (2015). Diabetic foot: Prevalence, knowledge, and foot self-care practices among diabetic patients in Dar es Salaam, Tanzania—A cross-sectional study. *Journal of Foot and Ankle Research*, *8*, Article 20.

Colberg, S. R., Sigal, R. J., Yardley, J. E., Riddell, M. C., Dunstan, D. W., Dempsey, P. C., Horton, E. S., Castorino, K., & Tate, D. F. (2016). Physical activity/exercise and diabetes: A position statement of the American Diabetes Association. *Diabetes Care*, *39*(11), 2065–2079.

Cunningham, M. A. (2022). Insulin therapy in type 2 diabetes: Initiation and titration strategies. *Clinical Diabetes*, *40*(2), 145–154.

Deacon, C. F. (2020). Dipeptidyl peptidase 4 inhibitors in the treatment of type 2 diabetes mellitus. *Nature Reviews Endocrinology*, *16*(11), 642–653.

Dedefa, M. G., Abate, A. T., Soboka, B. G., & Korsa, A. T. (2019). Self-care practices regarding diabetes among diabetic patients in West Ethiopia. *BMC Research Notes*, *12*, Article 212.

Dehdari, L., & Dehdari, T. (2019). The determinants of anti-diabetic medication adherence based on the experiences of patients with type 2 diabetes. *Archives of Public Health*, *77*, Article 21.

De Koning, L., Chiuve, S. E., Fung, T. T., Willett, W. C., Rimm, E. B., & Hu, F. B. (2011). Diet-quality scores and the risk of type 2 diabetes in men. *Diabetes Care*, *34*(5), 1150–1156.

Ebrahim, Z., De Villiers, A., & Ahmed, T. (2014). Factors influencing adherence to dietary guidelines: A qualitative study on the experiences of patients with type 2 diabetes attending a clinic in Cape Town. *Journal of Endocrinology, Metabolism and Diabetes of South Africa*, *19*(2), 76–84.

Eggleton, J. S., & Jialal, I. (2022). Thiazolidinediones. *StatPearls*. StatPearls Publishing.

Elmadfa, I., & Meyer, A. L. (2014). Developing suitable methods of nutritional status assessment: A continuous challenge. *Advances in Nutrition*, *5*(5), 590S–598S.

Esposito, K., Maiorino, M. I., Ceriello, A., & Giugliano, D. (2010). Prevention and control of type 2 diabetes by Mediterranean diet: A systematic review. *Diabetes Research and Clinical Practice*, *89*(2), 97–102.

Estruch, R., Ros, E., Salas-Salvadó, J., Covas, M. I., Corella, D., Arós, F., Gómez-Gracia, E., Ruiz-Gutiérrez, V., Fiol, M., Lapetra, J., Lamuela-Raventos, R. M., Serra-Majem, L., Pintó, X., Basora, J., Muñoz, M. A., Sorlí, J. V., Martínez, J. A., Fitó, M., Gea, A., ... Martínez-González, M. A. (2019). Primary prevention of cardiovascular disease with a Mediterranean diet supplemented with extra-virgin olive oil or nuts. *New England Journal of Medicine*, *378*(25), e34.

Evert, A. B., Boucher, J. L., Cypress, M., Dunbar, S. A., Franz, M. J., Mayer-Davis, E. J., Neumiller, J. J., Nwankwo, R., Verdi, C. L., Urbanski, P., & Yancy, W. S., Jr. (2013). Nutrition therapy recommendations for the management of adults with diabetes. *Diabetes Care*, *36*(11), 3821–3842.

Ewers, B., Trolle, E., Jacobsen, S. S., Vististen, D., Almdal, T. P., Vilsbøll, T., & Bruun, J. M. (2021). Dietary habits and adherence to dietary recommendations in patients with type 1 and type 2 diabetes compared with the general population in Denmark. *British Journal of Nutrition*, *121*(12), 1403–1415.

Ganiyu, A. B., Mabuza, L. H., Malete, N. H., Govender, I., & Ogunbanjo, G. A. (2013). Non-adherence to diet and exercise recommendations amongst patients with type 2 diabetes mellitus attending Extension II Clinic in Gaborone, Botswana. *African Journal of Primary Health Care & Family Medicine*, *5*(1), Article 457.

Gayol, M., et al. (2022). Pathophysiological mechanisms of insulin resistance and type 2 diabetes mellitus. *International Journal of Molecular Sciences*, *23*(5), 2541–2558.

Ghimire, S. (2017). Barriers to diet and exercise among Nepalese type 2 diabetic patients. *International Scholarly Research Notices*, *2017*, Article 1273084.

Gray, A., Threlkeld, R. J., & Feingold, K. R. (2015). Nutritional recommendations for individuals with diabetes. *Endotext*. MDText.com.

Guariguata, L., Whiting, D. R., Hambleton, I., Beagley, J., Linnenkamp, U., & Shaw, J. E. (2014). Global estimates of diabetes prevalence for 2013 and projections for 2035. *Diabetes Research and Clinical Practice*, *103*(2), 137–149.

Gurmu, Y., & Teni, F. S. (2014). Knowledge, attitude and practice of dietary management among diabetic patients attending outpatient clinic at Felege Hiwot Referral Hospital, Ethiopia. *Journal of Diabetes & Metabolism*, *5*(7), 1–6.

Ha, N. T., Duy, N. H., Le, N. H., Khanal, V., & Moorin, R. (2019). Quality of life among people living with hypertension and diabetes in rural Vietnam. *BMC Public Health*, *14*, Article 833.

Habte, T. Y., & Krawinkel, M. (2016). Dietary diversity score: A measure of nutritional adequacy or an indicator of healthy diet? *Journal of Nutrition and Health Sciences*, *3*(3), Article 303.

Harris-Fry, H., Azad, K., Kuddus, A., Shaha, S., Nahar, B., Hossen, M., Younes, L., Costello, A., & Fottrell, E. (2015). Socio-economic determinants of household food security and women's dietary diversity in rural Bangladesh: A cross-sectional study. *Journal of Health, Population and Nutrition*, *33*, Article 2.

International Diabetes Federation [IDF]. (2012). *IDF diabetes atlas* (5th ed.). International Diabetes Federation.

International Diabetes Federation [IDF]. (2021). *IDF diabetes atlas* (10th ed.). International Diabetes Federation.

Inzucchi, S. E., Bergenstal, R. M., Buse, J. B., Diamant, M., Ferrannini, E., Nauck, M., Peters, A. L., Tsapas, A., Wender, R., & Matthews, D. R. (2015). Management of hyperglycemia in type 2 diabetes, 2015: A patient-centered approach. *Diabetes Care*, *38*(1), 140–149.

Jaworski, M., Panczyk, M., Cedro, M., & Kucharska, A. (2018). Adherence to dietary recommendations in diabetes mellitus: Disease acceptance as a potential mediator. *Patient Preference and Adherence*, *12*, 163–174.

Jepkemoi, S., Karani, A. K., & Chege, M. (2018). Factors influencing adherence to dietary therapy among patients with type 2 diabetes mellitus attending Moi Teaching and Referral Hospital, Kenya. *East African Medical Journal*, *95*(6), 1620–1629.

Ji, M., Ren, D., Dunbar-Jacob, J., Gary-Webb, T. L., & Erlen, J. A. (2020). Self-management behaviors, glycemic control, and metabolic syndrome in type 2 diabetes. *Nursing Research*, *69*(2), E9–E17.

Joshi, S. R. (2015). Diabetes care in India. *Annals of Global Health*, *81*(6), 830–838.

Kaku, K. (2010). Pathophysiology of type 2 diabetes and its treatment policy. *Japan Medical Association Journal*, *53*(1), 41–46.

Kathomi, C. (2018). *Glycemic control and adherence to dietary and lifestyle recommendations among type 2 diabetic patients attending outpatient clinic in Meru County, Kenya* [Master's thesis, Kenyatta University].

Klisiewicz, A. M., & Huddle, K. R. (2011). Cardiovascular mortality in patients with type 2 diabetes mellitus. *South African Medical Journal*, *101*(6), 382–385.

Kothari, C. R. (2017). *Research methodology: Methods and techniques* (3rd ed.). New Age International Publishers.

Kumar, A., et al. (2016). Availability and consumption patterns of fish and omega-3 fatty acids in semi-arid agricultural communities. *Food Security*, *8*(4), 765–778.

Ley, S. H., Hamdy, O., Mohan, V., & Hu, F. B. (2014). Prevention and management of type 2 diabetes: Dietary components and nutritional strategies. *The Lancet*, *383*(9933), 1999–2007.

Maddatu, J., Anderson-Baucum, E., & Evans-Molina, C. (2017). Smoking and the risk of type 2 diabetes. *Translational Research*, *184*, 101–107.

Mahmood, A., et al. (2020). Perceived dietary adherence and its correlates among adult patients with type 2 diabetes mellitus. *Journal of Clinical Nutrition & Dietetics*, *6*(3), 1–8.

Mahmood, F., et al. (2022). Dietary awareness and perceived barriers among type 2 diabetes clinic attendees. *Diabetes & Metabolic Syndrome: Clinical Research & Reviews*, *16*(2), Article 102412.

Marinho, F. S., Moram, C. B. M., Rodrigues, P. C., Leite, N. C., Salles, G. F., & Cardoso, C. R. L. (2018). Treatment adherence and its associated factors in patients with type 2 diabetes: Results from the Rio de Janeiro Type 2 Diabetes Cohort Study. *Journal of Diabetes Research*, *2018*, Article 8970196.

Masuda, T. (2013). Energy balance and weight control in medical nutrition therapy for type 2 diabetes. *Journal of Nutritional Science and Vitaminology*, *59*(Suppl.), S25–S28.

McLeroy, K. R., Bibeau, D., Steckler, A., & Glanz, K. (1988). An ecological perspective on health promotion programs. *Health Education Quarterly*, *15*(4), 351–377.

Mekonnen, C. K., Ferede, Y. M., & Abate, H. K. (2021). Magnitude and determinants of dietary non-adherence among type 2 diabetic patients in Ethiopia. *Diabetes, Metabolic Syndrome and Obesity*, *14*, 1421–1431.

Memon, R., et al. (2021). Comparative pharmacology of oral hypoglycaemic agents in type 2 diabetes mellitus. *Cureus*, *13*(8), e17392.

Ministry of Health [MOH]. (2010). *Kenya national clinical nutrition and dietetics reference manual*. Government of Kenya.

Ministry of Health [MOH]. (2013). *Kenya national diabetes educators manual (KNDEM) and county NCD prevalence report*. Government of Kenya.

Ministry of Health [MOH]. (2018). *National clinical guidelines for management of diabetes mellitus* (2nd ed.). Government of Kenya.

Mirahmadizadeh, A., Khorshidsavar, H., Seif, M., & Sharifi, M. H. (2017). Adherence to medication, diet and physical activity and the associated factors amongst patients with type 2 diabetes. *Diabetes Therapy*, *11*(2), 479–494.

Mirahmadizadeh, A., et al. (2020). Determinants of self-care and dietary compliance in adult type 2 diabetes. *Primary Care Diabetes*, *14*(4), 365–372.

Mohammed, M. A., & Sharew, N. T. (2019). Adherence to dietary recommendation and associated factors among diabetic patients in Ethiopian teaching hospitals. *Pan African Medical Journal*, *33*, Article 260.

Muga, R. O. (2018). *Dietary adherence and glycaemic control among type 2 diabetic patients attending Kenyan referral hospitals* [Master's thesis, University of Nairobi].

Mugenda, O. M., & Mugenda, A. G. (2003). *Research methods: Quantitative and qualitative approaches*. Acts Press.

Mugenda, A. G. (2008). *Social science research: Theory and principles*. Applied Research and Training Services.

Mujuni, D. (2014). *Barriers to dietary and physical activity adherence among type 2 diabetic patients in Uganda* [Master's thesis, Makerere University].

Musee, C. N., Omondi, D. O., & Othuon, L. (2018). Dietary counseling and glycaemic control among type 2 diabetic patients attending outpatient clinics in Kenya. *African Journal of Health Sciences*, *31*(2), 112–121.

Mutz, D. C., & Pemantle, R. (2015). Standards for experimental and target population research in social and health sciences. *Journal of Experimental Political Science*, *2*(2), 192–215.

Olokoba, A. B., Obateru, O. A., & Olokoba, L. B. (2012). Type 2 diabetes mellitus: A review of current trends. *Oman Medical Journal*, *27*(4), 269–273.

Otiato, J., et al. (2016). Sample size adjustment for non-response in Kenyan hospital cross-sectional surveys. *East African Journal of Public Health*, *13*(1), 45–52.

Parajuli, J., Saleh, F., Thapa, N., & Ali, L. (2014). Factors associated with nonadherence to diet and physical activity among Nepalese type 2 diabetes patients: A cross-sectional study. *BMC Research Notes*, *7*, Article 758.

Petrie, J. R., Guzik, T. J., & Touyz, R. M. (2018). Diabetes, hypertension, and cardiovascular disease: Clinical insights and vascular mechanisms. *Canadian Journal of Cardiology*, *34*(5), 575–584.

Powell, T. M., et al. (2012). Visceral adiposity, insulin resistance, and cardiometabolic risk. *Circulation*, *125*(9), 1134–1144.

Powers, M. A., Bardsley, J., Cypress, M., Duker, P., Funnell, M. M., Fischl, A. H., Maryniuk, M. D., Siminerio, L., & Vivian, E. (2017). Diabetes self-management education and support in type 2 diabetes: A joint position statement of the ADA, AADE, and AND. *The Diabetes Educator*, *43*(1), 40–53.

Reynolds, A. N., Akerman, A. P., & Mann, J. (2020). Dietary fibre and whole grains in diabetes management: Systematic review and meta-analyses. *PLoS Medicine*, *17*(3), e1003053.

Rezaei, M., Valiee, S., Tahan, M., Ebtekar, F., & Gheshlagh, R. G. (2019). Barriers of medication adherence in patients with type-2 diabetes: A qualitative study. *Diabetes, Metabolic Syndrome and Obesity*, *12*, 1095–1104.

Rosenstock, I. M. (1974). Historical origins of the Health Belief Model. *Health Education Monographs*, *2*(4), 328–335.

Ruszkiewicz, K., Jagielski, P., & Traczyk, I. (2020). Glycemic control and awareness among patients with type 2 diabetes. *Roczniki Państwowego Zakładu Higieny*, *71*(2), 191–200.

Salas-Salvadó, J., Bulló, M., Babio, N., Martínez-González, M. Á., Ibarrola-Jurado, N., Basora, J., Estruch, R., Covas, M. I., Corella, D., Arós, F., Ruiz-Gutiérrez, V., & Ros, E. (2011). Reduction in the incidence of type 2 diabetes with the Mediterranean diet: Results of the PREDIMED-Reus nutrition intervention randomized trial. *Diabetes Care*, *34*(1), 14–19.

Seaquist, E. R., et al. (2016). Transitioning to insulin therapy in poorly controlled type 2 diabetes mellitus. *Diabetes Care*, *39*(7), 1120–1129.

Shaw, J. E., Sicree, R. A., & Zimmet, P. Z. (2010). Global estimates of the prevalence of diabetes for 2010 and 2030. *Diabetes Research and Clinical Practice*, *87*(1), 4–14.

Stonehouse, A. H., et al. (2011). Incretin-based therapies and GLP-1/DPP-4 modulation in type 2 diabetes. *Journal of Clinical Endocrinology & Metabolism*, *96*(5), 1245–1255.

Taylor, R., & Holman, R. R. (2015). Normal weight individuals who develop type 2 diabetes: The personal fat threshold. *Clinical Science*, *128*(7), 405–410.

Tientcheu, D. (2018). Marital and family support in dietary self-management among African adults with type 2 diabetes. *Journal of Diabetes Nursing*, *22*(3), 89–95.

Tiruneh, S. A., Ayele, A. A., Emiru, Y. K., Tegegn, H. G., Ayele, B. A., Engidaw, M. T., & Gebremariam, A. D. (2019). Factors influencing diabetes self-care practice among type 2 diabetes patients attending diabetic care follow up at an Ethiopian General Hospital, 2018. *Journal of Diabetes & Metabolic Disorders*, *18*, 193–201.

Tonstad, S., Butler, T., Yan, R., & Fraser, G. E. (2014). Type of vegetarian diet, body weight, and prevalence of type 2 diabetes. *Diabetes Care*, *32*(5), 791–796.

Vijayan, P., et al. (2018). Socioeconomic barriers and culinary time constraints in type 2 diabetes dietary compliance. *International Journal of Community Medicine and Public Health*, *5*(9), 3920–3926.

Weickert, M. O. (2012). What dietary modification best improves insulin sensitivity and why? *Clinical Endocrinology*, *77*(4), 508–512.

Wijitcharoen, K., et al. (2016). Relationship between dietary knowledge and actual dietary adherence among patients with type 2 diabetes. *Asia Pacific Journal of Clinical Nutrition*, *25*(3), 512–519.

World Health Organization [WHO]. (2016). *Global report on diabetes*. World Health Organization.

Zaki, K., et al. (2020). Prevalence and determinants of hypertension among type 2 diabetic patients attending outpatient clinics. *Clinical Hypertension*, *26*, Article 14.`
  );

  // ==================== APPENDICES ====================
  add(
    "app.datasources",
    "Appendix I: Project Work Plan and Budget Breakdown (KES)",
    `#### Appendix IA: Research Implementation Work Plan (2026)
| Research Phase / Activity | Scheduled Timeline (2026) | Key Output / Deliverable |
| :--- | :--- | :--- |
| Topic Selection, Proposal Writing & Instrument Design | September (Weeks 1–2) | Approved Research Proposal & Adapted PDAQ / KII / FGD Tools |
| Pilot Testing (*n* = 15) & Hospital Clearance | September (Weeks 3–4) | Reliability Verification & ICRH Administrative Authorization |
| Patient Surveys (*n* = 141), 5 FGDs & 15 KIIs | October (Weeks 1–4) | Completed Questionnaires, Anthropometry, Blood Glucose & Transcripts |
| SPSS Data Entry, Statistical Analysis & Triangulation | November (Weeks 1–2) | Cleaned Dataset, Descriptive/Chi-Square Tables & Thematic Matrices |
| Final Report Compilation, Supervisor Review & KNEC Binding | November (Weeks 3–4) | Bound KNEC Diploma Research Project Report for Submission |

#### Appendix IB: Itemized Research Project Budget (KES)
| Budget Item | Cost Basis / Justification | Amount (KES) |
| :--- | :--- | ---: |
| Stationery, Printing & Questionnaire Production | 165 questionnaires, consent forms, FGD & KII guides | 3,200 |
| Pilot Testing & Portion Visual Aids | Food models/household measure charts & pre-test copies | 1,800 |
| FGD Logistics & Audio Documentation | Refreshments/venue coordination for 5 patient FGDs | 3,500 |
| SPSS Data Entry & Statistical Analysis | Coding, database cleaning & statistical outputs | 3,000 |
| Local Transport & Communication (Isiolo) | Daily transit to Isiolo County Referral Hospital clinic | 2,500 |
| Final Report Printing & Hardcover Binding | Examination & institutional bound KNEC copies | 2,800 |
| Contingency Reserve (~10%) | Unforeseen fieldwork & printing adjustments | 1,700 |
| **TOTAL RESEARCH BUDGET** | **Self-Funded Student Clinical Study** | **18,500** |`
  );

  add(
    "app.workplan",
    "Appendix II: Structured Patient Questionnaire (PDAQ, 24-Hr Recall & Clinical Record)",
    `### CONFIDENTIAL CLINICAL NUTRITION RESEARCH QUESTIONNAIRE
**Instructions:** Record responses accurately using tick marks [X] or numerical entries. Do not write the respondent's name or hospital file number. All information is confidential and used strictly for academic nutrition research.

#### Section A — Socio-Demographic Characteristics
1. **Gender:** [ ] Female  [ ] Male
2. **Age Bracket (Years):** [ ] 21–40  [ ] 41–60  [ ] Above 60
3. **Marital Status:** [ ] Single  [ ] Married  [ ] Separated / Widowed / Divorced
4. **Estimated Monthly Household Income (KES):** [ ] Below 20,000  [ ] 20,001 – 40,000  [ ] Above 40,000
5. **Highest Level of Education:** [ ] No formal / Primary  [ ] Secondary  [ ] Tertiary / Post-secondary
6. **Primary Occupation:** [ ] Farming / Agro-pastoralism  [ ] Trader / Business  [ ] Salaried / Other
7. **Total Household Size (Number of persons eating from same kitchen):** ________ persons

#### Section B — Dietary Awareness & Health Counselling
8. Have you received dietary counselling from a nutritionist, doctor, or nurse at this clinic? [ ] Yes  [ ] No
9. Do you believe following dietary recommendations helps control your blood glucose? [ ] Yes  [ ] No
10. Can you correctly identify recommended diabetic staples (e.g., whole-milled maize, arrowroots, sweet potatoes, leafy vegetables) and restricted sugary foods? [ ] Aware  [ ] Unaware

#### Section C — Perceived Dietary Adherence Questionnaire (PDAQ) & 24-Hour Dietary Recall (Days/Week: 0–7)
11. How many meals do you normally consume per day? ________ meals/day
12. On how many of the last **7 days** did you follow a healthful eating plan? [0–7]: ______
13. On how many of the last **7 days** did you eat the recommended number of **fruits and vegetables**? [0–7]: ______
14. On how many of the last **7 days** did you eat **carbohydrate-containing foods with a low glycaemic index** (e.g., whole grains, legumes, arrowroots)? [0–7]: ______
15. On how many of the last **7 days** did you eat **foods high in sugar** (cakes, sodas, sweetened tea, sweets)? [0–7]: ______
16. On how many of the last **7 days** did you eat **foods high in fibre** (whole cereals, beans, green vegetables)? [0–7]: ______
17. On how many of the last **7 days** did you space **carbohydrates evenly throughout the day**? [0–7]: ______
18. On how many of the last **7 days** did you eat **fish or other omega-3-rich foods**? [0–7]: ______
19. On how many of the last **7 days** did you eat foods prepared with **healthy unsaturated oils** (canola, olive, sunflower)? [0–7]: ______
20. **24-Hour Dietary Recall Total Estimated Energy Intake:** ____________ kcal/day
21. **Primary Perceived Barriers to Dietary Adherence:** [ ] Cooking time constraints  [ ] High food cost  [ ] Seasonal food scarcity  [ ] Family resistance  [ ] Social events / eating out

#### Section D — Behavioural, Comorbidity, Self-Care & Clinical Measurements
22. **Regular Physical Exercise (>=150 min/week):** [ ] Yes  [ ] No
23. **Tobacco Smoking:** [ ] Yes  [ ] No  |  **Alcohol Consumption:** [ ] Yes  [ ] No
24. **Family History of Diabetes:** [ ] Yes  [ ] No  |  **Duration with T2DM:** ________ years
25. **Diagnosed Comorbidities:** [ ] Hypertension  [ ] Renal/Cardiac disease  [ ] None
26. **Self-Care Practices:** Blood glucose self-monitoring [ ] Yes [ ] No | Medication adherence [ ] Yes [ ] No | Periodic clinic check-ups [ ] Yes [ ] No
27. **Clinical Anthropometry & Glycaemia:** Weight: ______ kg | Height: ______ m | BMI: ______ kg/m² | Blood Glucose: ______ mmol/L`
  );

  add(
    "app.budget",
    "Appendix III: Focus Group Discussion (FGD) and Key Informant Interview (KII) Guides",
    `### PART A: PATIENT FOCUS GROUP DISCUSSION (FGD) GUIDE
**Facilitator Instructions:** Conduct 5 homogeneous sessions (up to 10 T2DM patients per group). Ensure voluntary consent before audio recording.
1. What specific dietary advice have you received at the Isiolo County Referral Hospital Diabetic Clinic regarding staple flours, root crops, vegetables, and fruits?
2. Have you ever received differing or confusing dietary messages from different health workers? Please share examples.
3. What everyday challenges do you encounter at home—such as food cost, dry-season scarcity, cooking time, or family meal preferences—when trying to follow the recommended diabetic diet?
4. How do social gatherings, cultural celebrations, or eating away from home affect your blood sugar control?
5. What practical changes in clinic counselling, meal planning guides, or community support would help you adhere better to your diet?

---

### PART B: MULTIDISCIPLINARY KEY INFORMANT INTERVIEW (KII) GUIDE
**Target Informants:** 3 Clinical Nutritionists, 4 Medical Doctors, 6 Diabetic Clinic Nurses, and 2 Hospital Pharmacists (n = 15).
1. **Nutritionists:** From your clinical practice, what are the most common dietary misconceptions, portion errors, and seasonal food barriers among T2DM patients in Isiolo County?
2. **Doctors:** How do patients' dietary non-adherence and comorbid conditions (such as hypertension and obesity) affect fasting blood glucose patterns and treatment escalation?
3. **Nurses:** What day-to-day patient education, clinic waiting-time, or self-care adherence barriers do you observe during routine outpatient diabetic follow-ups?
4. **Pharmacists:** How do dietary patterns, meal timing, alcohol use, and smoking interact with oral hypoglycaemic agents and insulin adherence among clinic patients?
5. **All Informants:** What multidisciplinary strategies can standardize nutrition messaging and strengthen glycaemic control at Isiolo County Referral Hospital?`
  );

  return sections;
}
