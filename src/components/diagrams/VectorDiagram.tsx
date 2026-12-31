"use client";

import { useMemo } from "react";
import { isDiagramFenceLanguage, renderDiagramSvg } from "@/lib/studio/diagrams/diagramSvg";

export interface ExtractedDiagramBlock {
  language: string;
  code: string;
}

export function extractDiagramBlocks(markdown: string): ExtractedDiagramBlock[] {
  const lines = markdown.replace(/\r/g, "").split("\n");
  const blocks: ExtractedDiagramBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1;
      if (isDiagramFenceLanguage(lang) && body.some((line) => line.trim())) {
        blocks.push({ language: lang, code: body.join("\n") });
      }
      continue;
    }
    i += 1;
  }

  return blocks;
}

export function VectorDiagram({
  language,
  code,
  className = "",
}: {
  language: string;
  code: string;
  className?: string;
}) {
  const rendered = useMemo(() => renderDiagramSvg(language, code), [language, code]);

  return (
    <figure
      className={`my-4 overflow-hidden rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs ${className}`.trim()}
    >
      <div
        className="w-full overflow-x-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full [&_svg]:block"
        dangerouslySetInnerHTML={{ __html: rendered.svg }}
      />
    </figure>
  );
}
