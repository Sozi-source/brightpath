import { computeBusinessPlanFinancials } from "../../src/lib/studio/business-plan/businessPlanMath";
import type { BusinessPlanSpecs } from "../../src/lib/studio/business-plan/businessPlanTypes";
import type { GeneratedSectionPayload } from "../../src/lib/studio/business-plan/businessPlanBuilder";

export const CHOWC_BASE_SPECS: BusinessPlanSpecs = {
  businessModel: "clinical",
  businessName: "Community Health Outreach and Wellness Centre (CHOWC)",
  tagline: "Preventive Care, Early Screening, Healthier Communities",
  industrySector: "Preventive Healthcare, Point-of-Care Diagnostics & Community Wellness",
  formOfOwnership: "Sole Proprietorship",
  registrationType: "Registration of Business Names Act (Cap 499, Laws of Kenya)",

  candidateName: "Bulimo Moses Esipila",
  admissionNumber: "2071330118",
  institutionName: "Imperial College of Medical and Health Sciences",
  supervisorName: "Humphrey Mubweka",
  course: "Diploma in Community Health and Development",
  level: "diploma",
  ownerQualifications:
    "Diploma in Community Health and Development candidate at Imperial College of Medical and Health Sciences, trained in community epidemiology, primary health care, maternal and child wellness, WASH promotion, nutrition counselling, and certified First Aid response.",
  dedicationText:
    "This business plan is dedicated to my family for their unwavering moral encouragement, prayers, and financial sacrifices throughout my diploma training, and to the residents, commuters, and market traders of Ngong Town whose everyday preventive healthcare needs inspired the Community Health Outreach and Wellness Centre (CHOWC) enterprise model.",
  acknowledgementsText:
    "Above all, I thank Almighty God for granting me good health, focus, and perseverance throughout this academic work. I extend sincere appreciation to my supervisor and lecturers in the Department of Community Health and Development at Imperial College of Medical and Health Sciences for their rigorous guidance in community health programming and health entrepreneurship. I am also grateful to local public health practitioners and community health promoters whose practical insights informed the operational design of this plan.",

  county: "Kajiado County",
  townOrMarket: "Ngong Town",
  streetOrBuilding: "Ground Floor Commercial Suite along Ngong–Kiserian Road (150m from Ngong Bus Terminus)",
  postalAddress: "P.O. Box 412–00208, Ngong Hills",
  email: "info@chowcwellness.co.ke",
  phone: "+254 700 000 000",
  locationRationale:
    "Ngong Town serves as the primary commercial and commuter hub of Kajiado North Sub-County, linking surrounding residential estates (Bulbul, Mathare-Ngong, Kibiko, Kerarapon, and Oloolua) with the Nairobi metropolitan corridor. Positioning the centre along Ngong–Kiserian Road within walking distance of Ngong Bus Terminus and Ngong Main Market provides high daily pedestrian visibility, reliable three-phase power and piped municipal water access, and immediate proximity to schools, churches, SACCO offices, and informal market traders.",

  primaryProduct: "Preventive NCD Screening, Point-of-Care Diagnostics, Nutrition Counselling & Mobile Community Outreach",
  productDescription:
    "An accessible community preventive health centre delivering five integrated service lines: (1) Blood pressure, blood glucose, HbA1c, lipid profile, and BMI/body-fat screening; (2) Maternal, child, and adolescent wellness monitoring; (3) Point-of-care rapid diagnostic tests (Malaria RDT, urinalysis, pregnancy, haemoglobin, and confidential HTS); (4) Individualized therapeutic nutrition and lifestyle counselling; and (5) Scheduled mobile corporate, school, faith-based, and market outreach camps.",
  productPackaging:
    "Walk-in 15-minute wellness screening visits, comprehensive chronic care packages with printed/WhatsApp health summaries, and on-site group outreach camps.",
  unitSellingPrice: 450,
  unitCostOfProduction: 53,
  monthlyProductionUnitsYear1: 457,
  annualGrowthRateYear2: 0.24,
  annualGrowthRateYear3: 0.2,

  targetCustomersDescription:
    "Walk-in adult residents and commuters (30+ years), Ngong Main Market traders and food vendors, primary and secondary schools and churches seeking termly health drives, and local SACCOs, supermarkets, and SMEs requiring workplace wellness and First Aid training.",
  totalMarketPopulation:
    "306,596 residents in Kajiado North Sub-County (KNBS 2019 Population and Housing Census), with high daily commuter concentration in Ngong Ward",
  projectedMarketSharePercentage: 2.5,
  competitors: [
    {
      name: "Ngong Sub-County Hospital (Public Facility)",
      location: "Ngong Town",
      priceLevel: "Subsidized / KES 100–300",
      strengths: "Low public user fees, broad inpatient and emergency referral capacity, SHA-accredited",
      weaknesses: "Heavy outpatient congestion, 3–5 hour average waiting times, limited individualized lifestyle coaching",
    },
    {
      name: "Private Hospitals & Medical Centres",
      location: "Ngong–Karen Corridor",
      priceLevel: "KES 1,500–3,000 consultation",
      strengths: "Specialist doctors, inpatient wards, and imaging infrastructure",
      weaknesses: "High consultation and lab tariffs unaffordable for routine monthly preventive screening",
    },
    {
      name: "Retail Pharmacies / Chemists",
      location: "Ngong Bus Terminus & Market",
      priceLevel: "KES 100–500 per test/dispense",
      strengths: "Convenient roadside access and quick over-the-counter dispensing",
      weaknesses: "Limited structured nutrition counselling, privacy constraints, and minimal chronic-care follow-up",
    },
    {
      name: "Standalone Private Laboratories",
      location: "Ngong Commercial Centre",
      priceLevel: "KES 400–2,500 per assay",
      strengths: "Broad diagnostic test menus and quick turnaround",
      weaknesses: "No preventive health education, maternal-child wellness, or mobile community outreach",
    },
  ],
  marketingPromotionBudgetMonthly: 8000,

  machinery: [
    { item: "Digital Upper-Arm BP Monitors & Stethoscopes", quantity: 3, unitCost: 6500, supplier: "MEDS / Nairobi Medical Supplies [Confirm quote]" },
    { item: "Point-of-Care Glucometers, HbA1c & Lipid Meters", quantity: 2, unitCost: 18000, supplier: "Nairobi Diagnostic Distributors [Confirm quote]" },
    { item: "Digital Weighing Scale, Stadiometer & Body Fat Analyzer", quantity: 2, unitCost: 9000, supplier: "Lab Equipment Kenya Ltd [Confirm quote]" },
    { item: "Pulse Oximeters, Infrared Thermometers & Otoscope", quantity: 3, unitCost: 5500, supplier: "Medical Supplies Depot [Confirm quote]" },
    { item: "Benchtop Centrifuge, Clinical Microscope & Lab Accessories", quantity: 1, unitCost: 65000, supplier: "MedLab Kenya Ltd [Confirm quote]" },
    { item: "Examination Couch, Privacy Screens & Portable Outreach Beds", quantity: 2, unitCost: 17500, supplier: "Nairobi Hospital Furniture [Confirm quote]" },
    { item: "Reception Seating (12-Seater), Desks, Lockable Cabinets & Branded Outreach Gazebo", quantity: 1, unitCost: 65000, supplier: "Local Carpentry & Branding Mart [Confirm quote]" },
    { item: "Clinic Laptop, Thermal POS Receipt Printer, Wi-Fi Router & EMR Setup", quantity: 1, unitCost: 45000, supplier: "Local ICT Supplier [Confirm quote]" },
  ],
  rawMaterials: [
    { material: "Blood Glucose, HbA1c & Lipid Test Strips and Lancets", monthlyQuantity: "350 test units", monthlyCost: 11500, supplier: "KEMSA / MEDS-Approved Distributor" },
    { material: "Point-of-Care RDT Cassettes (Malaria, Typhoid, Urinalysis, hCG, Hb)", monthlyQuantity: "150 test kits", monthlyCost: 8500, supplier: "Certified Diagnostic Wholesaler" },
    { material: "Examination Gloves, Alcohol Swabs, Cotton, Sanitizer & Sharps Boxes", monthlyQuantity: "Monthly clinic pack", monthlyCost: 4200, supplier: "Medical Consumables Depot" },
  ],
  workshopSquareMeters: 70, // ~750 sq ft
  monthlyRent: 25000,

  staffing: [
    {
      position: "Centre Director & Lead Community Health Officer",
      count: 1,
      monthlySalary: 25000,
      duties: "Strategic oversight, outreach mobilization, community health education, nutrition coaching, stakeholder partnerships, and financial control.",
      qualifications: "Diploma in Community Health & Development (ICMHS); Certified First Aid & Health Management.",
    },
    {
      position: "Registered Nurse / Clinical Officer",
      count: 1,
      monthlySalary: 28000,
      duties: "Clinical triage, NCD screening interpretation, maternal-child wellness visits, acute medical referrals, and home-based care supervision.",
      qualifications: "Diploma in Nursing (KRCHN) or Clinical Medicine; valid NCK or COC practicing licence.",
    },
    {
      position: "Medical Laboratory Technologist",
      count: 1,
      monthlySalary: 22000,
      duties: "Point-of-care diagnostics, capillary/venous blood draws, urinalysis, microscopy, internal QC, and biohazard safety.",
      qualifications: "Diploma in Medical Laboratory Sciences; valid KMLTTB registration & practicing licence.",
    },
    {
      position: "Front Desk, Cashier & Health Records Officer",
      count: 1,
      monthlySalary: 15000,
      duties: "Client reception, digital EMR scheduling, M-Pesa/POS eTIMS billing, FEFO reagent logs, and follow-up reminders.",
      qualifications: "Certificate/Diploma in Health Records or Business Administration; computer literate.",
    },
  ],

  preOperationalCosts: 165000,
  workingCapitalBuffer: 185000,
  ownerEquityAmount: 450000,
  loanAmount: 200000,
  loanInterestRateAnnual: 12,
  loanTenureMonths: 24,
  monthlyOverheads: {
    rent: 25000,
    electricity: 4000,
    water: 2000,
    transport: 5000,
    marketing: 8000,
    stationeryMisc: 5000,
  },
};

export function buildChowcBusinessPlanSections(
  specs: BusinessPlanSpecs,
  mode: "personal" | "marketplace"
): GeneratedSectionPayload[] {
  const fin = computeBusinessPlanFinancials(specs);
  const formatKES = (n: number) => Math.round(n).toLocaleString("en-KE");

  const cand = mode === "marketplace" ? "{{CANDIDATE_NAME}}" : specs.candidateName;
  const adm = mode === "marketplace" ? "{{ADMISSION_NUMBER}}" : specs.admissionNumber;
  const inst = mode === "marketplace" ? "{{INSTITUTION_NAME}}" : specs.institutionName;
  const sup = mode === "marketplace" ? "{{SUPERVISOR_NAME}}" : specs.supervisorName;
  const town = mode === "marketplace" ? "{{TARGET_TOWN}}" : specs.townOrMarket;
  const county = mode === "marketplace" ? "{{TARGET_COUNTY}}" : specs.county;
  const street = mode === "marketplace" ? "{{STREET_ADDRESS}}" : specs.streetOrBuilding;
  const postal = mode === "marketplace" ? `{{POSTAL_ADDRESS}}, ${town}` : specs.postalAddress;
  const phone = mode === "marketplace" ? "{{PHONE_NUMBER}}" : specs.phone;
  const email = mode === "marketplace" ? "{{EMAIL_ADDRESS}}" : specs.email;

  const y1Units = Math.round(fin.annualSalesYear1 / specs.unitSellingPrice);
  const y2Units = Math.round(fin.annualSalesYear2 / specs.unitSellingPrice);
  const y3Units = Math.round(fin.annualSalesYear3 / specs.unitSellingPrice);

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
    `${specs.dedicationText}`
  );

  add(
    "prelim.declaration",
    "Declaration and Approval",
    `### STUDENT DECLARATION

I declare that this business plan titled **Community Health Outreach and Wellness Centre (CHOWC)** is my original entrepreneurial and academic work and has not been submitted, in whole or in part, for examination or the award of any diploma, certificate, or degree in any other institution.

**Candidate Name:** ${cand}  
**Index / Admission Number:** ${adm}  
**Institution:** ${inst}  
**Signature:** ______________________________ **Date:** ______________________

---

### SUPERVISOR APPROVAL

This business plan has been reviewed under my academic supervision and is hereby recommended for submission to the Kenya National Examinations Council (KNEC) in partial fulfilment of the requirements for the award of the Diploma in Community Health and Development.

**Supervisor Name:** ${sup}  
**Designation:** Project Supervisor, Department of Community Health and Development  
**Institution:** ${inst}  
**Signature:** ______________________________ **Date:** ______________________`
  );

  add(
    "prelim.acknowledgements",
    "Acknowledgements",
    `${specs.acknowledgementsText}`
  );

  add(
    "prelim.executive_summary",
    "Executive Summary / Synopsis",
    `Community Health Outreach and Wellness Centre (CHOWC) is a proposed community-based preventive healthcare, point-of-care diagnostic screening, maternal-child wellness, and mobile outreach enterprise to be established in ${town}, ${county}, Kenya. Developed by ${cand} as part of the Diploma in Community Health and Development programme at ${inst}, the enterprise addresses a persistent gap in local primary health access: overcrowded public facilities with 3–5 hour waiting times on one hand, and private hospitals charging KES 1,500–3,000 for routine consultations on the other.

Rapid urbanization across Kenya's peri-urban towns has driven an epidemiological transition marked by rising non-communicable diseases (NCDs)—with the Kenya STEPwise Survey reporting adult hypertension prevalence near 24%—alongside recurring preventable communicable illnesses and nutritional gaps. CHOWC bridges this gap through a walk-in wellness clinic operating extended hours (7:30 AM – 7:30 PM, Monday to Saturday) paired with scheduled mobile outreach camps serving schools, churches, market vendors, and corporate workplaces. Clinical and laboratory procedures will be delivered by licensed NCK/COC and KMLTTB professionals within strict Ministry of Health (MOH) referral protocols.

The venture requires an initial start-up capital investment of **KES ${formatKES(fin.totalStartupCapital)}**, covering clinical, laboratory, furniture, and ICT assets (KES ${formatKES(fin.totalMachineryCost)}), pre-operational partitioning and licensing setup (KES ${formatKES(fin.totalPreOperationalCost)}), and working capital/reagent inventory reserves (KES ${formatKES(specs.workingCapitalBuffer)}). Financing is mobilized through owner and family equity of **KES ${formatKES(fin.ownerEquityAmount)}** (${Math.round((fin.ownerEquityAmount / fin.totalFunding) * 100)}%) and a 24-month Youth Enterprise / SME SACCO loan of **KES ${formatKES(fin.loanAmount)}** (${Math.round((fin.loanAmount / fin.totalFunding) * 100)}%) at 12.0% annual interest.

Deterministic financial projections demonstrate strong commercial and social viability. At a weighted average service tariff of **KES ${formatKES(specs.unitSellingPrice)}** per visit and steady-state capacity of **${formatKES(specs.monthlyProductionUnitsYear1)} service units per month** (phased from 65% in Months 1–2 to 100% by Month 5), Year 1 gross revenue reaches **KES ${formatKES(fin.annualSalesYear1)}**, yielding a gross profit of **KES ${formatKES(fin.annualGrossProfitYear1)}** (${fin.grossProfitMarginPercent}% margin) and a net profit after provisional 30% tax of **KES ${formatKES(fin.netProfitYear1)}** (${fin.netProfitMarginPercentYear1}% net margin). Monthly operational break-even occurs at **${formatKES(fin.breakEvenUnitsMonthly)} service visits** (**KES ${formatKES(fin.breakEvenRevenueMonthly)}** revenue), representing ${fin.breakEvenLevelPercent}% of planned monthly capacity.`
  );

  // ==================== CHAPTER ONE: BUSINESS DESCRIPTION ====================
  add(
    "ch1.name",
    "1.1 Business Name and Brand Concept",
    `#### 1.1.1 Registered Business Identity and Contact Profile
The proposed enterprise will operate under the business name **Community Health Outreach and Wellness Centre (CHOWC)**. The name was selected intentionally to communicate both a fixed, welcoming physical clinic ("Wellness Centre") and proactive field delivery into surrounding neighbourhoods, schools, and markets ("Community Health Outreach"). Unlike curative-only clinics whose branding signals illness or emergency care, CHOWC positions itself as an everyday partner in preventive health maintenance, early disease detection, and family wellbeing in ${town}, ${county}.

| Identity Attribute | Specification |
| :--- | :--- |
| **Proposed Business Name** | Community Health Outreach and Wellness Centre (CHOWC) |
| **Trade Slogan** | *"Preventive Care, Early Screening, Healthier Communities"* |
| **Physical Premises** | ${street}, ${town}, ${county} |
| **Postal Address** | ${postal} |
| **Telephone & WhatsApp Desk** | ${phone} |
| **Official Email Address** | ${email} |
| **Target Launch Window** | January 2027 (subject to BRS, County, KMPDC/KMLTTB & NEMA approvals) |

#### 1.1.2 Brand Positioning and Visual Symbolism
CHOWC's visual identity will feature a clean medical-teal and Kenyan-gold emblem combining a protective shield, a heartbeat pulse line, and an outreach cross. Teal communicates clinical hygiene, calm professionalism, and trustworthiness, while gold conveys warmth, community vitality, and accessible care. All signage, staff aprons, outreach gazebos, and client health summary cards will carry consistent branding while strictly adhering to Kenya Medical Practitioners and Dentists Council (KMPDC) and Ministry of Health (MOH) ethical communication rules—avoiding sensationalist or unverified cure claims.`
  );

  add(
    "ch1.location",
    "1.2 Business Location and Physical Infrastructure",
    `#### 1.2.1 Site Selection and Catchment Accessibility
The main wellness centre will occupy an approximate **${specs.workshopSquareMeters} square metres (750 sq ft)** ground-floor commercial suite located at **${street}** in **${town}, ${county}**. Ground-floor positioning is essential for a community health facility because it guarantees barrier-free access for elderly clients, expectant mothers, persons with mobility challenges, and strollers without requiring stair climbing.

Positioning within the primary commercial and commuter corridor of ${town} places CHOWC directly along daily pedestrian flows connecting public transport termini, open-air markets, retail shops, and residential estates. Clients working in the informal sector or commuting along the regional highway can complete a 15-minute blood pressure, blood glucose, or rapid diagnostic screen on their way to or from work without losing half a day's wages.

#### 1.2.2 Physical Infrastructure and Utility Readiness
The proposed site is planned around confirmed commercial infrastructure standards required for clinical operations (subject to formal pre-lease inspection and County Public Health clearance):
1. **Road and Transport Access:** Direct frontage on a tarmacked urban road served by matatus and boda-bodas, enabling rapid dispatch of mobile outreach teams and straightforward ambulance access in case an acute client requires emergency referral to the nearest sub-county or Level 4/5 hospital.
2. **Potable Water and Sanitation:** Continuous municipal piped water connection backed up by a 500-litre elevated clean-water storage tank, pedal-operated handwashing sinks in the laboratory and consultation rooms, and separate client/staff sanitary washrooms.
3. **Electricity and Cold-Chain Backup:** Reliable Kenya Power (KPLC) grid connection fitted with surge protection and a rechargeable solar/inverter backup unit to safeguard diagnostic analyzers, EMR laptops, lighting, and refrigerated test kits during power interruptions.
4. **Telecommunications and Waste Access:** High-speed fibre/4G Wi-Fi for digital health records and KRA eTIMS invoicing, alongside controlled rear-corridor access for scheduled NEMA-licensed medical waste collection.`
  );

  add(
    "ch1.ownership",
    "1.3 Form of Business Ownership",
    `#### 1.3.1 Legal Structure and Rationale
CHOWC will initially be established as a **${specs.formOfOwnership}** registered under the **${specs.registrationType}** through the Business Registration Service (BRS) on the eCitizen portal, wholly owned and directed by **${cand}**. For an early-stage, community-rooted enterprise with KES ${formatKES(fin.totalStartupCapital)} in initial capital, a sole proprietorship offers clear advantages:
- **Low Registration Cost and Speed:** Statutory business name search and registration can be completed swiftly online via BRS, allowing resources to be prioritized for clinical equipment and regulatory compliance.
- **Direct Managerial Accountability:** As founder and lead Community Health Officer, the proprietor maintains immediate oversight of service quality, client confidentiality, reagent inventory, and daily cash reconciliation.
- **Streamlined Decision-Making:** Scheduling community outreach camps, adjusting clinic hours, or introducing seasonal screening drives requires no protracted board formalities.

#### 1.3.2 Capital Contribution and Future Incorporation Roadmap
While the sole proprietor bears unlimited legal liability for business obligations during Phase 1, clinical liability will be mitigated through mandatory Professional Indemnity Insurance and strict adherence to licensed practitioner scopes (KRCHN/CO and KMLTTB). Initial equity of **KES ${formatKES(fin.ownerEquityAmount)}** combines personal savings (KES 250,000) and non-dilutive family/community support (KES 200,000), complemented by a KES ${formatKES(fin.loanAmount)} microfinance/Youth Fund facility. By Year 3, once the centre expands to automated biochemistry and a mobile outreach van, CHOWC is proposed to convert into a **Private Limited Company (CHOWC Health Services Ltd)** under the Companies Act (2015) to ring-fence institutional liabilities and onboard impact health investors.`
  );

  add(
    "ch1.nature",
    "1.4 Nature of Business and Industry Sector",
    `#### 1.4.1 Sector Classification and Value Proposition
CHOWC operates within Kenya's **tertiary preventive healthcare, outpatient wellness, and point-of-care diagnostic services sector**. Rather than competing with acute surgical or inpatient hospitals, the enterprise focuses on primary prevention, early screening, health education, nutrition support, and community outreach—core pillars of Kenya's Primary Health Care (PHC) strategy and Universal Health Coverage (UHC) agenda under the Social Health Authority (SHA) framework.

#### 1.4.2 Epidemiological and Economic Context in Kenya
Kenya faces a well-documented "double burden of disease" characterized by persistent communicable illnesses (malaria, enteric fever/typhoid, acute diarrhoeal diseases, respiratory infections) alongside rapidly rising non-communicable diseases (NCDs). According to the Kenya National Bureau of Statistics (KNBS) and Ministry of Health (MOH) STEPwise Survey for NCD Risk Factors, approximately **24% of Kenyan adults have raised blood pressure (hypertension)**, yet a large proportion remain undiagnosed until serious cardiovascular complications occur. Similarly, diabetes prevalence and urban overweight/obesity rates continue to rise among working-age adults due to sedentary commuting and dietary shifts.

In ${town} and across ${county}, rapid peri-urban population growth (supported by the 2019 KNBS Kenya Population and Housing Census showing fast-expanding commuter towns) has outpaced public outpatient clinic expansion. Residents routinely defer routine blood pressure, blood glucose, or child growth checks because public hospitals are congested while private hospitals are expensive. CHOWC transforms preventive healthcare into an affordable, dignified, 15-minute routine.`
  );

  add(
    "ch1.products",
    "1.5 Products and Services Offered",
    `#### 1.5.1 Integrated Service Portfolio
CHOWC delivers five complementary preventive and diagnostic service lines structured to serve both walk-in clinic clients and mobile community outreach groups. All clinical procedures and laboratory diagnostics are executed exclusively by appropriately licensed staff within Kenyan statutory boundaries.

| Service Line | Core Procedures & Deliverables | Target Client Group | Indicative Fee (KES) | Est. Variable Cost (KES) |
| :--- | :--- | :--- | ---: | ---: |
| **1. Basic Vitals & Wellness Check** | Blood pressure, pulse, SpO2, weight, height, BMI, brief health risk consultation & card | Commuters, adults 30+, traders | 300 | 30 |
| **2. Comprehensive NCD Screening Package** | BP, fasting/random blood glucose, HbA1c or lipid profile, BMI/body fat analysis & diet brief | Hypertensive/diabetic risk adults | 1,200 | 180 |
| **3. Point-of-Care Rapid Diagnostics** | Malaria RDT, urinalysis, hCG pregnancy test, haemoglobin estimation, confidential HTS | Symptomatic & walk-in clients | 400 | 65 |
| **4. Nutrition & Maternal-Child Wellness** | ANC/PNC nutrition education, child growth/MUAC monitoring, therapeutic diet plans & WhatsApp follow-up | Mothers, children <5, NCD clients | 450 | 40 |
| **5. Mobile Outreach & First Aid Camps** | On-site BP, glucose, BMI, food-handler hygiene talks & summary institutional report | Schools, churches, SACCOs, vendors | 500 | 55 |

#### 1.5.2 Unique Selling Propositions (USPs)
1. **15-Minute Turnaround and Extended Hours:** Open 7:30 AM to 7:30 PM (Monday–Saturday) so fasting clients can test before work and commuters can visit in the evening.
2. **Preventive Counselling Included:** Unlike standalone labs or chemists that merely hand over test slips or sell drugs, every CHOWC screen includes structured lifestyle, diet, and hygiene guidance plus a two-week SMS/WhatsApp follow-up check.
3. **Ethical Two-Way Referral Protocol:** Clients presenting with severe hypertension, acute infection, obstetric danger signs, or abnormal lab panels receive standardized MOH referral letters to accredited sub-county or private hospitals—building long-term medical trust.`
  );

  add(
    "ch1.mission",
    "1.6 Vision, Mission, and Core Values",
    `#### 1.6.1 Vision Statement
To become the most trusted, accessible, and impactful community-based preventive healthcare and wellness centre in ${county}, empowering households, schools, and workplaces to detect health risks early and thrive.

#### 1.6.2 Mission Statement
To deliver affordable, dignified, culturally sensitive, and evidence-based preventive health screening, point-of-care diagnostics, maternal-child wellness, nutrition education, and mobile outreach services to communities in ${town} and surrounding areas.

#### 1.6.3 Core Operating Values
1. **Compassion and Client Dignity:** Treating every walk-in patient, market trader, and elderly client with empathy, patience, and zero stigma regardless of socioeconomic background.
2. **Confidentiality and Data Integrity:** Protecting all personal and diagnostic health records in locked physical files and password-protected EMR systems compliant with Kenya's Data Protection Act (2019).
3. **Preventive Excellence:** Prioritizing proactive screening, early risk identification, and practical health literacy over costly late-stage curative crisis management.
4. **Affordability and Transparency:** Displaying itemized service fees openly at reception so clients know exact charges before any procedure begins.
5. **Regulatory and Professional Accountability:** Operating strictly within MOH, KMPDC, NCK, COC, KMLTTB, and NEMA standards with zero tolerance for unlicensed practice.`
  );

  add(
    "ch1.goals",
    "1.7 Business Goals and Objectives",
    `CHOWC's strategic objectives follow the SMART framework (Specific, Measurable, Achievable, Relevant, and Time-bound) across a three-year operational horizon:

#### 1.7.1 Short-Term Objectives (Year 1)
1. **Pre-Launch Readiness (Months 1–2):** Complete premises leasing, 5-zone clinic partitioning, equipment procurement, and statutory licensing (BRS, County SBP, KMPDC/KMLTTB, NEMA) within 60 days of capital mobilization.
2. **Service Throughput Ramp-Up (Months 1–12):** Grow client volume from 65% capacity (~297 units/month) in Months 1–2 to full steady-state capacity of **${formatKES(specs.monthlyProductionUnitsYear1)} service units per month** from Month 5 onward, achieving **${formatKES(y1Units)} total service engagements** in Year 1.
3. **Institutional Outreach Partnerships:** Sign formal wellness screening agreements with at least **8 local schools, 5 faith-based organizations, and 6 SMEs/SACCOs** within ${town} and neighbouring wards by Month 9.
4. **Financial Break-Even and Profitability:** Surpass monthly break-even volume (**${formatKES(fin.breakEvenUnitsMonthly)} service units/month**) by Month 3–5 and deliver Year 1 gross revenue of **KES ${formatKES(fin.annualSalesYear1)}** with net profit after tax of **KES ${formatKES(fin.netProfitYear1)}**.

#### 1.7.2 Long-Term Objectives (Years 2–3)
1. **Diagnostic Menu Expansion (Year 2):** Achieve 24% annual revenue growth to **KES ${formatKES(fin.annualSalesYear2)}** by reinvesting Year 1 retained earnings into an automated haematology/biochemistry analyzer and expanded chronic-care follow-up subscriptions.
2. **Mobile Outreach Fleet (Year 3):** Expand revenue by a further 20% to **KES ${formatKES(fin.annualSalesYear3)}**, acquire a dedicated branded mobile wellness van to reach underserved peri-urban and rural wards across ${county}, and transition into a Private Limited Company.`
  );

  add(
    "ch1.justification",
    "1.8 Justification and Commercial Viability",
    `#### 1.8.1 Public Health Need and Affordability Rationale
In ${town} and comparable fast-growing Kenyan towns, households face a stark service divide. Public sub-county hospitals provide low-cost care but are overwhelmed by acute curative queues, forcing someone seeking a simple blood pressure check, fasting glucose screen, or child nutrition review to wait 3 to 5 hours. Private hospitals provide prompt service but charge KES 1,500–3,000 for consultation alone before diagnostic fees. CHOWC fills this "missing middle" with transparent, community-priced preventive services starting at KES 300–500.

#### 1.8.2 Commercial Viability and Community Impact
From a financial perspective, preventive point-of-care services enjoy a strong unit contribution margin (**KES ${formatKES(fin.contributionMarginPerUnit)} per service unit**, or **${Math.round((fin.contributionMarginPerUnit / specs.unitSellingPrice) * 100)}%**), because direct reagent costs average ~11.8% of revenue while fixed labour and facility costs are leveraged across both walk-in visits and high-volume group outreach camps. Socially, the venture creates **4 full-time skilled healthcare jobs** plus stipends for **2 local Community Health Promoters (CHPs)**, improves early detection of silent hypertension and diabetes, and supports food-vendor and school hygiene compliance. All demand and price figures remain candidate planning assumptions subject to formal pre-launch local validation.`
  );

  add(
    "ch1.entry",
    "1.9 Entry and Growth Strategy",
    `#### 1.9.1 Market Penetration Strategy (Months 1–6)
CHOWC will enter the ${town} market through trust-building visibility rather than heavy commercial advertising:
1. **Monthly "Know Your Numbers" Free BP Saturdays:** Partnering with local market committees and churches on the first Saturday of each month to provide free blood pressure checks and health literacy flyers, converting identified at-risk adults into scheduled walk-in wellness clients.
2. **Institutional Outreach Pitches:** Presenting concise corporate/school wellness proposals to local school heads, SACCO managers, and matatu/boda-boda associations offering convenient on-site group screening at KES 500 per participant.
3. **CHP and Clinic Referral Networking:** Introducing CHOWC's services ethically to local physicians, pharmacies, and Community Health Promoters as a complementary preventive and lifestyle-counselling partner.

#### 1.9.2 Phased Growth Strategy (Years 2–3)
Once Month 1–6 clinic cash flows stabilize, growth will proceed along three disciplined tracks: (a) introducing quarterly chronic-care monitoring bundles (hypertension/diabetes follow-up pass), (b) offering NITA/DOSHS-aligned workplace First Aid and food-handler wellness workshops for local hospitality and food-vending businesses, and (c) scaling mobile outreach camps into neighbouring sub-county settlements using retained profits rather than excessive new debt.`
  );

  add(
    "ch1.swot",
    "1.10 SWOT Analysis",
    `A realistic internal and external appraisal of CHOWC is presented in Table 1.1 alongside concrete operational responses to each factor.

| SWOT Dimension | Identified Factor | Strategic Response / Control Measure |
| :--- | :--- | :--- |
| **Strengths (Internal)** | Qualified Community Health & Development founder paired with licensed KRCHN/CO and KMLTTB staff; accessible ground-floor site near high-footfall commuter hub; lean cost structure combining walk-in and mobile outreach income. | Maintain visible professional credentials, strict scope boundaries, and 15-minute client turnaround standards. |
| **Weaknesses (Internal)** | New market entrant requiring initial community trust; limited Year 1 diagnostic scope (no X-ray or ultrasound); modest initial working capital buffer. | Execute monthly free BP community drives to build trust early; establish formal hospital referral links for imaging; enforce tight credit/cash controls. |
| **Opportunities (External)** | Rapidly growing commuter population in ${town}, ${county}; rising NCD prevalence (~24% adult hypertension nationally); increasing corporate, school, and food-vendor demand for wellness and hygiene checks; SHA preventive health awareness. | Package affordable group screening camps for schools, churches, and SMEs; offer structured lifestyle coaching that chemists lack. |
| **Threats (External)** | Price competition from informal chemists dispensing medication without screening; foreign-exchange volatility affecting imported reagent strip prices; potential delays in county/regulatory facility approvals. | Differentiate through diagnostic evidence and nutrition follow-up; bulk-source KEMSA/MEDS-approved reagents; initiate licensing applications 60 days before launch. |`
  );

  // ==================== CHAPTER TWO: MARKETING PLAN ====================
  add(
    "ch2.customers",
    "2.1 Potential Customers and Market Segments",
    `CHOWC's target market in ${town} and surrounding ${county} estates is segmented into four distinct, reachable customer groups based on health needs, ability to pay, and service access preferences:

| Segment | Share of Vol. | Demographic & Behavioural Profile | Primary Service Needs |
| :--- | :---: | :--- | :--- |
| **1. Walk-In Urban & Peri-Urban Adults** | 50% | Working adults aged 25–65, commuters, and families seeking fast evening/weekend care without hospital queues. | Routine BP/glucose screening, rapid diagnostics (malaria, urinalysis, Hb), nutrition plans, ANC/PNC support. |
| **2. Informal Traders & Food Vendors** | 20% | Open-air market traders, bus-stage operators, and street/market food handlers earning daily cash incomes. | Affordable KES 300 vitals checks, hygiene/food-safety education, and early symptomatic screening. |
| **3. Schools, Colleges & Faith Institutions** | 15% | Primary/secondary schools, TVET colleges, and churches hosting large weekend congregations. | Termly student BMI/vision/deworming drives, adolescent wellness talks, First Aid training, Sunday outreach camps. |
| **4. Corporate SMEs & SACCO Workplaces** | 15% | Local SACCOs, microfinance branches, supermarkets, and hospitality businesses. | Annual staff wellness screening days, NCD risk reports, and occupational health/First Aid workshops. |

This diversified four-segment mix ensures CHOWC is never overly dependent on a single revenue source—walk-in adult traffic sustains daily cash flow, while institutional and school camps stabilize volume across slower mid-month periods.`
  );

  add(
    "ch2.demand",
    "2.2 Market Share and Projected Total Demand",
    `#### 2.2.1 Catchment Population and Demand Estimation
According to the Kenya National Bureau of Statistics (KNBS 2019 Population and Housing Census), Kajiado North Sub-County has a population of **306,596 residents** (within a county total of 1,117,840), making it one of the fastest-urbanizing peri-urban corridors in Kenya. When personalized for ${town}, ${county}, the immediate reachable catchment of urban/peri-urban households, commuters, traders, and school/workplace populations provides substantial demand for affordable preventive care.

Using conservative planning assumptions:
- **Immediate Walk-In & Outreach Catchment:** ~45,000 adults, youths, and school-going dependents residing or working within a 5 km radius of ${town} centre.
- **Addressable Annual Preventive Screening Market:** Assuming 40% of catchment residents seek at least one outpatient check, rapid test, or wellness screening per year (18,000 individuals x avg. 1.5 visits = **27,000 annual service visits**, or ~2,250 visits/month).
- **CHOWC Target Market Share (Year 1):** At steady-state capacity of **${formatKES(specs.monthlyProductionUnitsYear1)} service units per month** (~4,981 annual visits in Year 1 factoring Month 1–4 ramp-up, or ~5,484 annualized steady-state visits), CHOWC requires only **~20% of the immediate 2,250 monthly addressable visits**—or approximately **2.5% of the broader sub-county market**—confirming that volume targets are realistic and achievable.

#### 2.2.2 Evidence Status
Catchment utilization rates and willingness-to-pay frequencies are planning estimates grounded in KNBS demographic data and Kenya STEPwise NCD burden benchmarks, and should be validated through a pre-launch local household and employer rapid survey.`
  );

  add(
    "ch2.competitors",
    "2.3 Competitor Analysis",
    `Clients in ${town}, ${county} currently choose among four main healthcare alternatives. Table 2.1 benchmarks their observed strengths, limitations, and CHOWC's strategic differentiation.

| Competitor Category | Location | Typical Price Level | Key Strengths | Key Weaknesses | CHOWC Competitive Advantage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Sub-County Public Hospital** | ${town} Central | KES 100–300 (Subsidized) | Low user fees; full inpatient/emergency care; SHA coverage | Severe crowding; 3–5 hour queues; minimal diet/lifestyle counselling | 15-minute turnaround; extended 7:30 AM–7:30 PM hours; personalized coaching |
| **Private Hospitals & Medical Centres** | Urban / Highway Corridor | KES 1,500–3,000 consult | Resident doctors; imaging & inpatient beds | High fees prohibitive for routine preventive checks | 60–75% lower preventive screening cost; proactive mobile outreaches |
| **Retail Chemists / Pharmacies** | Bus Stage & Market | KES 100–500 | Roadside convenience; instant drug sales | Often lack diagnostics, privacy, and structured nutrition follow-up | Evidence-based screening before advice; zero drug-overprescribing bias |
| **Standalone Private Labs** | Town Commercial Plazas | KES 400–2,500 per test | Specialized lab assays | No holistic wellness counselling, maternal care, or outreach camps | Integrated testing + nutrition counselling + two-week follow-up |

Competitor fees and service hours are baseline Kenyan market benchmarks and will be re-verified locally in ${town} via a competitor price audit prior to final tariff publication.`
  );

  add(
    "ch2.pricing",
    "2.4 Pricing Strategy and Cost Structure",
    `#### 2.4.1 Tiered Value-Based and Cost-Plus Pricing
CHOWC uses a hybrid **cost-plus and value-based pricing model** calibrated for Kenyan peri-urban household purchasing power. Every tariff covers direct reagent/consumable costs, contributes meaningfully toward clinical salaries and rent, and remains 60%–75% below private hospital outpatient consultation fees.

| Service Package | Unit Price (KES) | Est. Direct Variable Cost (KES) | Unit Contribution (KES) | Contribution Margin (%) | Target Monthly Mix |
| :--- | ---: | ---: | ---: | :---: | :---: |
| Basic Vitals & Wellness Check | 300 | 30 | 270 | 90.0% | 220 visits |
| Comprehensive NCD Screening | 1,200 | 180 | 1,020 | 85.0% | 45 packages |
| Point-of-Care Rapid Diagnostics | 400 | 65 | 335 | 83.8% | 90 tests |
| Nutrition & Maternal-Child Visit | 450 | 40 | 410 | 91.1% | 40 visits |
| Mobile Corporate/School Outreach | 500 | 55 | 445 | 89.0% | 62 participants |
| **Weighted Steady-State Average** | **${formatKES(specs.unitSellingPrice)}** | **${formatKES(specs.unitCostOfProduction)}** | **${formatKES(fin.contributionMarginPerUnit)}** | **${Math.round((fin.contributionMarginPerUnit / specs.unitSellingPrice) * 100)}%** | **${formatKES(specs.monthlyProductionUnitsYear1)} units** |

#### 2.4.2 Payment Terms and Discounts
Walk-in clients pay instantaneously via **Lipa na M-Pesa (Till/Paybill)**, debit card, or cash with KRA eTIMS receipts. Institutional school and corporate outreach camps require a 50% booking deposit prior to deployment and balance settlement within 14 days of report submission, earning a 10%–15% group volume discount for cohorts exceeding 40 participants.`
  );

  add(
    "ch2.promotion",
    "2.5 Advertising and Sales Promotion Strategy",
    `CHOWC allocates a disciplined monthly marketing and community outreach budget of **KES ${formatKES(specs.marketingPromotionBudgetMonthly)}** (KES ${formatKES(specs.marketingPromotionBudgetMonthly * 12)} annually) focused on high-trust grassroots channels compliant with Kenyan medical advertising ethics:

1. **Monthly "Know Your Numbers" Free BP Saturdays:** Hosting one Saturday morning screening desk per month in partnership with local churches or market associations to offer complimentary blood pressure and BMI checks. At-risk clients receive educational leaflets and invitations for full glucose/lipid screening at the centre.
2. **Community Health Promoter (CHP) Referral Mobilization:** Engaging two trained local CHPs with modest outreach stipends to sensitize households, mothers, and market food vendors on early screening, hygiene, and child growth monitoring.
3. **Digital & WhatsApp Business Health Desk:** Operating a verified WhatsApp Business line for appointment booking, automated chronic-care medication/BP check reminders, and short bilingual (English/Kiswahili) preventive health graphics shared on Facebook and local community groups.
4. **Institutional Proposal Pack:** Distributing clean informational brochures and wellness camp proposals directly to school principals, SACCO managers, and church welfare committees in ${town}.`
  );

  add(
    "ch2.distribution",
    "2.6 Distribution Strategy and Channels",
    `As a clinical and community wellness service enterprise, CHOWC delivers services through three direct, zero-intermediary channels:

1. **Central Walk-In Wellness Centre (${street}):** Open Monday to Saturday from **7:30 AM to 7:30 PM** to capture early-morning fasting glucose/lipid clients (7:30–9:30 AM), daytime market traders and mothers (10:00 AM–4:00 PM), and evening commuters (4:30–7:30 PM).
2. **Mobile Community & Institutional Outreach Unit:** Deploying a portable outreach kit (branded gazebo, folding examination screens, battery-powered BP/glucose analyzers, sharps containers, and IEC charts) directly to schools, churches, market hubs, and corporate offices on scheduled weekdays and Sundays.
3. **Home-Based Elderly & Post-Discharge Visits:** Providing scheduled home blood pressure, blood glucose, and nursing/nutrition reviews within a 5 km radius for elderly or mobility-impaired residents accompanied by the Registered Nurse and Lead Community Health Officer.

All outreach results are logged back into the central EMR within 24 hours so every community participant has a continuous longitudinal health record.`
  );

  add(
    "ch2.forecast",
    "2.7 Sales Forecast and Revenue Projections",
    `CHOWC's three-year revenue forecast translates planned service volumes into KES revenue using deterministic Year 1 ramp-up factors (65% in Months 1–2, 80% in Month 3, 90% in Month 4, and 100% full capacity of ${formatKES(specs.monthlyProductionUnitsYear1)} units/month from Months 5–12), followed by conservative annual growth assumptions of **24% in Year 2** and **20% in Year 3** as corporate contracts and automated diagnostics come online.

| Revenue Projection Metric | Year 1 | Year 2 | Year 3 |
| :--- | ---: | ---: | ---: |
| **Planned Annual Service Units (Visits / Tests / Camp Participants)** | ${formatKES(y1Units)} | ${formatKES(y2Units)} | ${formatKES(y3Units)} |
| **Weighted Average Tariff per Service Unit (KES)** | ${formatKES(specs.unitSellingPrice)} | ${formatKES(specs.unitSellingPrice)} | ${formatKES(specs.unitSellingPrice)} |
| **Projected Gross Service Revenue (KES)** | **${formatKES(fin.annualSalesYear1)}** | **${formatKES(fin.annualSalesYear2)}** | **${formatKES(fin.annualSalesYear3)}** |
| **Less: Direct Diagnostic Reagents & Consumables (KES)** | (${formatKES(fin.annualCogsYear1)}) | (${formatKES(fin.annualCogsYear2)}) | (${formatKES(fin.annualCogsYear3)}) |
| **Projected Gross Profit (KES)** | **${formatKES(fin.annualGrossProfitYear1)}** | **${formatKES(fin.annualGrossProfitYear2)}** | **${formatKES(fin.annualGrossProfitYear3)}** |

*Note: All Year 1–3 revenue and direct cost figures reconcile exactly with the deterministic cash flow and income statements in Chapter 5.*`
  );

  // ==================== CHAPTER THREE: ORGANIZATION & MANAGEMENT ====================
  add(
    "ch3.structure",
    "3.1 Organizational Structure / Organogram",
    `CHOWC adopts a lean, clinically accountable organizational structure where administrative leadership sits clearly alongside statutory clinical and diagnostic supervision.

\`\`\`org
Centre Director & Lead Community Health Officer (${cand})
Clinical & Maternal-Child Services — Registered Nurse / Clinical Officer (KRCHN/CO)
Point-of-Care Laboratory & Biosafety — Medical Laboratory Technologist (KMLTTB)
Reception, EMR Billing & Records — Front Desk, Cashier & Records Officer
Community Outreach Field Desk — 2 Community Health Promoters (Stipend Mobilizers)
Outsourced Support — Certified Accountant, Legal Counsel & NEMA Waste Handler
\`\`\`

The Centre Director manages partnerships, outreach scheduling, health promotion, and financial oversight, while clinical diagnoses, nursing procedures, and laboratory testing are strictly signed off by the licensed Nurse/Clinical Officer and Medical Laboratory Technologist respectively.`
  );

  add(
    "ch3.management",
    "3.2 Management Team Background",
    `The enterprise will be led by **${cand}**, a Diploma in Community Health and Development graduate from **${inst}**. Through academic coursework and community health attachment, the founder possesses practical competencies in:
- Community health needs assessment, epidemiology, and health promotion planning;
- Maternal, neonatal, and child health (MNCH) education and growth monitoring;
- Food hygiene, WASH assessment, and communicable/non-communicable disease prevention;
- Basic nutrition counselling, First Aid response, and community mobilization through Kenya's Community Health Unit (CHU) model.

To ensure full regulatory compliance and clinical safety, the founder will deliberately separate **community health, outreach, and administrative management** (led by the Director) from **regulated clinical and laboratory procedures** (executed by a licensed KRCHN/Clinical Officer and a KMLTTB-registered Medical Laboratory Technologist). Financial bookkeeping will be supported by an external certified accountant conducting quarterly reviews.`
  );

  add(
    "ch3.staffing",
    "3.3 Key Personnel and Job Specifications",
    `Table 3.1 details the core staffing plan, required Kenyan professional credentials, headcount, and primary responsibilities at launch.

| Staff Position | Headcount | Monthly Salary (KES) | Minimum Qualifications & Licensing | Core Responsibilities |
| :--- | :---: | ---: | :--- | :--- |
| **Centre Director & Lead Community Health Officer** | 1 | 25,000 | Diploma in Community Health & Development; First Aid Cert. | Overall management, outreach partnerships, health talks, nutrition education, financial control. |
| **Registered Nurse / Clinical Officer** | 1 | 28,000 | Diploma in Nursing (KRCHN) or Clinical Medicine; valid NCK/COC licence. | Clinical triage, NCD screening review, MNCH visits, home-based care, acute hospital referrals. |
| **Medical Laboratory Technologist** | 1 | 22,000 | Diploma in Medical Laboratory Sciences; valid KMLTTB licence. | Point-of-care diagnostics, glucose/HbA1c/lipid tests, urinalysis, microscopy, lab QC & biosafety. |
| **Front Desk, Cashier & Records Officer** | 1 | 15,000 | Cert./Diploma in Health Records or Business Admin; ICT proficient. | Client intake, EMR booking, M-Pesa/eTIMS receipting, FEFO stock tracking, follow-up calls. |
| **Total Core Payroll (Plus 2 CHP Mobilizers*)** | **4 (+2)** | **90,000** | *CHPs hold MOH community certificates; paid outreach stipends.* | Door-to-door sensitization, school/church camp mobilization, community follow-up. |`
  );

  add(
    "ch3.remuneration",
    "3.4 Remuneration and Staff Benefits",
    `#### 3.4.1 Monthly Payroll and Kenyan Statutory Compliance
CHOWC's core monthly gross payroll totals **KES 90,000** (KES **1,080,000** annually), complemented by outreach stipends and field facilitation for Community Health Promoters under the outreach/transport budget. Staff salaries are set competitively for entry-to-mid-level medical personnel in Kenyan peri-urban centres and will be reviewed annually in line with profitability.

| Staff Position | Monthly Gross (KES) | NSSF (Tier I/II)* | SHIF (2.75%)* | Housing Levy (1.5%)* | Net / Statutory Notes |
| :--- | ---: | ---: | ---: | ---: | :--- |
| Centre Director / CHO | 25,000 | Statutory band | 688 | 375 | Below PAYE threshold after reliefs; confirm KRA tax tables. |
| Registered Nurse / CO | 28,000 | Statutory band | 770 | 420 | Eligible for annual NCK/COC licence renewal support. |
| Medical Lab Technologist | 22,000 | Statutory band | 605 | 330 | Eligible for KMLTTB CPD & lab safety gear allowance. |
| Front Desk / Records Officer | 15,000 | Statutory band | 413 | 225 | Standard statutory deductions & paid annual leave (21 days). |
| **Total Monthly Gross Payroll** | **90,000** | **Verify current rates** | **2,476** | **1,350** | **Employer matching NSSF & Housing Levy confirmed via accountant.** |

*\*Statutory deductions (NSSF Act 2013 phased rates, Social Health Insurance Fund [SHIF] at 2.75% of gross pay, Affordable Housing Levy at 1.5%, and PAYE) are computed and remitted via KRA iTax/eCitizen by the 9th of each subsequent month.*`
  );

  add(
    "ch3.recruitment",
    "3.5 Recruitment, Training, and Development",
    `#### 3.5.1 Merit-Based Hiring and Credential Verification
All clinical and laboratory personnel will be recruited transparently through local medical college alumni networks, verified interviews, and practical competency assessments. Before signing employment contracts, CHOWC will verify original academic certificates, valid annual practicing licences (NCK/COC and KMLTTB), Certificate of Good Conduct, and two professional referees.

#### 3.5.2 Onboarding, Safety Induction, and Continuous Development
Prior to opening day, all four staff members and two partner CHPs will undergo a 5-day structured induction covering:
1. **Clinical Ethics, Informed Consent & Data Privacy:** Strict adherence to client confidentiality under the Data Protection Act (2019) and respectful triage communication.
2. **Infection Prevention & Control (IPC) and Biosafety:** Proper PPE usage, sharps disposal, surface decontamination, and colour-coded NEMA medical waste segregation.
3. **EMR & eTIMS Workflow:** Accurate client registration, FEFO reagent batch logging, and transparent M-Pesa/cash reconciliation.
4. **Quarterly Clinical Refresher & CPD:** Supporting staff to attend County MOH and professional body Continuing Professional Development (CPD) seminars.`
  );

  add(
    "ch3.legal",
    "3.6 Regulatory Licenses, Health Permits, and Compliance",
    `Launching a preventive healthcare and diagnostic centre in Kenya requires sequential statutory approvals before admitting clients. Table 3.2 maps every applicable requirement; none are assumed granted prior to formal application.

| Compliance Requirement | Issuing Kenyan Authority | Purpose & Scope | Estimated Budget / Status |
| :--- | :--- | :--- | :--- |
| **Business Name Registration** | Business Registration Service (BRS / eCitizen) | Legal registration under Cap 499 | ~KES 950 (Pre-launch) |
| **Taxpayer PIN & eTIMS Registration** | Kenya Revenue Authority (KRA) | Income tax, statutory payroll & electronic invoicing | Statutory (Free registration) |
| **County Unified Single Business Permit** | ${county} Government | Municipal authorization to operate commercial wellness premises | ~KES 8,000–12,000/yr [Confirm county schedule] |
| **Public Health Premises Clearance** | County Public Health Office (Cap 242) | Inspection of ventilation, potable water, sanitation & waste | ~KES 3,000–5,000 [Confirm locally] |
| **Health Facility & Lab Registration** | KMPDC / NCK / COC & KMLTTB | Facility inspection, practitioner licences & point-of-care lab approval | ~KES 15,000–25,000/yr [Confirm fee schedule] |
| **Medical Waste Disposal Contract** | NEMA-Licensed Biohazard Handler | Monthly collection and incineration of sharps & infectious waste | ~KES 2,000/month |
| **Data Controller Registration** | Office of the Data Protection Commissioner (ODPC) | Lawful handling of sensitive client health records (Data Protection Act 2019) | KES 5,000 [Verify micro-entity tier] |
| **Professional Indemnity & Public Liability** | Licensed Kenyan Insurer | Protection against clinical/premises third-party claims | ~KES 12,000/yr [Quotation required] |`
  );

  add(
    "ch3.support",
    "3.7 Supporting Professional Services",
    `To keep core clinical staff focused on client care while ensuring governance rigour, CHOWC will engage four external professional support partners on an as-needed or retainer basis:
1. **Certified Public Accountant (CPA-K) / Bookkeeper:** Quarterly financial statement preparation, KRA iTax/PAYE/SHIF/NSSF compliance checks, and annual tax filing.
2. **Commercial & Health Law Advocate:** Pre-launch review of the commercial premises lease, employment contracts, institutional outreach MoUs, and ODPC privacy notices.
3. **Licensed Insurance Broker:** Arrangement of Professional Indemnity cover, Public Liability insurance, and medical equipment all-risk policy.
4. **Commercial Banking & Mobile Money Partner:** Dedicated business bank account (e.g., KCB or Equity Bank) integrated with M-Pesa Till/Paybill settlement for clean separation of business and personal funds.`
  );

  // ==================== CHAPTER FOUR: OPERATIONAL & SERVICE DELIVERY PLAN ====================
  add(
    "ch4.facilities",
    "4.1 Consultancy Premises and Space Allocation",
    `#### 4.1.1 Five-Zone Hygienic Clinic Floor Plan
The leased **${specs.workshopSquareMeters} square metre (750 sq ft)** ground-floor premises at ${street} will be partitioned using washable, non-porous aluminium-and-glass panels and smooth epoxy/vinyl flooring into five distinct operational zones to uphold MOH infection prevention standards:

| Clinic Zone | Approx. Area (m²) | Functional Equipment & Purpose |
| :--- | :---: | :--- |
| **1. Reception & Health Education Lounge** | 18 m² | 12-seater waiting area, front desk POS/EMR terminal, wall-mounted health literacy TV/posters, hand-sanitizer dispenser. |
| **2. Triage & Vitals Screening Bay** | 10 m² | Digital BP monitors, stadiometers, weighing scales, BIA analyzer, pulse oximeters, privacy curtain. |
| **3. Private Consultation & Nutrition Room** | 14 m² | Examination couch, counselling desk, food-portion visual models, lockable physical record cabinet. |
| **4. Point-of-Care Diagnostic & Sample Room** | 16 m² | Benchtop centrifuge, microscope, glucometer/HbA1c/lipid analyzers, pedal handwashing sink, sharps & biohazard bins. |
| **5. Sterilization, Waste Holding & Washrooms** | 12 m² | Instrument sterilization trays, locked NEMA biohazard holding bin, clean utility sink, client & staff toilets. |

#### 4.1.2 Operating Hours
Walk-in clinic hours run **Monday to Saturday, 7:30 AM – 7:30 PM** (72 hours/week), enabling early-morning fasting tests and after-work commuter visits, while Sunday afternoons are reserved for pre-booked church and community outreach camps.`
  );

  add(
    "ch4.workflow",
    "4.2 Client Service Delivery Workflow",
    `Every walk-in and mobile outreach client follows a standardized, eight-step clinical and communication workflow designed for a **15-minute routine screening turnaround** while preserving clinical safety and confidentiality:

\`\`\`flow
Client Arrival, Sanitization & Reception Check-In (EMR Profile & Transparent Fee Disclosure)
Informed Verbal/Written Consent & Triage Vitals (BP, Pulse, SpO2, BMI)
Targeted Point-of-Care Testing or Clinical/Nutrition Assessment (If Package Selected)
Results Verification & Individualized Counselling (Diet, Lifestyle, Hygiene Guidance)
Acute Referral Trigger Check (Standardized MOH Referral Letter if Red Flags Found)
Printed / WhatsApp Health Summary Card & KRA eTIMS / M-Pesa Checkout
Two-Week Scheduled SMS / WhatsApp Follow-Up & Chronic Care Recall
\`\`\`

For mobile community, school, and corporate outreach camps, workflow begins 7 days ahead with site sanitation inspection and consent briefing, followed by station-based screening (Registration → Vitals → Glucose/BMI → Nutrition Desk) and delivery of an aggregated, anonymized institutional wellness report within 72 hours.`
  );

  add(
    "ch4.equipment",
    "4.3 Clinical and Office Equipment",
    `All diagnostic, clinical furniture, outreach, and ICT assets budgeted in the KES ${formatKES(fin.totalMachineryCost)} equipment schedule are itemized in Table 4.1. All unit costs represent planning estimates subject to three competitive dated supplier quotations prior to procurement.

| Equipment / Asset Item | Qty | Unit Cost (KES) | Total Cost (KES) | Supplier / Quotation Status |
| :--- | :---: | ---: | ---: | :--- |
${specs.machinery.map((m) => `| ${m.item} | ${m.quantity} | ${formatKES(m.unitCost)} | ${formatKES(m.quantity * m.unitCost)} | ${m.supplier} |`).join("\n")}
| **Total Clinical, Outreach & ICT Equipment** | **16** | — | **${formatKES(fin.totalMachineryCost)}** | **10% p.a. straight-line depreciation (KES ${formatKES(fin.annualDepreciation)}/yr)** |`
  );

  add(
    "ch4.materials",
    "4.4 Consumables and Client Education Materials",
    `Recurring monthly diagnostic reagents, infection-prevention consumables, and client education materials scale directly with client volume (averaging **KES ${formatKES(specs.unitCostOfProduction)} per service unit**, or **KES ${formatKES(specs.monthlyProductionUnitsYear1 * specs.unitCostOfProduction)}/month** at Year 1 steady-state capacity of ${formatKES(specs.monthlyProductionUnitsYear1)} visits).

| Consumable Category | Steady-State Monthly Usage | Est. Monthly Cost (KES) | Approved Sourcing Channel |
| :--- | :--- | ---: | :--- |
| Blood Glucose, HbA1c & Lipid Test Strips & Lancets | ~350 test strips/cartridges | 11,500 | KEMSA / MEDS-approved Nairobi diagnostic suppliers |
| Point-of-Care RDT Cassettes (Malaria, Typhoid, Urinalysis, hCG, Hb) | ~150 rapid test kits | 8,500 | KMLTTB-compliant reagent distributors |
| PPE & IPC Supplies (Gloves, Swabs, Disinfectants, Sharps Boxes) | Routine clinic & outreach stock | 4,221 | Certified medical consumables depot |
| **Total Steady-State Monthly Variable Consumables** | **457 service units/mo** | **${formatKES(specs.monthlyProductionUnitsYear1 * specs.unitCostOfProduction)}** | **Managed under strict FEFO batch tracking** |`
  );

  add(
    "ch4.labor",
    "4.5 Appointment Schedule and Workload",
    `Operating 26 working days per month (Monday–Saturday, 7:30 AM – 7:30 PM) across two overlapping 8-hour shift blocks (Morning Shift: 7:30 AM – 3:30 PM; Afternoon/Commuter Shift: 11:30 AM – 7:30 PM) gives CHOWC peak staff coverage during both early-morning fasting tests and late-afternoon commuter rush hours.

At steady-state target of **${formatKES(specs.monthlyProductionUnitsYear1)} service units per month**, average clinic throughput equals **~15–16 walk-in clients per day** (26 days = ~395 walk-in units) plus **~62 outreach participants** delivered across two scheduled school, church, or SME camps per month. With two clinical/lab staff on duty during peak hours, average workload remains comfortable (~2 clients per hour), leaving ample time for 30-minute nutrition counselling sessions, accurate EMR documentation, daily equipment calibration, and terminal sanitation.`
  );

  add(
    "ch4.quality",
    "4.6 Service Quality, Privacy, and Client Safety",
    `CHOWC enforces five non-negotiable quality and biosafety controls:
1. **Internal Quality Control & Calibration:** Glucometers, HbA1c meters, BP cuffs, and weighing scales are verified daily against control solutions and reference weights before client screening begins, with logs audited weekly by the Medical Laboratory Technologist.
2. **First-Expiry-First-Out (FEFO) Reagent Control:** All test strips and RDTs are logged by batch number and expiry date upon delivery, stored below 25°C away from humidity, and quarantined immediately if damaged or within 30 days of expiry.
3. **Biohazard Waste Segregation & NEMA Disposal:** Used lancets, needles, and capillary tubes go straight into puncture-proof yellow sharps containers; blood-stained swabs and RDTs go into red biohazard bags collected monthly by a NEMA-licensed medical waste contractor.
4. **Strict Scope Boundaries & Referral Safety:** Staff never dispense prescription antibiotics or antihypertensives without a clinician's prescription; clients with critical BP (>=180/120 mmHg), severe hyperglycaemia, or acute illness receive immediate stabilization and a signed referral to the nearest hospital.
5. **Confidentiality & Feedback:** Paper records are stored in locked steel cabinets and digital records are password-protected under ODPC Data Protection Act standards, paired with an anonymous client feedback box.`
  );

  add(
    "ch4.schedule",
    "4.7 Service Capacity and Maintenance Schedule",
    `#### 4.7.1 Monthly Capacity Utilization
With two clinical/diagnostic consultation streams operating 26 days/month at an average of 25 minutes per full engagement (inclusive of documentation and sanitization), theoretical clinic capacity exceeds **1,100 client visits/month**. CHOWC's Year 1 steady-state budget of **${formatKES(specs.monthlyProductionUnitsYear1)} service units/month** represents a conservative **~41% capacity utilization**, providing generous headroom for Year 2 (+24%) and Year 3 (+20%) expansion without immediate premises relocation.

#### 4.7.2 Preventive Equipment & Facility Maintenance Schedule
| Maintenance Task | Frequency | Responsible Officer |
| :--- | :--- | :--- |
| Surface disinfection, sink check & sharps bin inspection | Daily (Opening & Closing) | Lab Tech / Receptionist |
| Control solution check on glucometers & scale zeroing | Daily / Weekly | Medical Lab Technologist |
| FEFO stock audit & NEMA waste consignment handover | Monthly | Front Desk & Lab Tech |
| Centrifuge, microscope & BP cuff biomedical calibration | Semi-Annual | Certified Biomedical Engineer |
| Facility deep sanitation & fire extinguisher inspection | Annual | Centre Director / County PHO |`
  );

  // ==================== CHAPTER FIVE: FINANCIAL PLAN ====================
  add(
    "ch5.startup",
    "5.1 Pre-Operational Financing and Start-Up Capital",
    `CHOWC's complete turnkey launch budget totals **KES ${formatKES(fin.totalStartupCapital)}**, structured across fixed clinical/outreach/ICT assets, pre-operational facility setup and regulatory approvals, and a launch working capital buffer (including initial diagnostic reagents and early operating cushion).

#### Table 5.1A: Pre-Operational Setup Costs
${fin.preOperationalTable}

#### Table 5.1B: Total Start-Up Capital Summary
${fin.capitalizationTable}

Notice that fixed equipment assets account for **${Math.round((fin.totalMachineryCost / fin.totalStartupCapital) * 100)}%** (KES ${formatKES(fin.totalMachineryCost)}) of launch capital, pre-operational clinic partitioning, deposits, and licensing represent **${Math.round((fin.totalPreOperationalCost / fin.totalStartupCapital) * 100)}%** (KES ${formatKES(fin.totalPreOperationalCost)}), and working capital reserves represent **${Math.round((specs.workingCapitalBuffer / fin.totalStartupCapital) * 100)}%** (KES ${formatKES(specs.workingCapitalBuffer)}), ensuring zero under-capitalization risk during Months 1–3.`
  );

  add(
    "ch5.sources",
    "5.2 Sources of Enterprise Capital",
    `The total launch requirement of **KES ${formatKES(fin.totalStartupCapital)}** is 100% mobilized through a prudent blend of equity and low-cost development debt, leaving **zero funding gap** at commencement:

| Funding Source | Instrument / Terms | Amount (KES) | Share (%) |
| :--- | :--- | ---: | ---: |
| **Founder's Personal Savings (${cand})** | Owner's Equity (Non-repayable) | 250,000 | 38.5% |
| **Family & Community Supporters** | Quasi-Equity / Interest-Free Support | 200,000 | 30.8% |
| **Youth Enterprise Fund / SME SACCO Facility** | Term Loan (${specs.loanInterestRateAnnual}% p.a., ${specs.loanTenureMonths} months) | ${formatKES(fin.loanAmount)} | 30.7% |
| **Total Mobilized Launch Capital** | **100% Funded Capital Structure** | **${formatKES(fin.totalFunding)}** | **100.0%** |

Keeping debt below 31% of total capitalization limits monthly loan principal and interest pressure to approximately **KES ${formatKES(Math.round(fin.loanAmount / specs.loanTenureMonths + (fin.loanAmount * (specs.loanInterestRateAnnual / 100)) / 12))}** in Month 1, declining steadily as principal amortizes over 24 months.`
  );

  add(
    "ch5.assumptions",
    "5.3 Key Financial Assumptions",
    `All financial statements in Sections 5.4 to 5.8 are computed deterministically from explicit candidate-supplied operating assumptions:
1. **Year 1 Service Ramp-Up:** Walk-in and outreach volume starts at **65% capacity** in Months 1–2 (~297 units/month), rises to **80%** in Month 3 (366 units) and **90%** in Month 4 (411 units), and reaches **100% steady-state** (**${formatKES(specs.monthlyProductionUnitsYear1)} units/month**) from Month 5 through Month 12.
2. **Pricing and Direct Variable Cost:** Weighted average service tariff of **KES ${formatKES(specs.unitSellingPrice)}** per unit and direct reagent/consumable cost of **KES ${formatKES(specs.unitCostOfProduction)}** per unit (11.8% of sales), collected on cash/M-Pesa terms.
3. **Multi-Year Growth & Inflation:** Gross service revenue grows **24%** in Year 2 and **20%** in Year 3; staff wages escalate by 10% in Year 2 and 18% over Year 1 in Year 3, while rent, utilities, and marketing incorporate realistic 5%–15% Kenyan inflation escalators.
4. **Depreciation & Debt Terms:** Equipment and fixtures (KES ${formatKES(fin.totalMachineryCost)}) depreciate at **10% straight-line** per annum (**KES ${formatKES(fin.annualDepreciation)}/year**). The KES ${formatKES(fin.loanAmount)} loan amortizes over 24 months at 12% p.a. reducing balance.
5. **Taxation:** Provisional tax is modeled conservatively at **30% of Net Profit Before Tax** per standard KNEC corporate assessment guidelines (sole proprietorship KRA graduated individual rates or turnover tax applicability should be verified with the CPA prior to filing).`
  );

  add(
    "ch5.cashflow",
    "5.4 Pro-Forma Cash Flow Statement (Three Years)",
    `#### 5.4.1 Year 1 Monthly Cash Flow Schedule
${fin.monthlyCashFlowTableYear1}

#### 5.4.2 Three-Year Cash Flow Summary
${fin.threeYearCashFlowTable}

CHOWC maintains positive liquidity throughout every single month of Year 1, starting with **KES ${formatKES(specs.workingCapitalBuffer)}** opening cash after capital expenditure and closing Year 1 with **KES ${formatKES(fin.year1ClosingCash)}**, Year 2 with **KES ${formatKES(fin.year2ClosingCash)}**, and Year 3 with **KES ${formatKES(fin.year3ClosingCash)}**—providing ample self-funded reserves for Year 2 analyzer acquisition and Year 3 outreach van expansion.`
  );

  add(
    "ch5.income",
    "5.5 Pro-Forma Income Statement (P&L)",
    `Table 5.5 summarizes CHOWC's projected three-year profitability from Year 1 through Year 3.

${fin.threeYearIncomeStatementTable}

In Year 1, gross profit reaches **KES ${formatKES(fin.annualGrossProfitYear1)}** (**${fin.grossProfitMarginPercent}%** gross margin). After total operating expenses of **KES ${formatKES(fin.annualOperatingExpensesYear1)}**, depreciation of **KES ${formatKES(fin.annualDepreciation)}**, loan interest of **KES ${formatKES(fin.annualLoanInterestYear1)}**, and provisional 30% tax of **KES ${formatKES(fin.annualTaxYear1)}**, net profit after tax stands at **KES ${formatKES(fin.netProfitYear1)}** (**${fin.netProfitMarginPercentYear1}%** net margin), expanding robustly in Years 2 and 3 as fixed rent and core wages are leveraged across higher client volumes.`
  );

  add(
    "ch5.balance",
    "5.6 Pro-Forma Balance Sheet",
    `Table 5.6 presents CHOWC's projected Statement of Financial Position at Opening and at the close of Years 1, 2, and 3, strictly reconciling **Total Assets = Total Liabilities + Owner's Equity** in every period.

${fin.threeYearBalanceSheetTable}

Notice how loan liabilities are systematically retired across Years 1 and 2 (reaching zero debt by end of Year 2 under the 24-month amortization schedule), while accumulated retained earnings drive steady growth in net owner's equity.`
  );

  add(
    "ch5.breakeven",
    "5.7 Break-Even Analysis",
    `Break-even analysis determines the minimum monthly service volume required to cover all fixed clinic overheads (salaries, rent, utilities, outreach transport, marketing, stationery/NEMA waste, and monthly depreciation) without incurring a loss.

${fin.breakEvenTable}

Because CHOWC's unit contribution margin is **KES ${formatKES(fin.contributionMarginPerUnit)}** (${Math.round((fin.contributionMarginPerUnit / specs.unitSellingPrice) * 100)}% of average fee), the centre breaks even at **${formatKES(fin.breakEvenUnitsMonthly)} service visits per month** (**KES ${formatKES(fin.breakEvenRevenueMonthly)}** monthly revenue). Given Year 1's ramp-up schedule (297 units in Months 1–2 → 366 units in Month 3 → 411 units in Month 4 → 457 units from Month 5), CHOWC crosses its operational break-even threshold right in **Month 3–4**, leaving a healthy **${100 - fin.breakEvenLevelPercent}% margin of safety** at steady-state operations.`
  );

  add(
    "ch5.ratios",
    "5.8 Profitability and Financial Health Ratios",
    `Table 5.8 evaluates CHOWC's three-year profitability, investment return, liquidity, and solvency ratios derived directly from the financial statements.

${fin.financialRatiosTable}

The consistently high gross profit margin (>88%) reflects the low consumable intensity of preventive consultations and point-of-care diagnostics, while rising net profit margin, zero long-term debt by Year 2, and strong current ratios confirm durable financial solvency and an attractive payback profile on the KES ${formatKES(fin.totalStartupCapital)} start-up investment.`
  );

  add(
    "ch5.risks",
    "5.9 Risk Management and Contingency Plan",
    `Prudent healthcare entrepreneurship requires anticipating operational, clinical, financial, and regulatory risks before launch. Table 5.9 outlines CHOWC's risk register and pre-committed contingency controls.

| Risk Area | Impact / Likelihood | Preventive Control & Mitigation Strategy | Contingency Plan / Trigger | Responsible Officer |
| :--- | :--- | :--- | :--- | :--- |
| **Slow Initial Walk-In Footfall (Months 1–3)** | Medium / Moderate | Execute free "Know Your Numbers" BP Saturdays at markets/churches; partner with 2 local CHPs for outreach referrals. | Maintain KES ${formatKES(specs.workingCapitalBuffer)} working capital cushion covering >1 month of fixed overheads; intensify corporate/school outreach pitches. | Centre Director & CHPs |
| **Clinical Misdiagnosis or Adverse Event Liability** | High / Low | Restrict clinical & lab procedures strictly to licensed KRCHN/CO and KMLTTB staff; enforce written consent & MOH referral protocols. | Activate Professional Indemnity Insurance; immediate emergency stabilization and transfer to Sub-County Hospital. | Registered Nurse / CO & Lab Tech |
| **Reagent Expiry, Stock-Outs or Price Spikes** | Medium / Moderate | Maintain digital FEFO expiry register; procure in bulk via KEMSA/MEDS-approved distributors; hold 2-week safety stock. | Shift temporarily to backup pre-vetted diagnostic wholesaler; review package tariff semi-annually if import costs rise >15%. | Lab Tech & Records Officer |
| **Regulatory or Facility Licensing Delays** | Medium / Low | Submit BRS, County SBP, KMPDC/KMLTTB & NEMA applications 60 days ahead of planned launch date. | Delay public walk-in opening until written permits are issued; conduct non-clinical health education talks during wait period. | Centre Director |
| **Seasonal Cash Flow Dips (School Holidays)** | Low–Med / Moderate | Diversify client mix across year-round commuters, market traders, SMEs, and home-based elderly care visits. | Schedule corporate and church wellness camps during school holiday months (April, August, December). | Centre Director |`
  );

  // ==================== REFERENCES & APPENDICES ====================
  add(
    "references",
    "References (APA 7th Edition)",
    `Government of Kenya. (2012). *The Food, Drugs and Chemical Substances Act (Chapter 254, Laws of Kenya)*. National Council for Law Reporting.

Government of Kenya. (2012). *The Public Health Act (Chapter 242, Laws of Kenya)*. National Council for Law Reporting.

Government of Kenya. (2012). *The Registration of Business Names Act (Chapter 499, Laws of Kenya)*. National Council for Law Reporting.

Government of Kenya. (2019). *The Data Protection Act, No. 24 of 2019*. Government Printer, Nairobi.

Kenya National Bureau of Statistics [KNBS]. (2019). *2019 Kenya Population and Housing Census: Volume I — Population by County and Sub-County*. KNBS.

Kenya National Bureau of Statistics [KNBS] & ICF. (2023). *Kenya Demographic and Health Survey 2022: Key Indicators Report*. KNBS and ICF.

Ministry of Health [MOH]. (2015). *Kenya STEPwise Survey for Non Communicable Diseases Risk Factors 2015 Report*. Ministry of Health, Republic of Kenya.

Ministry of Health [MOH]. (2020). *Kenya Primary Health Care Strategic Framework (2019–2024)*. Government of Kenya.

National Environment Management Authority [NEMA]. (2006). *Environmental Management and Co-ordination (Waste Management) Regulations, 2006*. Government Printer, Nairobi.

World Health Organization [WHO]. (2023). *Noncommunicable Diseases Progress Monitor and Primary Health Care Screening Guidelines*. World Health Organization.`
  );

  add(
    "app.workplan",
    "Appendix I: Business Implementation Schedule (Gantt Chart)",
    `| Phase / Milestone Activity | M1 Pre-Launch | M2 Fit-Out | M3 Launch | M4–6 Growth | Deliverable / Evidence |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Business Name (BRS), KRA PIN & Equity Mobilization | X | | | | BRS Certificate, KRA PIN & Bank Account |
| Premises Lease Execution & 5-Zone Partitioning | X | X | | | Signed Lease & Partitioned Clinic Suite |
| Statutory Applications (County SBP, PHO, KMPDC, KMLTTB, NEMA, ODPC) | X | X | | | Inspection Clearances & Valid Licences |
| Equipment Procurement, Calibration & EMR/eTIMS Setup | | X | | | Dated Invoices, QC Logs & Live POS |
| Staff Recruitment (Nurse, Lab Tech, Records) & 5-Day IPC Induction | | X | | | Signed Contracts & Verified Practising Licences |
| Free "Know Your Numbers" BP Launch Camp & Clinic Opening | | | X | | Opening Client Register & Referral Network |
| School, Church & Corporate Outreach Rollout + Monthly Financial Audits | | | X | X | Signed Outreach MoUs & P&L Reconciliation |`
  );

  add(
    "app.invoices",
    "Appendix II: Machinery and Raw Material Supplier Quotations",
    `### Summary of Planning Estimates and Pending Formal Quotations

The equipment, clinic partitioning, and monthly diagnostic reagent figures in Chapters 4 and 5 are realistic Kenyan market planning estimates prepared for KNEC feasibility evaluation. Prior to capital disbursement, the founder will obtain three competitive, dated pro-forma invoices for each capital item from KMLTTB/PPB-compliant medical distributors in Nairobi/Kajiado.

| Item Category | Estimated Budget (KES) | Proposed Verification Source | Quotation Status |
| :--- | ---: | :--- | :--- |
| Diagnostic Equipment (BP, Glucometers, HbA1c/Lipid, Centrifuge, Microscope) | 190,000 | MEDS / Nairobi Diagnostic Distributors | [Quotation required] |
| Clinic Furniture, Partitioning Signage & Outreach Gazebo | 175,000 | Local Aluminium Fabricators & Branding Mart | [Quotation required] |
| ICT Hardware, Thermal POS Printer & EMR Software Setup | 45,000 | Certified Nairobi ICT Dealer | [Quotation required] |
| Initial Diagnostic Reagents, RDTs & First Aid Opening Stock | 60,000 | KEMSA / MEDS-Approved Wholesaler | [Quotation required] |`
  );

  return sections;
}
