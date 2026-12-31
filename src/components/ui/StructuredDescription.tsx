import React from "react";

interface StructuredDescriptionProps {
  text?: string | null;
  fallback?: string;
  compact?: boolean;
  hidePrivateFields?: boolean;
  className?: string;
}

const KNOWN_LABELS =
  /^(Business|Enterprise|Ownership|Form of Ownership|Location|Target Location|Product or service|Primary Product|Flagship Offering|Sector|Industry Sector|Course|Level|Institution|Candidate|Supervisor)\s*:\s*(.+)$/i;

const PRIVATE_FIELD_LABELS = /^(Location|Target Location|Institution|Candidate|Supervisor)$/i;
const HIDDEN_DESCRIPTION_LABELS = /^(Includes)$/i;
const SECTION_HEADER_RE = /^([A-Za-z][A-Za-z0-9\s/&()-]{1,36}):\s*$/;
const NUMBERED_ITEM_RE = /^(\d{1,2})\.\s+(.+)$/;
const BULLET_ITEM_RE = /^[-*•]\s+(.+)$/;

type ParsedLine =
  | { kind: "kv"; label: string; value: string }
  | { kind: "sectionHeader"; title: string }
  | { kind: "listItem"; num: string | null; text: string }
  | { kind: "prose"; text: string };

type Block =
  | { kind: "prose"; text: string }
  | { kind: "kvGroup"; rows: Array<{ label: string; value: string }> }
  | { kind: "listSection"; title: string | null; items: Array<{ num: string | null; text: string }> };

function parseLines(raw: string, hidePrivateFields: boolean): ParsedLine[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: ParsedLine[] = [];
  for (const line of lines) {
    const kvMatch =
      line.match(KNOWN_LABELS) || line.match(/^([A-Za-z][A-Za-z0-9\s/&()-]{1,28}):\s+(.+)$/);
    if (kvMatch) {
      const label = kvMatch[1].trim();
      if (HIDDEN_DESCRIPTION_LABELS.test(label)) continue;
      if (hidePrivateFields && PRIVATE_FIELD_LABELS.test(label)) continue;
      parsed.push({ kind: "kv", label, value: kvMatch[2].trim() });
      continue;
    }

    const headerMatch = line.match(SECTION_HEADER_RE);
    if (headerMatch) {
      parsed.push({ kind: "sectionHeader", title: headerMatch[1].trim() });
      continue;
    }

    const numMatch = line.match(NUMBERED_ITEM_RE);
    if (numMatch) {
      parsed.push({ kind: "listItem", num: numMatch[1], text: numMatch[2].trim() });
      continue;
    }

    const bulletMatch = line.match(BULLET_ITEM_RE);
    if (bulletMatch) {
      parsed.push({ kind: "listItem", num: null, text: bulletMatch[1].trim() });
      continue;
    }

    parsed.push({ kind: "prose", text: line });
  }
  return parsed;
}

function groupBlocks(parsed: ParsedLine[]): Block[] {
  const blocks: Block[] = [];
  let pendingHeader: string | null = null;

  const flushPendingHeaderAsProse = () => {
    if (pendingHeader) {
      blocks.push({ kind: "prose", text: `${pendingHeader}:` });
      pendingHeader = null;
    }
  };

  for (const line of parsed) {
    if (line.kind === "sectionHeader") {
      flushPendingHeaderAsProse();
      pendingHeader = line.title;
      continue;
    }

    if (line.kind === "listItem") {
      const last = blocks[blocks.length - 1];
      if (!pendingHeader && last?.kind === "listSection") {
        last.items.push({ num: line.num, text: line.text });
      } else {
        blocks.push({
          kind: "listSection",
          title: pendingHeader,
          items: [{ num: line.num, text: line.text }],
        });
        pendingHeader = null;
      }
      continue;
    }

    flushPendingHeaderAsProse();

    if (line.kind === "kv") {
      const last = blocks[blocks.length - 1];
      if (last?.kind === "kvGroup") {
        last.rows.push({ label: line.label, value: line.value });
      } else {
        blocks.push({ kind: "kvGroup", rows: [{ label: line.label, value: line.value }] });
      }
      continue;
    }

    blocks.push({ kind: "prose", text: line.text });
  }

  flushPendingHeaderAsProse();
  return blocks;
}

export function StructuredDescription({
  text,
  fallback = "A verified digital resource for TVET learners.",
  compact = false,
  hidePrivateFields = false,
  className = "",
}: StructuredDescriptionProps) {
  const raw = (text || "").trim();
  if (!raw) {
    return <p className={`text-xs text-slate-600 ${className}`}>{fallback}</p>;
  }

  const parsedLines = parseLines(raw, hidePrivateFields);
  const blocks = groupBlocks(parsedLines);
  const hasStructuredBlocks = blocks.some((b) => b.kind === "kvGroup" || b.kind === "listSection");

  if (!hasStructuredBlocks) {
    return (
      <div
        className={`whitespace-pre-line text-slate-700 ${
          compact ? "text-xs leading-snug line-clamp-3" : "text-[12.5px] leading-[1.4]"
        } ${className}`}
      >
        {raw}
      </div>
    );
  }

  if (compact) {
    const compactLines = parsedLines.filter((l) => l.kind === "prose" || l.kind === "kv");
    const previewLines = compactLines.length > 0 ? compactLines : parsedLines;
    return (
      <dl className={`space-y-0.5 text-xs leading-snug ${className}`}>
        {previewLines.slice(0, 4).map((item, idx) =>
          item.kind === "kv" ? (
            <div key={idx} className="truncate">
              <dt className="inline font-semibold text-slate-500">{item.label}: </dt>
              <dd className="inline font-medium text-slate-900">{item.value}</dd>
            </div>
          ) : item.kind === "prose" ? (
            <p key={idx} className="text-slate-700 line-clamp-2">
              {item.text}
            </p>
          ) : item.kind === "listItem" ? (
            <p key={idx} className="text-slate-700 truncate">
              {item.num ? `${item.num}. ` : "• "}
              {item.text}
            </p>
          ) : null
        )}
      </dl>
    );
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      {blocks.map((block, idx) => {
        if (block.kind === "prose") {
          return (
            <p key={idx} className="text-[12.5px] leading-[1.35] text-slate-700">
              {block.text}
            </p>
          );
        }

        if (block.kind === "kvGroup") {
          return (
            <dl
              key={idx}
              className="divide-y divide-slate-100 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-0.5 text-[11.5px] leading-tight"
            >
              {block.rows.map((row, rIdx) => (
                <div
                  key={rIdx}
                  className="grid grid-cols-1 sm:grid-cols-[126px_1fr] gap-0.5 sm:gap-2 py-1 items-baseline"
                >
                  <dt className="font-semibold text-slate-500 tracking-tight">{row.label}:</dt>
                  <dd className="font-medium text-slate-900 leading-snug">{row.value}</dd>
                </div>
              ))}
            </dl>
          );
        }

        const useTwoColumns = block.items.length >= 4;
        const mid = Math.ceil(block.items.length / 2);
        const columns = useTwoColumns
          ? [block.items.slice(0, mid), block.items.slice(mid)]
          : [block.items];

        const listMarkup = (
          <div
            className={
              useTwoColumns
                ? "grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5"
                : "space-y-0.5"
            }
          >
            {columns.map((col, cIdx) => (
              <ul key={cIdx} className="space-y-0.5">
                {col.map((item, iIdx) => (
                  <li
                    key={iIdx}
                    className="flex items-baseline gap-1.5 text-[11.5px] leading-[1.3] text-slate-800"
                  >
                    {item.num ? (
                      <span className="w-4 shrink-0 font-mono text-[10.5px] font-semibold tabular-nums text-[#092B68]">
                        {item.num.padStart(2, "0")}
                      </span>
                    ) : (
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#092B68]/60"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-medium text-slate-900">{item.text}</span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        );

        if (block.items.length >= 6) {
          return (
            <details
              key={idx}
              className="group rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-slate-600 select-none">
                <span>
                  {block.title || "Topics covered"} ({block.items.length})
                </span>
                <span className="font-mono text-[10px] font-medium text-indigo-700 group-open:hidden">
                  Show
                </span>
                <span className="hidden font-mono text-[10px] font-medium text-slate-500 group-open:inline">
                  Hide
                </span>
              </summary>
              <div className="mt-2 border-t border-slate-200/70 pt-2">{listMarkup}</div>
            </details>
          );
        }

        return (
          <div
            key={idx}
            className="rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2"
          >
            {block.title && (
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {block.title}
              </div>
            )}
            {listMarkup}
          </div>
        );
      })}
    </div>
  );
}
