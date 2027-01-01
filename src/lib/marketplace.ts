export const MARKETPLACE_MATERIAL_TYPES = [
  { value: "lecture_notes", label: "Study notes" },
  { value: "past_paper", label: "Past papers" },
  { value: "study_guide", label: "Study guides" },
  { value: "reference_book", label: "Reference books" },
  { value: "business_plan", label: "Business plans" },
  { value: "technical_project", label: "Technical projects" },
  { value: "research_project", label: "Research projects" },
  { value: "other", label: "Other materials" },
] as const;

export type MarketplaceMaterialType = (typeof MARKETPLACE_MATERIAL_TYPES)[number]["value"];

export function getMaterialTypeLabel(value: string | null | undefined) {
  return MARKETPLACE_MATERIAL_TYPES.find((item) => item.value === value)?.label || "Learning material";
}

export function isMarketplaceMaterialType(value: string): value is MarketplaceMaterialType {
  return MARKETPLACE_MATERIAL_TYPES.some((item) => item.value === value);
}

/** Marketplace materials eligible for in-app reading passes. */
export const PASS_INCLUDED_MATERIAL_TYPES = [
  "lecture_notes",
  "study_guide",
  "past_paper",
  "reference_book",
] as const;

export function isPassIncludedMaterial(materialType: string | null | undefined): boolean {
  return (PASS_INCLUDED_MATERIAL_TYPES as readonly string[]).includes(materialType || "");
}

export function isReadableMaterialFile(filePath: string | null | undefined): boolean {
  const lower = (filePath || "").trim().toLowerCase();
  if (!lower || lower.startsWith("workspace-export:")) return false;
  return lower.endsWith(".pdf") || lower.endsWith(".docx");
}

const LOWERCASE_TITLE_WORDS = new Set([
  "a", "an", "and", "as", "at", "by", "for", "from", "in", "into", "of", "on", "or", "the", "to", "with",
]);

const ACRONYM_WORDS = new Set([
  "HIV", "AIDS", "WHO", "KDHS", "IYCF", "KNEC", "TVET", "KES", "WASH", "UNICEF", "MOH", "KNBS", "BMI",
]);

function normalizeAllCapsTitle(title: string): string {
  const lettersOnly = title.replace(/[^A-Za-z]/g, "");
  if (lettersOnly.length < 4 || lettersOnly !== lettersOnly.toUpperCase()) {
    return title;
  }
  const words = title.split(/\s+/);
  return words
    .map((word, idx) => {
      const upper = word.toUpperCase();
      if (ACRONYM_WORDS.has(upper)) return upper;
      const lower = word.toLowerCase();
      if (idx > 0 && idx < words.length - 1 && LOWERCASE_TITLE_WORDS.has(lower)) {
        return lower;
      }
      return lower.replace(/^([a-z])/, (ch) => ch.toUpperCase());
    })
    .join(" ");
}

const KENYA_LOCATION_PLACES = new Set([
  "kenya", "rural kenya", "urban kenya", "nairobi", "mombasa", "kisumu", "nakuru", "eldoret",
  "thika", "juja", "ruiru", "kiambu", "ngong", "kajiado", "machakos", "nyeri", "meru", "embu",
  "kakamega", "bungoma", "kisii", "kericho", "naivasha", "kitale", "garissa", "isiolo",
  "turkana", "kilifi", "kwale", "malindi", "nanyuki", "voi", "busia", "siaya", "homa bay",
  "migori", "bomet", "narok", "muranga", "murang'a", "kirinyaga", "nyandarua", "laikipia",
  "samburu", "west pokot", "elgeyo marakwet", "nandi", "baringo", "marsabit", "wajir",
  "mandera", "tana river", "lamu", "taita taveta", "makueni", "kitui", "tharaka nithi",
  "vihiga", "nyamira", "kitengela", "rongai", "ongata rongai", "kikuyu", "limuru", "karatina",
  "nyahururu", "gilgil", "molo", "webuye", "mumias", "kapsabet", "iten", "maralal", "lodwar",
  "moyale", "taveta", "diani", "ukunda", "mtwapa", "mariakani", "athi river", "mavoko",
  "kangundo", "tala", "chuka", "maua", "nkubu", "kerugoya", "sagana", "kangema", "othaya",
  "naromoru", "kibera", "mathare", "kawangware", "eastleigh", "westlands", "kasarani",
  "embakasi", "langata", "dagoretti", "roysambu", "githurai", "kahawa", "syokimau",
  "mlolongo", "kabarnet", "kapenguria", "sotik", "litein", "kilgoris", "awendo", "rongo",
  "oyugis", "mbita", "bondo", "ugenya", "luanda", "malaba", "kimilili", "chwele", "regional",
  "county",
]);

function stripLeadingBusinessFraming(title: string): string {
  return title
    .replace(
      /^(?:A\s+|Proposed\s+)?(?:Complete\s+)?(?:KNEC\s+|TVET(?:\s*(?:&|and|\/)\s*[A-Za-z]+)?\s+)?(?:5-Chapter\s+)?Business\s+Plan\s+(?:for|on|of|about)?\s*[-:]*\s*/i,
      ""
    )
    .trim();
}

function stripProgramAndMethodSuffixes(title: string): string {
  let out = title.trim();

  // Strip syllabus/program suffixes (KNEC, TVET, Business Plan, Research Project)
  out = out.replace(/(?:[\s--.-]+|\s+)(?:Complete\s+)?(?:KNEC|TVET(?:\s*(?:&|and|\/)\s*[A-Za-z]+)?)\s+(?:Business\s+Plan|Research\s+Project|Project|Report|Guide).*$/i, "");
  out = out.replace(/(?:[\s--.-]+|\s+)Complete\s+(?:KNEC|TVET(?:\s*(?:&|and|\/)\s*[A-Za-z]+)?)\b.*$/i, "");
  out = out.replace(/(?:[\s--.-]+|\s+)(?:KNEC|TVET(?:\s*(?:&|and|\/)\s*[A-Za-z]+)?)\s*$/i, "");
  out = out.replace(/(?:[\s—–.-]+|\s+)(?:Complete\s+)?Business\s+Plan\b.*$/i, "");
  out = out.replace(/(?:[\s—–.-]+|\s+)(?:Complete\s+)?Research\s+Project\b.*$/i, "");

  // Strip long catalog em-dash subtitles
  out = out.replace(
    /\s+[—–]\s+(?:Official|Licensed|Certified|Fresh|Vitamins|Guidelines|Product|Professional|National|Listing|Mother|Maternal)\b.*$/i,
    ""
  );

  // Strip qualification badges
  out = out.replace(/[\s—–.-]*\(?\s*(?:Craft\s+)?Certificate\s*(?:&|and|\/)\s*Diploma\s*\)?/gi, "");
  out = out.replace(/[\s—–.-]*\(?\s*Diploma\s*(?:&|and|\/)\s*(?:Craft\s+)?Certificate\s*\)?/gi, "");
  out = out.replace(/[\s—–.-]*\(?\s*(?:Craft\s+Certificate|Diploma|Higher\s+Diploma|Certificate|Artisan)\s*\)?/gi, "");

  // Strip study method/source subtitles and date ranges
  out = out.replace(
    /\s*:\s*(?:A\s+|An\s+)?(?:Descriptive\s+|Cross-Sectional\s+|Comparative\s+|Retrospective\s+|Prospective\s+)?(?:Secondary\s+Data\s+(?:Analysis|Review|Trends|Study)|Secondary\s+(?:Analysis|Review|Trends)|(?:Outpatient\s+)?Records?\s+Review|Review\s+of\s+.*|Analysis\s+of\s+.*|Case\s+Study\s+of\s+.*)\s*$/i,
    ""
  );
  out = out.replace(/\s*(?::|—|-|,)?\s*(?:A\s+)?Case\s+Study\s+(?:of|in|at)\s+.*$/i, "");
  out = out.replace(
    /\s+(?:Using|Based\s+on)\s+(?:Existing\s+)?(?:School|Clinic|Hospital|Health\s+Facility|Outpatient|KDHS|KIHBS|STEPs|FAO|Secondary|Published|Ministry\s+of\s+Health)\b.*$/i,
    ""
  );
  out = out.replace(/\s*\(\s*\d{4}\s*[-–/]\s*\d{2,4}\s*\)\s*/g, " ");
  out = out.replace(/\s+(?:from|between)\s+\d{4}\s+(?:to|and|-|–)\s+\d{4}\b/gi, "");

  return out.trim();
}

function purgeStudyLocations(raw: string): string {
  let title = raw.trim();

  for (let pass = 0; pass < 3; pass += 1) {
    const prev = title;

    // 1. Facility attendance & study-conduct clauses
    title = title.replace(
      /\s+(?:attending|visiting|admitted\s+(?:to|at)|seeking\s+(?:care|treatment|services)\s+at|receiving\s+(?:care|antiretroviral\s+therapy|services|treatment)\s+at|registered\s+(?:at|in)|enrolled\s+(?:at|in)|delivered\s+at|residing\s+in|living\s+in|conducted\s+(?:at|in)|carried\s+out\s+(?:at|in)|undertaken\s+(?:at|in)|located\s+(?:at|in)|based\s+(?:at|in)|situated\s+(?:at|in))\s+.*$/i,
      ""
    );

    // 2. Facility/institution study site phrases introduced by spatial prepositions
    title = title.replace(
      /\s+(?:at|in|within|across|around)\s+(?:a\s+|the\s+)?(?:selected\s+|public\s+|private\s+|mission\s+|county\s+)*(?:[A-Za-z0-9'’&.-]+\s+){0,6}(?:County\s+Referral\s+Hospital|Teaching\s+(?:and|&)\s+Referral\s+Hospital|Referral\s+Hospital|District\s+Hospital|Sub-County\s+Hospital|Level\s*[1-6]\s*Hospital|National\s+Hospital|Mission\s+Hospital|Maternity\s+Hospital|Hospital|Health\s+Cent(?:er|re)|Dispensary|Health\s+Facility|Medical\s+Cent(?:er|re)|Primary\s+Schools?|Secondary\s+Schools?|High\s+Schools?|Schools?|Polytechnic|University|Campus|Markets?|Township|Villages?|Slums?|Informal\s+Settlements?|Refugee\s+Camp|Camp)\b.*$/i,
      ""
    );

    // 3. Administrative / geographic areas (County, Sub-County, Constituency, Ward, Kenya, Selected Community)
    title = title.replace(
      /\s+(?:in|at|within|across|around)\s+(?:selected\s+(?:counties|sub-counties|schools|facilities|areas|wards|markets|communities)\s+(?:in|of)\s+)?(?:[A-Za-z0-9'’.-]+(?:\s+[A-Za-z0-9'’.-]+){0,3},\s*)*[A-Za-z0-9'’.-]+(?:\s+[A-Za-z0-9'’.-]+){0,3}\s+(?:County|Counties|Sub-County|Sub\s+County|Constituency|Ward|Municipality|District|Division|Location|Region|Province|Estate)\b.*$/i,
      ""
    );
    title = title.replace(
      /\s+(?:in|across|within|around)\s+(?:(?:Rural|Urban|Peri-Urban|Northern|Southern|Eastern|Western|Central|Coastal|Selected)\s+)*Kenya\b.*$/i,
      ""
    );
    title = title.replace(
      /\s+(?:in|at|within|around)\s+(?:a\s+)?Selected\s+(?:Rural\s+Community|Urban\s+Community|Community|County|Area|District|Region|Town|City|Health\s+Facility|Clinic|Hospital|School)\b.*$/i,
      ""
    );
    title = title.replace(/\s+(?:in|at|within|around)\s+Regional,\s*County\b.*$/i, "");
    title = title.replace(/\s+Regional,\s*County\b.*$/i, "");
    title = title.replace(/,\s*(?:[A-Za-z0-9'’.-]+(?:\s+[A-Za-z0-9'’.-]+){0,2}\s+County|Kenya)$/i, "");

    // 4. Trailing comma + known Kenyan place name (e.g., ", Nairobi", ", Ngong, Kajiado")
    const commaMatch = title.match(/,\s*([A-Za-z0-9'’.\s-]+)$/);
    if (commaMatch) {
      const segments = commaMatch[1]
        .split(",")
        .map((s) => s.trim().toLowerCase().replace(/\s+town$/, ""))
        .filter(Boolean);
      if (segments.length > 0 && segments.every((seg) => KENYA_LOCATION_PLACES.has(seg))) {
        title = title.slice(0, commaMatch.index).trim();
      }
    }

    // 5. Trailing "in <Place>" or "in <Town>, <Place>"
    const lastInIndex = title.toLowerCase().lastIndexOf(" in ");
    if (lastInIndex > 0) {
      const afterIn = title.substring(lastInIndex + 4).trim();
      const lowerAfter = afterIn.toLowerCase();
      const hasEnterpriseOrTopicNoun =
        /\b(enterprise|ventures?|solutions?|clinic|center|centre|bakery|farms?|services?|shops?|stores?|depot|hub|mills?|consultancy|limited|ltd|children|infants|women|mothers|patients|adults|adolescents|youth|men|elderly|pregnancy|school|schools|food|nutrition|dietary|health)\b/i.test(
          afterIn
        );
      const commaParts = lowerAfter
        .split(",")
        .map((s) => s.trim().replace(/\s+(?:town|city|county)$/i, ""))
        .filter(Boolean);
      const allPartsKnownPlaces =
        commaParts.length > 0 && commaParts.every((part) => KENYA_LOCATION_PLACES.has(part));
      const looksLikeCommaLocation = afterIn.includes(",") && afterIn.length <= 45 && !hasEnterpriseOrTopicNoun;
      const looksLikeTownSuffix = /\b(?:town|city|sub-county|municipality)\b$/i.test(afterIn) && !hasEnterpriseOrTopicNoun;

      if (allPartsKnownPlaces || looksLikeCommaLocation || looksLikeTownSuffix) {
        title = title.substring(0, lastInIndex).trim();
      }
    }

    if (title === prev) break;
  }

  return title;
}

function finalizeCleanTitle(title: string, fallback: string): string {
  const cleaned = title
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s—–.:,-]+|[\s—–.:,-]+$/g, "")
    .replace(/\s+(?:in|at|of|for|to|from|with|among|within|across|and|or)$/i, "")
    .replace(/^[\s—–.:,-]+|[\s—–.:,-]+$/g, "")
    .trim();

  const candidate = cleaned || fallback;
  const normalized = normalizeAllCapsTitle(candidate);
  return normalized.replace(/^([a-z])/, (ch) => ch.toUpperCase());
}

/**
 * Extracts the exact, clean business or document title from raw marketplace titles,
 * purging verbose prefixes ("Business Plan for"), regional/county placeholders,
 * study facility locations, and syllabus suffixes.
 */
export function getExactBusinessTitle(rawTitle: string | null | undefined): string {
  if (!rawTitle) return "Learning Resource";

  let title = stripLeadingBusinessFraming(rawTitle.trim());
  title = stripProgramAndMethodSuffixes(title);
  title = purgeStudyLocations(title);

  return finalizeCleanTitle(title, rawTitle.trim());
}

/**
 * Formats project and business titles into their briefest, scannable display form:
 * purges study locations, methodology subtitles, and boilerplate framing while
 * retaining the core topic or enterprise name.
 */
export function formatBriefTitle(rawTitle: string | null | undefined): string {
  const exact = getExactBusinessTitle(rawTitle);
  if (!exact || exact === "Learning Resource") return exact;

  let title = exact;
  // Normalize legacy institutional labels in previously saved titles.
  title = title.replace(/\bK[M][T][C]\b/gi, "TVET");

  // 1. Condense verbose academic framing prefixes iteratively to retain the main topic part
  for (let pass = 0; pass < 3; pass += 1) {
    const prev = title;
    title = title
      .replace(
        /^(?:A\s+|An\s+)?(?:Descriptive\s+|Cross-Sectional\s+|Comparative\s+|Retrospective\s+|Prospective\s+|National\s+|Population\s+)?(?:Study|Survey|Review|Evaluation|Investigation|Examination|Analysis|Assessment|Description|Determination|Comparison)\s+(?:of|into|on|about)\s+/i,
        ""
      )
      .replace(
        /^(?:Knowledge,\s*Attitudes?,?\s*(?:and|&)\s*Practices?|Knowledge,?\s*Practices?,?\s*(?:and|&)\s*Factors\s+(?:Influencing|Affecting|Associated\s+with)|Knowledge\s*(?:and|&)\s*Practices?|Attitudes?\s*(?:and|&)\s*Practices?|Factors\s+(?:Influencing|Affecting|Contributing\s+to|Associated\s+with)|Barriers\s+(?:and|&)\s+Facilitators\s+(?:of|to)|(?:Prevalence|Incidence|Magnitude)\s+(?:and|&)\s+(?:Factors\s+(?:Associated\s+with|Influencing)|Determinants\s+of|Correlates\s+of)|Burden\s+(?:and|&)\s+Trends\s+of|Comparative\s+Trends\s+in|National\s+Trends\s+in|Trends\s+in|Coexistence\s+of)\s+(?:of|on|regarding|towards|for|to|with|in)?\s*/i,
        ""
      )
      .replace(/^Population\s+(?=[A-Z])/i, "")
      .trim();

    if (title === prev) break;
  }

  // 2. Condense verbose demographic/comparison phrasing while preserving core topic
  title = title
    .replace(/\bPregnant\s+Women\s+Compared\s+to\s+Non-Pregnant\s+Women\b/gi, "Pregnant vs. Non-Pregnant Women")
    .replace(/\bCompared\s+to\b/gi, "vs.")
    .replace(/\s+of\s+Reproductive\s+Age\b/gi, "")
    .replace(/\s+Among\s+(?:Mothers\s+of\s+)?(?:Infants|Children)\s+(?:Aged\s+[\d–-]+\s+Months?|Under\s+Five(?:\s+Years)?)\b/gi, "")
    .replace(/\s+Among\s+Children\s+Under\s+Five(?:\s+Years)?\b/gi, "")
    .replace(/\s*\(\s*(?:\d+\s*[-–]\s*\d+\s*(?:Months?|Years?)|Under\s+Five|DPT3)\s*\)/gi, "")
    .replace(/\s+Aged\s+[\d–-]+\s+(?:Months?|Years?)\b/gi, "")
    .replace(/\bDeterminants\s+and\s+Trends\s+of\b/gi, "Determinants of")
    .replace(/\bEarly\s+Introduction\s+of\s+Complementary\s+(?:Feeding|Food|Foods)\b/gi, "Early Complementary Feeding")
    .replace(/\bSupplementation\s+Coverage\b/gi, "Supplementation")
    .replace(/\bAntenatal\s+Care\s+Coverage\b/gi, "Antenatal Care")
    .replace(/\bBirthweight\s+Outcomes\b/gi, "Birthweight")
    .replace(/\s+(?:Prevalence|Trends|Indicators)$/i, "")
    .trim();

  return finalizeCleanTitle(title, exact);
}

/**
 * Alias for concise card/list/heading display across the platform.
 */
export function getShortCardTitle(rawTitle: string | null | undefined): string {
  return formatBriefTitle(rawTitle);
}
