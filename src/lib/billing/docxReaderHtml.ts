import PizZip from "pizzip";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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

function mimeFromMediaPath(target: string): string {
  const lower = target.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

function buildRelMap(zip: PizZip): Map<string, string> {
  const relsFile = zip.file("word/_rels/document.xml.rels");
  const map = new Map<string, string>();
  if (!relsFile) return map;

  const relsXml = relsFile.asText();
  const relTags = relsXml.match(/<Relationship\b[^>]*>/g) || [];
  for (const tag of relTags) {
    const id = tag.match(/\bId="([^"]+)"/)?.[1];
    const target = tag.match(/\bTarget="([^"]+)"/)?.[1];
    if (!id || !target || /^https?:/i.test(target)) continue;
    const normalized = target.replace(/^\/+/, "").startsWith("word/")
      ? target.replace(/^\/+/, "")
      : `word/${target.replace(/^\/+/, "")}`;
    const entry = zip.file(normalized);
    if (!entry) continue;
    const mime = mimeFromMediaPath(normalized);
    if (mime === "application/octet-stream") continue;
    const b64 = Buffer.from(entry.asUint8Array()).toString("base64");
    map.set(id, `data:${mime};base64,${b64}`);
  }
  return map;
}

function renderRunHtml(runXml: string, relMap: Map<string, string>): string {
  const embedId =
    runXml.match(/r:embed="([^"]+)"/)?.[1] ||
    runXml.match(/r:id="([^"]+)"/)?.[1];
  if (embedId && relMap.has(embedId)) {
    const src = relMap.get(embedId)!;
    return `<figure class="doc-figure"><img src="${src}" alt="Embedded diagram" loading="lazy" /></figure>`;
  }

  const withBreaks = runXml
    .replace(/<w:tab[^>]*\/>/g, "  ")
    .replace(/<w:br[^>]*\/>/g, "\n");
  const tokens = withBreaks.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>|\n/g) || [];
  if (tokens.length === 0) return "";

  const textHtml = tokens
    .map((tok) =>
      tok === "\n"
        ? "<br />"
        : escapeHtml(decodeXmlEntities(tok.replace(/<\/?w:t[^>]*>/g, "")))
    )
    .join("");

  const rPr = runXml.match(/<w:rPr\b[\s\S]*?<\/w:rPr>/)?.[0] || "";
  const isBold = /<w:b(?:\s+w:val="(?!false|0)[^"]*")?\s*\/>/.test(rPr);
  const isItalic = /<w:i(?:\s+w:val="(?!false|0)[^"]*")?\s*\/>/.test(rPr);

  let out = textHtml;
  if (isBold) out = `<strong>${out}</strong>`;
  if (isItalic) out = `<em>${out}</em>`;
  return out;
}

function renderParagraphHtml(pXml: string, relMap: Map<string, string>): {
  html: string;
  isList: boolean;
} {
  const runs = pXml.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
  const inner = runs.map((r) => renderRunHtml(r, relMap)).join("").trim();
  if (!inner) return { html: "", isList: false };

  const styleVal = pXml.match(/<w:pStyle\b[^>]*w:val="([^"]+)"/)?.[1] || "";
  const isList = /<w:numPr\b/.test(pXml);

  if (/^Title$/i.test(styleVal)) {
    return { html: `<h1 class="doc-title">${inner}</h1>`, isList: false };
  }
  if (/^Heading\s*1$/i.test(styleVal)) {
    return { html: `<h2>${inner}</h2>`, isList: false };
  }
  if (/^Heading\s*2$/i.test(styleVal)) {
    return { html: `<h3>${inner}</h3>`, isList: false };
  }
  if (/^Heading\s*[3-6]$/i.test(styleVal)) {
    return { html: `<h4>${inner}</h4>`, isList: false };
  }
  if (isList) {
    return { html: `<li>${inner}</li>`, isList: true };
  }
  return { html: `<p>${inner}</p>`, isList: false };
}

function renderTableHtml(tblXml: string, relMap: Map<string, string>): string {
  const rows = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
  if (rows.length === 0) return "";

  const renderedRows = rows.map((rowXml, rowIdx) => {
    const cells = rowXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
    const tag = rowIdx === 0 ? "th" : "td";
    const cellHtml = cells
      .map((cellXml) => {
        const paras = cellXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
        const cellContent = paras
          .map((p) => {
            const runs = p.match(/<w:r\b[\s\S]*?<\/w:r>/g) || [];
            return runs.map((r) => renderRunHtml(r, relMap)).join("").trim();
          })
          .filter(Boolean)
          .join("<br />");
        return `<${tag}>${cellContent || "&nbsp;"}</${tag}>`;
      })
      .join("");
    return `<tr>${cellHtml}</tr>`;
  });

  const head = renderedRows[0] ? `<thead>${renderedRows[0]}</thead>` : "";
  const body = renderedRows.length > 1 ? `<tbody>${renderedRows.slice(1).join("")}</tbody>` : "";
  return `<div class="table-wrap"><table>${head}${body}</table></div>`;
}

export function renderDocxBufferToProtectedHtml(buffer: Buffer, title: string): string {
  const zip = new PizZip(buffer);
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("Document content missing.");
  }

  const relMap = buildRelMap(zip);
  const xml = docFile.asText();
  const bodyMatch = xml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/);
  const body = bodyMatch ? bodyMatch[1] : xml;

  const htmlParts: string[] = [];
  let inList = false;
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

      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      const tblHtml = renderTableHtml(tblXml, relMap);
      if (tblHtml) htmlParts.push(tblHtml);
    } else {
      const pClose = body.indexOf(">", nextP);
      if (pClose === -1) break;
      const selfClosing = body[pClose - 1] === "/";
      let pXml = "";
      if (selfClosing) {
        pXml = body.slice(nextP, pClose + 1);
        cursor = pClose + 1;
      } else {
        const pEnd = body.indexOf("</w:p>", nextP);
        if (pEnd === -1) break;
        pXml = body.slice(nextP, pEnd + 6);
        cursor = pEnd + 6;
      }

      const { html, isList } = renderParagraphHtml(pXml, relMap);
      if (!html) continue;

      if (isList && !inList) {
        htmlParts.push("<ul>");
        inList = true;
      } else if (!isList && inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      htmlParts.push(html);
    }
  }

  if (inList) htmlParts.push("</ul>");

  const safeTitle = escapeHtml(title || "Study Resource");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #f8fafc;
      color: #1e293b;
      font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      line-height: 1.65;
      -webkit-user-select: none;
      user-select: none;
    }
    .doc-shell {
      max-width: 820px;
      margin: 0 auto;
      padding: 20px 18px 48px;
      background: #ffffff;
      min-height: 100vh;
      border-left: 1px solid #e2e8f0;
      border-right: 1px solid #e2e8f0;
    }
    .doc-header {
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .doc-badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      color: #059669;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      border-radius: 6px;
      padding: 2px 8px;
      margin-bottom: 6px;
    }
    h1.doc-title { font-size: 1.35rem; color: #0f172a; margin: 4px 0 8px; font-weight: 600; }
    h2 { font-size: 1.12rem; color: #092b68; margin: 22px 0 8px; font-weight: 600; border-bottom: 1px solid #f1f5f9; padding-bottom: 4px; }
    h3 { font-size: 0.98rem; color: #0f172a; margin: 16px 0 6px; font-weight: 600; }
    h4 { font-size: 0.9rem; color: #334155; margin: 12px 0 4px; font-weight: 600; }
    p { margin: 0 0 10px; font-size: 0.9rem; }
    ul { margin: 6px 0 12px 20px; padding: 0; font-size: 0.9rem; }
    li { margin-bottom: 4px; }
    .doc-figure { margin: 14px 0; text-align: center; }
    .doc-figure img { max-width: 100%; height: auto; border-radius: 8px; border: 1px solid #e2e8f0; pointer-events: none; }
    .table-wrap { overflow-x: auto; margin: 14px 0; border: 1px solid #e2e8f0; border-radius: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
    th, td { border-bottom: 1px solid #e2e8f0; border-right: 1px solid #f1f5f9; padding: 7px 10px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-weight: 600; color: #0f172a; }
    tr:last-child td { border-bottom: none; }
    @media print { body { display: none !important; } }
  </style>
</head>
<body oncontextmenu="return false" ondragstart="return false" oncopy="return false">
  <main class="doc-shell">
    <div class="doc-header">
      <span class="doc-badge">In-app reading mode</span>
      <h1 class="doc-title">${safeTitle}</h1>
    </div>
    ${htmlParts.join("\n")}
  </main>
</body>
</html>`;
}
