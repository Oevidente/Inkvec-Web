import type { InkvecMode, TraceOptions } from './types';

export interface InkvecWorkerOptions {
  mode: InkvecMode;
  colors: number;
  no_background: boolean;
  monochrome: boolean;
  editability: boolean;
  minify: boolean;
  max_dim: 512 | 1024 | 2048;
}

/**
 * Builds the exact options object expected by Inkvec WASM.
 * Unknown keys cause an error in Inkvec, so ONLY the 7 documented keys are emitted.
 */
export function buildInkvecOptions(
  opts: Pick<
    TraceOptions,
    | 'mode'
    | 'colors'
    | 'no_background'
    | 'monochrome'
    | 'editability'
    | 'minify'
    | 'maxDim'
  >
): InkvecWorkerOptions {
  const allowedModes: InkvecMode[] = ['fast', 'balanced', 'quality'];
  const mode: InkvecMode = allowedModes.includes(opts.mode)
    ? opts.mode
    : 'quality';

  const colors = Math.max(
    1,
    Math.min(4096, Math.round(Number(opts.colors) || 64))
  );

  const max_dim: 512 | 1024 | 2048 =
    opts.maxDim === 512 || opts.maxDim === 2048 ? opts.maxDim : 1024;

  return {
    mode,
    colors,
    no_background: Boolean(opts.no_background),
    monochrome: Boolean(opts.monochrome),
    editability: Boolean(opts.editability),
    minify: Boolean(opts.minify),
    max_dim,
  };
}

export function formatSvgByteSize(svgText: string | null): string {
  if (!svgText) return '0 B';
  const bytes = new TextEncoder().encode(svgText).length;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

export function formatSvgDownloadFilename(originalName: string): string {
  const trimmed = originalName.trim();
  if (!trimmed) return 'vetor.svg';
  const base = trimmed.replace(/\.[^.]+$/, '');
  return `${base || 'vetor'}.svg`;
}

export function translateWorkerErrorToPtBr(rawError: string): string {
  const msg = rawError.trim();
  if (!msg) {
    return 'Ocorreu um erro inesperado ao executar o motor Inkvec WASM.';
  }
  if (
    msg.includes('USUARIO') ||
    msg.includes('@HASH/') ||
    msg.includes('não configurada')
  ) {
    return 'URL do Inkvec WASM não configurada. Informe o link do jsDelivr na aba Motor WASM.';
  }
  if (
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError') ||
    msg.includes('import') ||
    msg.includes('404')
  ) {
    return `Não foi possível baixar o módulo Inkvec WASM na URL informada (${msg}). Verifique se o repositório e o hash do commit estão públicos.`;
  }
  if (msg.includes('WebAssembly') || msg.includes('wasm')) {
    return `Falha ao inicializar o binário WebAssembly do Inkvec: ${msg}`;
  }
  return `Erro ao vetorizar com Inkvec WASM: ${msg}`;
}

export function isSupportedRasterMimeOrExt(file: {
  type: string;
  name: string;
}): boolean {
  const supportedTypes = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/tiff',
    'image/svg+xml',
  ]);
  if (supportedTypes.has(file.type.toLowerCase())) return true;
  return /\.(png|jpe?g|webp|gif|bmp|tiff?|svg)$/i.test(file.name);
}
