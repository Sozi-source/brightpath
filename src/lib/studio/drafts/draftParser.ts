import PizZip from "pizzip";
import type { WorkspaceLevel, WorkspaceType } from "@/types/database";
import {
  resolveBusinessPlanModel,
  type BusinessPlanModel,
} from "../business-plan/businessPlanTypes";
import { getWorkspaceSections } from "../templates";
import {
  extractPdfTextWithGemini,
  generateJson,
  isBusinessPlanProviderConfigured,
  type BusinessPlanAIProvider,
} from "../business-plan/businessPlanGeneration";

export interface ExtractedDraftBlock {
  heading: string;
  level: number;
  content: string;
  chapterHint?: string;
}

export interface MappedSectionItem {
  key: string;
  title: string;
  chapterKey: string;
  chapterTitle: string;
  minWords: number;
  guidance: string;
  matchedText: string;
  wordCount: number;
  matchConfidence: "exact" | "keyword" | "unmatched";
  matchedHeadings: string[];
}

export interface ExtractedBusinessHints {
  businessName: string;
  businessModel: BusinessPlanModel;
  industrySector: string;
  formOfOwnership: "Sole Proprietorship" | "Partnership" | "Private Limited Company";
  county: string;
  townOrMarket: string;
  primaryProduct: string;
  productDescription: string;
  targetCustomersDescription: string;
  unitSellingPrice: number;
  unitCostOfProduction: number;
  monthlyProductionUnitsYear1: number;
  monthlyRent: number;
  ownerEquityAmount: number;
  loanAmount: number;
  dedicationText: string;
  acknowledgementsText: string;
}

export interface DraftAnalysisResult {
  rawText: string;
  sourceFileName: string;
  fileFormat: string;
  totalWords: number;
  workspaceType: WorkspaceType;
  level: WorkspaceLevel;
  businessModel: BusinessPlanModel;
  detectedTitle: string;
  detectedProblemArea: string;
  mappedSections: MappedSectionItem[];
  unmappedText: string;
  matchedCount: number;
  totalTemplateSections: number;
  businessHints: ExtractedBusinessHints;
  warnings: string[];
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function extractParagraphText(pXml: string): string {
  const withBreaks = pXml
    .replace(/<w:tab[^>]*\/>/g, "  ")
    .replace(/<w:br[^>]*\/>/g, "\n");
  const runs = withBreaks.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>|<w:delText\b[^>]*>[\s\S]*?<\/w:delText>/g) || [];
  if (runs.length > 0) {
    // Preserve inline newlines that sit between <w:t> runs
    const tokens = withBreaks.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>|\n/g) || [];
    const text = tokens
      .map((tok) => (tok === "\n" ? "\n" : decodeXmlEntities(tok.replace(/<\/?w:t[^>]*>/g, ""))))
      .join("");
    return text.replace(/[ \t]+/g, " ").trim();
  }
  return decodeXmlEntities(withBreaks.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}

function extractDocxXmlToMarkdown(xmlText: string): string {
  const bodyMatch = xmlText.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const body = bodyMatch ? bodyMatch[1] : xmlText;

  // Walk top-level paragraphs and tables in document order
  const blocks: string[] = [];
  let cursor = 0;
  while (cursor < body.length) {
    const nextP = body.indexOf("<w:p", cursor);
    const nextTbl = body.indexOf("<w:tbl", cursor);
    if (nextP === -1 && nextTbl === -1) break;

    const useTbl = nextTbl !== -1 && (nextP === -1 || nextTbl < nextP);
    if (useTbl) {
      const tblEnd = body.indexOf("</w:tbl>", nextTbl);
      if (tblEnd === -1) break;
      const tblXml = body.slice(nextTbl, tblEnd + 8);
      cursor = tblEnd + 8;

      const rows = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
      const parsedRows: string[][] = [];
      for (const rowXml of rows) {
        const cells = rowXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
        const cellValues = cells.map((cellXml) => {
          const cellParas = cellXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
          const text = cellParas.map(extractParagraphText).filter(Boolean).join("; ");
          return text.replace(/\|/g, "\\|").trim();
        });
        if (cellValues.some(Boolean)) parsedRows.push(cellValues);
      }

      if (parsedRows.length > 0) {
        const colCount = Math.max(...parsedRows.map((r) => r.length), 1);
        const normalizeRow = (r: string[]) =>
          Array.from({ length: colCount }, (_, i) => r[i] || "").join(" | ");
        const header = `| ${normalizeRow(parsedRows[0])} |`;
        const sep = `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |`;
        const dataRows = parsedRows.slice(1).map((r) => `| ${normalizeRow(r)} |`);
        blocks.push([header, sep, ...dataRows].join("\n"));
      }
    } else {
      const pTagClose = body.indexOf(">", nextP);
      if (pTagClose === -1) break;
      const isSelfClosing = body[pTagClose - 1] === "/";
      let pXml = "";
      if (isSelfClosing) {
        pXml = body.slice(nextP, pTagClose + 1);
        cursor = pTagClose + 1;
      } else {
        const pEnd = body.indexOf("</w:p>", nextP);
        if (pEnd === -1) break;
        pXml = body.slice(nextP, pEnd + 6);
        cursor = pEnd + 6;
      }

      const text = extractParagraphText(pXml);
      if (!text) continue;

      const styleMatch = pXml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/);
      const styleVal = styleMatch?.[1] || "";
      const isList = /<w:numPr\b/.test(pXml);

      if (/^Title$/i.test(styleVal)) {
        blocks.push(`# ${text}`);
      } else if (/^Heading1$/i.test(styleVal) || /^Heading\s*1$/i.test(styleVal)) {
        blocks.push(`## ${text}`);
      } else if (/^Heading2$/i.test(styleVal) || /^Heading\s*2$/i.test(styleVal)) {
        blocks.push(`### ${text}`);
      } else if (/^Heading[3-6]$/i.test(styleVal) || /^Heading\s*[3-6]$/i.test(styleVal)) {
        blocks.push(`#### ${text}`);
      } else if (isList && !/^(?:\d+[.)]|[-*•])\s/.test(text)) {
        blocks.push(`- ${text}`);
      } else {
        blocks.push(text);
      }
    }
  }

  return blocks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

function htmlToMarkdownText(html: string): string {
  return decodeXmlEntities(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[\s\S]*?<\/style>/gi, "")
      .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n")
      .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n")
      .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
      .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, "\n#### $1\n")
      .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
      .replace(/<\/(?:p|div|tr|blockquote|section|article)>/gi, "\n\n")
      .replace(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi, " | $1 ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function rtfToPlainText(rtf: string): string {
  return rtf
    .replace(/\{\\(?:\*|fonttbl|colortbl|stylesheet|info)[\s\S]*?\}/g, "")
    .replace(/\\par\b/g, "\n\n")
    .replace(/\\line\b/g, "\n")
    .replace(/\\tab\b/g, "  ")
    .replace(/\\'[0-9a-fA-F]{2}/g, "")
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, "")
    .replace(/[{}]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Extracts clean Markdown-friendly text from an uploaded draft file (.docx, .txt, .md, .html, .rtf, .pdf).
 */
export async function parseUploadedDraftFile(file: {
  name: string;
  type: string;
  buffer: Buffer;
}): Promise<{ text: string; fileFormat: string; warnings: string[] }> {
  if (file.buffer.byteLength === 0) {
    throw new Error("The uploaded file is empty.");
  }
  if (file.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 8 MB upload limit.");
  }

  const ext = file.name.toLowerCase().split(".").pop() || "";
  const warnings: string[] = [];

  if (ext === "docx" || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    let zip: PizZip;
    try {
      zip = new PizZip(file.buffer);
    } catch {
      throw new Error("Could not read this .docx file. Ensure it is a valid Microsoft Word (.docx) document.");
    }
    const docEntry = zip.file("word/document.xml");
    if (!docEntry) {
      throw new Error("The .docx archive is missing document content (word/document.xml).");
    }
    const xmlText = docEntry.asText();
    const extracted = extractDocxXmlToMarkdown(xmlText);
    if (!extracted) {
      throw new Error("No readable text was found inside the .docx document.");
    }
    return { text: extracted, fileFormat: "DOCX", warnings };
  }

  if (ext === "doc") {
    throw new Error("Legacy binary .doc files are not supported. Save the document as .docx, .txt, or .md and upload again.");
  }

  if (ext === "pdf" || file.type === "application/pdf") {
    const base64Pdf = file.buffer.toString("base64");
    const extracted = await extractPdfTextWithGemini(base64Pdf);
    if (extracted && extracted.trim().length > 40) {
      warnings.push("PDF text was extracted automatically; verify tables and numbers before building.");
      return { text: extracted.trim(), fileFormat: "PDF", warnings };
    }
    throw new Error(
      isBusinessPlanProviderConfigured("gemini")
        ? "Could not extract readable text from this PDF. Upload a .docx/.txt file or paste your draft text."
        : "PDF extraction requires GEMINI_API_KEY. Upload a .docx, .txt, or .md file, or paste your draft text directly."
    );
  }

  if (ext === "html" || ext === "htm" || file.type === "text/html") {
    const text = htmlToMarkdownText(file.buffer.toString("utf8"));
    if (!text) throw new Error("No readable text found in the HTML file.");
    return { text, fileFormat: "HTML", warnings };
  }

  if (ext === "rtf" || file.type === "application/rtf") {
    const text = rtfToPlainText(file.buffer.toString("utf8"));
    if (!text) throw new Error("No readable text found in the RTF file.");
    warnings.push("RTF formatting was simplified to plain text; review section headings below.");
    return { text, fileFormat: "RTF", warnings };
  }

  if (["txt", "md", "markdown", "csv"].includes(ext) || file.type.startsWith("text/")) {
    const text = file.buffer.toString("utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").trim();
    if (!text) throw new Error("The uploaded text file is empty.");
    return { text, fileFormat: ext ? ext.toUpperCase() : "TEXT", warnings };
  }

  throw new Error(`Unsupported file format ".${ext || "unknown"}". Upload a .docx, .txt, .md, or .pdf file, or paste your draft text.`);
}

const STANDALONE_HEADING_RE =
  /^(?:CHAPTER\s+(?:ONE|TWO|THREE|FOUR|FIVE|1|2|3|4|5)\b.*|EXECUTIVE\s+SUMMARY(?:\s*\/\s*SYNOPSIS)?|SYNOPSIS|ABSTRACT|EXECUTIVE\s+SYNOPSIS(?:\s*\/\s*ABSTRACT)?|DECLARATION(?:\s+AND\s+APPROVAL)?|DEDICATION|ACKNOWLEDGEMENTS?|ABBREVIATIONS?(?:\s+(?:AND|&)\s+ACRONYMS)?|TABLE\s+OF\s+CONTENTS|REFERENCES(?:\s*\(.*\))?|BIBLIOGRAPHY|APPENDI(?:X|CES)(?:\s+[IVX0-9]+)?.*)$/i;

function parseChapterNumber(line: string): string | undefined {
  const m = line.match(/chapter\s+(one|two|three|four|five|1|2|3|4|5)\b/i);
  if (!m) return undefined;
  const token = m[1].toLowerCase();
  const map: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5" };
  return map[token] || token;
}

function detectHeadingLine(rawLine: string): { heading: string; level: number; isChapterOnly: boolean } | null {
  const line = rawLine.trim();
  if (!line || line.length > 140) return null;

  const mdMatch = line.match(/^(#{1,4})\s+(.+)$/);
  if (mdMatch) {
    const heading = mdMatch[2].replace(/\*\*/g, "").trim();
    const isChapterOnly = /^chapter\s+(one|two|three|four|five|\d)\b/i.test(heading) && !/^\d+\.\d+/.test(heading);
    return { heading, level: mdMatch[1].length, isChapterOnly };
  }

  const numberedMatch = line.match(/^(\d+\.\d+(?:\.\d+)?)\s+([A-Za-z][^\n]{2,110})$/);
  if (numberedMatch && !/[.;]$/.test(line)) {
    const depth = numberedMatch[1].split(".").length;
    return { heading: line.replace(/\*\*/g, "").trim(), level: depth === 3 ? 4 : 3, isChapterOnly: false };
  }

  const boldHeadingMatch = line.match(/^\*\*(.+)\*\*$/);
  if (boldHeadingMatch && boldHeadingMatch[1].length <= 100 && !/[.;]$/.test(boldHeadingMatch[1])) {
    const inner = boldHeadingMatch[1].trim();
    const isChapterOnly = /^chapter\s+(one|two|three|four|five|\d)\b/i.test(inner);
    return { heading: inner, level: isChapterOnly ? 2 : 3, isChapterOnly };
  }

  if (STANDALONE_HEADING_RE.test(line)) {
    const isChapterOnly = /^chapter\s+(one|two|three|four|five|\d)\b/i.test(line);
    return { heading: line, level: isChapterOnly ? 2 : 3, isChapterOnly };
  }

  // Short ALL-CAPS headings (e.g. "SWOT ANALYSIS", "MARKETING MIX")
  if (
    line.length >= 5 &&
    line.length <= 75 &&
    line === line.toUpperCase() &&
    /[A-Z]{3}/.test(line) &&
    !/^\d/.test(line) &&
    !/[.;,|]/.test(line)
  ) {
    return { heading: line, level: 3, isChapterOnly: false };
  }

  return null;
}

export function splitDraftIntoBlocks(rawText: string): ExtractedDraftBlock[] {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const blocks: ExtractedDraftBlock[] = [];
  let currentHeading = "Introduction / Opening Notes";
  let currentLevel = 2;
  let currentChapter: string | undefined;
  let buffer: string[] = [];

  const flush = () => {
    const content = buffer.join("\n").trim();
    if (content) {
      blocks.push({
        heading: currentHeading,
        level: currentLevel,
        content,
        chapterHint: currentChapter,
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const detected = detectHeadingLine(line);
    if (detected) {
      const ch = parseChapterNumber(detected.heading);
      if (ch) currentChapter = ch;
      const numPrefix = detected.heading.match(/^(\d+)\.\d+/);
      if (numPrefix) currentChapter = numPrefix[1];

      flush();
      currentHeading = detected.heading;
      currentLevel = detected.level;
      continue;
    }
    buffer.push(line);
  }
  flush();

  return blocks;
}

const SECTION_KEYWORDS: Record<string, string[]> = {
  // Preliminary / References / Appendices
  "prelim.executive_summary": ["executive summary", "synopsis", "business summary", "overview"],
  "prelim.abstract": ["abstract", "executive synopsis", "study summary"],
  "prelim.declaration": ["declaration", "approval by supervisor", "original work"],
  "prelim.dedication": ["dedication", "dedicated to"],
  "prelim.acknowledgements": ["acknowledgement", "acknowledgements", "grateful", "gratitude", "thank"],
  "prelim.acronyms": ["abbreviations", "acronyms", "list of abbreviations"],
  references: ["references", "bibliography", "apa", "works cited"],
  "app.workplan": ["work plan", "workplan", "gantt", "implementation schedule", "project schedule", "timeline"],
  "app.invoices": ["quotations", "pro-forma", "invoices", "price quotes", "market survey evidence"],
  "app.datasources": ["data extraction sheet", "secondary data sources appendix", "appendix i"],
  "app.budget": ["research budget", "project budget", "appendix iii"],
  "app.sensory": ["sensory evaluation score sheet", "hedonic", "appendix i"],

  // Business Plan Chapters 1-5
  "ch1.name": ["business name", "brand concept", "logo symbolism", "slogan", "enterprise identity"],
  "ch1.location": ["business location", "physical infrastructure", "premises", "accessibility", "utilities"],
  "ch1.ownership": ["form of business ownership", "sole proprietorship", "partnership", "ownership structure", "equity contribution"],
  "ch1.nature": ["nature of business", "industry sector", "sector overview", "industry analysis"],
  "ch1.products": ["products and services", "product description", "packaging", "unique selling proposition"],
  "ch1.mission": ["vision", "mission", "core values"],
  "ch1.goals": ["business goals", "objectives", "short-term", "long-term goals"],
  "ch1.justification": ["justification", "commercial viability", "rationale"],
  "ch1.entry": ["entry and growth", "growth strategy", "market entry"],
  "ch1.swot": ["swot", "strengths", "weaknesses", "opportunities", "threats"],

  "ch2.customers": ["potential customers", "market segments", "target market", "customer profile"],
  "ch2.demand": ["market share", "total demand", "addressable market", "market size"],
  "ch2.competitors": ["competitor analysis", "competitors", "competitive advantage"],
  "ch2.pricing": ["pricing strategy", "cost structure", "selling price", "markup", "payment terms"],
  "ch2.promotion": ["advertising", "sales promotion", "marketing strategy", "promotion"],
  "ch2.distribution": ["distribution strategy", "distribution channels", "delivery", "logistics"],
  "ch2.forecast": ["sales forecast", "revenue projections", "sales projection"],

  "ch3.structure": ["organizational structure", "organogram", "organization chart"],
  "ch3.management": ["management team", "owner qualifications", "management background"],
  "ch3.staffing": ["key personnel", "job specifications", "staffing", "duties", "job description"],
  "ch3.remuneration": ["remuneration", "staff benefits", "payroll", "salaries", "nssf", "paye", "sha"],
  "ch3.recruitment": ["recruitment", "training", "development", "induction"],
  "ch3.legal": ["regulatory", "licenses", "permits", "compliance", "kebs", "kndi", "nema", "county permit"],
  "ch3.support": ["supporting professional services", "banking", "legal counsel", "insurance", "auditor"],

  "ch4.facilities": ["production facilities", "space allocation", "floor plan", "premises layout", "store layout", "kitchen layout"],
  "ch4.workflow": ["production process", "workflow", "operating procedure", "process flow"],
  "ch4.equipment": ["machinery", "tools", "equipment sourcing", "fixtures"],
  "ch4.materials": ["raw material", "materials", "sourcing", "wholesale stock", "consumables"],
  "ch4.labor": ["labor requirements", "workflow scheduling", "shift schedule", "appointment schedule"],
  "ch4.quality": ["quality control", "quality assurance", "waste management", "haccp", "fefo"],
  "ch4.schedule": ["production capacity", "manufacturing schedule", "throughput", "maintenance schedule"],

  "ch5.startup": ["start-up capital", "startup costs", "pre-operational", "initial capital"],
  "ch5.sources": ["sources of capital", "sources of enterprise capital", "financing", "equity", "loan"],
  "ch5.assumptions": ["financial assumptions", "key assumptions"],
  "ch5.cashflow": ["cash flow", "cashflow", "pro-forma cash"],
  "ch5.income": ["income statement", "profit and loss", "p&l"],
  "ch5.balance": ["balance sheet", "statement of financial position"],
  "ch5.breakeven": ["break-even", "breakeven", "contribution margin"],
  "ch5.ratios": ["financial ratios", "profitability ratios", "roi", "roe", "current ratio"],
  "ch5.risks": ["risk management", "contingency", "risks and mitigation"],

  // Research & Trade Chapters 1-5
  "ch1.background": ["background to the study", "background to the project", "background", "introduction"],
  "ch1.problem": ["statement of the problem", "problem statement"],
  "ch1.objectives": ["research objectives", "objectives of the project", "general objective", "specific objectives"],
  "ch1.questions": ["research questions", "hypotheses"],
  "ch1.scope": ["scope and delimitations", "scope of the study"],
  "ch1.limitations": ["limitations and assumptions", "limitations of the study"],
  "ch1.terms": ["definition of operational terms", "operational terms", "definition of terms"],

  "ch2.intro": ["introduction to literature review"],
  "ch2.theoretical": ["theoretical framework"],
  "ch2.conceptual": ["conceptual framework"],
  "ch2.empirical": ["empirical literature", "empirical review"],
  "ch2.background": ["theoretical and nutritional background", "nutritional background"],
  "ch2.processing": ["processing technologies", "preservation"],
  "ch2.related": ["related product formulations", "related formulations"],
  "ch2.gap": ["gaps in literature", "knowledge gaps", "summary and gaps"],

  "ch3.design": ["research design", "formulation design", "recipe specifications"],
  "ch3.sources": ["secondary data sources", "data sources"],
  "ch3.variables": ["study variables", "indicators"],
  "ch3.verification": ["data extraction", "verification"],
  "ch3.analysis": ["data analysis", "statistical analysis"],
  "ch3.ethics": ["ethical considerations", "ethics"],
  "ch3.procedure": ["operating processing procedure", "processing procedure", "methodology procedure"],
  "ch3.safety": ["food safety", "haccp", "quality control"],
  "ch3.sensory_method": ["sensory evaluation protocol", "sensory method"],
  "ch3.lab_method": ["proximate analysis", "aoac", "laboratory testing"],

  "ch4.results": ["presentation of descriptive findings", "findings", "results"],
  "ch4.subgroup": ["comparison of findings", "subgroup"],
  "ch4.discussion": ["discussion of findings", "discussion"],
  "ch4.sensory_results": ["sensory evaluation results", "sensory scores"],
  "ch4.proximate_results": ["proximate composition", "laboratory findings"],
  "ch4.cost": ["unit costing", "economic feasibility", "bill of materials"],

  "ch5.summary": ["summary of key findings", "summary of findings"],
  "ch5.conclusions": ["conclusions", "conclusion"],
  "ch5.recommendations": ["recommendations", "policy and practice"],
  "ch5.further_research": ["further studies", "further research"],
};

function tokenize(text: string): Set<string> {
  const stop = new Set([
    "and", "the", "for", "of", "in", "to", "a", "an", "on", "with", "by", "from", "plan", "chapter",
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stop.has(w))
  );
}

export function mapDraftToKnecSections(params: {
  rawText: string;
  workspaceType: WorkspaceType;
  level: WorkspaceLevel;
  businessModel?: BusinessPlanModel;
}): {
  mappedSections: MappedSectionItem[];
  unmappedText: string;
} {
  const defs = getWorkspaceSections(params.workspaceType, params.level, params.businessModel);
  const blocks = splitDraftIntoBlocks(params.rawText);

  const buckets = new Map<
    string,
    { texts: string[]; headings: string[]; confidence: "exact" | "keyword" | "unmatched" }
  >();
  for (const def of defs) {
    buckets.set(def.key, { texts: [], headings: [], confidence: "unmatched" });
  }

  const unmappedBlocks: string[] = [];

  for (const block of blocks) {
    const headingLower = block.heading.toLowerCase();
    const numMatch = block.heading.match(/^(\d+\.\d+)\b/);

    let bestKey: string | null = null;
    let bestScore = 0;
    let bestConfidence: "exact" | "keyword" = "keyword";

    for (const def of defs) {
      let score = 0;
      const defNum = def.title.match(/^(\d+\.\d+)\b/)?.[1];

      // 1. Exact KNEC section number match (e.g. 1.1, 2.3, 5.4)
      if (numMatch && defNum && numMatch[1] === defNum) {
        score += 100;
        bestConfidence = "exact";
      }

      // 2. Chapter hint bonus
      if (block.chapterHint && def.chapter === `ch${block.chapterHint}`) {
        score += 12;
      }

      // 3. Keyword dictionary match on heading
      const keywords = SECTION_KEYWORDS[def.key] || [];
      for (const kw of keywords) {
        if (headingLower.includes(kw)) {
          score += kw.includes(" ") ? 35 : 22;
        }
      }

      // 4. Token overlap with section title
      const headingTokens = tokenize(block.heading);
      const titleTokens = tokenize(def.title);
      let overlap = 0;
      for (const tok of headingTokens) {
        if (titleTokens.has(tok)) overlap += 1;
      }
      if (titleTokens.size > 0 && overlap > 0) {
        score += Math.round((overlap / titleTokens.size) * 40);
      }

      // 5. Fallback: check first 220 chars of content for very clear keyword markers when heading is generic
      if (score < 20 && /introduction|opening|section|chapter/i.test(block.heading)) {
        const snippet = block.content.slice(0, 260).toLowerCase();
        for (const kw of keywords) {
          if (kw.includes(" ") && snippet.includes(kw)) {
            score += 18;
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestKey = def.key;
        if (score >= 90) bestConfidence = "exact";
        else bestConfidence = "keyword";
      }
    }

    if (bestKey && bestScore >= 22) {
      const bucket = buckets.get(bestKey)!;
      bucket.texts.push(
        block.heading && !/^Introduction \/ Opening/i.test(block.heading)
          ? `#### ${block.heading}\n${block.content}`
          : block.content
      );
      bucket.headings.push(block.heading);
      if (bucket.confidence === "unmatched" || bestConfidence === "exact") {
        bucket.confidence = bestConfidence;
      }
    } else {
      unmappedBlocks.push(`## ${block.heading}\n${block.content}`);
    }
  }

  const mappedSections: MappedSectionItem[] = defs.map((def) => {
    const bucket = buckets.get(def.key)!;
    const matchedText = bucket.texts.join("\n\n").trim();
    const wordCount = matchedText ? matchedText.split(/\s+/).filter(Boolean).length : 0;
    return {
      key: def.key,
      title: def.title,
      chapterKey: def.chapter || def.phase,
      chapterTitle: def.chapterTitle || "Project Sections",
      minWords: def.minWords || 60,
      guidance: def.guidance,
      matchedText,
      wordCount,
      matchConfidence: matchedText ? bucket.confidence : "unmatched",
      matchedHeadings: bucket.headings,
    };
  });

  return {
    mappedSections,
    unmappedText: unmappedBlocks.join("\n\n").trim(),
  };
}

function parseNumberHint(text: string, patterns: RegExp[]): number {
  for (const re of patterns) {
    const match = text.match(re);
    if (match?.[1]) {
      const cleaned = match[1].replace(/,/g, "");
      const num = Number(cleaned);
      if (Number.isFinite(num) && num > 0 && num < 1_000_000_000) {
        return Math.round(num);
      }
    }
  }
  return 0;
}

function extractLabeledField(text: string, labels: string[]): string {
  for (const label of labels) {
    const re = new RegExp(`(?:^|\\n)\\s*(?:\\*\\*)?${label}(?:\\*\\*)?\\s*[:\\-]\\s*([^\\n]{2,120})`, "i");
    const m = text.match(re);
    if (m?.[1]) {
      return m[1].replace(/\*\*/g, "").trim();
    }
  }
  return "";
}

export function extractDeterministicMetadata(
  rawText: string,
  fileName: string,
  workspaceType: WorkspaceType
): {
  detectedTitle: string;
  detectedProblemArea: string;
  businessHints: ExtractedBusinessHints;
} {
  const firstLines = rawText
    .split("\n")
    .map((l) => l.replace(/^#+\s*/, "").replace(/\*\*/g, "").trim())
    .filter((l) => l.length >= 4 && !/^(table of contents|declaration|dedication|acknowledgements?)$/i.test(l));

  const labeledTitle = extractLabeledField(rawText, [
    "business name",
    "enterprise name",
    "project title",
    "research title",
    "title",
  ]);

  const firstHeading = rawText.match(/^#{1,2}\s+([^\n]{4,120})/m)?.[1]?.replace(/\*\*/g, "").trim();
  const fallbackFromFile = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

  const detectedTitle =
    labeledTitle ||
    (firstHeading && !/^chapter\s+(one|1)|executive summary|abstract/i.test(firstHeading) ? firstHeading : "") ||
    firstLines.find((l) => l.length >= 6 && l.length <= 110 && !/^(chapter|prepared by|submitted)/i.test(l)) ||
    fallbackFromFile ||
    "Uploaded KNEC Project";

  const county =
    extractLabeledField(rawText, ["county"]) ||
    rawText.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+County\b/)?.[1] ||
    "";

  const townOrMarket =
    extractLabeledField(rawText, ["town", "town\\/market", "location", "sub-county", "market"]) ||
    "";

  const industrySector =
    extractLabeledField(rawText, ["industry sector", "sector", "industry"]) ||
    (workspaceType === "business_plan" ? "Nutrition, Health & Applied Services" : "");

  const primaryProduct =
    extractLabeledField(rawText, ["primary product", "products? and services?", "product\\/service", "offering"]) ||
    "";

  const ownershipRaw = extractLabeledField(rawText, ["form of ownership", "ownership"]);
  const formOfOwnership: ExtractedBusinessHints["formOfOwnership"] =
    /company|limited|ltd/i.test(ownershipRaw)
      ? "Private Limited Company"
      : /partner/i.test(ownershipRaw)
      ? "Partnership"
      : "Sole Proprietorship";

  const businessModel = resolveBusinessPlanModel({
    industrySector,
    primaryProduct,
    productDescription: rawText.slice(0, 1200),
  });

  const unitSellingPrice = parseNumberHint(rawText, [
    /selling price[^:\n]{0,25}(?:KES|Kshs?\.?)\s*([\d,]+)/i,
    /price per unit[^:\n]{0,25}(?:KES|Kshs?\.?)\s*([\d,]+)/i,
  ]);
  const unitCostOfProduction = parseNumberHint(rawText, [
    /(?:unit cost|cost of production|variable cost)[^:\n]{0,25}(?:KES|Kshs?\.?)\s*([\d,]+)/i,
  ]);
  const monthlyProductionUnitsYear1 = parseNumberHint(rawText, [
    /(?:monthly (?:volume|units|output|sales|capacity)|units per month)[^:\n]{0,25}([\d,]+)/i,
  ]);
  const monthlyRent = parseNumberHint(rawText, [
    /(?:monthly rent|rent per month)[^:\n]{0,25}(?:KES|Kshs?\.?)\s*([\d,]+)/i,
  ]);
  const ownerEquityAmount = parseNumberHint(rawText, [
    /(?:owner'?s?\s*equity|personal savings|owner contribution)[^:\n]{0,30}(?:KES|Kshs?\.?)\s*([\d,]+)/i,
  ]);
  const loanAmount = parseNumberHint(rawText, [
    /(?:loan amount|bank loan|microfinance loan)[^:\n]{0,30}(?:KES|Kshs?\.?)\s*([\d,]+)/i,
  ]);

  const problemSnippet =
    rawText
      .split(/\n\s*\n/)
      .find((p) => p.trim().length > 80 && !/^#{1,4}\s/.test(p.trim()))
      ?.replace(/\s+/g, " ")
      .trim()
      .slice(0, 420) || "";

  return {
    detectedTitle: detectedTitle.slice(0, 140),
    detectedProblemArea: problemSnippet,
    businessHints: {
      businessName: detectedTitle.replace(/^business plan for\s+/i, "").slice(0, 100),
      businessModel,
      industrySector,
      formOfOwnership,
      county: county.slice(0, 60),
      townOrMarket: townOrMarket.slice(0, 60),
      primaryProduct: primaryProduct.slice(0, 140),
      productDescription: problemSnippet.slice(0, 300),
      targetCustomersDescription: extractLabeledField(rawText, ["target customers", "target market", "customers"]),
      unitSellingPrice,
      unitCostOfProduction,
      monthlyProductionUnitsYear1,
      monthlyRent,
      ownerEquityAmount,
      loanAmount,
      dedicationText: "",
      acknowledgementsText: "",
    },
  };
}

export async function analyzeDraftDocument(params: {
  rawText: string;
  sourceFileName: string;
  fileFormat: string;
  workspaceType: WorkspaceType;
  level: WorkspaceLevel;
  businessModelOverride?: BusinessPlanModel | "auto";
  warnings?: string[];
  aiProvider?: BusinessPlanAIProvider;
}): Promise<DraftAnalysisResult> {
  const cleanedText = params.rawText.replace(/\r\n/g, "\n").trim();
  const totalWords = cleanedText ? cleanedText.split(/\s+/).filter(Boolean).length : 0;
  const warnings = [...(params.warnings || [])];

  if (totalWords < 25) {
    throw new Error("The draft contains too little text (minimum 25 words). Upload a fuller draft or paste more content.");
  }

  const deterministic = extractDeterministicMetadata(
    cleanedText,
    params.sourceFileName,
    params.workspaceType
  );

  let detectedTitle = deterministic.detectedTitle;
  let detectedProblemArea = deterministic.detectedProblemArea;
  const hints = { ...deterministic.businessHints };

  // Optional bounded AI metadata extraction to sharpen hints on unstructured drafts
  const provider: BusinessPlanAIProvider =
    params.aiProvider || (isBusinessPlanProviderConfigured("groq") ? "groq" : "gemini");
  if (isBusinessPlanProviderConfigured(provider)) {
    try {
      const sample = cleanedText.slice(0, 7500);
      const aiMeta = await Promise.race([
        generateJson(
          `Extract metadata strictly present in this Kenyan TVET student draft (${params.workspaceType}, ${params.level} level). Do not invent missing values; return empty string or 0 when absent.
Return JSON only:
{
  "title": "project or business title from the draft",
  "problemArea": "1-2 sentence summary of the problem/concept from the draft",
  "businessName": "enterprise name if business plan",
  "industrySector": "sector if stated",
  "primaryProduct": "main product or service if stated",
  "county": "Kenyan county if stated",
  "townOrMarket": "town or market if stated",
  "targetCustomers": "target customers if stated",
  "unitSellingPrice": 0,
  "unitCost": 0,
  "monthlyUnits": 0
}
Draft excerpt:
${sample}`,
          provider,
          { maxTokens: 700 }
        ),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 9000)),
      ]);
      if (aiMeta) {
        if (typeof aiMeta.title === "string" && aiMeta.title.trim().length >= 4) {
          detectedTitle = aiMeta.title.trim().slice(0, 140);
        }
        if (typeof aiMeta.problemArea === "string" && aiMeta.problemArea.trim().length >= 15) {
          detectedProblemArea = aiMeta.problemArea.trim().slice(0, 500);
        }
        if (typeof aiMeta.businessName === "string" && aiMeta.businessName.trim()) {
          hints.businessName = aiMeta.businessName.trim().slice(0, 100);
        }
        if (typeof aiMeta.industrySector === "string" && aiMeta.industrySector.trim()) {
          hints.industrySector = aiMeta.industrySector.trim().slice(0, 100);
        }
        if (typeof aiMeta.primaryProduct === "string" && aiMeta.primaryProduct.trim()) {
          hints.primaryProduct = aiMeta.primaryProduct.trim().slice(0, 140);
        }
        if (typeof aiMeta.county === "string" && aiMeta.county.trim()) {
          hints.county = aiMeta.county.trim().slice(0, 60);
        }
        if (typeof aiMeta.townOrMarket === "string" && aiMeta.townOrMarket.trim()) {
          hints.townOrMarket = aiMeta.townOrMarket.trim().slice(0, 60);
        }
        if (typeof aiMeta.targetCustomers === "string" && aiMeta.targetCustomers.trim()) {
          hints.targetCustomersDescription = aiMeta.targetCustomers.trim().slice(0, 300);
        }
        if (!hints.unitSellingPrice && typeof aiMeta.unitSellingPrice === "number" && aiMeta.unitSellingPrice > 0) {
          hints.unitSellingPrice = Math.round(aiMeta.unitSellingPrice);
        }
        if (!hints.unitCostOfProduction && typeof aiMeta.unitCost === "number" && aiMeta.unitCost > 0) {
          hints.unitCostOfProduction = Math.round(aiMeta.unitCost);
        }
        if (!hints.monthlyProductionUnitsYear1 && typeof aiMeta.monthlyUnits === "number" && aiMeta.monthlyUnits > 0) {
          hints.monthlyProductionUnitsYear1 = Math.round(aiMeta.monthlyUnits);
        }
      }
    } catch {
      // Fall back cleanly to deterministic extraction
    }
  }

  const resolvedModel: BusinessPlanModel =
    params.workspaceType === "business_plan"
      ? params.businessModelOverride && params.businessModelOverride !== "auto"
        ? params.businessModelOverride
        : resolveBusinessPlanModel({
            industrySector: hints.industrySector,
            primaryProduct: hints.primaryProduct,
            productDescription: `${detectedTitle} ${detectedProblemArea} ${cleanedText.slice(0, 1000)}`,
          })
      : "custom";

  hints.businessModel = resolvedModel;

  const { mappedSections, unmappedText } = mapDraftToKnecSections({
    rawText: cleanedText,
    workspaceType: params.workspaceType,
    level: params.level,
    businessModel: params.workspaceType === "business_plan" ? resolvedModel : undefined,
  });

  // Populate dedication/acknowledgements hints if matched
  const dedSec = mappedSections.find((s) => s.key === "prelim.dedication");
  if (dedSec?.matchedText) {
    hints.dedicationText = dedSec.matchedText.replace(/^#{1,4}\s+[^\n]+\n+/, "").trim().slice(0, 1000);
  }
  const ackSec = mappedSections.find((s) => s.key === "prelim.acknowledgements");
  if (ackSec?.matchedText) {
    hints.acknowledgementsText = ackSec.matchedText.replace(/^#{1,4}\s+[^\n]+\n+/, "").trim().slice(0, 1500);
  }

  const matchedCount = mappedSections.filter((s) => s.wordCount > 0).length;
  if (matchedCount === 0) {
    warnings.push(
      "No explicit KNEC section headings were detected in the uploaded draft; the system will use your full draft text as context across the approved template."
    );
  }

  return {
    rawText: cleanedText,
    sourceFileName: params.sourceFileName,
    fileFormat: params.fileFormat,
    totalWords,
    workspaceType: params.workspaceType,
    level: params.level,
    businessModel: resolvedModel,
    detectedTitle,
    detectedProblemArea,
    mappedSections,
    unmappedText: unmappedText.slice(0, 18000),
    matchedCount,
    totalTemplateSections: mappedSections.length,
    businessHints: hints,
    warnings,
  };
}
