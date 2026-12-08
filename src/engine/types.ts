export type ColorMode = 'color' | 'monochrome' | 'grayscale';
export type BackgroundRemovalMode = 'none' | 'auto-corners' | 'white';
export type EngineKind = 'native' | 'inkvec-wasm';
export type InkvecMode = 'fast' | 'balanced' | 'quality';

export interface TraceOptions {
  colorMode: ColorMode;
  colorCount: number; // 2..24 (native)
  smoothing: number; // 0..100
  speckleFilter: number; // 0..100 (minimum pixel area)
  threshold: number; // 0..255 (for monochrome mode)
  backgroundRemoval: BackgroundRemovalMode;
  strokeWidth: number; // 0..4
  optimizePaths: boolean;
  // Plano 3 Inkvec controls
  mode: InkvecMode;
  colors: number; // 1..4096
  no_background: boolean;
  monochrome: boolean;
  editability: boolean;
  minify: boolean;
  maxDim: 512 | 1024 | 2048;
}

export interface PaletteSwatch {
  hex: string;
  r: number;
  g: number;
  b: number;
  pixelCount: number;
  percentage: number;
  hidden?: boolean;
}

export interface VectorLayer {
  colorHex: string;
  pathData: string;
  nodeCount: number;
  pathCount: number;
}

export interface VectorResult {
  svg: string;
  width: number;
  height: number;
  layers: VectorLayer[];
  palette: PaletteSwatch[];
  totalPaths: number;
  totalNodes: number;
  durationMs: number;
  engineUsed: EngineKind;
}

export type VectorExportFormat = 'svg' | 'eps' | 'pdf';
export type RasterExportFormat = 'png' | 'jpeg' | 'webp';

export interface RasterExportOptions {
  format: RasterExportFormat;
  width: number;
  height: number;
  dpi: number;
  quality: number; // 10..100
  backgroundColor: string | 'transparent';
  source: 'vector' | 'original';
}

export interface InkvecConfig {
  cdnBaseUrl: string;
  enabled: boolean;
}

export type CanvasViewMode = 'side-by-side' | 'split' | 'vector' | 'original' | 'code';
export type CanvasBackdrop = 'checker' | 'white' | 'dark';
export type AppTab = 'studio' | 'wasm' | 'about';
