import { useState, useEffect } from 'react';
import { Download, Lock, Unlock, CheckCircle2 } from 'lucide-react';
import {
  computeScaledDimensions,
  estimateRawMemoryMb,
} from '../engine/exporters';
import type {
  RasterExportFormat,
  RasterExportOptions,
  VectorExportFormat,
} from '../engine/types';

interface ExportPanelProps {
  baseWidth: number;
  baseHeight: number;
  hasVector: boolean;
  onExportVector: (format: VectorExportFormat) => void;
  onExportRaster: (options: RasterExportOptions) => Promise<void>;
}

export function ExportPanel({
  baseWidth,
  baseHeight,
  hasVector,
  onExportVector,
  onExportRaster,
}: ExportPanelProps) {
  const [vectorFormat, setVectorFormat] = useState<VectorExportFormat>('svg');

  const [rasterFormat, setRasterFormat] = useState<RasterExportFormat>('png');
  const [scalePreset, setScalePreset] = useState<number>(2);
  const [width, setWidth] = useState<number>(baseWidth * 2);
  const [height, setHeight] = useState<number>(baseHeight * 2);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [dpi, setDpi] = useState<number>(300);
  const [quality, setQuality] = useState<number>(92);
  const [bgMode, setBgMode] = useState<'transparent' | '#ffffff' | '#0f172a'>(
    'transparent'
  );
  const [rasterSource, setRasterSource] = useState<'vector' | 'original'>(
    'vector'
  );
  const [isExportingRaster, setIsExportingRaster] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const scaled = computeScaledDimensions(baseWidth, baseHeight, scalePreset);
    setWidth(scaled.width);
    setHeight(scaled.height);
  }, [baseWidth, baseHeight, scalePreset]);

  const handleScaleClick = (s: number) => {
    setScalePreset(s);
    const scaled = computeScaledDimensions(baseWidth, baseHeight, s);
    setWidth(scaled.width);
    setHeight(scaled.height);
  };

  const handleWidthChange = (val: number) => {
    const safeW = Math.max(16, Math.min(8192, Math.round(val || 16)));
    setWidth(safeW);
    if (lockAspect && baseWidth > 0) {
      setHeight(
        Math.max(
          16,
          Math.min(8192, Math.round((safeW / baseWidth) * baseHeight))
        )
      );
    }
  };

  const handleHeightChange = (val: number) => {
    const safeH = Math.max(16, Math.min(8192, Math.round(val || 16)));
    setHeight(safeH);
    if (lockAspect && baseHeight > 0) {
      setWidth(
        Math.max(
          16,
          Math.min(8192, Math.round((safeH / baseHeight) * baseWidth))
        )
      );
    }
  };

  const triggerVectorDownload = () => {
    onExportVector(vectorFormat);
    setFeedback(`Arquivo .${vectorFormat.toUpperCase()} exportado.`);
    setTimeout(() => setFeedback(null), 2600);
  };

  const triggerRasterDownload = async () => {
    setIsExportingRaster(true);
    try {
      await onExportRaster({
        format: rasterFormat,
        width,
        height,
        dpi,
        quality,
        backgroundColor: bgMode,
        source: rasterSource,
      });
      setFeedback(
        `Raster ${width}×${height} px (.${rasterFormat.toUpperCase()}) exportado.`
      );
      setTimeout(() => setFeedback(null), 2600);
    } finally {
      setIsExportingRaster(false);
    }
  };

  const vectorDesc: Record<VectorExportFormat, string> = {
    svg: 'SVG padrão W3C · Caminhos editáveis para web, Figma e Illustrator.',
    eps: 'EPS PostScript Nível 2 · Ideal para gráficas, plotters e corte.',
    pdf: 'PDF 1.4 Vetorial puro · Escala infinita para impressão editorial.',
  };

  return (
    <aside
      aria-label="Exportação vetorial e rasterização em alta resolução"
      className="w-full lg:w-[300px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 lg:overflow-y-auto"
    >
      {/* Vector Export Section */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
          Exportação Vetorial
        </h2>

        <div
          role="group"
          aria-label="Formato vetorial"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {(['svg', 'eps', 'pdf'] as VectorExportFormat[]).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setVectorFormat(fmt)}
              className={`py-1.5 px-2 rounded-md text-xs font-semibold uppercase transition-colors whitespace-nowrap ${
                vectorFormat === fmt
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {vectorDesc[vectorFormat]}
        </p>

        <button
          type="button"
          disabled={!hasVector}
          onClick={triggerVectorDownload}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-40 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Baixar {vectorFormat.toUpperCase()}</span>
        </button>
      </div>

      {/* High-Resolution Rasterization Section */}
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Rasterização em Alta Resolução
          </h2>
        </div>

        {/* Source Selector */}
        <div>
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Origem da Renderização
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setRasterSource('vector')}
              className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                rasterSource === 'vector'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Do Vetor (Nítido)
            </button>
            <button
              type="button"
              onClick={() => setRasterSource('original')}
              className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                rasterSource === 'original'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Imagem Original
            </button>
          </div>
        </div>

        {/* Raster Format */}
        <div>
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Formato de Saída
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['png', 'jpeg', 'webp'] as RasterExportFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setRasterFormat(fmt)}
                className={`py-1.5 px-2 rounded-md text-xs font-semibold uppercase transition-colors whitespace-nowrap ${
                  rasterFormat === fmt
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        {/* Scale Presets */}
        <div>
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Multiplicador de Escala
          </span>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 4, 8].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleScaleClick(s)}
                className={`py-1.5 rounded-md border text-xs font-mono tabular-nums font-medium transition-colors ${
                  scalePreset === s
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        {/* Custom Pixel Dimensions */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Dimensões (máx. 8192 px)
            </span>
            <button
              type="button"
              onClick={() => setLockAspect((v) => !v)}
              aria-label={
                lockAspect
                  ? 'Destravar proporção'
                  : 'Travar proporção de aspecto'
              }
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {lockAspect ? (
                <Lock className="w-3 h-3 text-blue-600" aria-hidden="true" />
              ) : (
                <Unlock className="w-3 h-3" aria-hidden="true" />
              )}
              <span>Proporção</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="raster-width"
                className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1"
              >
                Largura (px)
              </label>
              <input
                id="raster-width"
                type="number"
                min={16}
                max={8192}
                value={width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="raster-height"
                className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1"
              >
                Altura (px)
              </label>
              <input
                id="raster-height"
                type="number"
                min={16}
                max={8192}
                value={height}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* DPI & Background */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="raster-dpi"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Densidade
            </label>
            <select
              id="raster-dpi"
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
            >
              <option value={72}>72 DPI</option>
              <option value={150}>150 DPI</option>
              <option value={300}>300 DPI</option>
              <option value={600}>600 DPI</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="raster-bg"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
            >
              Fundo
            </label>
            <select
              id="raster-bg"
              value={bgMode}
              onChange={(e) =>
                setBgMode(
                  e.target.value as 'transparent' | '#ffffff' | '#0f172a'
                )
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="transparent">Transparente</option>
              <option value="#ffffff">Branco</option>
              <option value="#0f172a">Escuro</option>
            </select>
          </div>
        </div>

        {/* Quality slider for JPEG / WebP */}
        {rasterFormat !== 'png' && (
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label
                htmlFor="quality-slider"
                className="font-medium text-slate-600 dark:text-slate-400"
              >
                Qualidade de Compressão
              </label>
              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                {quality}%
              </span>
            </div>
            <input
              id="quality-slider"
              type="range"
              min={10}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        )}

        {/* Output Summary & Action */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <span>
              {width} × {height} px · {dpi} DPI
            </span>
            <span>~{estimateRawMemoryMb(width, height)}</span>
          </div>

          <button
            type="button"
            disabled={!hasVector || isExportingRaster}
            onClick={triggerRasterDownload}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isExportingRaster
                ? 'Rasterizando...'
                : `Rasterizar & Baixar ${rasterFormat.toUpperCase()}`}
            </span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
      </div>
    </aside>
  );
}
