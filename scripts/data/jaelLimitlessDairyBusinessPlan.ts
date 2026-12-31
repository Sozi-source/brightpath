import { computeBusinessPlanFinancials } from "../../src/lib/studio/business-plan/businessPlanMath";
import type { BusinessPlanSpecs } from "../../src/lib/studio/business-plan/businessPlanTypes";
import type { GeneratedSectionPayload } from "../../src/lib/studio/business-plan/businessPlanBuilder";

export const JAEL_DAIRY_BASE_SPECS: BusinessPlanSpecs = {
  businessModel: "manufacturing",
  businessName: "Limitless Dairy Suppliers",
  tagline: "Safe, Tested, Hygienic Dairy Nutrition Every Day",
  industrySector: "Dairy Value Addition, Milk Pasteurization & Retail Distribution",
  formOfOwnership: "Sole Proprietorship",
  registrationType: "Registration of Business Names Act (Cap 499, Laws of Kenya)",

  candidateName: "Jael Cherotich",
  admissionNumber: "DHN/MAR-1690/IC/23",
  institutionName: "Imperial College of Medical and Health Sciences",
  supervisorName: "Mr. Osozi",
  course: "Diploma in Nutrition and Dietetics",
  level: "diploma",
  ownerQualifications:
    "Diploma in Nutrition and Dietetics candidate at Imperial College of Medical and Health Sciences (Admission No. DHN/MAR-1690/IC/23), trained in human nutrition, food science and hygiene, milk quality assessment, therapeutic meal planning, food safety legislation, and enterprise management.",
  dedicationText:
    "This business plan is dedicated to Almighty God for His grace, strength, and guidance throughout my academic journey. I also dedicate this work to my beloved parents and family for their sacrifices and encouragement, and above all to my dear son, Gracen, whose love and presence inspired my determination to build a dependable and impactful nutrition-driven enterprise.",
  acknowledgementsText:
    "I sincerely thank Almighty God for granting me good health, perseverance, and clarity of purpose throughout the preparation of this business plan. My profound appreciation goes to my project supervisor, Mr. Osozi, and the faculty in the Department of Nutrition and Dietetics at Imperial College of Medical and Health Sciences for their rigorous academic mentorship and constructive review. I also acknowledge the dairy farmers, milk bar operators, and equipment suppliers in Molo and Nakuru County whose practical market insights enriched this plan, as well as my family and classmates for their unwavering support.",

  county: "Nakuru County",
  townOrMarket: "Molo Town",
  streetOrBuilding: "Commercial Milk Bar Suite along Molo Sub-County Hospital Way",
  postalAddress: "P.O. Box 123–20106, Molo",
  email: "info@limitlessdairysuppliers.co.ke",
  phone: "0702 721 639",
  locationRationale:
    "Molo Town sits at the heart of one of Kenya's highest-potential highland dairy zones within Molo Sub-County, Nakuru County (population 156,732; Molo Municipality 95,341 per KNBS 2019 Census). Positioning Limitless Dairy Suppliers along Molo Sub-County Hospital Way provides direct walk-in visibility to hospital visitors, local residents, commuters, retail shops, and schools, immediate proximity to raw-milk smallholder suppliers across Molo, Elburgon, Turi, and Mau Summit, reliable Kenya Power three-phase electricity, and piped municipal water via Nakuru Rural Water and Sanitation Company (NARUWASCO).",

  primaryProduct:
    "Batch-Pasteurized Fresh Milk, Milk ATM Dispensing, Cultured Mala, and Natural Set Yoghurt",
  productDescription:
    "Limitless Dairy Suppliers procures fresh raw cow milk from vetted smallholder dairy farmers in surrounding highland farms, performs mandatory platform quality screening (organoleptic, lactometer density, alcohol, and clot-on-boiling tests), batch-pasteurizes and rapidly chills the milk to <=4 C, and distributes four hygienic dairy lines: (1) Refrigerated Milk ATM & 1L/500ml Pasteurized Fresh Milk, (2) Traditional Cultured Mala (500ml & 1L), (3) Natural Plain & Flavoured Set Yoghurt (250ml & 500ml), and (4) Scheduled Institutional Bulk Milk Deliveries for schools, hotels, and clinics.",
  productPackaging:
    "Food-grade tamper-evident HDPE bottles (500ml and 1L), food-grade polypropylene yoghurt cups (250ml and 500ml), and bring-your-own sanitized container Milk ATM refills.",
  unitSellingPrice: 95,
  unitCostOfProduction: 56,
  monthlyProductionUnitsYear1: 3600,
  annualGrowthRateYear2: 0.2,
  annualGrowthRateYear3: 0.18,

  targetCustomersDescription:
    "Urban and peri-urban households in Molo Town seeking affordable, adulteration-free daily milk; local primary and secondary schools and colleges (such as Molo Academy and TVET Molo Campus) requiring reliable bulk milk supply; roadside cafes, hotels, and bakeries; and retail kiosks/mini-markets.",
  totalMarketPopulation:
    "156,732 residents in Molo Sub-County (95,341 within Molo Municipality; KNBS 2019 Census), within Nakuru County's major dairy catchment (~400 million litres annual county milk output)",
  projectedMarketSharePercentage: 2.0,
  competitors: [
    {
      name: "Informal Hawkers & Unpasteurized Roadside Vendors",
      location: "Molo Bus Stage & Residential Estates",
      priceLevel: "KES 60–75 per litre (raw)",
      strengths: "Doorstep hawking convenience and low cash price",
      weaknesses: "Zero lactometer/adulteration screening, inconsistent cold chain, KDB regulatory risk",
    },
    {
      name: "Local Milk Bars & Small Dairies (e.g. Baraka / Elburgon Outlets)",
      location: "Molo Commercial Centre",
      priceLevel: "KES 80–100 per litre",
      strengths: "Established walk-in clientele and central shopfronts",
      weaknesses: "Limited value-added cultured mala/yoghurt range and irregular school/hotel delivery",
    },
    {
      name: "Supermarkets & National Packaged Dairy Brands",
      location: "Molo Town Supermarkets",
      priceLevel: "KES 125–160 per litre (packet)",
      strengths: "KEBS standardization, sealed brand reputation, long shelf life (UHT)",
      weaknesses: "Significantly higher retail prices per litre; less accessible for low-income daily budgets",
    },
  ],
  marketingPromotionBudgetMonthly: 4500,

  machinery: [
    {
      item: "100L SS304 Batch Milk Pasteurizer with Digital Thermostat & Agitator",
      quantity: 1,
      unitCost: 135000,
      supplier: "Kenya Dairy Equipment Fabricator (Nakuru/Nairobi) [Confirm quote]",
    },
    {
      item: "100L Refrigerated Stainless Steel Milk ATM Dispenser (PLC Controlled)",
      quantity: 1,
      unitCost: 95000,
      supplier: "Tassmatt / Neema Technologies Kenya [Confirm quote]",
    },
    {
      item: "50L Food-Grade Aluminium Milk Churn Cans",
      quantity: 4,
      unitCost: 5500,
      supplier: "Nakuru Agro-Dairy Suppliers [Confirm quote]",
    },
    {
      item: "Dairy Platform QC Testing Kit (Lactometer, Alcohol Gun, Thermometer, Test Tubes)",
      quantity: 1,
      unitCost: 14000,
      supplier: "Lab & Dairy Diagnostics Kenya [Confirm quote]",
    },
    {
      item: "Yoghurt Incubation Chest Chiller, Digital Scale & Bottle Foil Sealer",
      quantity: 1,
      unitCost: 24000,
      supplier: "Nakuru Commercial Kitchen Mart [Confirm quote]",
    },
    {
      item: "SS304 Preparation Counter, Shelving & Thermal POS Receipt Printer",
      quantity: 1,
      unitCost: 10000,
      supplier: "Local Fabrication & ICT Mart [Confirm quote]",
    },
  ],
  rawMaterials: [
    {
      material: "Fresh Raw Cow Milk (Platform-Tested >=1.028 SG, Alcohol-Negative)",
      monthlyQuantity: "3,600 litres",
      monthlyCost: 180000,
      supplier: "Vetted Smallholder Dairy Farmers & Cooperatives (Molo/Elburgon/Mau)",
    },
    {
      material: "Food-Grade HDPE Bottles, Yoghurt Cups, Foil Seals & Tamper Caps",
      monthlyQuantity: "3,600 pack equivalents",
      monthlyCost: 14400,
      supplier: "Nakuru Packaging Wholesalers",
    },
    {
      material: "Thermophilic Yoghurt/Mala Starter Cultures, Sugar, Flavours & CIP Sanitizers",
      monthlyQuantity: "Monthly batch allowance",
      monthlyCost: 7200,
      supplier: "Certified Food Ingredients & Hygiene Distributor",
    },
  ],
  workshopSquareMeters: 52,
  monthlyRent: 12000,

  staffing: [
    {
      position: "Proprietor-Manager & Dairy Quality Lead",
      count: 1,
      monthlySalary: 20000,
      duties:
        "Overall business management, milk platform quality screening, pasteurization/fermentation supervision, KDB/KEBS compliance, institutional client contracts, and financial reconciliation.",
      qualifications:
        "Diploma in Nutrition and Dietetics (ICMHS); trained in dairy hygiene, food safety, and entrepreneurship.",
    },
    {
      position: "Dairy Processing & Hygiene Attendant",
      count: 1,
      monthlySalary: 16000,
      duties:
        "Operating the batch pasteurizer, managing mala/yoghurt culturing and bottling, CIP cleaning and sterilization of milk cans, and cold-chain temperature logging.",
      qualifications:
        "Certificate in Food Science/Dairy Technology or Nutrition; valid Public Health Food Handler Certificate.",
    },
    {
      position: "Counter Sales & Milk ATM Attendant",
      count: 1,
      monthlySalary: 14000,
      duties:
        "Walk-in customer service, Milk ATM sanitization and dispensing, M-Pesa/eTIMS POS receipting, daily stock counts, and counter hygiene.",
      qualifications:
        "KCSE C- or above; customer-care experience; valid Food Handler Medical Certificate.",
    },
    {
      position: "Milk Collection & Delivery Rider",
      count: 1,
      monthlySalary: 14500,
      duties:
        "Early-morning raw milk collection from contracted smallholder farms and scheduled bulk deliveries to schools, shops, and hotels.",
      qualifications:
        "Valid Kenyan driving licence (Class A2/BCE), clean riding record, and Food Handler Certificate.",
    },
  ],

  preOperationalCosts: 70000,
  workingCapitalBuffer: 100000,
  ownerEquityAmount: 270000,
  loanAmount: 200000,
  loanInterestRateAnnual: 13,
  loanTenureMonths: 24,
  monthlyOverheads: {
    rent: 12000,
    electricity: 8500,
    water: 2500,
    transport: 7000,
    marketing: 4500,
    stationeryMisc: 3500,
  },
};

export const PREVIEW_DAIRY_SPECS: BusinessPlanSpecs = {
  ...JAEL_DAIRY_BASE_SPECS,
  candidateName: "Sample Candidate",
  admissionNumber: "DHN/2026/001",
  institutionName: "Imperial College of Medical and Health Sciences",
  supervisorName: "Designated Project Supervisor",
  postalAddress: "P.O. Box 100–20106, Molo",
  phone: "0700 000 000",
  email: "info@brightpath.co.ke",
  ownerQualifications:
    "Diploma in Nutrition and Dietetics candidate trained in human nutrition, food science and hygiene, milk quality assessment, therapeutic meal planning, food safety legislation, and enterprise management.",
  dedicationText:
    "This business plan is dedicated to Almighty God for strength and wisdom throughout my academic training, to my family for their steadfast moral and financial support, and to community mothers and children aspiring toward safe, affordable daily nutrition.",
  acknowledgementsText:
    "I sincerely thank Almighty God for good health and perseverance throughout the preparation of this business plan. I extend heartfelt appreciation to my project supervisor and the faculty in the Department of Nutrition and Dietetics for their constructive guidance, as well as dairy farmers and food-safety practitioners whose market insights informed this blueprint.",
};

export const MARKETPLACE_DAIRY_SPECS: BusinessPlanSpecs = {
  ...PREVIEW_DAIRY_SPECS,
  candidateName: "{{CANDIDATE_NAME}}",
  admissionNumber: "{{ADMISSION_NUMBER}}",
  institutionName: "{{INSTITUTION_NAME}}",
  supervisorName: "{{SUPERVISOR_NAME}}",
  county: "{{TARGET_COUNTY}}",
  townOrMarket: "{{TARGET_TOWN}}",
  streetOrBuilding: "{{STREET_ADDRESS}}",
  postalAddress: "{{POSTAL_ADDRESS}}",
  phone: "{{PHONE_NUMBER}}",
  email: "{{EMAIL_ADDRESS}}",
  machinery: JAEL_DAIRY_BASE_SPECS.machinery.map((m) => ({
    ...m,
    supplier: m.supplier.replace(/Nakuru\/Nairobi|Nakuru /g, "Regional "),
  })),
  rawMaterials: JAEL_DAIRY_BASE_SPECS.rawMaterials.map((r) => ({
    ...r,
    supplier: r.supplier
      .replace(" (Molo/Elburgon/Mau)", " (Surrounding Dairy Zone)")
      .replace("Nakuru ", "Regional "),
  })),
};

export function buildJaelBusinessPlanSections(
  specs: BusinessPlanSpecs,
  mode: "personal" | "marketplace" | "preview" = "personal"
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
  const monthlyPayroll = specs.staffing.reduce((sum, s) => sum + s.count * s.monthlySalary, 0);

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
  add("prelim.dedication", "Dedication", `${specs.dedicationText}`);

  add(
    "prelim.declaration",
    "Declaration and Approval",
    `### CANDIDATE'S DECLARATION

I declare that this business plan titled **Business Plan for ${specs.businessName} in ${town}, ${county}** is my original work and that I personally undertook its formulation, operational planning, and financial analysis. It has not been presented to any other institution or examination body for the award of any certificate or diploma.

**Candidate Name:** ${cand}  
**Index / Admission Number:** ${adm}  
**Course:** ${specs.course}  
**Institution:** ${inst}  
**Signature:** ______________________________ **Date:** ______________________

---

### SUPERVISOR'S DECLARATION

I confirm that the work reported in this business plan is the candidate's original work and that the candidate received appropriate supervision during its preparation.

**Supervisor Name:** ${sup}  
**Designation:** Project Supervisor, Department of Nutrition and Dietetics  
**Institution:** ${inst}  
**Signature:** ______________________________ **Date:** ______________________`
  );

  add("prelim.acknowledgements", "Acknowledgements", `${specs.acknowledgementsText}`);

  add(
    "prelim.executive_summary",
    "Executive Summary / Synopsis",
    `**${specs.businessName}** is a proposed milk pasteurization, cold-chain Milk ATM retail, and fermented dairy value-addition enterprise to be established in **${town}, ${county}**, commencing operations in January 2027. Conceived and managed by **${cand}** (${specs.course}, ${inst}), the venture bridges a critical nutrition and food-safety gap in local dairy markets: consumers currently choose between cheap unpasteurized milk sold by informal hawkers—which carries high microbial and adulteration risks—and expensive national packet brands retailing at KES 125–160 per litre.

Operating from a 52 m² hygienic processing and retail milk bar in ${town}, Limitless Dairy Suppliers will procure fresh raw milk from vetted smallholder dairy farmers, enforce platform lactometer, alcohol, and boiling-point quality tests, batch-pasteurize at 72–75 °C, chill to <=4 °C, and supply pasteurized fresh milk (Milk ATM and 1L/500ml bottles), traditional cultured *mala*, and natural yoghurt to households, schools, hotels, and retail shops. The proprietor will lead a lean team of four certified staff trained in Kenya Dairy Board (KDB) and Kenya Bureau of Standards (KEBS) hygiene rules.

The total initial capital requirement is **KES ${formatKES(fin.totalStartupCapital)}**, allocated to pasteurization, Milk ATM, QC testing, and chilling equipment (**KES ${formatKES(fin.totalMachineryCost)}**), pre-operational partitioning, deposits, and statutory permits (**KES ${formatKES(fin.totalPreOperationalCost)}**), and a working capital buffer (**KES ${formatKES(specs.workingCapitalBuffer)}**). Capital will be mobilized from owner equity of **KES ${formatKES(fin.ownerEquityAmount)}** (${Math.round((fin.ownerEquityAmount / fin.totalFunding) * 100)}%) and a 24-month SME/SACCO loan of **KES ${formatKES(fin.loanAmount)}** (${Math.round((fin.loanAmount / fin.totalFunding) * 100)}%) at 13.0% annual interest. At a weighted average price of **KES ${formatKES(specs.unitSellingPrice)}/unit** and steady-state capacity of **${formatKES(specs.monthlyProductionUnitsYear1)} units/month**, Year 1 projected revenue reaches **KES ${formatKES(fin.annualSalesYear1)}**, delivering a net profit after provisional 30% tax of **KES ${formatKES(fin.netProfitYear1)}** (${fin.netProfitMarginPercentYear1}% net margin) and breaking even at **${formatKES(fin.breakEvenUnitsMonthly)} units/month** (${fin.breakEvenLevelPercent}% capacity).`
  );

  // ==================== CHAPTER ONE: BUSINESS DESCRIPTION ====================
  add(
    "ch1.name",
    "1.1 Business Name and Brand Concept",
    `#### 1.1.1 Registered Business Identity and Contact Profile
The proposed enterprise will operate under the business name **${specs.businessName}**. The name conveys dependable, uninterrupted access to laboratory-screened, hygienically processed milk and fermented dairy products throughout the working week for families, schools, and hospitality businesses. Rather than functioning as an informal raw-milk kiosk, ${specs.businessName} positions itself as a nutritionist-led dairy processing and retail hub anchored in food safety, nutrient retention, and fair farmer-to-consumer pricing.

| Identity Attribute | Proposed Specification |
| :--- | :--- |
| **Proposed Business Name** | ${specs.businessName} |
| **Trade Slogan** | *"${specs.tagline}"* |
| **Physical Premises** | ${street}, ${town}, ${county} |
| **Postal Address** | ${postal} |
| **Telephone & Order Desk** | ${phone} |
| **Official Email** | ${email} |
| **Planned Launch Date** | January 2027 (subject to KDB, County SBP & Public Health clearance) |

#### 1.1.2 Brand Positioning and Visual Identity
To communicate clinical food hygiene and dairy freshness in ${town}, the enterprise's storefront fascia, staff coats, insulated delivery boxes, and product labels will use a disciplined palette of deep dairy-navy and fresh cream-white paired with crisp tabular nutrition panels. Every packaged bottle of pasteurized milk, *mala*, and yoghurt will display batch packaging dates, "Best Before" storage temperatures (<=4 °C), net volume, ingredient declarations, and the enterprise's Kenya Dairy Board (KDB) operator licence number once issued.`
  );

  add(
    "ch1.location",
    "1.2 Business Location and Physical Infrastructure",
    `#### 1.2.1 Site Selection and Highland Catchment Advantage
${specs.businessName} will be situated at **${street}** in **${town}, ${county}**. ${
      mode !== "marketplace"
        ? "According to the 2019 Kenya Population and Housing Census (KNBS, 2019), Molo Sub-County has a total population of **156,732** residents (with **95,341** inside Molo Municipality) and sits in Nakuru County's prime highland dairy belt, which produces an estimated **400 million litres of milk annually** across roughly 381,600 dairy cattle (Nakuru County / Kenya News Agency, 2024). Nearby farming zones—Elburgon, Turi, Mau Summit, and Baraka—provide abundant year-round raw milk within a 5–15 km radius, drastically reducing morning milk transport spoilage."
        : `Situated within ${town}'s primary commercial and commuter corridor, the premise provides immediate pedestrian visibility to households, public transport stages, retail shops, and learning institutions while connecting directly to surrounding smallholder milk-shed roads.`
    }

#### 1.2.2 Physical Infrastructure and Utility Readiness
The selected 52 m² ground-floor commercial unit must satisfy four non-negotiable food-processing infrastructure requirements prior to lease signing:
1. **Tarmac Road & Logistics Access:** Direct frontage on an all-weather town road enabling early-morning milk churn deliveries at 6:00 AM and rapid motorbike distribution to schools and hotels.
2. **Potable Water Supply & Drainage:** Continuous piped water supply (${mode !== "marketplace" ? "connected via Nakuru Rural Water and Sanitation Company [NARUWASCO]" : "county water utility connection"}) backed by a 1,000-litre food-grade elevated storage tank and floor-trapped tiled washroom drainage for Clean-in-Place (CIP) equipment sanitation.
3. **Electricity & Cold-Chain Continuity:** Metered Kenya Power (KPLC) single/three-phase connection equipped with surge protection to power the 100L Milk ATM refrigeration compressor, pasteurizer heating element, and yoghurt chiller.
4. **Security & Ancillary Services:** Situated inside a secured commercial block with night security guards, police patrol coverage, and proximity (<500 m) to commercial banking agents (KCB, Equity), M-Pesa float outlets, and hardware stores.`
  );

  add(
    "ch1.ownership",
    "1.3 Form of Business Ownership",
    `#### 1.3.1 Legal Structure and Rationale
${specs.businessName} will be established as a **${specs.formOfOwnership}** registered under the **${specs.registrationType}** through the Business Registration Service (BRS) on the eCitizen portal, wholly owned and managed by **${cand}**. A sole proprietorship aligns tightly with the venture's KES ${formatKES(fin.totalStartupCapital)} startup capitalization and hands-on technical nature:
- **Swift, Low-Cost Formation:** Statutory name search and BN2 registration take days rather than weeks, preserving capital for stainless pasteurization machinery and laboratory testing kits.
- **Direct Quality & Financial Control:** As a trained nutritionist-owner, ${cand} directly supervises daily lactometer screening, pasteurization temperatures, cash/M-Pesa reconciliation, and customer relations without partnership deadlocks.
- **Full Profit Retention for Reinvestment:** Retained Year 1–2 earnings can be rapidly plowed back into a second 100L cooling unit or expanded *mala*/yoghurt capacity.

#### 1.3.2 Capital Contribution and Risk Mitigation
Initial capital of **KES ${formatKES(fin.totalStartupCapital)}** is financed by **KES ${formatKES(fin.ownerEquityAmount)}** (${Math.round((fin.ownerEquityAmount / fin.totalFunding) * 100)}%) in owner personal savings and family equity, combined with **KES ${formatKES(fin.loanAmount)}** (${Math.round((fin.loanAmount / fin.totalFunding) * 100)}%) from a 24-month SME/SACCO loan at 13.0% p.a. To address the unlimited legal liability inherent in sole proprietorships, the enterprise will maintain strict batch-testing logs, public liability and fire/theft insurance, and plans to convert into a Private Limited Company in Year 4 upon reaching 300+ litres daily throughput.`
  );

  add(
    "ch1.nature",
    "1.4 Nature of Business and Industry Sector",
    `#### 1.4.1 Sector Classification and Kenyan Dairy Context
${specs.businessName} operates within Kenya's **agro-processing, dairy value-addition, and nutritional food retail sector**. Dairy represents one of Kenya's largest agricultural sub-sectors, contributing roughly 4% of national GDP and sustaining over 1.8 million smallholder farming households. According to the Kenya Dairy Board (KDB) and KIPPRA policy analyses, Kenya achieves the highest per-capita milk consumption in East Africa at roughly **78 to 110 litres per person annually**—yet national supply still trails the WHO/FAO dietary recommendation of 220 litres per capita, and a large share of milk traded in rural and peri-urban towns passes through unpasteurized informal channels.

#### 1.4.2 Nutrition & Food-Safety Value Addition
From a Nutrition and Dietetics perspective, milk is a critical dietary source of high-biological-value protein, bioavailable calcium, phosphorus, riboflavin (Vitamin B2), and Vitamin B12—essential for child linear growth, maternal bone integrity, and school feeding programmes. However, raw unboiled milk sold by informal street hawkers is frequently exposed to bacterial proliferation (*Escherichia coli*, *Staphylococcus aureus*, *Brucella*, and *Salmonella*) or illegal water/hydrogen peroxide adulteration. By combining rapid farmgate density/alcohol testing, controlled heat pasteurization (eliminating pathogens while preserving protein and calcium bioavailability), and lactic-acid fermentation (*mala* and probiotic yoghurt), ${specs.businessName} turns local raw dairy into safe, value-added nutritional staples.`
  );

  add(
    "ch1.products",
    "1.5 Products and Services Offered",
    `#### 1.5.1 Product Portfolio and Unit Economics
The enterprise will offer four core dairy product lines alongside scheduled bulk institutional delivery, priced for everyday household affordability in ${town}:

| Product / Service Line | Packaging & Portion Formats | Selling Price (KES/L eq.) | Est. Direct Variable Cost (KES) | Target Consumer Segment |
| :--- | :--- | ---: | ---: | :--- |
| **1. Pasteurized Fresh Milk (Milk ATM)** | Chilled dispense into sanitized customer containers (250ml, 500ml, 1L) | 85 | 51 | Walk-in low- and middle-income households |
| **2. Bottled Pasteurized Fresh Milk** | Sealed tamper-evident 500ml (KES 50) & 1L (KES 95) HDPE bottles | 95 | 58 | Supermarkets, shops, commuters & institutions |
| **3. Traditional Cultured Mala** | Fermented probiotic cultured milk in 500ml (KES 55) & 1L (KES 110) | 110 | 62 | Families, food kiosks, nutrition-conscious adults |
| **4. Natural & Fruit Set Yoghurt** | Smooth probiotic set yoghurt (vanilla/strawberry) in 250ml (KES 45) & 500ml (KES 80) | 150 | 78 | Children, students, hospital visitors & cafes |
| **Weighted Steady-State Blended Average** | **70% Fresh Milk (ATM/Bottled), 20% Mala, 10% Yoghurt** | **${formatKES(specs.unitSellingPrice)}** | **${formatKES(specs.unitCostOfProduction)}** | **3,600 L/month steady state (~138 L/day)** |

#### 1.5.2 Unique Selling Propositions (USPs)
1. **Verified Zero-Adulteration Testing:** Every farmer's churn can is lactometer- and alcohol-tested on reception before payment, guaranteeing thick, cream-rich milk free from water dilution or preservative chemicals.
2. **Nutritionist-Supervised Cold Chain:** Unlike roadside vendors operating at ambient temperature, milk is batch-pasteurized and held continuously at <=4 °C inside an SS304 Milk ATM and chiller.
3. **Flexible Portioning & Timely Delivery:** Walk-in consumers can purchase as little as KES 20–30 via the digital PLC Milk ATM, while schools and hotels receive scheduled 6:30 AM and 4:00 PM deliveries.`
  );

  add(
    "ch1.mission",
    "1.6 Vision, Mission, and Core Values",
    `#### 1.6.1 Vision Statement
To be the most trusted community dairy processor and supplier in ${county}, recognized for uncompromising milk safety, nutritional quality, and reliable service to households, schools, and local businesses.

#### 1.6.2 Mission Statement
To procure fresh raw milk ethically from local smallholder dairy farmers, process it hygienically under Kenya Dairy Board and KEBS standards, and supply affordable pasteurized milk, cultured *mala*, and probiotic yoghurt to ${town} and neighbouring markets.

#### 1.6.3 Core Operating Values
1. **Food Safety & Hygiene Integrity:** Zero compromise on raw-milk rejection standards, food-grade stainless equipment sanitation, and staff medical certification.
2. **Nutritional Authenticity:** Delivering pure, unadulterated dairy nutrition free from artificial thickeners, starch fillers, or unauthorized chemical preservatives.
3. **Fair Farmer Partnerships:** Paying contracted farmers transparently on reliable weekly/biweekly cycles based on verified fat/density quality.
4. **Customer Punctuality & Value:** Maintaining consistent morning opening hours (6:00 AM–8:30 PM Mon–Sat; 1:00 PM–7:00 PM Sun) and accurate digital volume metering.`
  );

  add(
    "ch1.goals",
    "1.7 Business Goals and Objectives",
    `Strategic milestones follow SMART criteria (Specific, Measurable, Achievable, Relevant, Time-bound) across Years 1–3:

#### 1.7.1 Short-Term Objectives (Year 1)
1. **Facility Setup & Statutory Licensing (Month 0):** Complete premises renovation, equipment installation, and KDB, ${mode !== "marketplace" ? "Nakuru County" : county} SBP, and Public Health licensing before launch day.
2. **Capacity Ramp-Up (Months 1–12):** Ramp sales from 65% capacity (2,340 L/month) in Months 1–2 to **${formatKES(specs.monthlyProductionUnitsYear1)} L/month** (~138 L/day) by Month 5, delivering **${formatKES(y1Units)} L** in Year 1.
3. **Institutional Account Acquisition:** Secure recurring supply contracts with at least **4 local schools/colleges, 6 hotels/tea kiosks, and 10 retail shops** within ${town} by Month 6.
4. **Financial Break-Even & Profitability:** Exceed monthly break-even volume (**${formatKES(fin.breakEvenUnitsMonthly)} L/month**) by Month 3–4 and achieve Year 1 sales of **KES ${formatKES(fin.annualSalesYear1)}** and net profit after tax of **KES ${formatKES(fin.netProfitYear1)}**.

#### 1.7.2 Long-Term Objectives (Years 2–3)
1. **Volume & Value-Addition Scaling (Year 2):** Grow output by 20% to **${formatKES(y2Units)} L/year** (~166 L/day), increasing higher-margin *mala* and yoghurt share from 30% to 40% of product mix.
2. **200 Litres/Day Milestone & Regional Expansion (Year 3):** Expand annual volume by 18% to **${formatKES(y3Units)} L/year** (~198–200 L/day, generating **KES ${formatKES(fin.annualSalesYear3)}**), acquire a 300L bulk milk cooler from retained cash reserves, and open a second Milk ATM satellite kiosk in a neighbouring ward.`
  );

  add(
    "ch1.justification",
    "1.8 Justification and Commercial Viability",
    `#### 1.8.1 Market Need & Community Benefit
Despite being surrounded by high-yielding dairy farms, urban households, boarding/day schools, and hospital visitors in ${town} struggle to obtain affordable pasteurized milk in flexible daily quantities. Hawkers sell cheap raw milk without cold-chain or adulteration controls, posing brucellosis and enteric infection hazards, whereas supermarket packet milk costs KES 125–160/litre—out of reach for low-income daily wage earners. ${specs.businessName} solves both problems by offering safe, laboratory-tested pasteurized milk at KES 85–95/litre directly from farm-gate sourcing.

#### 1.8.2 Commercial Viability & Employment Impact
Economically, local milk pasteurization generates a solid **${fin.grossProfitMarginPercent}% gross margin** (unit contribution **KES ${formatKES(fin.contributionMarginPerUnit)}/L**) because raw milk purchased directly from local farmers eliminates multi-tier broker mark-ups. Socially, the venture creates **4 direct full-time jobs**, guarantees reliable market offtake for **15–25 smallholder dairy farmers**, and strengthens community nutrition for mothers, school children, and hospital outpatients. All demand projections and price assumptions remain planning estimates subject to formal pre-launch customer and supplier validation.`
  );

  add(
    "ch1.entry",
    "1.9 Entry and Growth Strategy",
    `#### 1.9.1 Market Penetration Strategy (Months 1–6)
1. **Quality Verification & Tasting Launch:** Conduct a 5-day launch week featuring transparent lactometer demonstrations at the shopfront and complimentary 100ml yoghurt/*mala* tasting cups so households verify thickness and taste before switching from hawkers.
2. **Institutional Sample Packs:** Deliver complimentary 2-litre pasteurized sample cans plus quality test records directly to headteachers, catering managers, and hotel proprietors in ${town} to lock in standing daily orders.
3. **Reusable Container Savings:** Offer Milk ATM customers a KES 10/litre discount compared to bottled packs when bringing clean, sanitized containers—driving repeat daily foot traffic.

#### 1.9.2 Phased Growth Strategy (Years 2–3)
Once Year 1 cash reserves build above KES 500,000, growth will proceed prudently without heavy debt: expanding yoghurt flavour varieties (mango, vanilla, strawberry), supplying branded 250ml school-break yoghurt packs, and deploying a second refrigerated Milk ATM dispenser at a high-footfall bus terminus or neighbouring trading centre.`
  );

  add(
    "ch1.swot",
    "1.10 SWOT Analysis",
    `Table 1.1 evaluates internal capabilities and external market forces alongside concrete risk-control actions for ${specs.businessName}.

| SWOT Dimension | Key Enterprise Factor | Concrete Strategic Response |
| :--- | :--- | :--- |
| **Strengths (Internal)** | Nutritionist founder qualified in food safety & milk testing; lean 4-person staffing; lower unit prices than supermarket packets; reliable farmgate milk proximity. | Enforce strict zero-rejection-bypass QC testing and maintain visible temperature/cleanliness logs at the retail counter. |
| **Weaknesses (Internal)** | New retail brand competing against entrenched hawkers and established milk bars; initial 100L batch capacity limits large tender bids in Year 1. | Use live lactometer transparency and free institutional tasting samples to build rapid trust; schedule dual daily pasteurization batches if orders exceed 100L. |
| **Opportunities (External)** | High urban demand for safe affordable milk in ${town}; growing school, hospital, and cafe catering demand; rising consumer preference for probiotic *mala* and yoghurt. | Capture institutional bulk accounts early and expand high-margin cultured *mala* and yoghurt share across Years 2–3. |
| **Threats (External)** | Dry-season raw milk scarcity pushing farmgate prices above KES 55/L; KPLC power outages threatening cold chain; strict KDB/Public Health inspection rules. | Sign dry-season supply agreements with 2–3 cooperatives; maintain backup inverter/freezer ice-bank capacity; obtain all KDB/County/Public Health permits pre-launch. |`
  );

  // ==================== CHAPTER TWO: MARKETING PLAN ====================
  add(
    "ch2.customers",
    "2.1 Potential Customers and Market Segments",
    `Demand in ${town}, ${county} divides into four clearly defined customer segments with distinct purchase frequencies and product preferences:

| Customer Segment | Est. Volume Share | Buyer Profile & Purchase Behaviour | Key Product & Service Needs |
| :--- | :---: | :--- | :--- |
| **1. Urban & Peri-Urban Households** | 45% | Low- to middle-income families buying 0.5L–2L daily for morning/evening tea, porridge, and child feeding. | Safe, thick, affordable Milk ATM refills (KES 85/L) and 500ml–1L *mala* with extended 6:00 AM–8:30 PM access. |
| **2. Schools, Colleges & Institutions** | 25% | Local primary/secondary schools ${mode !== "marketplace" ? "(e.g. Molo Junior Academy, St. Joseph's) " : ""}, TVET campuses, and health clinics. | Punctual 6:30 AM bulk delivery in sealed food-grade cans with consistent pasteurization records and 14-day invoicing. |
| **3. Hotels, Cafes & Food Kiosks** | 20% | Tea shops, bakeries, *mandazi/chapati* cafes, and eateries around the bus stage and commercial streets. | High-yield whole milk (no water dilution) for Kenyan tea (*chai*), bulk *mala*, and dependable twice-daily replenishment. |
| **4. Retail Shops & Mini-Markets** | 10% | Neighbourhood kiosks and mini-supermarkets lacking cooling tanks or processing equipment. | Branded, tamper-sealed 500ml/1L fresh milk and 250ml yoghurt cups supplied at wholesale margin. |`
  );

  add(
    "ch2.demand",
    "2.2 Market Share and Projected Total Demand",
    `#### 2.2.1 Catchment Population and Addressable Demand Model
${
      mode !== "marketplace"
        ? "According to the 2019 KNBS Kenya Population and Housing Census, **Molo Sub-County** comprises **156,732 residents** (approximately 38,000+ households), with **95,341 residents** concentrated in Molo Municipality. Applying Kenya's conservative urban per-capita milk consumption average of ~85 litres/year (slightly above the 78L national low-end estimate due to Nakuru's dairy culture), Molo Municipality's household and institutional milk demand exceeds **8.1 million litres annually** (~22,000 litres/day)."
        : `Using conservative Kenyan peri-urban demographic benchmarks for ${town}, ${county}, an immediate reachable town catchment of ~45,000 residents (~11,250 households) consuming an average of 80 litres/person/year represents roughly **3.6 million litres annually** (~9,860 litres/day) in baseline dairy consumption.`
    }

#### 2.2.2 Target Market Share Assessment
At Year 1 steady-state production of **${formatKES(specs.monthlyProductionUnitsYear1)} litres/month** (~138 litres/day, or **40,860 litres** total across Year 1 factoring the Months 1–4 ramp-up), ${specs.businessName} needs to capture only **~1.5%–2.0%** of the immediate urban catchment's daily milk demand—an attainable volume supported by just ~90–110 daily walk-in household purchases plus 4–6 institutional/hotel accounts. Demand parameters remain planning estimates to be confirmed through a pre-launch local household and caterer rapid survey.`
  );

  add(
    "ch2.competitors",
    "2.3 Competitor Analysis",
    `Table 2.1 compares direct and indirect dairy competitors operating in ${town} based on pricing, quality control, and operational gaps.

| Competitor Group | Location | Indicative Price (KES/L) | Key Strengths | Key Weaknesses | Limitless Dairy Advantage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Informal Milk Hawkers** | Estates & Bus Stages | 60–75 (raw) | Lowest cash price; doorstep hawking | Zero pasteurization or lactometer testing; adulteration & spoilage risk | Tested, pasteurized, chilled milk at fair KES 85/L ATM price |
| **Local Milk Bars** | Town Centre Shops | 80–100 | Established walk-in customer base | Limited yoghurt/*mala* range; inconsistent institutional delivery | Nutritionist QC + 4-product value-added range + motorbike delivery |
| **Supermarket Packet Brands** | Supermarkets | 125–160 | National brand trust; long UHT shelf life | High price barrier for daily household budgets | 30%–45% cheaper per litre while preserving freshness |

Competitor prices reflect baseline Kenyan market benchmarks and will be verified locally across three representative outlets in ${town} prior to launch.`
  );

  add(
    "ch2.pricing",
    "2.4 Pricing Strategy and Cost Structure",
    `#### 2.4.1 Cost-Plus and Competitive Penetration Pricing
${specs.businessName} adopts a transparent **cost-plus pricing strategy** benchmarked neatly between unpasteurized hawker rates (KES 60–75/L) and supermarket packet milk (KES 125–160/L). Raw farmgate milk procurement is budgeted at KES 50/L, plus KES 6/L blended packaging, culture, and energy cost (KES 56/unit direct variable cost). Selling at a weighted average of **KES ${formatKES(specs.unitSellingPrice)}/unit** yields a unit contribution margin of **KES ${formatKES(fin.contributionMarginPerUnit)}/unit (${Math.round((fin.contributionMarginPerUnit / specs.unitSellingPrice) * 100)}%)**.

#### 2.4.2 Payment Terms and Discounts
1. **Retail Counter & Milk ATM Sales:** Strictly cash or Lipa na M-Pesa (Till/Paybill) upon dispense, with automated POS/eTIMS receipts.
2. **Bulk & Loyalty Incentives:** Bring-your-own sanitized container Milk ATM buyers save KES 10/L over bottled packs; contracted schools and hotels ordering >=20 litres daily qualify for a 5% wholesale discount and 7–14 day invoice settlement after 30 days of verified creditworthiness.`
  );

  add(
    "ch2.promotion",
    "2.5 Advertising and Sales Promotion Strategy",
    `A targeted monthly promotional budget of **KES ${formatKES(specs.marketingPromotionBudgetMonthly)}** (KES ${formatKES(specs.marketingPromotionBudgetMonthly * 12)} annually) will drive customer acquisition without wasteful mass-media spend:
1. **Shopfront Visibility & Hygiene Signage (KES 1,500/mo amortized):** High-contrast outdoor signage displaying daily pasteurized prices, KDB compliance certification, and open-window Milk ATM hygiene.
2. **Sampling & Free Tasting Drives (KES 1,200/mo):** Monthly weekend yoghurt and *mala* sampling cups at the counter and local market days, converting walk-by shoppers into regular buyers.
3. **Direct School & Hotel Pitching (KES 1,000/mo):** In-person visits by the proprietor carrying sealed 1L/2L sample packs and printed lactometer test summaries.
4. **Digital Community Marketing (KES 800/mo):** Active WhatsApp Business broadcast lists for daily stock alerts and local Facebook community pages serving ${town} and neighbouring estates.`
  );

  add(
    "ch2.distribution",
    "2.6 Distribution Strategy and Channels",
    `To preserve cold-chain integrity and maximize retail margins, ${specs.businessName} utilizes a short, two-channel distribution model powered by a dedicated delivery rider (transport budget **KES ${formatKES(specs.monthlyOverheads.transport)}/month**):

\`\`\`channels
Limitless Dairy Processing & Chilling Hub (${town})
- Channel 1: Direct Counter & Milk ATM — Walk-in Households & Commuters (45% volume)
- Channel 2: Morning Insulated Motorbike Route — Schools, Colleges & Cafes (45% volume)
- Channel 3: Wholesale Shop Supply — Neighbourhood Kiosks & Mini-Markets (10% volume)
\`\`\`

Morning institutional runs operate from 6:15 AM to 8:30 AM using insulated food-grade carriers, while evening retail replenishment runs from 4:00 PM to 5:30 PM. Distribution effectiveness will be tracked weekly via order fulfilment timeliness and zero spoilage/return rates.`
  );

  add(
    "ch2.forecast",
    "2.7 Sales Forecast and Revenue Projections",
    `Sales projections integrate a realistic Year 1 operational ramp-up: 65% capacity (2,340 units/mo) in Months 1–2 during customer onboarding, 80% (2,880 units) in Month 3, 90% (3,240 units) in Month 4, and 100% steady-state capacity (**3,600 units/mo**) from Month 5 onward—totalling **${formatKES(y1Units)} units** in Year 1. Years 2 and 3 project 20% and 18% growth respectively.

| Product Line (Blended Mix) | Year 1 Volume (Units) | Year 1 Revenue (KES) | Year 2 Revenue (KES) | Year 3 Revenue (KES) |
| :--- | ---: | ---: | ---: | ---: |
| Pasteurized Fresh Milk (ATM & Bottled, 70%) | ${formatKES(Math.round(y1Units * 0.7))} | ${formatKES(Math.round(fin.annualSalesYear1 * 0.65))} | ${formatKES(Math.round(fin.annualSalesYear2 * 0.62))} | ${formatKES(Math.round(fin.annualSalesYear3 * 0.6))} |
| Cultured Mala (20%) | ${formatKES(Math.round(y1Units * 0.2))} | ${formatKES(Math.round(fin.annualSalesYear1 * 0.21))} | ${formatKES(Math.round(fin.annualSalesYear2 * 0.23))} | ${formatKES(Math.round(fin.annualSalesYear3 * 0.24))} |
| Natural & Flavoured Set Yoghurt (10%) | ${formatKES(Math.round(y1Units * 0.1))} | ${formatKES(Math.round(fin.annualSalesYear1 * 0.14))} | ${formatKES(Math.round(fin.annualSalesYear2 * 0.15))} | ${formatKES(Math.round(fin.annualSalesYear3 * 0.16))} |
| **Total Projected Sales** | **${formatKES(y1Units)}** | **${formatKES(fin.annualSalesYear1)}** | **${formatKES(fin.annualSalesYear2)}** | **${formatKES(fin.annualSalesYear3)}** |`
  );

  // ==================== CHAPTER THREE: ORGANIZATION & MANAGEMENT ====================
  add(
    "ch3.structure",
    "3.1 Organizational Structure / Organogram",
    `${specs.businessName} operates under a clear, lean reporting hierarchy ensuring direct proprietor oversight over quality control, processing hygiene, counter sales, and farmgate procurement:

\`\`\`org
Proprietor-Manager & Dairy Quality Lead (${cand})
- Processing & QC — Dairy Processing & Hygiene Attendant
- Retail & Cash Desk — Counter Sales & Milk ATM Attendant
- Field Logistics — Milk Collection & Delivery Rider
\`\`\`

All three operational staff report directly to the Proprietor-Manager during daily 6:00 AM reception briefings and 7:30 PM end-of-day cash and stock reconciliation.`
  );

  add(
    "ch3.management",
    "3.2 Management Team Background",
    `The enterprise will be led by **${cand}** (Admission No.: **${adm}**), a graduating **${specs.course}** candidate from **${inst}**. Her academic training provides practical mastery directly applicable to commercial dairy processing:
1. **Dairy Microbiology & Food Hygiene:** Competence in raw-milk adulteration screening (lactometer density, clot-on-boiling, 68% ethanol alcohol testing), pasteurization time-temperature control, and aseptic starter-culture handling.
2. **Human Nutrition & Product Formulation:** Skill in formulating standardized low-sugar natural yoghurt and nutrient-dense cultured *mala* tailored to school feeding and maternal-child nutrition.
3. **Financial & Administrative Control:** Capacity to oversee supplier milk-ledger payouts, daily eTIMS/M-Pesa cash reconciliations, and statutory regulatory filings.`
  );

  add(
    "ch3.staffing",
    "3.3 Key Personnel and Job Specifications",
    `Table 3.1 summarizes staffing headcount, core duties, and minimum hiring qualifications.

| Position | Headcount | Core Responsibilities | Minimum Qualifications |
| :--- | :---: | :--- | :--- |
| **Proprietor-Manager & Dairy Quality Lead** | 1 | Milk platform QC testing, pasteurization sign-off, farmer contracts, accounting & marketing | Diploma in Nutrition & Dietetics (${inst}); food-safety & entrepreneurship training |
| **Dairy Processing & Hygiene Attendant** | 1 | Batch pasteurizer operation, *mala*/yoghurt incubation, bottling, CIP tank/can sanitization | Certificate in Food Science/Dairy/Nutrition; valid Food Handler Medical Certificate |
| **Counter Sales & Milk ATM Attendant** | 1 | Retail customer service, Milk ATM nozzle sanitation, M-Pesa/POS billing, daily stock tally | KCSE C- or above; retail cash-handling integrity; valid Food Handler Certificate |
| **Milk Collection & Delivery Rider** | 1 | 6:00 AM farmgate milk collection and morning/afternoon deliveries to schools & cafes | Valid Kenyan Class A2/BCE licence; clean riding record; Food Handler Certificate |
| **Total Workforce** | **4** | **Full production, QC, retail, and delivery coverage** | **100% medically certified under Cap 242** |`
  );

  add(
    "ch3.remuneration",
    "3.4 Remuneration and Staff Benefits",
    `Competitive base salaries aligned with Kenyan peri-urban MSE standards will be paid via bank transfer or mobile money by the 2nd of every month. Statutory payroll remittances (NSSF, Social Health Insurance Fund [SHIF], and Housing Levy where applicable) will be filed promptly alongside a daily staff milk/tea welfare allowance and performance-based quarterly hygiene/sales bonuses.

| Role | Staff | Monthly Gross (KES) | Annual Payroll (KES) | Statutory & Welfare Notes |
| :--- | :---: | ---: | ---: | :--- |
| Proprietor-Manager & Quality Lead | 1 | 20,000 | 240,000 | Owner management draw; statutory SHIF/NSSF compliant |
| Dairy Processing & Hygiene Attendant | 1 | 16,000 | 192,000 | Statutory NSSF/SHIF deductions; protective apron & boots |
| Counter Sales & Milk ATM Attendant | 1 | 14,000 | 168,000 | Statutory NSSF/SHIF deductions; uniform & daily welfare |
| Milk Collection & Delivery Rider | 1 | 14,500 | 174,000 | Statutory NSSF/SHIF; reflective gear & helmet provided |
| **Total Monthly / Year 1 Payroll** | **4** | **${formatKES(monthlyPayroll)}** | **${formatKES(monthlyPayroll * 12)}** | **Reconciles directly to Chapter 5 financial tables** |`
  );

  add(
    "ch3.recruitment",
    "3.5 Recruitment, Training, and Development",
    `1. **Transparent Recruitment:** Vacancies will be advertised via local county noticeboards, college alumni channels, and community posters. Shortlisted applicants undergo practical verification (driving test for the rider; hygiene and arithmetic screening for counter/processing attendants) plus two reference checks.
2. **Pre-Launch Induction (1 Week):** All hired staff complete mandatory practical training on WHO Five Keys to Safer Food, CIP caustic/chlorine equipment sanitization, accurate lactometer/alcohol milk screening, and eTIMS POS receipting before opening day.
3. **Appraisal & Career Growth:** Quarterly reviews assess customer courtesy, batch hygiene audit scores, zero spoilage discipline, and sales growth, guiding annual salary increments and supervisory progression.`
  );

  add(
    "ch3.legal",
    "3.6 Regulatory Licenses, Health Permits, and Compliance",
    `Commercial dairy processing and retail vending in Kenya require strict compliance across county and national regulatory agencies (indicative fees below must be verified locally prior to payment):

| Statutory Requirement | Issuing Authority | Purpose & Scope | Compliance Status / Indicative Basis |
| :--- | :--- | :--- | :--- |
| **Business Name Registration** | Business Registration Service (eCitizen) | Legal registration under Cap 499 | Planned pre-launch (KES 950 statutory fee) |
| **Dairy Business Operator (DBO) Licence** | Kenya Dairy Board (KDB) | Mandatory milk bar/mini-dairy permit & milk movement permit under Cap 336 | Mandatory pre-launch; confirm current annual tier fee (approx. KES 2,500–5,000 + application) |
| **Single Business Permit (SBP)** | ${county} Government | County trading permit for retail/processing premises | Mandatory pre-launch; confirm exact county tariff (approx. KES 12,000–20,000) |
| **Public Health Food Premise & Medical Certs** | County Public Health Office (Cap 242/254) | Premises sanitation inspection & semi-annual staff stool/typhoid medical screening | Mandatory for all 4 personnel prior to opening |
| **KRA PIN & eTIMS Tax Compliance** | Kenya Revenue Authority (KRA) | Business PIN, Turnover Tax / Income Tax & electronic invoicing | Mandatory pre-launch registration |
| **KEBS Standardization & Fire Safety** | KEBS & County Fire Inspectorate | Compliance with KS EAS 67 (raw milk), KS EAS 69 (pasteurized), KS EAS 33 (yoghurt); fire extinguisher certificate | Ongoing standard compliance; confirm SM permit for packaged bottles |`
  );

  add(
    "ch3.support",
    "3.7 Supporting Professional Services",
    `${specs.businessName} will engage five reliable external support partners in ${town}:
1. **Commercial Banking:** Operating dedicated business collection and savings accounts with **Kenya Commercial Bank (KCB)** or **Equity Bank** (${town} branches) for daily cash banking, supplier payouts, and SME credit history.
2. **Bookkeeping & Audit Support:** Retaining a qualified local CPA on a quarterly retainer to verify KRA tax filings, eTIMS ledgers, and annual financial statements.
3. **Legal Advisory:** Engaging a local ${town} advocate for premises lease review, farmer supply agreements, and school tender terms.
4. **Insurance Cover:** Securing fire, burglary, equipment breakdown, and public/product liability cover from a licensed Kenyan underwriter.
5. **Utilities & Refrigeration Technician:** Contracting an accredited ${mode !== "marketplace" ? "Nakuru" : "regional"} dairy-equipment technician on call for preventive compressor servicing and calibration.`
  );

  // ==================== CHAPTER FOUR: OPERATIONAL & PRODUCTION PLAN ====================
  add(
    "ch4.facilities",
    "4.1 Production Facilities and Space Allocation",
    `The 52 m² premises will be partitioned using washable ceramic floor/wall tiles and stainless barriers into five distinct hygienic zones preventing raw-to-pasteurized cross-contamination:

\`\`\`layout
- Zone 1: Milk Reception & QC Testing Bay (10 m² — Lactometer, alcohol test & churn wash sink)
- Zone 2: Pasteurization & Fermentation Room (16 m² — 100L batch pasteurizer, incubator & prep table)
- Zone 3: Chilled Retail & Milk ATM Counter (14 m² — 100L Milk ATM, display chiller & M-Pesa POS desk)
- Zone 4: Dry Packaging & Sanitizer Store (6 m² — Food-grade bottles, cups, starter cultures & CIP chemicals)
- Zone 5: Staff Handwash, Changing & Sanitary Area (6 m² — Pedal sink, clean coats & separate washroom)
\`\`\`

Monthly premises rent is budgeted at **KES ${formatKES(specs.monthlyRent)}**, with **KES 28,000** allocated within pre-operational expenses for washable floor/wall tiling, stainless sink plumbing, and mosquito/fly-proof window screening.`
  );

  add(
    "ch4.workflow",
    "4.2 Production Process Workflow",
    `Daily processing converts farmgate raw milk into safe pasteurized milk and cultured dairy products through seven controlled steps:

\`\`\`flow
1. Early-Morning Farmgate Milk Collection & Temperature Check (6:00–7:30 AM)
2. Platform Quality Screening (Organoleptic, Lactometer >=1.028 SG, 68% Alcohol & Clot-on-Boiling)
3. Double-Stage Stainless Filtration into Clean 100L Batch Pasteurizer
4. Controlled Pasteurization (72–75 °C hold / batch thermal curve) & Rapid Chilling to <=4 °C
5. Split Dispatch: Chilled Milk ATM Transfer (70%) | Inoculation & Incubation for Mala/Yoghurt (30%)
6. Hygienic Bottling, Tamper-Sealing, Batch Date Coding & Cold Storage (<=4 °C)
7. Counter Milk ATM Dispensing & Insulated Morning/Afternoon Institutional Deliveries
\`\`\`

Any raw milk failing the alcohol test (indicating high acidity/bacterial load) or showing lactometer readings below 1.026 SG (indicating water dilution) is immediately rejected at reception to protect the entire daily batch.`
  );

  add(
    "ch4.equipment",
    "4.3 Machinery, Tools, and Equipment Sourcing",
    `Table 4.1 itemizes startup machinery and equipment requirements totaling **KES ${formatKES(fin.totalMachineryCost)}**. Baseline costs reflect current Kenyan dairy-fabrication market ranges and require signed pro-forma quotations before procurement.

| Equipment / Asset Item | Qty | Unit Cost (KES) | Total Cost (KES) | Indicative Supplier / Verification Status |
| :--- | :---: | ---: | ---: | :--- |
| ${specs.machinery.map((m) => `${m.item} | ${m.quantity} | ${formatKES(m.unitCost)} | ${formatKES(m.quantity * m.unitCost)} | ${m.supplier}`).join(" |\n| ")} |
| **Total Machinery & Equipment Capital** | | | **${formatKES(fin.totalMachineryCost)}** | **Reconciles directly to Chapter 5 Asset Schedule** |`
  );

  add(
    "ch4.materials",
    "4.4 Raw Material Requirements and Sourcing",
    `At steady-state Year 1 production (3,600 units/month), direct raw milk, packaging, and starter-culture inputs total **KES 201,600/month** (matching KES 56/unit variable cost):

| Input Material | Monthly Quantity (Steady State) | Unit Basis | Monthly Cost (KES) | Sourcing Strategy & Supplier Terms |
| :--- | :--- | :--- | ---: | :--- |
| Fresh Raw Cow Milk (Clean, >=1.028 SG) | 3,600 litres | KES 50/L farmgate | 180,000 | Direct contracts with vetted smallholder farmers in surrounding dairy zones; weekly payout |
| Food-Grade Bottles, Cups & Tamper Seals | 3,600 pack equivalents | KES 4/unit blended | 14,400 | Bulk wholesale purchase from ${mode !== "marketplace" ? "Nakuru" : "regional"} packaging distributors (30-day stock) |
| Starter Cultures, Sugar & CIP Sanitizers | Monthly batch allowance | KES 2/unit blended | 7,200 | Certified food ingredients & dairy sanitation wholesaler |
| **Total Direct Material Cost (Steady State)** | **3,600 units/month** | **KES 56/unit** | **201,600** | **Paid on weekly milk cycle / cash on delivery** |`
  );

  add(
    "ch4.labor",
    "4.5 Labor Requirements and Workflow Scheduling",
    `To serve early-morning institutional orders and evening household shoppers without excessive overtime, operations run in overlapping daily shifts Monday–Saturday (6:00 AM–8:30 PM) and Sunday afternoon (1:00 PM–7:00 PM):
1. **Morning Shift (6:00 AM–2:30 PM):** Collection rider completes farm pickup by 7:15 AM; Proprietor and Processing Attendant run platform QC tests, batch pasteurization, morning school/hotel deliveries, and starter-culture inoculation.
2. **Afternoon & Evening Shift (11:30 AM–8:30 PM):** Counter Sales Attendant manages peak afternoon and evening walk-in Milk ATM traffic, bottling of incubated *mala*/yoghurt, CIP end-of-day hot-water tank wash, and 8:15 PM M-Pesa/cash closing reconciliation. Total monthly labour cost across all 4 personnel is fixed at **KES ${formatKES(monthlyPayroll)}**.`
  );

  add(
    "ch4.quality",
    "4.6 Quality Control and Waste Management",
    `#### 4.6.1 Multi-Stage Dairy Quality Control
Quality assurance enforces compliance with **KEBS KS EAS 67 (Raw Cow Milk)**, **KS EAS 69 (Pasteurized Milk)**, and **KS EAS 33 (Yoghurt)** standards:
- **Reception Gatekeeping:** Mandatory lactometer specific gravity (1.028–1.032 g/mL), 68% ethanol stability test, visual cleanliness check, and sensory smell test on every incoming churn.
- **Thermal & Cold-Chain Logs:** Digital thermometer verification of pasteurization hold temperature and twice-daily Milk ATM chiller logs (<=4 °C).
- **CIP Sanitation Protocol:** Daily three-step Clean-in-Place routine (warm water rinse -> food-grade alkaline detergent scrub -> food-safe sanitizer rinse) on all Milk ATM nozzles, pasteurizer blades, and aluminium cans.

#### 4.6.2 Hygiene & Waste Disposal
Wash-water passes through grease/milk-solid traps into municipal sewer drainage per County Public Health guidelines; food-grade plastic packaging scraps are segregated into covered bins for licensed municipal collection and plastics recycling.`
  );

  add(
    "ch4.schedule",
    "4.7 Production Capacity and Manufacturing Schedule",
    `With one 100L batch pasteurizer (capable of running up to two 80–100L batches per day = ~180–200 L/day peak capacity) and one 100L refrigerated Milk ATM, Year 1 steady-state throughput of **3,600 L/month (~138 L/day across 26 operating days)** utilizes **72% of rated equipment capacity**, leaving ample headroom for planned 20% Year 2 expansion and scheduled Sunday morning maintenance/deep-cleaning windows.

| Year 1 Period | Capacity Utilization | Monthly Output (Units/L) | Daily Avg (26 Days) | Primary Operational Focus |
| :--- | :---: | ---: | ---: | :--- |
| **Months 1–2 (Jan–Feb)** | 65% | 2,340 | 90 L/day | Walk-in household launch, tasting promos & initial 2 school accounts |
| **Month 3 (Mar)** | 80% | 2,880 | 111 L/day | Hotel/cafe morning routes & expanded *mala* production |
| **Month 4 (Apr)** | 90% | 3,240 | 125 L/day | Retail shop bottled supply & school term restocking |
| **Months 5–12 (May–Dec)** | 100% | 3,600 | 138 L/day | Full steady-state throughput (70% milk, 20% *mala*, 10% yoghurt) |`
  );

  // ==================== CHAPTER FIVE: FINANCIAL PLAN ====================
  add(
    "ch5.startup",
    "5.1 Pre-Operational Financing and Start-Up Capital",
    `Launching ${specs.businessName} requires a total start-up capital investment of **KES ${formatKES(fin.totalStartupCapital)}**, structured into fixed processing machinery (**KES ${formatKES(fin.totalMachineryCost)}**), pre-operational setup expenses (**KES ${formatKES(fin.totalPreOperationalCost)}**), and an initial working capital reserve (**KES ${formatKES(specs.workingCapitalBuffer)}**) to absorb Months 1–2 ramp-up costs and raw milk float.

${fin.preOperationalTable}`
  );

  add(
    "ch5.sources",
    "5.2 Sources of Enterprise Capital",
    `Start-up capital is financed through a balanced 57% equity / 43% debt mix, matching **KES ${formatKES(fin.totalStartupCapital)}** total requirements with **zero funding gap**:

${fin.capitalizationTable}

Loan principal of **KES ${formatKES(fin.loanAmount)}** carries an indicative 13.0% annual interest rate amortized monthly over 24 months (KES 8,333/month principal plus declining interest).`
  );

  add(
    "ch5.assumptions",
    "5.3 Key Financial Assumptions",
    `All financial statements in Sections 5.4–5.8 are computed deterministically from the following operating assumptions:
1. **Capacity & Sales Ramp-Up:** Year 1 steady-state monthly sales of **${formatKES(specs.monthlyProductionUnitsYear1)} units** at **KES ${formatKES(specs.unitSellingPrice)}/unit** weighted average price, phased at 65% (Months 1–2), 80% (Month 3), 90% (Month 4), and 100% (Months 5–12), yielding **${formatKES(y1Units)} Year 1 units**.
2. **Multi-Year Growth & Inflation:** Sales volume grows **20%** in Year 2 and **18%** in Year 3; payroll rises 10% in Year 2 and 18% over Year 1 in Year 3; rent, utilities, and transport scale modestly (5%–15%).
3. **Depreciation & Taxation:** Fixed assets (**KES ${formatKES(fin.totalMachineryCost)}**) depreciate at **10% straight-line** (**KES ${formatKES(fin.annualDepreciation)}/year**); corporate income tax is provisioned at **30%** on positive earnings before tax (confirm SME Turnover Tax vs. corporate tax eligibility with KRA).
4. **Working Capital & Credit:** Counter sales are 100% cash/M-Pesa; institutional invoices settle within 14 days; closing inventory equals one month of Year-end COGS (with 25% short-term trade payables).`
  );

  add(
    "ch5.cashflow",
    "5.4 Pro-Forma Cash Flow Statement (Three Years)",
    `Starting with **KES ${formatKES(specs.workingCapitalBuffer)}** opening cash after paying equipment and pre-operational expenses, cash flow remains strictly positive in every single month of Year 1 and builds steadily to **KES ${formatKES(fin.year3ClosingCash)}** by end of Year 3.

${fin.monthlyCashFlowTableYear1}

#### Table 5.4: Three-Year Consolidated Cash Flow Summary (KES)
${fin.threeYearCashFlowTable}`
  );

  add(
    "ch5.income",
    "5.5 Pro-Forma Income Statement (P&L)",
    `Table 5.5 presents the projected three-year Profit and Loss statement reconciling directly with Year 1 sales and expenses from the monthly cash flow schedule.

${fin.threeYearIncomeStatementTable}`
  );

  add(
    "ch5.balance",
    "5.6 Pro-Forma Balance Sheet",
    `Table 5.6 confirms that **Total Assets equal Total Liabilities plus Owner's Equity** across Opening Date, Year 1, Year 2, and Year 3.

${fin.threeYearBalanceSheetTable}`
  );

  add(
    "ch5.breakeven",
    "5.7 Break-Even Analysis",
    `With monthly fixed operating costs of **KES ${formatKES(fin.monthlyFixedCosts)}** (wages, rent, utilities, transport, marketing, misc, and monthly depreciation) and unit contribution margin of **KES ${formatKES(fin.contributionMarginPerUnit)}**, ${specs.businessName} breaks even at **${formatKES(fin.breakEvenUnitsMonthly)} units/month** (**${fin.breakEvenLevelPercent}%** of Year 1 steady-state capacity, or roughly **104 litres/day**).

${fin.breakEvenTable}`
  );

  add(
    "ch5.ratios",
    "5.8 Profitability and Financial Health Ratios",
    `Table 5.8 evaluates margin sustainability, capital efficiency, and short-term solvency across Years 1–3.

${fin.financialRatiosTable}`
  );

  add(
    "ch5.risks",
    "5.9 Risk Management and Contingency Plan",
    `Table 5.9 details operational, supply, and financial risks alongside practical preventive controls.

| Risk Category | Specific Threat | Likelihood / Impact | Preventive Control & Contingency Reserve | Responsible Lead |
| :--- | :--- | :--- | :--- | :--- |
| **Raw Milk Quality / Spoilage** | Sour, watered, or antibiotic-tainted farmgate milk | Medium / High | Mandatory lactometer + 68% alcohol testing before acceptance; immediate batch rejection | Proprietor / Quality Lead |
| **Dry-Season Milk Scarcity** | Drop in local milk yields or spike in farmgate prices (>KES 58/L) | Medium / Medium | Multi-farmer cooperative supply contracts across 3 zones; shift mix toward higher-margin *mala*/yoghurt | Proprietor-Manager |
| **Power Outage / Chiller Failure** | KPLC blackout interrupting pasteurization or Milk ATM cooling | Medium / High | Surge protection, insulated freezer ice-banks, emergency generator hire & technician retainer | Processing Attendant |
| **Slow Institutional Receivables** | Delayed school or hotel invoice settlement | Low / Medium | Strict 50% advance / 14-day payment terms; suspend credit at 21 days overdue; KES 100,000 cash buffer | Proprietor-Manager |`
  );

  // ==================== REFERENCES & APPENDICES ====================
  add(
    "references",
    "References (APA 7th Edition)",
    `Government of Kenya. (2012). *Public Health Act (Chapter 242, Laws of Kenya)* and *Food, Drugs and Chemical Substances Act (Chapter 254)*. National Council for Law Reporting (Kenya Law). https://kenyalaw.org

Government of Kenya. (2012). *Dairy Industry Act (Chapter 336, Laws of Kenya)*. National Council for Law Reporting (Kenya Law). https://kenyalaw.org

Kenya Bureau of Standards [KEBS]. (2018). *Raw cow milk — Specification (KS EAS 67)* and *Pasteurized milk — Specification (KS EAS 69)*. Kenya Bureau of Standards. https://www.kebs.org

Kenya Bureau of Standards [KEBS]. (2020). *Code of hygienic practice for milk and milk products / Yoghurt specification (KS EAS 33)*. Kenya Bureau of Standards. https://www.kebs.org

Kenya Dairy Board [KDB]. (2024). *Dairy industry licensing guidelines, milk bar standards, and cost of milk production outlook*. Kenya Dairy Board. https://www.kdb.go.ke

Kenya National Bureau of Statistics [KNBS]. (2019). *2019 Kenya population and housing census: Volume I — Population by county and sub-county*. Kenya National Bureau of Statistics. https://www.knbs.or.ke

Kenya News Agency. (2024). *Nakuru County dairy sector production overview and cooperative milk aggregation*. Kenya News Agency. https://www.kenyanews.go.ke

Kenya Revenue Authority [KRA]. (2024). *Electronic Tax Invoice Management System (eTIMS) and SME Turnover Tax guide*. Kenya Revenue Authority. https://www.kra.go.ke

Kenya Institute for Public Policy Research and Analysis [KIPPRA]. (2023). *Unlocking productivity and per capita milk consumption in Kenya's dairy value chain*. KIPPRA. https://kippra.or.ke`
  );

  add(
    "app.workplan",
    "Appendix I: Business Implementation Schedule (Gantt Chart)",
    `| Pre-Launch & Launch Milestone | M-2 | M-1 | M1 | M2 | M3 | M6 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| BRS Business Name Registration & Lease Negotiation | X | | | | | |
| Premises Tiling, ${mode !== "marketplace" ? "NARUWASCO" : "Utility Water"} Plumbing & KPLC Setup | X | X | | | | |
| Equipment Procurement (Pasteurizer, Milk ATM, QC Kit) | | X | | | | |
| KDB DBO Licence, County SBP & Public Health Permits | | X | | | | |
| Staff Recruitment, Food Handler Medicals & 1-Week Training | | X | | | | |
| Launch Tasting Week, Household ATM Sales & School Pitches | | | X | X | | |
| Monthly Break-Even Review & Cultured Yoghurt Scale-Up | | | | | X | X |`
  );

  add(
    "app.invoices",
    "Appendix II: Machinery and Raw Material Supplier Quotations",
    `| Equipment / Input Category | Budgeted Amount (KES) | Verification Action Required Before Purchase |
| :--- | ---: | :--- |
| 100L SS304 Batch Milk Pasteurizer w/ Agitator | 135,000 | [Quotation required] Obtain 2–3 signed quotes from ${mode !== "marketplace" ? "Nakuru/Nairobi" : "licensed Kenyan"} stainless dairy fabricators |
| 100L Refrigerated SS304 Milk ATM (PLC Controlled) | 95,000 | [Quotation required] Confirm warranty, compressor specs, and food-grade certificate |
| 50L Aluminium Milk Cans (4) & Platform QC Testing Kit | 36,000 | [Quotation required] Verify lactometer calibration certificate and food-grade can specs |
| Yoghurt Incubator Chiller, Scale, Sealer & POS Setup | 34,000 | [Quotation required] Confirm eTIMS-compatible thermal POS and freezer warranty |
| **Total Machinery & Equipment Envelope** | **${formatKES(fin.totalMachineryCost)}** | **Collect pro-forma invoices prior to loan disbursement** |`
  );

  return sections;
}
