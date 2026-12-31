import { initWasm, Resvg } from "@resvg/resvg-wasm";

export interface RasterizedPng {
  bytes: Uint8Array;
  width: number;
  height: number;
}

let wasmInitPromise: Promise<void> | null = null;
let cachedFontBuffer: Uint8Array | null = null;

type WasmAssetFile = "resvg_bg.wasm" | "Geist-Regular.ttf";

async function loadWasmAsset(fileName: WasmAssetFile): Promise<Uint8Array | null> {
  // 1. Node.js filesystem (local dev / Node server), statically scoped to public/wasm
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const wasmDir = path.join(process.cwd(), "public", "wasm");
    const fullPath = path.join(wasmDir, fileName);
    const buf = await fs.readFile(fullPath);
    return new Uint8Array(buf);
  } catch {
    // node:fs unavailable in worker runtime or file absent
  }

  // 2. Cloudflare Workers ASSETS binding
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    const assets = (ctx?.env as { ASSETS?: { fetch: (req: Request) => Promise<Response> } } | undefined)?.ASSETS;
    if (assets) {
      const res = await assets.fetch(new Request(`https://assets.local/wasm/${fileName}`));
      if (res.ok) {
        return new Uint8Array(await res.arrayBuffer());
      }
    }
  } catch {
    // Not running inside Cloudflare Workers
  }

  return null;
}

async function ensureResvgInitialized(): Promise<Uint8Array | null> {
  if (!wasmInitPromise) {
    wasmInitPromise = (async () => {
      const wasmBytes = await loadWasmAsset("resvg_bg.wasm");
      if (!wasmBytes) {
        throw new Error("Could not locate public/wasm/resvg_bg.wasm for diagram rasterization.");
      }
      await initWasm(wasmBytes);
    })().catch((err) => {
      wasmInitPromise = null;
      throw err;
    });
  }
  await wasmInitPromise;

  if (!cachedFontBuffer) {
    cachedFontBuffer = await loadWasmAsset("Geist-Regular.ttf");
  }
  return cachedFontBuffer;
}

/**
 * Rasterizes a vector SVG diagram to a crisp 2x-DPI PNG for universal DOCX embedding.
 * Returns null gracefully if WASM/font assets cannot be loaded in a constrained runtime.
 */
export async function rasterizeSvgToPng(
  svg: string,
  scale = 2
): Promise<RasterizedPng | null> {
  try {
    const fontBuffer = await ensureResvgInitialized();
    const resvg = new Resvg(svg, {
      fitTo: { mode: "zoom", value: scale },
      font: fontBuffer
        ? {
            fontBuffers: [fontBuffer],
            loadSystemFonts: false,
            defaultFontFamily: "Geist",
            sansSerifFamily: "Geist",
          }
        : {
            loadSystemFonts: true,
          },
    });
    const rendered = resvg.render();
    const bytes = rendered.asPng();
    const width = rendered.width;
    const height = rendered.height;
    rendered.free();
    resvg.free();
    return { bytes, width, height };
  } catch (err) {
    console.warn("[diagramPng] Falling back from SVG PNG rasterization:", err);
    return null;
  }
}
