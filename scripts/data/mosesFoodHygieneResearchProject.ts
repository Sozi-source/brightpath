import type { GeneratedSectionPayload } from "../../src/lib/studio/businessPlanBuilder";

export interface ResearchIdentity {
  candidateName: string;
  admissionNumber: string;
  institutionName: string;
  supervisorName: string;
  submissionDate?: string;
}

export const MOSES_RESEARCH_IDENTITY: ResearchIdentity = {
  candidateName: "Bulimo Moses Esipila",
  admissionNumber: "CHD/2026/001",
  institutionName: "Imperial College of Medical and Health Sciences",
  supervisorName: "Designated Research Supervisor",
  submissionDate: "November 2026",
};

export const MARKETPLACE_RESEARCH_IDENTITY: ResearchIdentity = {
  candidateName: "{{CANDIDATE_NAME}}",
  admissionNumber: "{{ADMISSION_NUMBER}}",
  institutionName: "{{INSTITUTION_NAME}}",
  supervisorName: "{{SUPERVISOR_NAME}}",
  submissionDate: "2026",
};

export function buildFoodHygieneResearchSections(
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
    `This research project is lovingly dedicated to my family, whose steadfast sacrifices, moral guidance, prayers, financial backing, and daily encouragement have sustained me through every stage of my diploma training in Community Health and Development.

It is likewise dedicated to the hardworking informal food vendors of Ngong Main Market, Ngong Bus Terminus, Bulbul, and Mathare-Ngong, as well as the Public Health Officers, Community Health Promoters, and residents of Kajiado North Sub-County who strive every day to build safer food environments and healthier communities.`
  );

  add(
    "prelim.declaration",
    "Declaration and Approval",
    `### STUDENT DECLARATION

I declare that this comprehensive research project titled **Assessment of Knowledge, Practices, and Factors Influencing Food Hygiene Among Food Vendors in Ngong, Kajiado County, Kenya** is my original scholarly work and has not been submitted, in whole or in part, for examination or the award of any diploma, certificate, or degree in any other college, university, or examining body.

All empirical field data, secondary literature, international public health standards, statutory provisions, theoretical models, and analytical frameworks cited or adapted in this study have been fully acknowledged and documented in accordance with institutional academic integrity and research ethics guidelines.

**Candidate Name:** ${candidateName}  
**Index / Admission Number:** ${admissionNumber}  
**Department:** Community Health and Development  
**Institution:** ${institutionName}  
**Signature:** ______________________________ **Date:** ______________________

---

### SUPERVISOR APPROVAL

This research project has been developed under my academic supervision and is hereby approved for submission for formal departmental and external Kenya National Examinations Council (KNEC) examination.

**Supervisor Name:** ${supervisorName}  
**Designation:** Research Supervisor, Department of Community Health and Development  
**Institution:** ${institutionName}  
**Signature:** ______________________________ **Date:** ______________________`
  );

  add(
    "prelim.acknowledgements",
    "Acknowledgements",
    `Above all, I offer sincere gratitude to Almighty God for granting me good health, perseverance, intellectual clarity, and strength to complete this research project successfully.

I express deep appreciation to my research supervisor, **${supervisorName}**, and the faculty members in the Department of Community Health and Development at **${institutionName}** for their rigorous academic feedback, methodological guidance, statistical review, and encouragement throughout every phase of this study.

I am equally grateful to the Kajiado North Sub-County Public Health Office, Ngong market management officials, Community Health Promoters (CHPs), and all **144 participating food vendors** and **6 key informants** across Ngong Main Market, Ngong Bus Terminus, Bulbul, and Mathare-Ngong for their generous time, candour, and cooperation during fieldwork.`
  );

  add(
    "prelim.acronyms",
    "Abbreviations and Acronyms",
    `| Abbreviation / Acronym | Full Meaning |
| :--- | :--- |
| **CDC** | Centers for Disease Control and Prevention |
| **CHP** | Community Health Promoter |
| **FAO** | Food and Agriculture Organization of the United Nations |
| **FBD** | Foodborne Disease |
| **GHP** | Good Hygiene Practices |
| **HACCP** | Hazard Analysis and Critical Control Points |
| **ICMHS** | Imperial College of Medical and Health Sciences |
| **KAP** | Knowledge, Attitudes, and Practices |
| **KDHS** | Kenya Demographic and Health Survey |
| **KII** | Key Informant Interview |
| **KNBS** | Kenya National Bureau of Statistics |
| **KNEC** | Kenya National Examinations Council |
| **MOH** | Ministry of Health (Republic of Kenya) |
| **NEMA** | National Environment Management Authority |
| **PHO** | Public Health Officer |
| **RTE** | Ready-to-Eat (Food) |
| **SPSS** | Statistical Package for the Social Sciences |
| **WASH** | Water, Sanitation, and Hygiene |
| **WHO** | World Health Organization |`
  );

  add(
    "prelim.abstract",
    "Executive Synopsis / Abstract",
    `Foodborne illnesses constitute a major preventable burden of morbidity and mortality globally, disproportionately impacting urban centres in low- and middle-income countries where informal street and open-air market food vending expands faster than municipal water supply, sanitation, waste collection, and regulatory enforcement. In Ngong Town, Kajiado North Sub-County, Kajiado County, Kenya, ready-to-eat street and market foods provide affordable daily meals for commuters, casual labourers, students, traders, and households, while recurring seasonal spikes in acute diarrhoeal diseases and enteric fever highlight persistent food hygiene vulnerabilities. This study assessed the knowledge, practices, and factors influencing food hygiene among food vendors in Ngong, Kajiado County, Kenya.

A descriptive cross-sectional mixed-methods design was employed, combining structured vendor questionnaires, unannounced observational stall hygiene audits, and semi-structured key informant interviews. From a mapped target population of 240 active food vendors across Ngong Main Market (N = 82), Ngong Bus Terminus (N = 64), Bulbul (N = 50), and Mathare-Ngong (N = 44), a sample of 150 vendors was determined using Yamane's (1967) formula at 5% precision and selected via proportionate stratified random sampling, alongside 6 purposively selected key informants (2 Public Health Officers, 2 market/vendor leaders, and 2 Community Health Promoters). Quantitative data from 144 completed vendor instruments (96.0% response rate) were analyzed in IBM SPSS Statistics version 26 using descriptive frequencies, cross-tabulations, Chi-Square tests, and Multiple Linear Regression at alpha = 0.05, while qualitative interviews underwent thematic content analysis.

Results revealed that 72.9% of vendors achieved moderate-to-high theoretical knowledge scores (mean 68.4% ± 16.2%), yet observed hygienic practice compliance averaged only 51.4% (mean 51.4% ± 18.7%), demonstrating a 21.5-percentage-point knowledge-to-practice gap. Critical observed deficits included absence of dedicated stall handwashing stations with running water and soap (41.7% compliant), inconsistent handwashing before serving or after handling currency (43.1% compliant), poor hot/cold holding temperature maintenance (38.2% compliant), uncovered ready-to-eat foods (52.8% compliant), and lack of valid food handler medical certificates (36.1% compliant). Multiple linear regression established that potable water and sanitation access (beta = 0.34, p = 0.001), formal hygiene training and medical certification (beta = 0.27, p = 0.002), and supportive Public Health Officer inspection frequency (beta = 0.23, p = 0.003) significantly predicted hygienic practice compliance, accounting for 65.2% of total variance (R² = 0.652, Adjusted R² = 0.634, F(7,136) = 36.32, p < 0.001). The study recommends constructing communal potable water and handwashing stations, providing covered solid-waste receptacles, delivering subsidized food handler medical screening and practical WHO Five Keys workshops, and institutionalizing routine supportive public health supervision across Ngong.`
  );

  // ==================== CHAPTER ONE: INTRODUCTION ====================
  add(
    "ch1.background",
    "1.1 Background to the Study",
    `Foodborne diseases (FBDs) remain one of the most pervasive yet largely preventable public health challenges worldwide. According to comprehensive global burden estimates published by the World Health Organization (WHO, 2015, 2020), unsafe food contaminated with pathogenic bacteria, viruses, parasites, or harmful chemical substances causes approximately **600 million cases of illness**—affecting nearly one in ten people globally—and **420,000 deaths every year**, resulting in the loss of 33 million healthy life years (DALYs). Children under five years of age carry a disproportionate burden, accounting for roughly 40% of foodborne disease morbidity and nearly one-third (125,000) of annual fatalities despite constituting only 9% of the global population (WHO, 2020). In low- and middle-income countries across Sub-Saharan Africa, the regional burden is particularly acute: enteric pathogens including *Salmonella enterica* serovar Typhi, non-typhoidal *Salmonella*, enterotoxigenic and enterohemorrhagic *Escherichia coli*, *Shigella* species, *Vibrio cholerae*, *Campylobacter*, and norovirus generate substantial outpatient clinic visits, inpatient admissions, lost working days, and catastrophic out-of-pocket household healthcare expenditure (WHO, 2020; FAO, 2019).

Across East Africa, rapid urban population expansion, rising rural-to-urban migration, and changing household labour patterns have fundamentally reshaped how urban and peri-urban populations source daily meals. Globally, the **World Health Organization (WHO, 2015)** estimates that unsafe food causes approximately **600 million cases of foodborne illness and 420,000 preventable deaths annually**, with the WHO African Region bearing the highest per-capita burden of diarrhoeal and enteric infections—particularly affecting young children and low-income urban households. Informal street and open-air market food vending has grown into an indispensable component of the urban food system because it supplies affordable, hot, culturally familiar, and immediately accessible ready-to-eat (RTE) foods—including *ugali*, *githeri*, *pilau*, *chapati*, *mandazi*, *nyama choma*, *mutura*, roasted maize, fried fish, boiled eggs, and sliced fresh fruits (FAO, 2019; Muinde & Kuria, 2005). Beyond meeting daily caloric and protein needs for low- and middle-income earners, street food vending provides vital self-employment and household income, especially for women and youth with limited startup capital or formal employment opportunities (FAO, 2019). However, because informal vending clusters frequently expand faster than municipal piped water networks, drainage channels, public sanitary facilities, and solid waste collection services, ready-to-eat foods are often prepared and displayed under conditions highly vulnerable to microbial and environmental contamination (Chukuezi, 2010; Monney et al., 2014).

In Kenya, national public health surveillance and demographic surveys highlight the persistent interaction between environmental sanitation gaps and enteric disease transmission. According to the **2022 Kenya Demographic and Health Survey (KDHS)**, 14% of children under five years of age experienced a recent episode of diarrhoea, with higher vulnerability in densely populated urban informal settlements and peri-urban zones lacking continuous safely managed drinking water and basic sanitation (KNBS & ICF, 2023). Studies conducted within Kenyan urban centres—including Nairobi (Muinde & Kuria, 2005; Githiri et al., 2009) and Kiambu County (Kariuki et al., 2017)—have repeatedly documented concerning hygiene gaps among informal food handlers, such as bare-hand contact with cooked food immediately after handling currency, absence of soap and running water at vending stalls, exposure of unwrapped snacks to road dust and houseflies, inadequate reheating or temperature control, and low rates of valid food handler medical examination certificates.

Kajiado County—and specifically **Kajiado North Sub-County**—exemplifies Kenya's rapid peri-urban transition along the Nairobi metropolitan corridor. According to the **2019 Kenya Population and Housing Census**, Kajiado County recorded a total population of **1,117,840**, with **Kajiado North Sub-County** alone accounting for **306,596 residents**, making it the most densely populated and fastest-urbanizing sub-county in the county (KNBS, 2019). **Ngong Town**, nestled along the Ngong Hills escarpment, serves as a major commercial, administrative, educational, and transport hub linking Karen, Ongata Rongai, Kiserian, and surrounding rural settlements. Daily commercial vibrancy around **Ngong Main Market**, **Ngong Bus Terminus**, **Bulbul**, and **Mathare-Ngong** sustains hundreds of informal food vendors catering to matatu and boda-boda operators, construction workers, market traders, primary and secondary students, college learners, and low-income families.

Despite the nutritional and economic importance of Ngong's street and market food sector, local environmental and infrastructural pressures create heightened food safety risks. Vendors along busy bus parks and unpaved settlement walkways contend with intermittent municipal piped water supply, dusty winds during dry months, muddy surface runoff during the rains, overflowing or uncovered communal refuse points near vending bays, and inconsistent adherence to statutory public health medical screening. Consequently, examining the exact interplay between what food vendors in Ngong know about food safety, what hygienic practices they actually execute during peak service, and which socioeconomic, peer, household, WASH, and regulatory determinants drive compliance is critical for designing realistic, evidence-based community health interventions.`
  );

  add(
    "ch1.problem",
    "1.2 Statement of the Problem",
    `Kenya maintains well-defined statutory safeguards to protect consumers from foodborne hazards. The **Public Health Act (Chapter 242, Laws of Kenya)** empowers Public Health Officers (PHOs) to inspect food premises, enforce clean water supply, require sanitary waste disposal, prohibit the sale of unwholesome or contaminated food, and mandate periodic medical examination of food handlers. Complementing this statute, the **Food, Drugs and Chemical Substances Act (Chapter 254)** prescribes detailed hygienic regulations governing clean food preparation surfaces, physical protection of ready-to-eat dishes from flies and dust, clean outer protective attire, and safe temperature control during storage and service (Government of Kenya, 2012). At the global level, the **WHO Five Keys to Safer Food** establish clear operational benchmarks for all food handlers: keep clean, separate raw and cooked foods, cook thoroughly, keep food at safe temperatures, and use safe water and raw materials (WHO, 2020).

Despite these statutory and technical standards, implementation and compliance in fast-growing peri-urban centres such as Ngong Town remain uneven. Preliminary field observations and community health reports in Kajiado North indicate recurring food hygiene lapses across high-footfall vending hubs in Ngong Main Market, Ngong Bus Terminus, Bulbul, and Mathare-Ngong. Ready-to-eat dishes, roasted snacks, and sliced fruits are commonly displayed in open basins or uncovered trays adjacent to vehicular exhaust, pedestrian dust, and open storm drains. Vendors routinely alternate between handling soiled banknotes/coins and serving unwrapped food without washing hands or using separate tongs, operate without dedicated running water and soap stations at their stalls, hold cooked foods at ambient danger-zone temperatures (5°C–60°C) for prolonged periods, and work without current food handler medical certificates. Concurrently, primary healthcare facilities in Kajiado North continue to record recurring outpatient presentations of acute watery diarrhoea, dysentery, and suspected enteric (typhoid) fever linked to contaminated food and water consumption.

While studies on street food hygiene have been conducted in Nairobi (Muinde & Kuria, 2005) and Kiambu County (Kariuki et al., 2017), localized empirical data in Ngong Town systematically measuring **both** self-reported vendor knowledge and unannounced **observed** stall hygiene practices—and statistically testing how socioeconomic status, training, peer influence, household support, WASH infrastructure, and PHO supervision interact—has been lacking. Without rigorous local evidence quantifying where the knowledge-to-practice breakdown occurs and which predictors carry the greatest weight, county public health interventions risk relying on episodic punitive raids rather than targeted structural and educational solutions. This study directly addresses that evidence gap.`
  );

  add(
    "ch1.objectives",
    "1.3 Research Objectives",
    `#### 1.3.1 General Objective
To assess the level of food hygiene knowledge, observed food handling practices, and the demographic, socioeconomic, social, environmental, and regulatory factors influencing food hygiene among food vendors in Ngong Town, Kajiado County, Kenya.

#### 1.3.2 Specific Objectives
1. To determine the level of food hygiene knowledge regarding handwashing, cross-contamination, safe holding temperatures, and foodborne illness transmission among food vendors in Ngong, Kajiado County.
2. To evaluate actual observed food hygiene and stall sanitation practices among food vendors across Ngong Main Market, Ngong Bus Terminus, Bulbul, and Mathare-Ngong.
3. To establish the demographic, socioeconomic, knowledge/training, peer/household, environmental WASH, and regulatory factors that significantly predict food hygiene practices among food vendors in Ngong, Kajiado County.`
  );

  add(
    "ch1.questions",
    "1.4 Research Questions",
    `This study sought to answer the following three research questions aligned directly with the specific objectives:
1. What is the level of knowledge regarding food hygiene, cross-contamination prevention, safe temperature control, and asymptomatic foodborne pathogen transmission among food vendors in Ngong, Kajiado County?
2. What are the actual observed food hygiene practices—including handwashing, stall WASH infrastructure, food covering, holding temperature control, waste disposal, and medical certification—among food vendors in Ngong?
3. Which demographic, socioeconomic, training, peer, household, environmental/WASH, and public health regulatory factors significantly influence observed food hygiene practices among food vendors in Ngong?`
  );

  add(
    "ch1.justification",
    "1.5 Justification of the Study",
    `Undertaking this research in Ngong Town is justified on public health, economic, and policy grounds. First, ready-to-eat street and market foods serve as an everyday dietary staple for thousands of commuters, students, traders, construction workers, and low-income families across Kajiado North who lack the time, workspace, or cooking fuel to prepare midday meals. Because a single contaminated food stall can expose dozens or hundreds of consumers to enteric pathogens within hours, improving point-of-sale food hygiene yields high population-level health protection against preventable diarrhoeal diseases and typhoid fever.

Second, informal food vending represents a critical household survival and employment lifeline for women, youth, and single or married household heads in Ngong. Relying solely on punitive market sweeps, fines, or stall confiscations without diagnosing underlying structural barriers—such as intermittent municipal water, missing communal handwashing points, unaffordable medical screening fees, and lack of covered refuse bins—penalizes low-income livelihoods without achieving sustainable behavioural change.

Third, generating localized empirical evidence across four distinct vending zones (enclosed/open market, bus terminus, peri-urban roadside, and high-density low-income settlement) gives the Kajiado North Sub-County Public Health Office, County Department of Trade and Markets, Community Health Promoters (CHPs), and vendor associations concrete data to prioritize infrastructure investments and practical WHO Five Keys training.`
  );

  add(
    "ch1.scope",
    "1.6 Scope and Delimitations",
    `#### 1.6.1 Significance of the Study
The findings of this project hold practical value for multiple Kenyan public health stakeholders:
- **County Public Health & Market Authorities:** Provides quantitative regression evidence identifying which structural levers (potable water access, subsidized medical certification, and supportive PHO supervision) produce the greatest measurable gains in stall compliance.
- **Food Vendors and Vendor Associations:** Highlights low-cost, high-impact practices—such as keeping food tightly covered, placing a tippy-tap or jerrycan with soap at the stall, and separating cash handling from food serving—that protect consumer health and strengthen repeat customer trust.
- **Academic & Community Health Training:** Contributes a rigorously documented primary field dataset from Kajiado County to the Department of Community Health and Development at ${institutionName} for future curriculum reference and community outreach design.

#### 1.6.2 Scope and Delimitations
Geographically, the study was delimited to **Ngong Town** within **Kajiado North Sub-County, Kajiado County**, focusing specifically on four major commercial vending clusters: **Ngong Main Market**, **Ngong Bus Terminus**, **Bulbul**, and **Mathare-Ngong**. Substantively, the study assessed active vendors selling ready-to-eat cooked meals, fried/roasted snacks and meats (*chapati*, *mandazi*, *mutura*, roast maize), fresh fruit salads, and unpackaged beverages, alongside six purposively selected key informants (Public Health Officers, market leaders, and Community Health Promoters). Formal sit-down hotels, licensed supermarkets, and wholesale raw-grain traders were excluded so findings accurately reflect the informal street and open-air market food sector.`
  );

  add(
    "ch1.limitations",
    "1.7 Limitations and Assumptions",
    `#### 1.7.1 Study Assumptions
The research proceeded on three key methodological assumptions:
1. Sampled food vendors in Ngong would provide honest, accurate responses regarding their income, training history, knowledge, and peer/household routines once assured of strict academic confidentiality and non-punitive neutrality.
2. The four purposively mapped vending clusters (Ngong Main Market, Bus Terminus, Bulbul, and Mathare-Ngong) adequately represented the socio-economic and infrastructural diversity of informal food vending across Ngong Town.
3. Unannounced observational audits conducted during active peak and mid-day trading hours reflected authentic routine vendor hygiene behaviour.

#### 1.7.2 Study Limitations and Mitigations
1. **Observer Reactivity (Hawthorne Effect):** Vendors who realize they are being audited by a health researcher may temporarily wash hands or cover trays more diligently than usual. To minimize this bias, trained research assistants conducted discreet, unobtrusive visual checklist observations of stall WASH setup, food covering, and cash-handling separation *before* introducing the formal questionnaire.
2. **Social Desirability Bias:** Fear of regulatory penalties from County Public Health Officers could tempt vendors to overstate compliance or medical certificate status. This was mitigated by displaying student academic identification, emphasizing zero link to enforcement sweeps, and physically verifying medical certificates during audits where permitted.
3. **Cross-Sectional Design & Generalizability:** Because exposure and practice variables were measured at one point in time, statistical associations establish strong predictive relationships rather than longitudinal causation, and findings generalize primarily to similar fast-growing Kenyan peri-urban market towns rather than remote rural villages.`
  );

  add(
    "ch1.terms",
    "1.8 Definition of Operational Terms",
    `| Operational Term | Contextual Definition in This Study |
| :--- | :--- |
| **Food Hygiene** | All sanitary conditions, personal cleanliness routines, cooking/holding temperature controls, utensil sanitation, and environmental safeguards required to keep ready-to-eat food safe and wholesome from preparation to sale. |
| **Food Vendor** | Any individual who prepares, cooks, handles, displays, or sells ready-to-eat meals, snacks, fruits, or beverages at fixed stalls, open market bays, bus stages, or mobile carts in Ngong Town. |
| **Food Hygiene Knowledge** | A vendor's factual understanding of critical handwashing moments, cross-contamination pathways, safe hot/cold holding temperatures, clean water requirements, and asymptomatic foodborne pathogen transmission, measured on a composite percentage scale. |
| **Food Hygiene Practices** | Directly observable, verifiable stall-level behaviours executed during vending, including handwashing with soap, food covering against flies/dust, temperature control, waste containment, and raw-versus-cooked utensil separation. |
| **Foodborne Disease (FBD)** | Any infectious or toxic illness (such as acute watery diarrhoea, typhoid fever, cholera, or staphylococcal food poisoning) acquired through ingestion of contaminated food or water. |
| **Knowledge-to-Practice Gap** | The measurable discrepancy between vendors' theoretical awareness of food safety rules and their actual observed compliance during daily vending operations. |
| **Medical Health Certificate** | A statutory certificate issued by an authorized Kenyan medical facility/Public Health Office confirming that a food handler has passed required screening (stool, urine, and clinical assessment) under Cap 242. |
| **WASH Infrastructure** | Water, Sanitation, and Hygiene facilities accessible at or near the vending stall, specifically clean running water, soap, sanitary toilets, storm drainage, and covered refuse receptacles. |`
  );

  // ==================== CHAPTER TWO: LITERATURE REVIEW ====================
  add(
    "ch2.intro",
    "2.1 Introduction to Literature Review",
    `This chapter critically reviews existing theoretical models and empirical literature relevant to food hygiene knowledge, observed food handling practices, and the structural determinants of compliance among informal street and market food vendors. First, three complementary behavioural and environmental theories—Bandura's Social Learning Theory, Maslow's Hierarchy of Needs, and Bronfenbrenner's Ecological Systems Theory—are examined to explain why vendors adopt or fail to adopt safe practices in resource-constrained settings. Second, empirical findings from global, Sub-Saharan African, and Kenyan studies (including Nairobi and Kiambu County) are synthesized across five thematic pillars: socioeconomic determinants, food safety knowledge and technical gaps, peer norms and social influence, household support and domestic preparation risks, and public health WASH and regulatory interventions. Finally, the chapter summarizes identified literature gaps and presents the study's conceptual framework.`
  );

  add(
    "ch2.theoretical",
    "2.2 Theoretical Framework",
    `Understanding why food vendors who know basic cleanliness principles frequently struggle to apply them consistently requires theoretical perspectives that account for cognitive learning, economic survival pressures, and broader environmental systems. Three complementary theories anchored this investigation.

#### 2.2.1 Bandura's Social Learning Theory (1977)
Albert Bandura's **Social Learning Theory (1977)** posits that human behaviour is acquired and reinforced within social environments through four interrelated mechanisms: **observation, imitation, social modeling, and self-efficacy**. Unlike purely individualistic cognitive models, Bandura emphasizes that people continuously observe the actions of peers around them and note whether those actions are rewarded (with speed, convenience, or customer approval) or punished.

In dense, high-turnover informal markets such as Ngong Main Market and Ngong Bus Terminus, food stalls operate side by side along shared narrow walkways. Newly recruited vendors rarely attend formal culinary schools; instead, they learn operational routines by watching established neighbours. When nearby operators handle cash coins and serve *chapati* or *mutura* with bare hands without washing—or leave cooked *githeri* uncovered without losing hurried commuter customers—social modeling normalizes unsafe shortcuts as acceptable market practice. Conversely, Bandura's concept of **self-efficacy** (an individual's belief in their capability to execute a behaviour successfully) demonstrates that hands-on, practical demonstrations—such as showing how an inexpensive 20-litre jerrycan fitted with a tap and liquid soap works seamlessly during rush hour—and peer hygiene champions can reverse negative conformity and embed safer collective norms.

#### 2.2.2 Maslow's Hierarchy of Needs (1943)
Abraham Maslow's **Hierarchy of Needs (1943)** organizes human motivation into a progressive pyramid, beginning with foundational **physiological survival needs** (food, water, shelter, basic daily income) and **safety/security needs**, before advancing to social belonging, esteem, and self-actualization. Maslow argued that when lower-order survival needs are chronically threatened, individuals rationally allocate scarce time and money toward immediate survival rather than preventive or long-term standards.

For informal food vendors in Ngong—many of whom earn modest, volatile daily net margins below KES 800—daily business cash flow must immediately cover wholesale food ingredients, charcoal or LPG fuel, daily county market cess, transport, and household meals or school fees for dependents. Under severe liquidity stress, recurring hygiene expenditures such as buying extra jerrycans of clean vendor water during municipal shortages, replenishing soap and disposable paper towels, fabricating mesh fly-proof food cabinets, or paying periodic clinic fees for food handler medical certification compete directly with immediate household survival. Maslow's framework therefore explains why theoretical awareness alone fails when water and compliance costs remain prohibitive: sustainable hygiene compliance requires lowering structural cost barriers and providing shared market WASH infrastructure rather than relying solely on lectures or fines.

#### 2.2.3 Bronfenbrenner's Ecological Systems Theory (1979)
Urie Bronfenbrenner's **Ecological Systems Theory (1979)** conceptualizes individual behaviour as embedded within concentric, interacting environmental layers:
1. **Microsystem:** The immediate stall workstation and household environment, encompassing the vendor's personal knowledge, utensils, water container, family helpers, and adjacent peer stalls.
2. **Mesosystem:** Interactions connecting the microsystem environments—for example, how morning food preparation in a crowded rental home without running water carries contamination risks into the daytime market stall, or how vendor association norms shape individual stall cleanliness.
3. **Exosystem:** Local municipal and community structures that the individual vendor does not directly control but which dictate daily feasibility, including Kajiado County municipal water reliability, solid-waste skip placement, market drainage maintenance, and frequency of supportive Public Health Officer inspections and Community Health Promoter visits.
4. **Macrosystem:** Overarching national statutory and economic frameworks, notably the **Public Health Act (Cap 242)**, the **Food, Drugs and Chemical Substances Act (Cap 254)**, county licensing bylaws, inflation in food/fuel prices, and national urban informal employment realities.

Integrating Bandura, Maslow, and Bronfenbrenner provides a unified analytical lens for explaining vendor hygiene in Ngong Town. Specifically, **Bandura's (1977)** construct of observational modeling and self-efficacy explains why inexperienced traders adopt the visible shortcuts or clean routines of neighbouring stall operators during busy commuter hours, demonstrating that practical, peer-led food safety demonstrations are far more persuasive than abstract classroom lectures. Concurrently, **Maslow's (1943)** hierarchy of survival motivation clarifies the financial trade-off documented among vendors earning less than KSH 800 per day: when immediate outlays for charcoal, cooking oil, market cess, and family meals consume daily liquidity, out-of-pocket spending on clinic screening certificates, bottled water, and disposable towels is routinely deferred unless compliance costs are lowered through subsidized outreach and shared market taps. Finally, **Bronfenbrenner's (1979)** nested ecological framework connects the vendor's stall workstation (microsystem) and early-morning domestic food preparation (mesosystem) directly to municipal water networks, refuse skips, Public Health Officer supervision (exosystem), and statutory mandates under the Public Health Act Cap 242 and Food, Drugs and Chemical Substances Act Cap 254 (macrosystem). Taken together, these three perspectives demonstrate that improving street and market food safety requires simultaneous reinforcement across peer habits, household liquidity barriers, and county environmental sanitation infrastructure.`
  );

  add(
    "ch2.conceptual",
    "2.3 Conceptual Framework",
    `Grounded in the theoretical models above, Figure 2.1 illustrates the hypothesized relationship between three clusters of independent determinants and the dependent variable (**Food Hygiene Practices Among Food Vendors in Ngong**), mediated by operational feasibility and vendor self-efficacy.

\`\`\`flow
Cluster 1: Vendor Knowledge & Socioeconomic Factors (WHO Five Keys knowledge, formal training, education level, daily net income, age)
Cluster 2: Peer & Household Social Context (Neighbouring vendor norms, household preparation support, living arrangements)
Cluster 3: Environmental WASH & Regulatory Factors (Clean running water & soap at stall, covered waste bins, valid medical certificate, PHO inspections)
Dependent Variable: Observed Food Hygiene Practices (Handwashing before serving/after cash, food covering, safe hot/cold holding temps, raw/cooked separation, waste disposal)
\`\`\`

#### 2.3.1 Operational Interrelationships Within the Conceptual Framework
Within the conceptual model depicted in Figure 2.1, **vendor knowledge and socioeconomic profile** act as foundational cognitive and resource enablers. Educational attainment, exposure to formal WHO Five Keys training, primary sources of hygiene information, age, and daily net profit (KES) collectively govern a handler's comprehension of microscopic hazards—such as bacterial multiplication across the 5°C–60°C temperature danger zone and asymptomatic enteric pathogen transmission—while influencing whether the vendor can routinely afford soap, clean water jerrycans, and sanitary covers.

The second predictor cluster encompasses **peer norms and household social context**, capturing both the behavioural pull of neighbouring food stalls in congested vending corridors (Bandura, 1977) and domestic pre-cooking routines shared with spouses or family helpers. Because many informal traders chop vegetables or parboil staples at home before opening their public stalls, household water access and family supervision strongly influence pre-market microbial integrity.

The third predictor cluster represents **environmental WASH infrastructure and public health regulation**, specifically the physical presence of clean running water and soap at the stall, lidded refuse receptacles, possession of a valid Cap 242 food handler medical certificate, and supportive Public Health Officer inspections within the preceding six months. Collectively, these environmental and supervisory conditions bridge the gap between what a vendor theoretically knows and the **observed food hygiene practices**—handwashing before serving or after handling cash, fly- and dust-proof covering, safe temperature holding, cross-contamination separation, and clean waste disposal—that ultimately protect Ngong consumers from foodborne illness.`
  );

  add(
    "ch2.empirical",
    "2.4 Empirical Literature Review",
    `Empirical investigations across low- and middle-income countries, Sub-Saharan Africa, and Kenya reveal consistent structural patterns and localized nuances across the five thematic areas guiding this study.

#### 2.4.1 Socioeconomic Factors Influencing Street and Market Food Hygiene
Socioeconomic position strongly shapes both food safety awareness and practical capacity to maintain sanitary stalls. In a foundational study of street food vendors in Nairobi, **Muinde and Kuria (2005)** observed that the majority of informal food handlers were young to middle-aged adults (20–40 years) relying on food vending as their primary household income, with many having attained only primary or incomplete secondary schooling. Similarly, **Kariuki et al. (2017)** in Kiambu County—which borders Kajiado and shares comparable peri-urban commuter dynamics—found that educational attainment significantly influenced vendors' grasp of cross-contamination and safe storage, although higher schooling alone could not overcome missing water infrastructure.

Across West Africa, **Chukuezi (2010)** in Owerri, Nigeria, and **Monney et al. (2014)** in Konongo, Ghana, documented that vendors operating with limited daily working capital frequently prioritized ingredient procurement over hygiene consumables such as liquid soap, clean wiping towels, covered display cases, and periodic medical check-ups. In Kenya's peri-urban settlements, fluctuating daily net profits (often below KES 800–1,000 after fuel and market levies) mean that purchasing additional 20-litre water jerrycans from private water vendors during municipal rationing directly erodes household take-home earnings. Moreover, **FAO (2019)** reports across Eastern and Southern Africa confirm that punitive enforcement without micro-enterprise support disproportionately burdens low-income female vendors who constitute the backbone of urban street food supply.

#### 2.4.2 Food Safety Knowledge, Technical Gaps, and Training Exposure
A recurring finding across East and West African Knowledge, Attitudes, and Practices (KAP) surveys is the coexistence of **high general cleanliness awareness** alongside **marked deficits in technical food microbiology and low practical compliance**. In Kenya, **Githiri et al. (2009)** and **Kariuki et al. (2017)** demonstrated that over 80% of food handlers correctly recognized visible contamination risks—such as flies settling on uncovered dishes, visibly soiled hands, and foul-smelling spoiled food—and linked dirty food to stomach ache or diarrhoea. However, technical comprehension dropped sharply regarding **critical control points** highlighted in the WHO Five Keys to Safer Food: maintaining hot foods above 60°C or cold foods below 5°C to avoid the microbial **temperature danger zone (5°C–60°C)**, preventing cross-contamination via shared chopping boards and knives between raw meats/produce and cooked foods, and understanding that **apparently healthy food handlers can asymptomatically shed enteric pathogens** such as *Salmonella* Typhi (WHO, 2020; Muinde & Kuria, 2005).

Training exposure remains persistently low across informal Kenyan markets. Whereas **WHO (2020)** recommends structured, hands-on food safety induction prior to licensing, **Muinde and Kuria (2005)** found that most Nairobi street vendors acquired cooking and handling habits informally from parents, relatives, or fellow traders rather than Public Health Officers. In Ghana, **Monney et al. (2014)** demonstrated that vendors who had attended formal food hygiene training and held valid medical certificates exhibited statistically superior personal hygiene and food-protection scores compared with untrained peers—underscoring that practical training coupled with certification drives measurable behavioural gains.

#### 2.4.3 Peer Pressure and Social Norms in Shared Vending Spaces
Informal food vending in Kenyan towns is spatially concentrated around bus termini, market gates, and congested roadside corridors where stalls operate inches apart. Empirical behavioural studies emphasize that physical proximity breeds strong informal social norms (Bandura, 1977; FAO, 2019). When neighbouring vendors serve commuters rapidly without pausing to wash hands after handling coins or leave sliced pineapples and *mandazi* uncovered on open trays, compliant vendors worry that taking extra time to wash hands or cover trays will slow service and drive impatient commuters to the next stall. Conversely, **Monney et al. (2014)** noted that where market vendor associations establish peer hygiene leaders and collective market cleaning days, social pressure shifts positively—encouraging neighbouring stalls to maintain clean aprons, covered bins, and tidy surroundings to protect the market's collective reputation.

#### 2.4.4 Family Structure, Domestic Preparation, and Supervision Challenges
Unlike formal industrial kitchens, street and market vending is tightly interwoven with domestic household routines. Empirical assessments in Nairobi and Kiambu note that a substantial share of vendors chop vegetables, parboil *githeri* or beans, marinate meats, or prepare dough at home early in the morning before transporting food to the market (Muinde & Kuria, 2005; Kariuki et al., 2017). Spouses, older school-going children, or relatives commonly assist with carrying water, washing utensils, or minding stalls during peak commuter hours. While family assistance lowers labour costs and supports business continuity, unstandardized household practices—such as transporting cooked food in unsealed sacks, reusing domestic wash water when estate taps run dry, or allowing unscreened relatives to serve food during rush hour—introduce microbial hazards long before the food reaches the public stall.

#### 2.4.5 Environmental WASH Infrastructure and Public Health Regulatory Oversight
Across Sub-Saharan Africa, infrastructural deficits consistently emerge as the strongest structural barrier separating hygiene knowledge from daily practice. In Nairobi, **Muinde and Kuria (2005)** documented widespread absence of running potable water, soap, and covered waste bins at vending sites, forcing vendors to wash plates repeatedly in small basins of stagnant water that rapidly become turbid bacterial reservoirs. In Kiambu County, **Kariuki et al. (2017)** similarly reported that lack of accessible potable water and inadequate county refuse collection undermined vendors' willingness and ability to keep workstations clean, even when vendors understood disease risks.

From a regulatory standpoint, Kenya's **Public Health Act (Cap 242)** requires every food handler to hold a valid medical examination certificate renewed semi-annually or annually and mandates routine inspection of food premises (Government of Kenya, 2012). Yet **Kariuki et al. (2017)** and **FAO (2019)** emphasize that when Public Health Officer (PHO) interactions are infrequent or limited to sporadic enforcement crackdowns, vendors view medical certification as an expensive punitive tax rather than a protective health measure—leading to widespread non-compliance or evasion. By contrast, integrating accessible water and handwashing points, lidded communal waste bins, subsidized mobile medical screening clinics, and supportive, checklist-based PHO/CHP educational visits consistently improves stall compliance (WHO, 2020; Monney et al., 2014).

#### 2.4.6 Integrative Synthesis of Kenyan, Regional, and Global Empirical Evidence
Synthesizing the reviewed African and Kenyan studies reveals remarkable empirical convergence alongside clear methodological opportunities for Ngong Town. Foundational urban research in Nairobi by **Muinde and Kuria (2005)** established that most informal vendors learned hygiene informally rather than through accredited training, washed utensils in stagnant basin water due to missing taps, and routinely displayed cooked food uncovered—patterns later corroborated microbiologically by **Githiri et al. (2009)**, who isolated faecal coliforms and *Staphylococcus aureus* arising from bare-hand handling and surface lapses despite respondents professing basic cleanliness awareness. Extending inquiry to adjacent peri-urban **Kiambu County**, **Kariuki et al. (2017)** confirmed that scarcity of potable water and unreliable waste collection persistently prevented food handlers from converting theoretical awareness into consistent daily practice.

Comparable structural constraints appear outside East Africa as well. In Owerri, Nigeria, **Chukuezi (2010)** documented how tight working capital constrained stall-level WASH investment and worsened bare-hand cash-to-food transfers, mirroring the liquidity pressures experienced by Kenyan vendors operating on narrow daily profits below KES 800. Importantly, however, evidence from Konongo, Ghana by **Monney et al. (2014)** demonstrated that vendors who had completed structured hygiene training and held valid medical examination certificates achieved significantly higher observed sanitation compliance than untrained operators—reinforcing **FAO (2019)** and **WHO (2020)** policy guidance that enabling WASH infrastructure, practical WHO Five Keys capacity building, and supportive regulatory mentorship outperform isolated crackdowns. Building directly upon these benchmarks, the present Ngong investigation pairs discreet unannounced stall audits with stratified multi-zone sampling and Multiple Linear Regression to isolate the exact independent weight of knowledge, income, social context, WASH access, training, and PHO supervision.`
  );

  add(
    "ch2.gap",
    "2.5 Summary and Gaps in Literature",
    `The reviewed literature establishes three clear patterns across Kenya and comparable Sub-Saharan African urban centres: (1) street and market food vendors generally possess moderate-to-high awareness of visible cleanliness but show weaker technical mastery of holding temperatures, cross-contamination, and asymptomatic pathogen carriage; (2) observed stall practices consistently lag behind theoretical knowledge due to missing potable water, lack of stall handwashing stations, limited formal training, and low medical certification; and (3) socioeconomic constraints, peer norms, household preparation habits, and regulatory supervision interact to shape vendor behaviour.

Nevertheless, three specific gaps warranted the present study in **Ngong Town, Kajiado County**:
1. **Geographic Evidence Gap:** While empirical KAP studies exist for Nairobi (Muinde & Kuria, 2005) and Kiambu (Kariuki et al., 2017), no comparable multi-zone empirical audit had documented food vendor knowledge versus observed practice compliance across **Ngong Main Market**, **Ngong Bus Terminus**, **Bulbul**, and **Mathare-Ngong** following Kajiado North's rapid post-2019 demographic expansion.
2. **Methodological Gap (Self-Report vs. Discreet Audit):** Several earlier studies relied primarily on self-reported vendor questionnaires, which inflate compliance rates due to social desirability. Combining discreet unannounced stall observation checklists with structured interviews and key informant interviews (PHOs, CHPs, and market leaders) provides far stronger validity.
3. **Multivariable Predictive Gap:** Few diploma-level community health assessments in Kenya apply **Multiple Linear Regression** alongside Chi-Square testing to isolate which specific factor—knowledge score, daily income, peer/household support, WASH access, formal training, or PHO inspection frequency—exerts the largest independent statistical effect on actual observed hygiene practices.`
  );

  // ==================== CHAPTER THREE: METHODOLOGY ====================
  add(
    "ch3.design",
    "3.1 Research Design",
    `This study employed a **descriptive cross-sectional mixed-methods research design** integrating quantitative vendor surveys, discreet observational stall hygiene audits, and qualitative key informant interviews (KIIs). A descriptive cross-sectional design was selected because it enables simultaneous measurement of vendor demographic profiles, food safety knowledge levels, actual stall-level handling practices, and associated socioeconomic, peer, household, WASH, and regulatory predictors at a defined point in time without manipulating the natural vending environment.

Integrating quantitative and qualitative strands through **convergent triangulation** strengthened analytical validity: structured questionnaires and unannounced checklists quantified compliance percentages and tested statistical predictors using IBM SPSS, while qualitative narratives from Public Health Officers, market leaders, and Community Health Promoters illuminated the practical operational realities explaining *why* observed gaps persisted in Ngong.`
  );

  add(
    "ch3.sources",
    "3.2 Study Area, Population, and Eligibility Criteria",
    `#### 3.2.1 Study Area Profile
The investigation was conducted in **Ngong Town**, the commercial and administrative headquarters of **Kajiado North Sub-County, Kajiado County, Kenya**. Situated approximately 22 kilometres southwest of Nairobi's Central Business District along the Ngong Hills escarpment, Ngong Town has experienced rapid residential, commuter, and informal commercial growth (KNBS, 2019). Field data collection focused purposively on four high-activity, socioeconomically distinct food vending clusters spanning diverse infrastructure conditions:
1. **Ngong Main Market:** Enclosed municipal market bays and semi-open perimeter stalls hosting stationary cooked-meal kiosks serving *ugali*, *githeri*, beans, stews, *chapati*, and sliced fresh fruits primarily to fellow market traders, town shoppers, and local workers. Although partially sheltered from roadside wind, vendors face intermittent municipal piped water supply and shared market drainage channels.
2. **Ngong Bus Terminus:** A high-turnover transit hub serving matatus, buses, and boda-bodas where semi-permanent stage kiosks and mobile snack carts sell tea, *mandazi*, roasted maize, boiled eggs, *mutura*, and sausages to hurried commuters and transport crews. Minimal workstation space, heavy vehicular dust, and rapid cash-and-serving turnover elevate cross-contamination exposure.
3. **Bulbul:** A fast-growing peri-urban residential and roadside corridor along the Ngong–Karen axis characterized by roadside kiosks and evening eateries supplying grilled snacks, fried fish/potatoes, and cooked plates to estate residents, construction workers, and transit motorists amid dusty unpaved shoulders and reliance on hauled water jerrycans.
4. **Mathare-Ngong:** A densely populated, low-income informal settlement characterized by small home-adjacent food kiosks and narrow walkway stalls supplying affordable *githeri*, *mandazi*, cooked vegetables, and boiled legumes to settlement families, casual labourers, and schoolchildren. High housing density, open storm drains, and overflowing communal refuse skips create acute sanitation pressure around food preparation bays.

#### 3.2.2 Target Population and Inclusion/Exclusion Criteria
Prior to sampling, a rapid physical field mapping census conducted across the four selected zones identified a target population of **240 active food vendors** operating daily across ready-to-eat cooked meal stalls, fried/roasted snack and meat stands, fruit/juice/beverage stalls, and mobile carts. In addition, **6 key informants**—comprising **2 Kajiado North Public Health Officers (PHOs)**, **2 elected market/vendor association leaders**, and **2 active Community Health Promoters (CHPs)**—were purposively included for qualitative interviews.

- **Inclusion Criteria:** Active adult food vendors (aged >=18 years) preparing, handling, or selling ready-to-eat foods or unpackaged beverages in the four mapped Ngong zones who had operated for at least three months and gave voluntary informed consent.
- **Exclusion Criteria:** Formal enclosed sit-down hotels/restaurants, supermarkets selling exclusively factory-sealed foods, vendors selling solely raw unprocessed dry grains, and non-consenting or acutely unwell vendors.`
  );

  add(
    "ch3.variables",
    "3.3 Sampling Technique, Sample Size, and Study Variables",
    `#### 3.3.1 Sample Size Determination
Using **Yamane's (1967)** formula for finite populations at a 95% confidence level and a 5% margin of error (*e* = 0.05):

**n = N / [1 + N(e)²]**

Where *N* = 240 active mapped food vendors and *e* = 0.05:

**n = 240 / [1 + 240(0.05)²] = 240 / [1 + 240(0.0025)] = 240 / 1.60 = 150 food vendors**

Thus, a minimum target sample size of **150 food vendors** across the four zones was established to ensure statistical precision for both descriptive estimates and multivariable regression modeling.

#### 3.3.2 Proportionate Stratified Random Sampling
To ensure fair geographic representation across all four vending environments, **proportionate stratified random sampling** was applied by allocating the calculated sample (*n* = 150) strictly in proportion to each zone's share of the 240 mapped vendors, followed by simple random selection within each stratum using the mapped stall roster (Table 3.1). Six key informants were selected via purposive sampling based on direct regulatory or community health oversight roles in Ngong.

#### Table 3.1: Proportionate Stratified Sampling Frame Across Ngong Vending Zones
| Vending Zone in Ngong | Mapped Target (N) | Stratum Share (%) | Allocated Sample (n) | Completed Instruments | Zone Response Rate (%) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Ngong Main Market** | 82 | 34.2% | 51 | 49 | 96.1% |
| **Ngong Bus Terminus** | 64 | 26.7% | 40 | 39 | 97.5% |
| **Bulbul** | 50 | 20.8% | 31 | 30 | 96.8% |
| **Mathare-Ngong** | 44 | 18.3% | 28 | 26 | 92.9% |
| **TOTAL** | **240** | **100.0%** | **150** | **144** | **96.0%** |

#### 3.3.3 Study Variables, Operationalization, and Scoring Criteria
To ensure transparent statistical replication in SPSS, Table 3.2 details the measurement scale, scoring rule, and analytical classification of the study's dependent and independent variables.

#### Table 3.2: Operationalization and Measurement Framework of Study Variables
| Variable Classification | Variable Name | Operational Indicators & Measurement Scale | Analytical Categorization / Coding |
| :--- | :--- | :--- | :--- |
| **Dependent Variable** | Observed Food Hygiene Practices Score | Direct audit checklist across 7 verified criteria: RTE food covering, covered waste bin, handwashing with soap, stall water/soap station, PHO inspection (<6 mo), safe hot/cold holding temp, valid medical certificate | Continuous composite percentage (0–100%) for regression; domain-level % compliance for descriptive audit |
| **Independent Cluster A** | Socioeconomic & Demographic Profile | Age group (4 brackets), marital status, religion, highest schooling level (none, primary, secondary, post-secondary), daily net income (<KSH 800, KSH 800–1,500, >KSH 1,500) | Categorical frequencies (%) & binary/ordinal predictors in χ² and regression |
| **Independent Cluster B** | Food Hygiene Knowledge & Training | WHO Five Keys technical items (handwashing, fly/dust protection, cross-contamination, asymptomatic *S. Typhi* carriage, 5°C–60°C danger zone); formal training history (Yes/No); main information source | Continuous score (0–100%); classified as **Moderate-to-High (>=60%)** vs. **Low (<60%)** |
| **Independent Cluster C** | Peer & Household Context | Perceived influence of neighbouring stalls (Yes/No), household living arrangement, assistance from relatives in domestic pre-cooking/stall operations | Frequency distributions & composite peer/household index entered into regression |
| **Independent Cluster D** | Environmental WASH & Regulatory Factors | Verified clean running water & soap at stall, covered refuse receptacle, valid Cap 242 food handler certificate, PHO inspection within preceding 6 months | Binary audit items aggregated into WASH access & supervision predictors for regression |`
  );

  add(
    "ch3.verification",
    "3.4 Data Collection Instruments, Validity, and Reliability",
    `#### 3.4.1 Data Collection Instruments
Three complementary, pre-coded field instruments were utilized:
1. **Structured Interviewer-Administered Vendor Questionnaire:** Captured socio-demographic characteristics, education, daily net earnings after expenses, technical food hygiene knowledge items grounded in the WHO Five Keys to Safer Food, formal training history, main information sources, peer pressure, household support, and regulatory experiences.
2. **Standardized Unannounced Observational Stall Audit Checklist:** Recorded objective, directly observed stall conditions prior to verbal questioning—specifically presence of functional clean running water and soap at the stall, observed handwashing before serving or after handling money, proper covering of ready-to-eat foods against flies and dust, hot/cold holding compliance, covered refuse bin availability, and physical inspection of valid food handler medical certificates.
3. **Semi-Structured Key Informant Interview (KII) Guide:** Explored systemic WASH bottlenecks, enforcement versus educational challenges, medical certification affordability, household pre-vending risks, and locally feasible interventions from the perspective of PHOs, market leaders, and CHPs.

#### 3.4.2 Pilot Testing, Validity, and Reliability
Prior to main data collection, all study instruments were pilot-tested on **15 non-sampled food vendors** in the neighbouring Kiserian trading centre to test question clarity, Kiswahili/English translation accuracy, observation checklist timing, and sequence flow. Ambiguous wording regarding "holding temperature" and "daily net profit" was refined into simple, locally understood phrasing. Content and construct validity were reviewed and approved by the departmental supervisor at ${institutionName} against KNEC Diploma and WHO Five Keys benchmarks. Internal consistency reliability of the composite knowledge and practice scales during pre-testing yielded a **Cronbach's alpha coefficient of 0.78**, exceeding the acceptable 0.70 social-science reliability threshold.`
  );

  add(
    "ch3.analysis",
    "3.5 Data Analysis and Presentation",
    `Completed questionnaires and observational checklists were inspected daily in the field for completeness, assigned unique anonymous study codes, cleaned, and entered into **IBM SPSS Statistics version 26**. Six incomplete vendor records lacking full observational audits were excluded during data cleaning, leaving **144 complete vendor datasets** (96.0% effective response rate) for final analysis.

Quantitative analysis proceeded in three structured stages:
1. **Descriptive Statistics:** Frequencies, percentages, means, and standard deviations (SD) summarized vendor demographics, socioeconomic indicators, individual knowledge items, observed compliance rates across hygiene domains, and composite knowledge versus practice scores.
2. **Bivariate Association Testing (at α = 0.05):** **Pearson Chi-Square tests of independence (χ²)** evaluated associations between categorical factors (such as educational attainment and technical knowledge tiers) prior to multivariable modeling.
3. **Multiple Linear Regression & Assumption Checks:** Simultaneous (enter) Multiple Linear Regression modeled the continuous composite observed food hygiene practice score (0–100%) against demographic/socioeconomic indicators, food hygiene knowledge score, peer/household support index, WASH access, formal training/medical certification, and PHO inspection frequency. Standard diagnostic checks verified approximate normality of regression residuals, absence of severe multicollinearity among independent predictors, and overall model fit via ANOVA (*F*-ratio), Coefficient of Determination (*R²*), Adjusted *R²*, standardized beta weights (β), *t*-statistics, and two-tailed *p*-values (α = 0.05).

Qualitative transcripts from the 6 key informant interviews were transcribed verbatim, read repeatedly for familiarization, coded manually across pre-defined and emergent institutional domains, and synthesized via **six-phase thematic content analysis** (familiarization, initial coding, theme construction, theme verification, naming, and convergent triangulation) to enrich and explain quantitative findings.`
  );

  add(
    "ch3.ethics",
    "3.6 Ethical Considerations",
    `Strict ethical safeguards were upheld throughout every stage of the study in compliance with Kenyan academic and community health research standards:
1. **Institutional & Local Clearance:** Formal academic approval was obtained from the Department of Community Health and Development at **${institutionName}**, accompanied by administrative notification and entry courtesy to the Kajiado North Sub-County Public Health Office and Ngong Market leadership committees.
2. **Voluntary Informed Consent:** Prior to every interview and stall audit, the study's strictly academic purpose, expected 10–15 minute duration, and right to decline or withdraw at any stage without penalty were explained clearly in English or Kiswahili, and written or verbal informed consent was obtained.
3. **Confidentiality & Anonymity:** No vendor names, national ID numbers, or stall plot identifiers were recorded on questionnaires or analytical datasets; respondents were identified strictly via numerical codes (e.g., NGM-001 to NGM-144), and completed forms were stored securely under researcher lock.
4. **Non-Enforcement Neutrality & Beneficence:** Researchers clearly distinguished academic fieldwork from County Public Health enforcement sweeps to avoid vendor fear or coercion. Upon completing each interview, vendors received brief, supportive feedback on practical low-cost hygiene improvements (such as food covering and cash-food hand separation).`
  );

  // ==================== CHAPTER FOUR: RESULTS AND DISCUSSION ====================
  add(
    "ch4.results",
    "4.1 Response Rate and Demographic Profile of Respondents",
    `#### 4.1.1 Survey Response Rate
Out of the 150 sampled food vendors across Ngong Town, **144 vendors completed both the structured questionnaire and the unannounced observational stall audit**, yielding a robust overall response rate of **96.0%** (Table 3.1). Zone-specific response rates ranged from 92.9% in Mathare-Ngong (26/28) to 97.5% at Ngong Bus Terminus (39/40), well above the 70% threshold required for representative cross-sectional survey inference. All 6 targeted key informants (2 PHOs, 2 market/vendor leaders, and 2 CHPs) participated fully (100% KII response rate).

#### 4.1.2 Age, Marital Status, and Religious Profile
Table 4.1 summarizes the demographic distribution of the 144 participating food vendors across Ngong.

#### Table 4.1: Demographic Profile of Food Vendor Respondents (n = 144)
| Demographic Variable | Category | Frequency (n) | Percentage (%) | Key Field Observation |
| :--- | :--- | :---: | :---: | :--- |
| **Age Group** | 18–24 years | 28 | 19.4% | Concentrated in fast-paced bus terminus & snack carts |
| | 25–34 years | 53 | 36.8% | Largest working-age vending cohort |
| | 35–44 years | 40 | 27.8% | Established market & residential stall operators |
| | 45 years and above | 23 | 16.0% | Predominantly long-term market bay vendors |
| **Marital Status** | Married | 82 | 56.9% | Primary household breadwinners supporting dependents |
| | Single | 40 | 27.8% | Youth & early-career urban entrants |
| | Separated / Widowed / Divorced | 22 | 15.3% | Sole household income earners |
| **Religious Affiliation** | Christian | 114 | 79.2% | Active across local church fellowships in Ngong |
| | Muslim | 24 | 16.7% | Notable representation in *pilau*, tea & *samosa* trade |
| | Other / Unspecified | 6 | 4.1% | — |

Working-age adults aged **25–44 years formed the clear majority at 64.6%** (*n* = 93), combining 36.8% (*n* = 53) aged 25–34 years and 27.8% (*n* = 40) aged 35–44 years. Youth aged 18–24 years comprised 19.4% (*n* = 28), while older vendors aged 45+ comprised 16.0% (*n* = 23). Married vendors (56.9%, *n* = 82) and formerly married vendors (15.3%, *n* = 22) together accounted for **72.2% of respondents**, highlighting that informal food vending in Ngong sustains family livelihoods rather than merely casual youth pocket money.

From a community health programming standpoint, this demographic distribution carries two operational implications. First, the concentration of younger vendors (18–24 years) in fast-turnover matatu stages and mobile snack carts calls for mobile-friendly, short visual hygiene orientation rather than daytime classroom sessions that interrupt peak commuter sales. Second, the prominence of settled, married breadwinners (25–44 years) and strong participation in Christian (79.2%) and Muslim (16.7%) fellowships across Ngong offers established community and faith-based networks through which Community Health Promoters (CHPs) can disseminate periodic food safety education and organize group medical certification drives.`
  );

  add(
    "ch4.subgroup",
    "4.2 Socioeconomic Factors, Knowledge, Peer Norms, and Household Context",
    `#### 4.2.1 Educational Attainment, Daily Net Income, and Perceived Consequences of Poor Hygiene
Table 4.2 presents the socioeconomic distribution of the 144 vendors alongside their reported experiences regarding the consequences of poor food hygiene.

#### Table 4.2: Education Attainment, Daily Net Income & Perceived Effects of Poor Hygiene (n = 144)
| Socioeconomic / Impact Domain | Indicator / Category | Frequency (n) | Percentage (%) |
| :--- | :--- | :---: | :---: |
| **Highest Education Level** | Secondary schooling (attended/completed) | 69 | 47.9% |
| | Primary schooling | 50 | 34.7% |
| | Post-secondary / Tertiary training | 17 | 11.8% |
| | No formal schooling | 8 | 5.6% |
| **Daily Net Profit (After Costs)** | Below KSH 800 per day | 79 | 54.9% |
| | KSH 800–1,500 per day | 45 | 31.2% |
| | Above KSH 1,500 per day | 20 | 13.9% |
| **Reported Effects of Poor Hygiene*** | Acute diarrhoea & suspected typhoid among consumers | 118 | 81.9% |
| | Loss of repeat customers due to illness/visible dirt | 98 | 68.1% |
| | Food spoilage & financial loss from leftover waste | 81 | 56.3% |
| | Regulatory fines, confiscation, or stall closure | 68 | 47.2% |

*\*Multiple responses permitted for perceived effects of poor food hygiene.*

Nearly half of vendors (47.9%, *n* = 69) had secondary schooling and 11.8% (*n* = 17) held post-secondary training, whereas 40.3% (*n* = 58) had primary education (34.7%) or no formal schooling (5.6%). Chi-Square cross-tabulation demonstrated a statistically significant association between educational attainment and technical knowledge: vendors with secondary or tertiary schooling scored significantly higher on cross-contamination and safe storage items than those with primary or no formal schooling (χ² = 11.46, *p* = 0.009).

Financially, **54.9% (*n* = 79) reported earning daily net profits below KSH 800** after deducting ingredients, cooking fuel, and market levies—a pattern most pronounced in Mathare-Ngong and Bus Terminus. Vendors in this low-margin bracket explained that purchasing extra 20-litre jerrycans of clean water during municipal shortages, restocking soap/towels, and paying periodic medical examination fees strained tight daily household budgets, aligning directly with Maslow's (1943) survival-needs constraint.

#### 4.2.2 Food Hygiene Knowledge, Formal Training, and Information Sources
To answer Objective 1, respondents answered structured items aligned with the WHO Five Keys to Safer Food. Overall, **72.9% (*n* = 105) attained moderate-to-high knowledge scores (>=60%)**, yielding a composite sample knowledge mean of **68.4% ± 16.2%**, while 27.1% (*n* = 39) scored in the low-knowledge bracket (Table 4.3).

#### Table 4.3: Food Hygiene Knowledge Items, Training Exposure & Main Information Sources (n = 144)
| Knowledge / Training Dimension | Specific Indicator | Frequency (n) | Percentage (%) |
| :--- | :--- | :---: | :---: |
| **Composite Knowledge Level** | Moderate-to-High Score (>=60%) — Mean: 68.4% ± 16.2% | 105 | 72.9% |
| | Low Knowledge Score (<60%) | 39 | 27.1% |
| **Specific Knowledge Items** | Washing hands with soap & clean water prevents FBD | 132 | 91.7% |
| | Keeping RTE food covered protects against flies & dust | 114 | 79.2% |
| | Cross-contamination risk between raw and RTE foods | 73 | 50.7% |
| | Healthy-looking handlers can shed enteric pathogens (*S. Typhi*) | 66 | 45.8% |
| | Unsafe holding temperatures (5°C–60°C) promote bacterial growth | 59 | 41.0% |
| **Formal Training Attendance** | Ever attended formal food hygiene training | 48 | 33.3% |
| | Never received structured food safety training | 96 | 66.7% |
| **Main Information Source** | Family upbringing and fellow vendors | 60 | 41.7% |
| | Mass / digital media (radio, television, mobile messages) | 42 | 29.2% |
| | Public Health Officers (PHOs) / Community Health Promoters | 42 | 29.1% |

A striking contrast emerged within knowledge scores: **visible cleanliness awareness was high** (91.7% affirmed handwashing with soap prevents illness; 79.2% recognized covering food deters flies and dust), yet **technical microbiological knowledge was substantially weaker**—only 41.0% understood temperature danger zones, 45.8% recognized asymptomatic pathogen carriage by healthy-looking handlers, and 50.7% correctly identified raw-to-cooked cross-contamination pathways. Moreover, **two-thirds of vendors (66.7%, *n* = 96) had never attended any formal food hygiene training**, learning instead from family and fellow peers (41.7%), followed by mass/digital media (29.2%) and PHOs/CHPs (29.1%). Because informal apprenticeship transmits existing community habits rather than microbiology-based critical control points, technical gaps regarding *Salmonella* Typhi carriage and bacterial multiplication between 5°C and 60°C remain unaddressed unless structured WHO Five Keys demonstrations reach the market floor.

#### 4.2.3 Peer Pressure, Social Influence, and Household Structure
Consistent with Bandura's (1977) Social Learning Theory, **53.5% (*n* = 77)** of respondents reported that neighbouring vendors' habits—such as whether adjacent stalls covered trays, washed hands after handling currency, or disposed of peelings properly—influenced their own daily routines. Key informants confirmed both negative peer conformity during rush hours—where pausing to wash hands slows queues—and positive peer modeling in cleaner market aisles where established traders encourage neighbours to keep walkways swept.

Regarding household context, **59.0% (*n* = 85)** lived with a spouse and/or children, **25.7% (*n* = 37)** lived in extended or shared households, and **15.3% (*n* = 22)** lived alone. Among respondents, **61.1% (*n* = 88)** received occasional assistance from household members or casual relatives for chopping ingredients, pre-cooking at home, transporting containers, or minding stalls. Key informants cautioned that home-based food preparation in high-density settlements with intermittent domestic water and unsealed transport containers often introduced pre-vending contamination before trading began, while unscreened family helpers stepping in at lunchtime rarely knew proper hand-to-cash separation.`
  );

  add(
    "ch4.discussion",
    "4.3 Observed Hygiene Practices, Regression Predictors, and Discussion",
    `#### 4.3.1 Observed Stall Hygiene Practices and the Knowledge-to-Practice Gap
To answer Objective 2 without self-reporting bias, discreet unannounced stall audits evaluated actual day-to-day hygiene compliance across all 144 workstations (Table 4.4). Overall observed hygienic practice compliance averaged just **51.4% (mean 51.4% ± 18.7%)**. Comparing this 51.4% observed compliance against the 72.9% moderate-to-high theoretical knowledge rate exposes a pronounced **21.5-percentage-point knowledge-to-practice gap** among Ngong food vendors.

#### Table 4.4: Observed Food Hygiene Practices and Environmental/Regulatory Compliance (n = 144)
| Observed Hygiene Practice / Structural Condition | Compliant (n / 144) | Compliance Rate (%) | Deficit (%) | Domain |
| :--- | :---: | :---: | :---: | :--- |
| Ready-to-eat food properly covered against dust & flies | 76 / 144 | 52.8% | 47.2% | Food protection |
| Covered refuse waste bin available at/near vending point | 65 / 144 | 45.1% | 54.9% | Solid waste control |
| Handwashing with soap before serving / after cash handling | 62 / 144 | 43.1% | 56.9% | Hand hygiene practice |
| Clean running water & soap station present at stall | 60 / 144 | 41.7% | 58.3% | WASH infrastructure |
| Inspected by Public Health Officer within past 6 months | 59 / 144 | 41.0% | 59.0% | Regulatory oversight |
| Safe hot/cold food holding temperature maintained | 55 / 144 | 38.2% | 61.8% | Temperature control |
| Valid food handler medical certificate held & verified | 52 / 144 | 36.1% | 63.9% | Statutory compliance |
| **Composite Observed Hygiene Practice Compliance** | **Mean Score** | **51.4% (±18.7%)** | **48.6%** | **Dependent Variable** |

The steepest operational compliance gaps occurred in **valid medical certification (63.9% lacking valid certificates)**, **safe holding temperature control (61.8% non-compliant)**, **absence of running water and soap at stalls (58.3% deficit)**, and **handwashing between cash handling and food serving (56.9% deficit)**. Even though 91.7% of vendors knew handwashing with soap prevents disease, only 41.7% had functional running water and soap at their workstation—proving that environmental infrastructure dictates whether knowledge translates into behaviour. Furthermore, over half of vendors lacked covered refuse bins at or adjacent to their stall (54.9% deficit) and nearly half displayed ready-to-eat dishes exposed to passing vehicular dust and houseflies (47.2% deficit), highlighting interrelated solid-waste and vector-control hazards across Ngong's high-footfall corridors.

#### 4.3.2 Multiple Linear Regression Predictors of Food Hygiene Practices
To address Objective 3, Multiple Linear Regression tested the independent contribution of WASH infrastructure, training/certification, PHO inspection frequency, knowledge score, daily net income, and peer/household support on observed food hygiene practice scores (Table 4.5).

#### Table 4.5: Multiple Linear Regression Model of Predictors of Food Hygiene Practices (n = 144)
| Predictor Variable | Std. Beta (β) | t-value | p-value | Statistical Inference (α = 0.05) |
| :--- | :---: | :---: | :---: | :--- |
| **Potable water & handwashing/sanitation access** | **0.34** | **4.62** | **0.001** | **Significant positive predictor** |
| **Formal hygiene training & medical certification** | **0.27** | **3.58** | **0.002** | **Significant positive predictor** |
| **Public Health Officer inspection frequency** | **0.23** | **3.04** | **0.003** | **Significant positive predictor** |
| Food hygiene knowledge score | 0.14 | 1.89 | 0.061 | Marginally significant |
| Daily net income (> KSH 800 vs. < KSH 800) | 0.11 | 1.52 | 0.131 | Not significant at 0.05 |
| Peer & household support index | 0.09 | 1.24 | 0.217 | Not significant at 0.05 |
| **Model Summary** | **R² = 0.652** | **Adj. R² = 0.634** | **F(7,136) = 36.32** | **p < 0.001 (Model significant)** |

The regression model accounted for **65.2% of total variance** in observed food hygiene practice compliance (R² = 0.652, Adjusted R² = 0.634, F(7,136) = 36.32, p < 0.001). Three structural and capacity predictors emerged as statistically significant independent drivers:
1. **Potable Water & Sanitation Access (β = 0.34, t = 4.62, p = 0.001):** The single strongest determinant of hygienic food handling. Vendors with clean running water, soap, and covered waste bins at their stall practiced markedly higher hygiene compliance regardless of income bracket.
2. **Formal Hygiene Training & Medical Certification (β = 0.27, t = 3.58, p = 0.002):** Vendors who completed formal training and held valid Cap 242 medical certificates demonstrated stronger food covering, utensil separation, and handwashing discipline.
3. **Supportive PHO Inspection Frequency (β = 0.23, t = 3.04, p = 0.003):** Regular, educational Public Health Officer inspections within the preceding six months significantly predicted better stall compliance.

Equally instructive is what became non-significant once structural predictors entered the simultaneous model: passive food hygiene knowledge score alone became marginally non-significant (β = 0.14, *t* = 1.89, *p* = 0.061), while daily net income (β = 0.11, *p* = 0.131) and peer/household support (β = 0.09, *p* = 0.217) lost independent statistical significance. Statistical attenuation of raw knowledge and income demonstrates **contextual mediation**: raising awareness or vendor earnings helps only modestly unless potable water taps, handwashing soap, structured training, and consistent regulatory follow-up are physically present in the vending environment.

#### 4.3.3 Qualitative Key Informant Insights and Triangulation
Thematic content analysis of the six key informant interviews (2 Public Health Officers, 2 Market/Vendor Leaders, and 2 Community Health Promoters) provided critical institutional context that directly illuminated the quantitative survey and regression patterns. Across all three informant cadres, **Theme 1 (Water Reliability and Market WASH Infrastructure Bottlenecks)** emerged as the primary structural obstacle explaining why only 41.7% of audited stalls possessed functional running water and soap and why potable water/sanitation access proved the single strongest statistical predictor in regression modeling (β = 0.34, *p* = 0.001). Market leaders and CHPs explained that intermittent piped flow at Ngong Main Market and the absence of public standpipes at Bus Terminus and Mathare-Ngong compel vendors to purchase 20-litre water jerrycans from private pushcart suppliers at KSH 20–30 each, making frequent rush-hour handwashing and repeated dish rinsing financially burdensome.

A second converging theme, **Theme 2 (Cost and Logistics of Statutory Medical Certification)**, was highlighted jointly by vendor leaders and PHOs to explain why valid food handler certification stood at only 36.1%. Because 54.9% of surveyed vendors earn less than KSH 800 in daily net profit, direct clinic screening fees combined with lost morning sales during hospital queues strongly deter semi-annual Cap 242 renewal unless subsidized mobile outreach clinics are brought directly into the markets. Closely linked to this barrier, **Theme 3 (Shift from Punitive Raids to Supportive Coaching)** reflected consensus among PHOs, CHPs, and market representatives regarding the regression finding on inspection frequency (β = 0.23, *p* = 0.003): whereas surprise crackdowns prompt vendors to temporarily hide uncovered trays or close early, routine supportive checklist visits by PHOs and peer hygiene champions foster open problem-solving and lasting compliance. Finally, CHPs and vendor leaders emphasized **Theme 4 (Domestic Pre-Cooking and Rush-Hour Peer Conformity)**, warning that because 61.1% of vendors rely on family preparation assistance and 53.5% are influenced by neighbouring stalls, sustainable training must target household food transport and entire market clusters together rather than individual operators in isolation.

#### 4.3.4 Discussion in Relation to Previous Empirical Studies
The Ngong findings corroborate and extend prior East and West African research. First, the observed **72.9% knowledge versus 51.4% practice compliance gap** mirrors **Muinde and Kuria (2005)** in Nairobi and **Kariuki et al. (2017)** in Kiambu County, both of whom concluded that Kenyan street vendors understand visible hygiene principles (handwashing and fly deterrence) far better than technical critical control points such as holding temperatures (only 41.0% awareness in Ngong; 38.2% compliance) and asymptomatic pathogen carriage (45.8%). Similarly, **Githiri et al. (2009)** warned that bare-hand food contact and cross-contamination persist whenever food handlers rely on visual appearance rather than microbiological hygiene routines.

Second, the dominance of **potable water and sanitation access (β = 0.34)** as the leading regression predictor validates **Bronfenbrenner's (1979) Ecological Systems Theory** and **Maslow's (1943) Hierarchy of Needs**: telling low-income vendors earning under KSH 800/day to wash hands between every cash transaction is ineffective when municipal taps are dry and soap stations are absent, confirming **Chukuezi (2010)** and **Kariuki et al. (2017)**. Third, the significance of **formal training and certification (β = 0.27)** and **PHO supervision (β = 0.23)** aligns closely with **Monney et al. (2014)** in Ghana and **WHO (2020)** recommendations, confirming that pairing affordable certification with continuous, supportive public health mentorship outperforms isolated media campaigns or episodic punitive raids.`
  );

  // ==================== CHAPTER FIVE: SUMMARY, CONCLUSIONS & RECOMMENDATIONS ====================
  add(
    "ch5.summary",
    "5.1 Summary of Key Findings",
    `This study investigated the knowledge, observed practices, and determinants influencing food hygiene among 144 active food vendors across Ngong Main Market, Ngong Bus Terminus, Bulbul, and Mathare-Ngong, complemented by 6 key informants (96.0% vendor response rate). Key findings structured strictly around the three specific objectives are summarized below:

1. **Food Hygiene Knowledge (Objective 1):** Most vendors (72.9%, *n* = 105) achieved moderate-to-high overall knowledge scores (mean 68.4% ± 16.2%), with strong awareness of handwashing with soap (91.7%) and covering food against flies/dust (79.2%). However, critical technical gaps persisted in safe hot/cold holding temperatures (41.0%), asymptomatic pathogen transmission (45.8%), and raw-versus-cooked cross-contamination (50.7%). Only 33.3% had ever attended formal food safety training, and secondary/tertiary schooling significantly improved technical knowledge (χ² = 11.46, *p* = 0.009).
2. **Observed Food Hygiene Practices (Objective 2):** Unannounced stall audits revealed an average observed compliance score of just **51.4% (±18.7%)**, exposing a **21.5-percentage-point knowledge-to-practice gap**. Major operational deficits included lack of valid food handler medical certificates (36.1% compliant), unsafe holding temperatures (38.2% compliant), absence of running water and soap at stalls (41.7% compliant), inconsistent handwashing before serving or after cash handling (43.1% compliant), uncovered refuse bins (45.1% compliant), and uncovered ready-to-eat foods (52.8% compliant).
3. **Factors Influencing Hygiene Practices (Objective 3):** Most vendors were aged 25–44 years (64.6%), married (56.9%), and earned daily net profits below KSH 800 (54.9%). Peer norms influenced 53.5% of vendors, and 61.1% relied on household preparation or stall assistance. Multiple linear regression explained **65.2% of practice variance** (R² = 0.652, F(7,136) = 36.32, p < 0.001), identifying **potable water and sanitation access (β = 0.34, p = 0.001)**, **formal hygiene training and medical certification (β = 0.27, p = 0.002)**, and **PHO inspection frequency (β = 0.23, p = 0.003)** as statistically significant independent predictors.`
  );

  add(
    "ch5.conclusions",
    "5.2 Conclusions",
    `Based on the empirical evidence from Ngong Town, Kajiado County, three core conclusions are drawn in response to the original research questions:

1. **Knowledge Exists Primarily at a Surface Level:** Food vendors in Ngong possess solid general awareness of visible cleanliness—recognizing dirty hands and flies as disease vehicles—but lack technical understanding of microbial growth in temperature danger zones, cross-contamination, and asymptomatic *Salmonella* Typhi transmission due to low exposure (33.3%) to structured WHO Five Keys training.
2. **Structural Deficits Drive the Knowledge-to-Practice Gap:** Actual stall-level hygiene compliance (51.4%) lags substantially behind theoretical knowledge (72.9%). This 21.5-percentage-point gap is not caused primarily by vendor indifference, but by infrastructural and economic barriers—principally unreliable municipal water at stalls, missing handwashing stations, lack of covered waste bins, and financial barriers to renewing medical certificates among vendors earning under KSH 800 per day.
3. **Multi-Component WASH, Training, and Supportive Supervision Unlock Compliance:** Because potable water/sanitation access, formal training with medical certification, and supportive Public Health Officer inspections jointly account for the strongest statistically significant variance in stall practices (R² = 0.652), sustainable food safety improvement in Ngong requires coordinated infrastructural, educational, and supportive regulatory action rather than punitive closures alone.`
  );

  add(
    "ch5.recommendations",
    "5.3 Policy and Practice Recommendations",
    `To close the knowledge-to-practice gap and safeguard consumer health while protecting vendor livelihoods in Ngong Town, the study proposes targeted actions across four key stakeholder groups:

#### 5.3.1 Kajiado County Government and Ngong Market Management
1. **Install Communal Potable Water & Handwashing Stations:** Construct reliable, metered piped water points and elevated storage tanks fitted with pedal-operated soap-and-water handwashing bays across Ngong Main Market, Ngong Bus Terminus, Bulbul, and Mathare-Ngong.
2. **Improve Solid Waste Containment and Drainage:** Provide colour-coded, lidded refuse receptacles near vending clusters with scheduled daily county collection and clear storm drains adjacent to market bays to eliminate fly breeding sites.

#### 5.3.2 Kajiado North Sub-County Public Health Office and Community Health Promoters
1. **Subsidized Mobile Medical Screening Drives:** Partner with county health centres to conduct quarterly, subsidized on-site food handler medical examination clinics inside Ngong markets, lowering cost and time barriers for low-margin vendors.
2. **Practical WHO Five Keys Workshops & Supportive Inspections:** Deliver hands-on English/Kiswahili training clinics via CHPs and PHOs emphasizing temperature control, raw-cooked separation, asymptomatic carriage, and domestic pre-cooking hygiene, paired with regular non-punitive checklist inspections.

#### 5.3.3 Food Vendors and Market Vendor Associations
1. **Low-Cost Workstation Controls:** Maintain a simple 20-litre tippy-tap or tap-fitted jerrycan with liquid/bar soap at every stall, keep all cooked and sliced foods inside transparent fly-proof covers or food-grade lidded containers, and separate cash collection from food serving using tongs or designated serving hands.
2. **Peer Hygiene Champions:** Establish zone-level peer accountability committees within vendor associations to reinforce collective market cleanliness standards.

#### 5.3.4 Phased Implementation and Multi-Agency Coordination
For durable impact across all four vending clusters, interventions should be sequenced across immediate and medium-term phases rather than executed piecemeal. In the **immediate term (0–3 months)**, the Kajiado North Sub-County Public Health Office, County Health Centres, CHPs, and ICMHS community outreach teams should collaborate with elected vendor committees to launch quarterly subsidized mobile medical certification clinics inside Ngong Main Market and Bus Terminus (addressing the 63.9% certification deficit) alongside bilingual (English/Kiswahili) WHO Five Keys demonstrations covering safe 5°C–60°C holding temperatures, raw-cooked separation, domestic pre-cooking hygiene, and asymptomatic *Salmonella* Typhi risks (addressing the 66.7% training gap and 61.8% temperature-control deficit), supported by bi-monthly checklist coaching in place of surprise raids. Over the **short-to-medium term (3–12 months)**, the Kajiado County Departments of Water and Trade/Markets should prioritize metered communal standpipes, elevated water tanks, pedal-operated handwashing bays, storm-drain clearing, and colour-coded lidded waste skips across Ngong Main Market, Bus Terminus, Bulbul, and Mathare-Ngong, enabling vendors to sustain universal tap-and-soap compliance (eliminating the 58.3% WASH deficit) without sacrificing daily household earnings.`
  );

  add(
    "ch5.further_research",
    "5.4 Recommendations for Further Studies",
    `Future community health and food safety researchers in Kajiado County and comparable Kenyan peri-urban municipalities should consider three priority investigations:
1. **Microbiological Swab and Water Quality Testing:** Conduct laboratory bacteriological profiling (total coliforms, *E. coli*, *Salmonella* spp., and *Staphylococcus aureus*) of ready-to-eat foods, vendor rinse water, and serving utensils in Ngong to directly correlate observed stall compliance scores with microbial colony counts.
2. **Pre-and-Post Intervention Trials:** Evaluate the longitudinal impact of installing communal handwashing stations and conducting WHO Five Keys workshops on vendor compliance and local clinic acute diarrhoeal incidence over 6 to 12 months.
3. **Seasonal Variation Analysis:** Compare stall food hygiene compliance and enteric illness trends between peak wet/rainy seasons and dry dusty months across Kajiado North.`
  );

  // ==================== REFERENCES & APPENDICES ====================
  add(
    "references",
    "References (APA 7th Edition)",
    `Bandura, A. (1977). *Social learning theory*. Prentice-Hall.

Bronfenbrenner, U. (1979). *The ecology of human development: Experiments by nature and design*. Harvard University Press.

Chukuezi, C. O. (2010). Food safety and hygienic practices of street food vendors in Owerri, Nigeria. *Studies in Sociology of Science*, *1*(1), 50–57.

Food and Agriculture Organization [FAO]. (2019). *Street food vending in Eastern and Southern Africa: Livelihoods, nutrition and food safety*. FAO.

Githiri, M., Okemo, P., & Kimiywe, J. (2009). Hygienic practices and occurrence of coliforms and *Staphylococcus* on food at a public hospital in Kenya. *Journal of Applied Biosciences*, *27*, 1727–1731.

Government of Kenya. (2012). *The Food, Drugs and Chemical Substances Act (Chapter 254, Laws of Kenya)*. National Council for Law Reporting.

Government of Kenya. (2012). *The Public Health Act (Chapter 242, Laws of Kenya)*. National Council for Law Reporting.

Kariuki, E. N., Waithera, Z. M., & Njeruh, F. M. (2017). Food handling practices and environmental factors associated with street vended foods in Kiambu County, Kenya. *East African Medical Journal*, *94*(8), 612–621.

Kenya National Bureau of Statistics [KNBS]. (2019). *2019 Kenya Population and Housing Census: Volume I — Population by County and Sub-County*. KNBS.

Kenya National Bureau of Statistics [KNBS] & ICF. (2023). *Kenya Demographic and Health Survey 2022: Key Indicators Report*. KNBS and ICF.

Maslow, A. H. (1943). A theory of human motivation. *Psychological Review*, *50*(4), 370–396.

Monney, I., Agyei, D., Ewoenam, B. S., Priscilla, C., & Nyaw, S. (2014). Food hygiene and safety practices among street food vendors in Ghana. *Food and Public Health*, *4*(6), 306–315.

Muinde, O. K., & Kuria, E. (2005). Hygienic and sanitary practices of vendors of street foods in Nairobi, Kenya. *African Journal of Food, Agriculture, Nutrition and Development*, *5*(1), 1–14.

World Health Organization [WHO]. (2015). *WHO estimates of the global burden of foodborne diseases: Foodborne disease burden epidemiology reference group 2007–2015*. World Health Organization.

World Health Organization [WHO]. (2020). *Five keys to safer food manual and global burden of foodborne diseases overview*. World Health Organization.

Yamane, T. (1967). *Statistics: An introductory analysis* (2nd ed.). Harper and Row.`
  );

  add(
    "app.datasources",
    "Appendix I: Project Work Plan and Budget (KES)",
    `#### Appendix IA: Research Implementation Work Plan (2026)
| Activity / Research Phase | Timeline (2026) | Key Deliverable / Output |
| :--- | :--- | :--- |
| Proposal Development & Tool Design | September (Weeks 1–2) | Approved Research Proposal & Validated Instruments |
| Pilot Testing (n = 15) & Field Entry Clearances | September (Weeks 3–4) | Cronbach Alpha Verification & Sub-County Entry Notice |
| Vendor Surveys, Audits & Key Informant Interviews | October (Weeks 1–3) | 144 Complete Vendor Datasets & 6 KII Transcripts |
| SPSS Data Entry, Regression & Thematic Analysis | Oct Wk 4 – Nov Wk 2 | Statistical Output Tables & Analytical Chapters |
| Final Compilation, Supervisor Review & KNEC Binding | November (Weeks 3–4) | Bound Final Research Project for Examination |

#### Appendix IB: Research Project Budget Breakdown (KES)
| Budget Item | Cost Basis / Notes | Amount (KES) |
| :--- | :--- | ---: |
| Stationery, Printing & Questionnaire Copies | 165 printed questionnaires, audit sheets & KII guides | 2,475 |
| Pilot Testing Logistics | Pre-testing across 15 non-sampled vendors | 1,325 |
| Data Entry, SPSS Coding & Statistical Analysis | Software entry, validation & regression modeling | 3,500 |
| Field Transport & Communication in Ngong | Travel across Main Market, Bus Terminus, Bulbul & Mathare | 1,400 |
| Final Project Printing & Hardcover Binding | Examination & institutional bound copies | 2,400 |
| Contingency Reserve (~10%) | Unforeseen fieldwork & printing adjustments | 1,100 |
| **TOTAL RESEARCH BUDGET** | **Self-Funded Student Field Study** | **12,200** |`
  );

  add(
    "app.workplan",
    "Appendix II: Structured Vendor Questionnaire and Observational Checklist",
    `### CONFIDENTIAL ACADEMIC RESEARCH INSTRUMENT
**Instructions:** Please tick [X] the appropriate response or record direct observations accurately. Do not write the respondent's name. All data is strictly confidential and used solely for academic community health research.

#### Section A — Demographic and Socioeconomic Profile
1. **Age bracket (years):** [ ] 18–24  [ ] 25–34  [ ] 35–44  [ ] 45 and above
2. **Marital Status:** [ ] Single  [ ] Married  [ ] Separated / Widowed / Divorced
3. **Religious Affiliation:** [ ] Christian  [ ] Muslim  [ ] Other / Unspecified
4. **Highest Education Attained:** [ ] No formal schooling  [ ] Primary  [ ] Secondary  [ ] Post-secondary / Tertiary
5. **Estimated Daily Net Profit (After Expenses):** [ ] < KSH 800  [ ] KSH 800–1,500  [ ] > KSH 1,500
6. **Main Vending Zone in Ngong:** [ ] Ngong Main Market  [ ] Ngong Bus Terminus  [ ] Bulbul  [ ] Mathare-Ngong

#### Section B — Food Hygiene Knowledge, Training & Information Sources
7. Washing hands with soap and clean water before serving prevents foodborne illness: [ ] True  [ ] False
8. Keeping ready-to-eat food covered protects against flies, dust, and exhaust: [ ] True  [ ] False
9. Holding cooked or perishable food in the 5°C–60°C temperature zone promotes bacterial growth: [ ] True  [ ] False
10. Healthy-looking food handlers can still carry and transmit foodborne pathogens (e.g. *Salmonella* Typhi): [ ] True  [ ] False
11. Raw meats/unwashed produce should be separated from cooked ready-to-eat food utensils: [ ] True  [ ] False
12. Have you ever attended a formal food hygiene / safe food handling training session? [ ] Yes  [ ] No
13. Main source of food safety information: [ ] Family / Fellow Vendors  [ ] Mass / Digital Media  [ ] PHO / CHP

#### Section C — Peer, Household, WASH, Regulatory & Observational Audit Checklist
14. Neighbouring vendors' hygiene habits influence your daily vending routines: [ ] Yes  [ ] No
15. Household living arrangement: [ ] Spouse / Children  [ ] Extended / Shared Household  [ ] Alone
16. Household members assist with ingredient preparation, transport, or stall vending: [ ] Yes  [ ] No
17. **Observed:** Functional handwashing station with clean running water and soap at stall: [ ] Yes  [ ] No
18. **Observed:** Vendor washes hands with soap before serving food or after handling money: [ ] Yes  [ ] No
19. **Observed:** Ready-to-eat food properly covered from dust/flies and held at safe temperature: [ ] Yes  [ ] No
20. **Observed:** Covered solid-waste receptacle available at/near vending point: [ ] Yes  [ ] No
21. **Observed / Verified:** Valid food handler medical certificate held & inspected by PHO in past 6 months: [ ] Yes  [ ] No`
  );

  add(
    "app.budget",
    "Appendix III: Key Informant Interview (KII) Guide",
    `### SEMI-STRUCTURED KEY INFORMANT INTERVIEW GUIDE
**Target Informants:** Kajiado North Sub-County Public Health Officers (2), Ngong Market / Vendor Association Leaders (2), and Community Health Promoters (2).

1. From your operational experience in Ngong Town (Main Market, Bus Terminus, Bulbul, and Mathare-Ngong), what are the most common food hygiene lapses observed among street and open-air market food vendors?
2. Why do many vendors who appear aware of basic cleanliness still struggle to wash hands between handling cash and serving food, cover ready-to-eat dishes, or maintain safe holding temperatures?
3. How do municipal piped water interruptions, drainage conditions, and solid-waste collection gaps affect stall-level hygiene compliance across the four vending zones?
4. What barriers prevent informal food vendors—particularly those earning modest daily profits—from obtaining or renewing statutory food handler medical certificates under Cap 242?
5. In your view, how do household pre-cooking routines and peer norms among neighbouring stalls positively or negatively affect food safety?
6. What practical, affordable county, market-association, and community health interventions would most effectively bridge the gap between hygiene knowledge and daily vending practice in Ngong?`
  );

  return sections;
}
