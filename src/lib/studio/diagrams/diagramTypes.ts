export type DiagramKind = "framework" | "org" | "channels" | "layout" | "flow";

export type DiagramNodeShape = "oval" | "rect" | "rounded" | "pill";

export type DiagramTone =
  | "teal"
  | "green"
  | "sky"
  | "mint"
  | "lilac"
  | "aqua"
  | "indigo"
  | "amber"
  | "rose"
  | "slate";

export interface FrameworkNode {
  id: string;
  text: string;
  subtitle?: string;
  shape?: DiagramNodeShape;
  tone?: DiagramTone;
}

export interface FrameworkTier {
  id?: string;
  label?: string;
  brace?: boolean;
  overlap?: boolean;
  nodes: FrameworkNode[];
}

export interface FrameworkEdge {
  from: string;
  to: string;
  dir?: "one" | "both";
  label?: string;
  tone?: "muted" | "accent" | "teal";
  /** Optional lateral offset in px to avoid overlapping parallel bidirectional edges. */
  offset?: number;
}

export interface FrameworkDiagramSpec {
  kind: "framework";
  title?: string;
  caption?: string;
  theme?: "unicef" | "academic" | "institutional";
  tiers: FrameworkTier[];
  edges: FrameworkEdge[];
}

export interface RenderedDiagram {
  kind: DiagramKind;
  svg: string;
  width: number;
  height: number;
  title?: string;
  caption?: string;
}
