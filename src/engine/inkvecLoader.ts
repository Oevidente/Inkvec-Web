import type { TraceOptions, VectorResult } from './types';
import { buildSvgFromLayers } from './nativeTracer';
import { extractSvgAttributes } from './exporters';

interface InkvecModule {
  default: (wasmUrl?: string) => Promise<unknown>;
  trace_rgba?: (
    data: Uint8Array,
    width: number,
    height: number,
    options?: unknown
  ) => string;
  trace?: (
    data: Uint8Array,
    width: number,
    height: number,
    options?: unknown
  ) => string;
  vectorize?: (
    data: Uint8Array,
    width: number,
    height: number,
    options?: unknown
  ) => string;
}

let cachedModule: InkvecModule | null = null;
let cachedBaseUrl = '';

export function normalizeCdnBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

export function isValidCdnBaseUrl(raw: string): boolean {
  const url = normalizeCdnBaseUrl(raw);
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function loadInkvecEngine(baseUrl: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const normalized = normalizeCdnBaseUrl(baseUrl);
  if (!isValidCdnBaseUrl(normalized)) {
    return {
      ok: false,
      message: 'URL inválida. Informe uma URL HTTPS terminando em /pkg/.',
    };
  }

  if (cachedModule && cachedBaseUrl === normalized) {
    return { ok: true, message: 'Motor Inkvec WASM pronto para uso.' };
  }

  try {
    const jsUrl = `${normalized}inkvec_wasm.js`;
    const wasmUrl = `${normalized}inkvec_wasm_bg.wasm`;
    const mod = (await import(/* @vite-ignore */ jsUrl)) as InkvecModule;
    if (typeof mod.default === 'function') {
      await mod.default(wasmUrl);
    }
    cachedModule = mod;
    cachedBaseUrl = normalized;
    return {
      ok: true,
      message: 'Motor Inkvec WASM carregado e inicializado com sucesso.',
    };
  } catch (err) {
    cachedModule = null;
    cachedBaseUrl = '';
    const detail = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      message: `Não foi possível carregar o módulo WASM: ${detail}`,
    };
  }
}

export async function traceWithInkvecWasm(
  baseUrl: string,
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: TraceOptions
): Promise<VectorResult | null> {
  const status = await loadInkvecEngine(baseUrl);
  if (!status.ok || !cachedModule) return null;

  const start = performance.now();
  const fn =
    cachedModule.trace_rgba || cachedModule.trace || cachedModule.vectorize;
  if (typeof fn !== 'function') {
    throw new Error(
      'O módulo inkvec_wasm.js não expõe função trace_rgba/trace/vectorize compatível.'
    );
  }

  const svgRaw = fn(new Uint8Array(data), width, height, {
    colorCount: options.colorCount,
    smoothing: options.smoothing,
    speckleFilter: options.speckleFilter,
  });

  if (typeof svgRaw !== 'string' || !svgRaw.includes('<svg')) {
    throw new Error('Saída inválida retornada pelo motor Inkvec WASM.');
  }

  const parsed = extractSvgAttributes(svgRaw);
  const layers = parsed.paths.map((p) => ({
    colorHex: p.fill,
    pathData: p.d,
    nodeCount: (p.d.match(/[MLCQ]/gi) ?? []).length,
    pathCount: 1,
  }));

  const uniqueColors = Array.from(new Set(layers.map((l) => l.colorHex)));
  const palette = uniqueColors.map((hex) => ({
    hex,
    r: 0,
    g: 0,
    b: 0,
    pixelCount: 0,
    percentage: Math.round((100 / Math.max(1, uniqueColors.length)) * 10) / 10,
  }));

  const totalNodes = layers.reduce((acc, l) => acc + l.nodeCount, 0);
  const svg =
    layers.length > 0
      ? buildSvgFromLayers(layers, parsed.width, parsed.height, options.strokeWidth)
      : svgRaw;

  return {
    svg,
    width: parsed.width,
    height: parsed.height,
    layers,
    palette,
    totalPaths: layers.length,
    totalNodes,
    durationMs: Math.max(1, Math.round(performance.now() - start)),
    engineUsed: 'inkvec-wasm',
  };
}
