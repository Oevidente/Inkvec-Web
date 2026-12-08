import { useState, useRef, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Copy,
  Check,
  Grid,
  MoveHorizontal,
  XCircle,
} from 'lucide-react';
import { formatSvgByteSize } from '../engine/inkvecWorkerClient';
import type {
  CanvasBackdrop,
  CanvasViewMode,
  VectorResult,
} from '../engine/types';

interface CanvasStageProps {
  originalDataUrl: string | null;
  vectorResult: VectorResult | null;
  renderedSvg: string | null;
  isProcessing: boolean;
  elapsedSeconds: number;
  errorMessage: string | null;
  viewMode: CanvasViewMode;
  onChangeViewMode: (mode: CanvasViewMode) => void;
  onCancelProcessing: () => void;
  onFallbackToNative: () => void;
  onOpenWasmTab: () => void;
  isSvgSource: boolean;
  isDraggingOver: boolean;
}

export function CanvasStage({
  originalDataUrl,
  vectorResult,
  renderedSvg,
  isProcessing,
  elapsedSeconds,
  errorMessage,
  viewMode,
  onChangeViewMode,
  onCancelProcessing,
  onFallbackToNative,
  onOpenWasmTab,
  isSvgSource,
  isDraggingOver,
}: CanvasStageProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);
  const panOrigin = useRef({ x: 0, y: 0 });

  const [splitPos, setSplitPos] = useState(50);
  const [wireframe, setWireframe] = useState(false);
  const [backdrop, setBackdrop] = useState<CanvasBackdrop>('checker');
  const [copiedCode, setCopiedCode] = useState(false);
  const [svgBlobUrl, setSvgBlobUrl] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const compareBoxRef = useRef<HTMLDivElement>(null);

  // Render SVG exclusively via Blob URL inside <img> (never innerHTML)
  useEffect(() => {
    if (!renderedSvg) {
      setSvgBlobUrl(null);
      return;
    }
    const displaySvg = wireframe
      ? renderedSvg.replace(
          /fill="[^"]*"/g,
          'fill="none" stroke="#2563eb" stroke-width="1.25"'
        )
      : renderedSvg;

    const blob = new Blob([displaySvg], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    setSvgBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [renderedSvg, wireframe]);

  const handleZoomIn = () => setZoom((z) => Math.min(8, +(z * 1.25).toFixed(2)));
  const handleZoomOut = () =>
    setZoom((z) => Math.max(0.2, +(z / 1.25).toFixed(2)));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleCopySvg = async () => {
    if (!renderedSvg) return;
    try {
      await navigator.clipboard.writeText(renderedSvg);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked in sandbox
    }
  };

  const updateDividerFromPointer = (clientX: number) => {
    const box = compareBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(0, Math.min(100, Math.round(pct))));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (viewMode === 'code') return;
    if ((e.target as HTMLElement).dataset.splitHandle === 'true') return;
    setIsPanning(true);
    panOrigin.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingDivider) {
      updateDividerFromPointer(e.clientX);
      return;
    }
    if (!isPanning) return;
    setPan({
      x: e.clientX - panOrigin.current.x,
      y: e.clientY - panOrigin.current.y,
    });
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    setIsDraggingDivider(false);
  };

  const backdropClass =
    backdrop === 'checker'
      ? 'checkerboard-light dark:checkerboard-dark'
      : backdrop === 'white'
      ? 'bg-white'
      : 'bg-slate-900';

  const svgByteSize = formatSvgByteSize(renderedSvg);

  return (
    <section
      aria-label="Área de visualização e comparação"
      className="flex-1 min-w-0 flex flex-col bg-slate-100 dark:bg-slate-950"
    >
      {/* Top Canvas Toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
        {/* View Mode Tabs */}
        <div
          role="tablist"
          aria-label="Modo de visualização"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'split', label: 'Comparar', disabled: isSvgSource },
              { id: 'side-by-side', label: 'Lado a Lado', disabled: isSvgSource },
              { id: 'vector', label: 'Vetor' },
              { id: 'original', label: 'Original' },
              { id: 'code', label: 'Código SVG' },
            ] as Array<{ id: CanvasViewMode; label: string; disabled?: boolean }>
          ).map((tab) => {
            if (tab.disabled) return null;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeViewMode(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Canvas Utility Controls */}
        {viewMode !== 'code' && (
          <div className="flex items-center gap-2">
            {(viewMode === 'vector' ||
              viewMode === 'split' ||
              viewMode === 'side-by-side') && (
              <button
                type="button"
                onClick={() => setWireframe((w) => !w)}
                aria-pressed={wireframe}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  wireframe
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Grid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Malha</span>
              </button>
            )}

            <div
              role="group"
              aria-label="Fundo da prancheta"
              className="hidden sm:inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden"
            >
              {(
                [
                  { id: 'checker', label: 'Grade' },
                  { id: 'white', label: 'Claro' },
                  { id: 'dark', label: 'Escuro' },
                ] as Array<{ id: CanvasBackdrop; label: string }>
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBackdrop(bg.id)}
                  className={`px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    backdrop === bg.id
                      ? 'bg-slate-900 text-white dark:bg-slate-700'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Diminuir zoom"
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300 min-w-[46px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Aumentar zoom"
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Ajustar zoom à tela"
                className="p-1.5 border-l border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Viewport Area */}
      {viewMode === 'code' ? (
        <div className="flex-1 min-h-[380px] flex flex-col p-4 overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Código Fonte SVG ({svgByteSize} · {renderedSvg?.length.toLocaleString('pt-BR') ?? 0} caracteres)
            </span>
            <button
              type="button"
              onClick={handleCopySvg}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar SVG</span>
                </>
              )}
            </button>
          </div>
          <pre
            data-testid="svg-code-preview"
            className="flex-1 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs font-mono text-slate-800 dark:text-slate-200 leading-relaxed select-all"
          >
            {renderedSvg ?? 'Nenhum vetor gerado ainda.'}
          </pre>
        </div>
      ) : (
        <div
          ref={stageRef}
          data-testid="canvas-stage"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`relative flex-1 min-h-[380px] overflow-hidden flex items-center justify-center select-none ${backdropClass} ${
            isDraggingDivider
              ? 'cursor-ew-resize'
              : isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
          }`}
        >
          {errorMessage ? (
            <div
              role="alert"
              className="max-w-md mx-4 rounded-xl border border-red-200 dark:border-red-900 bg-white dark:bg-slate-900 p-5 text-center shadow-sm space-y-3"
            >
              <div>
                <p className="text-sm font-semibold text-red-600 dark:text-red-400">
                  Erro no processamento
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {errorMessage}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onFallbackToNative}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  Usar Motor Nativo
                </button>
                <button
                  type="button"
                  onClick={onOpenWasmTab}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Configurar Motor WASM
                </button>
              </div>
            </div>
          ) : !originalDataUrl ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Arraste uma imagem, cole com Ctrl+V ou escolha uma amostra.
            </p>
          ) : viewMode === 'side-by-side' ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-[92%] max-w-4xl p-2 transition-transform duration-75"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Original
                </span>
                <div
                  className="relative w-full border border-slate-300/80 dark:border-slate-700/80 shadow-md overflow-hidden"
                  style={{
                    aspectRatio: vectorResult
                      ? `${vectorResult.width} / ${vectorResult.height}`
                      : '1 / 1',
                  }}
                >
                  <img
                    src={originalDataUrl}
                    alt="Imagem original"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  Vetor (SVG)
                </span>
                <div
                  className="relative w-full border border-slate-300/80 dark:border-slate-700/80 shadow-md overflow-hidden"
                  style={{
                    aspectRatio: vectorResult
                      ? `${vectorResult.width} / ${vectorResult.height}`
                      : '1 / 1',
                  }}
                >
                  {svgBlobUrl ? (
                    <img
                      src={svgBlobUrl}
                      alt="Resultado vetorizado"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  ) : null}
                </div>
              </div>
            </div>
          ) : (
            <div
              ref={compareBoxRef}
              className="relative shadow-lg border border-slate-300/70 dark:border-slate-700/70 bg-transparent transition-transform duration-75"
              style={{
                width: 'min(520px, 84%)',
                aspectRatio: vectorResult
                  ? `${vectorResult.width} / ${vectorResult.height}`
                  : '1 / 1',
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              {/* Original Image Layer */}
              {(viewMode === 'original' || viewMode === 'split') && (
                <img
                  src={originalDataUrl}
                  alt="Imagem original"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  style={
                    viewMode === 'split'
                      ? { clipPath: `inset(0 ${100 - splitPos}% 0 0)` }
                      : undefined
                  }
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                />
              )}

              {/* Vector Output Layer via Blob URL <img> */}
              {(viewMode === 'vector' || viewMode === 'split') && svgBlobUrl && (
                <div
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  style={
                    viewMode === 'split'
                      ? {
                          clipPath: `inset(0 0 0 ${splitPos}%)`,
                        }
                      : undefined
                  }
                >
                  <img
                    src={svgBlobUrl}
                    alt="Resultado vetorizado"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              {/* Directly Draggable Split Comparison Divider */}
              {viewMode === 'split' && (
                <div
                  data-split-handle="true"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setIsDraggingDivider(true);
                  }}
                  className="absolute inset-y-0 z-10 -ml-3 w-6 flex items-center justify-center cursor-ew-resize"
                  style={{ left: `${splitPos}%` }}
                >
                  <div className="w-0.5 h-full bg-blue-600 shadow pointer-events-none" />
                  <div className="absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-blue-600 text-white shadow-md flex items-center justify-center pointer-events-none">
                    <MoveHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Split Slider Bar */}
          {viewMode === 'split' && originalDataUrl && !errorMessage && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-sm">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Original
              </span>
              <input
                type="range"
                aria-label="Posição do divisor de comparação"
                min={0}
                max={100}
                value={splitPos}
                data-split-handle="true"
                onChange={(e) => setSplitPos(Number(e.target.value))}
                className="w-28 sm:w-40 accent-blue-600 cursor-ew-resize"
              />
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Vetor
              </span>
            </div>
          )}

          {/* Drag-and-Drop Overlay */}
          {isDraggingOver && (
            <div className="absolute inset-0 z-30 bg-blue-600/15 backdrop-blur-[1px] border-2 border-dashed border-blue-600 flex items-center justify-center p-6 pointer-events-none">
              <div className="rounded-xl bg-white dark:bg-slate-900 px-5 py-3 shadow-lg border border-blue-200 dark:border-blue-800 text-sm font-semibold text-blue-700 dark:text-blue-300">
                Solte a imagem para vetorizar
              </div>
            </div>
          )}

          {/* Processing Overlay with Real Stopwatch & Cancel Button (no fake percentage) */}
          {isProcessing && (
            <div
              role="status"
              className="absolute top-3 right-3 z-20 flex items-center gap-3 px-3.5 py-2 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm"
            >
              <span className="font-mono tabular-nums">
                Vetorizando · {elapsedSeconds.toFixed(1)}s
              </span>
              <button
                type="button"
                onClick={onCancelProcessing}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 font-semibold transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancelar</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quiet Unboxed Technical Metadata Footer */}
      <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
        <div
          data-testid="vector-stats"
          className="flex flex-wrap items-center gap-2"
        >
          <span>
            {vectorResult
              ? `${vectorResult.width} × ${vectorResult.height} px`
              : '—'}
          </span>
          <span aria-hidden="true">·</span>
          <span>SVG: {svgByteSize}</span>
          <span aria-hidden="true">·</span>
          <span>
            {vectorResult
              ? `${vectorResult.totalPaths.toLocaleString('pt-BR')} caminhos`
              : '0 caminhos'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {vectorResult
              ? `${vectorResult.totalNodes.toLocaleString('pt-BR')} nós`
              : '0 nós'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Tempo: {vectorResult ? `${vectorResult.durationMs} ms` : '0 ms'}</span>
        </div>
        <span>
          {vectorResult?.engineUsed === 'inkvec-wasm'
            ? 'Inkvec WASM'
            : 'Motor Nativo'}
        </span>
      </div>
    </section>
  );
}
