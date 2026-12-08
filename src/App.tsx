import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import { TopBar } from './components/TopBar';
import { ParameterPanel } from './components/ParameterPanel';
import { CanvasStage } from './components/CanvasStage';
import { ExportPanel } from './components/ExportPanel';
import { WasmMotorView } from './components/WasmMotorView';
import { FormatsView } from './components/FormatsView';
import { SettingsModal } from './components/SettingsModal';
import { getBuiltinSamples, type BuiltinSample } from './engine/sampleGenerator';
import { buildSvgFromLayers, traceImageData } from './engine/nativeTracer';
import {
  buildInkvecOptions,
  formatSvgDownloadFilename,
  isSupportedRasterMimeOrExt,
  translateWorkerErrorToPtBr,
} from './engine/inkvecWorkerClient';
import {
  extractSvgAttributes,
  svgToEps,
  svgToPdf,
} from './engine/exporters';
import {
  extractWorkingImageData,
  loadImageElement,
  rasterizeToBlob,
  triggerDownload,
} from './engine/rasterizer';
import { APP_VERSION } from './version';
import type {
  AppTab,
  CanvasViewMode,
  EngineKind,
  InkvecConfig,
  RasterExportOptions,
  TraceOptions,
  VectorExportFormat,
  VectorResult,
} from './engine/types';

const DEFAULT_OPTIONS: TraceOptions = {
  colorMode: 'color',
  colorCount: 6,
  smoothing: 45,
  speckleFilter: 6,
  threshold: 128,
  backgroundRemoval: 'auto-corners',
  strokeWidth: 0,
  optimizePaths: true,
  mode: 'quality',
  colors: 64,
  no_background: false,
  monochrome: false,
  editability: false,
  minify: false,
  maxDim: 1024,
};

export default function App() {
  const samples = useMemo(() => getBuiltinSamples(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef<number>(0);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('vetorstudio_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [traceResolution, setTraceResolution] = useState<number>(360);
  const [inkvecConfig, setInkvecConfig] = useState<InkvecConfig>(() => {
    try {
      const saved = localStorage.getItem('vetorstudio_inkvec');
      if (saved) return JSON.parse(saved) as InkvecConfig;
    } catch {
      // Ignore storage failure
    }
    return { cdnBaseUrl: '', enabled: false };
  });
  const [activeEngine, setActiveEngine] = useState<EngineKind>(() =>
    inkvecConfig.enabled && inkvecConfig.cdnBaseUrl ? 'inkvec-wasm' : 'native'
  );

  const [activeSampleId, setActiveSampleId] = useState<string | null>(
    samples[0]?.id ?? null
  );
  const [fileName, setFileName] = useState<string>(
    samples[0] ? `${samples[0].id}.png` : 'emblema.png'
  );
  const [sourceDataUrl, setSourceDataUrl] = useState<string | null>(
    samples[0]?.dataUrl ?? null
  );
  const [uploadedSvgText, setUploadedSvgText] = useState<string | null>(null);

  const [options, setOptions] = useState<TraceOptions>(DEFAULT_OPTIONS);
  const [traceTrigger, setTraceTrigger] = useState<number>(1);
  const [hasPendingChanges, setHasPendingChanges] = useState<boolean>(false);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [hiddenHexes, setHiddenHexes] = useState<Set<string>>(new Set());
  const [vectorResult, setVectorResult] = useState<VectorResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<CanvasViewMode>('split');
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const createInkvecWorker = useCallback(() => {
    workerRef.current?.terminate();
    const w = new Worker(new URL('./inkvec.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = w;
    return w;
  }, []);

  useEffect(() => {
    createInkvecWorker();
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [createInkvecWorker]);

  // Stopwatch timer while processing
  useEffect(() => {
    if (!isProcessing) {
      setElapsedSeconds(0);
      return;
    }
    const start = performance.now();
    const interval = setInterval(() => {
      setElapsedSeconds((performance.now() - start) / 1000);
    }, 100);
    return () => clearInterval(interval);
  }, [isProcessing]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('vetorstudio_theme', theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const handleCancelProcessing = useCallback(() => {
    requestIdRef.current++;
    createInkvecWorker();
    setIsProcessing(false);
    setErrorMessage('Vetorização cancelada pelo usuário.');
  }, [createInkvecWorker]);

  // Run tracing ONLY on initial load, new file/sample, engine switch, or explicit "Vetorizar novamente"
  useEffect(() => {
    let cancelled = false;
    const reqId = ++requestIdRef.current;
    const currentOptions = optionsRef.current;

    async function processSource() {
      if (uploadedSvgText) {
        const parsed = extractSvgAttributes(uploadedSvgText);
        const layers = parsed.paths.map((p) => ({
          colorHex: p.fill,
          pathData: p.d,
          nodeCount: (p.d.match(/[MLCQ]/gi) ?? []).length,
          pathCount: 1,
        }));
        const uniqueColors = Array.from(new Set(layers.map((l) => l.colorHex)));
        if (!cancelled) {
          setVectorResult({
            svg: uploadedSvgText,
            width: parsed.width,
            height: parsed.height,
            layers,
            palette: uniqueColors.map((hex) => ({
              hex,
              r: 0,
              g: 0,
              b: 0,
              pixelCount: 0,
              percentage:
                Math.round((100 / Math.max(1, uniqueColors.length)) * 10) / 10,
            })),
            totalPaths: layers.length,
            totalNodes: layers.reduce((a, b) => a + b.nodeCount, 0),
            durationMs: 1,
            engineUsed: 'native',
          });
          setErrorMessage(null);
          setHasPendingChanges(false);
        }
        return;
      }

      if (!sourceDataUrl) return;

      setIsProcessing(true);
      setErrorMessage(null);
      setHasPendingChanges(false);

      try {
        if (activeEngine === 'inkvec-wasm') {
          const startedAt = performance.now();
          const resp = await fetch(sourceDataUrl);
          const buffer = await resp.arrayBuffer();
          if (cancelled || reqId !== requestIdRef.current) return;

          const worker = workerRef.current ?? createInkvecWorker();
          const svg = await new Promise<string>((resolve, reject) => {
            const onMessage = (e: MessageEvent) => {
              const payload = e.data as {
                id: number;
                svg?: string;
                error?: string;
              };
              if (payload.id !== reqId) return;
              cleanup();
              if (payload.error) {
                reject(new Error(payload.error));
              } else if (payload.svg) {
                resolve(payload.svg);
              } else {
                reject(new Error('Resposta vazia do motor Inkvec WASM.'));
              }
            };
            const onError = (err: ErrorEvent) => {
              cleanup();
              reject(
                new Error(err.message || 'Falha no Web Worker do Inkvec.')
              );
            };
            const cleanup = () => {
              worker.removeEventListener('message', onMessage);
              worker.removeEventListener('error', onError);
            };
            worker.addEventListener('message', onMessage);
            worker.addEventListener('error', onError);

            worker.postMessage(
              {
                id: reqId,
                buffer,
                options: buildInkvecOptions(currentOptions),
                baseUrl: inkvecConfig.cdnBaseUrl || undefined,
              },
              [buffer]
            );
          });

          if (cancelled || reqId !== requestIdRef.current) return;

          const parsed = extractSvgAttributes(svg);
          const layers = parsed.paths.map((p) => ({
            colorHex: p.fill,
            pathData: p.d,
            nodeCount: (p.d.match(/[MLCQ]/gi) ?? []).length,
            pathCount: 1,
          }));
          const uniqueColors = Array.from(
            new Set(layers.map((l) => l.colorHex))
          );

          setVectorResult({
            svg,
            width: parsed.width,
            height: parsed.height,
            layers,
            palette: uniqueColors.map((hex) => ({
              hex,
              r: 0,
              g: 0,
              b: 0,
              pixelCount: 0,
              percentage:
                Math.round((100 / Math.max(1, uniqueColors.length)) * 10) / 10,
            })),
            totalPaths: layers.length,
            totalNodes: layers.reduce((a, b) => a + b.nodeCount, 0),
            durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
            engineUsed: 'inkvec-wasm',
          });
          setIsProcessing(false);
          return;
        }

        // Native TypeScript tracer
        const img = await loadImageElement(sourceDataUrl);
        if (cancelled || reqId !== requestIdRef.current) return;

        const { data, traceWidth, traceHeight, originalWidth, originalHeight } =
          extractWorkingImageData(img, traceResolution);

        const result = traceImageData(
          data,
          traceWidth,
          traceHeight,
          currentOptions,
          originalWidth,
          originalHeight
        );

        if (!cancelled && reqId === requestIdRef.current) {
          setVectorResult(result);
        }
      } catch (err) {
        if (!cancelled && reqId === requestIdRef.current) {
          if (activeEngine === 'inkvec-wasm') {
            createInkvecWorker();
            setErrorMessage(
              translateWorkerErrorToPtBr(
                err instanceof Error ? err.message : String(err)
              )
            );
          } else {
            setErrorMessage(
              err instanceof Error
                ? err.message
                : 'Erro desconhecido ao processar a imagem.'
            );
          }
        }
      } finally {
        if (!cancelled && reqId === requestIdRef.current) {
          setIsProcessing(false);
        }
      }
    }

    const timer = setTimeout(processSource, 24);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    sourceDataUrl,
    uploadedSvgText,
    traceTrigger,
    traceResolution,
    activeEngine,
    inkvecConfig.cdnBaseUrl,
    createInkvecWorker,
  ]);

  const renderedSvg = useMemo(() => {
    if (!vectorResult) return null;
    if (activeEngine === 'inkvec-wasm' && hiddenHexes.size === 0) {
      return vectorResult.svg;
    }
    if (uploadedSvgText && hiddenHexes.size === 0) return uploadedSvgText;
    if (vectorResult.layers.length === 0) return vectorResult.svg;
    return buildSvgFromLayers(
      vectorResult.layers,
      vectorResult.width,
      vectorResult.height,
      options.strokeWidth,
      hiddenHexes
    );
  }, [
    vectorResult,
    uploadedSvgText,
    hiddenHexes,
    options.strokeWidth,
    activeEngine,
  ]);

  const handleSelectSample = useCallback((sample: BuiltinSample) => {
    setUploadedSvgText(null);
    setHiddenHexes(new Set());
    setActiveSampleId(sample.id);
    setFileName(`${sample.id}.png`);
    setSourceDataUrl(sample.dataUrl);
    setViewMode((prev) =>
      prev === 'code' || prev === 'side-by-side' ? prev : 'split'
    );
    setTraceTrigger((t) => t + 1);
  }, []);

  const handleFileUpload = useCallback((file: File) => {
    if (!isSupportedRasterMimeOrExt(file)) {
      setErrorMessage(
        'Formato de arquivo não suportado. Use PNG, JPEG, WebP, GIF, BMP, TIFF ou SVG.'
      );
      return;
    }

    setHiddenHexes(new Set());
    setActiveSampleId(null);
    setFileName(file.name || 'imagem-colada.png');

    const isSvg =
      file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (isSvg) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result ?? '');
        const blobUrl = URL.createObjectURL(
          new Blob([text], { type: 'image/svg+xml;charset=utf-8' })
        );
        setUploadedSvgText(text);
        setSourceDataUrl(blobUrl);
        setViewMode('vector');
        setActiveTab('studio');
        setTraceTrigger((t) => t + 1);
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setUploadedSvgText(null);
        setSourceDataUrl(String(reader.result ?? ''));
        setViewMode((prev) =>
          prev === 'side-by-side' ? 'side-by-side' : 'split'
        );
        setActiveTab('studio');
        setTraceTrigger((t) => t + 1);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  // Global Ctrl+V / Paste support for images
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleFileUpload(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFileUpload]);

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleToggleSwatch = (hex: string) => {
    setHiddenHexes((prev) => {
      const next = new Set(prev);
      if (next.has(hex)) next.delete(hex);
      else next.add(hex);
      return next;
    });
  };

  const handleExportVector = (format: VectorExportFormat) => {
    if (!renderedSvg) return;
    const svgFilename = formatSvgDownloadFilename(fileName);
    const baseName = svgFilename.replace(/\.svg$/i, '');
    if (format === 'svg') {
      triggerDownload(
        renderedSvg,
        svgFilename,
        'image/svg+xml;charset=utf-8'
      );
    } else if (format === 'eps') {
      const eps = svgToEps(renderedSvg);
      triggerDownload(eps, `${baseName}.eps`, 'application/postscript');
    } else {
      const pdfBytes = svgToPdf(renderedSvg);
      triggerDownload(pdfBytes, `${baseName}.pdf`, 'application/pdf');
    }
  };

  const handleExportRaster = async (exportOpts: RasterExportOptions) => {
    if (!sourceDataUrl) return;
    const baseName = fileName.replace(/\.[^.]+$/, '') || 'imagem';
    const blob = await rasterizeToBlob(renderedSvg, sourceDataUrl, exportOpts);
    triggerDownload(
      blob,
      `${baseName}-${exportOpts.width}x${exportOpts.height}.${exportOpts.format}`,
      blob.type
    );
  };

  const handleSaveInkvecConfig = (config: InkvecConfig, useWasm: boolean) => {
    setInkvecConfig(config);
    setActiveEngine(useWasm ? 'inkvec-wasm' : 'native');
    try {
      localStorage.setItem('vetorstudio_inkvec', JSON.stringify(config));
    } catch {
      // Ignore storage error
    }
  };

  return (
    <div
      className="min-h-screen lg:h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDraggingOver) setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFileUpload(file);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/tiff,image/svg+xml,.svg,.tif,.tiff"
        className="hidden"
        aria-label="Selecionar arquivo de imagem"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileUpload(file);
          e.target.value = '';
        }}
      />

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setSettingsOpen(true)}
        onTriggerImport={handleTriggerUpload}
      />

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Navegação móvel"
        className="md:hidden flex items-center justify-around border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-medium shrink-0"
      >
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className={`px-2.5 py-1 rounded-md ${
            activeTab === 'studio'
              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Estúdio
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('wasm')}
          className={`px-2.5 py-1 rounded-md ${
            activeTab === 'wasm'
              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Motor WASM
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('about')}
          className={`px-2.5 py-1 rounded-md ${
            activeTab === 'about'
              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Formatos
        </button>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="px-2.5 py-1 rounded-md text-slate-600 dark:text-slate-400"
        >
          Configurações
        </button>
      </nav>

      {activeTab === 'studio' && (
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row">
          <div className="order-2 lg:order-1 lg:flex lg:min-h-0 lg:shrink-0">
            <ParameterPanel
              samples={samples}
              activeSampleId={activeSampleId}
              isSvgSource={Boolean(uploadedSvgText)}
              fileName={fileName}
              activeEngine={activeEngine}
              onChangeEngine={setActiveEngine}
              options={options}
              palette={vectorResult?.palette ?? []}
              hiddenHexes={hiddenHexes}
              hasPendingChanges={hasPendingChanges}
              isProcessing={isProcessing}
              onSelectSample={handleSelectSample}
              onTriggerUpload={handleTriggerUpload}
              onChangeOptions={(next) => {
                setOptions((prev) => ({ ...prev, ...next }));
                setHasPendingChanges(true);
              }}
              onResetOptions={() => {
                setOptions(DEFAULT_OPTIONS);
                setHiddenHexes(new Set());
                setHasPendingChanges(true);
              }}
              onRevectorize={() => setTraceTrigger((t) => t + 1)}
              onToggleSwatch={handleToggleSwatch}
            />
          </div>

          <div className="order-1 lg:order-2 flex-1 min-w-0 min-h-0 flex flex-col">
            <CanvasStage
              originalDataUrl={sourceDataUrl}
              vectorResult={vectorResult}
              renderedSvg={renderedSvg}
              isProcessing={isProcessing}
              elapsedSeconds={elapsedSeconds}
              errorMessage={errorMessage}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              onCancelProcessing={handleCancelProcessing}
              onFallbackToNative={() => {
                setErrorMessage(null);
                setActiveEngine('native');
              }}
              onOpenWasmTab={() => setActiveTab('wasm')}
              isSvgSource={Boolean(uploadedSvgText)}
              isDraggingOver={isDraggingOver}
            />
          </div>

          <div className="order-3 lg:flex lg:min-h-0 lg:shrink-0">
            <ExportPanel
              baseWidth={vectorResult?.width ?? 512}
              baseHeight={vectorResult?.height ?? 512}
              hasVector={Boolean(renderedSvg)}
              onExportVector={handleExportVector}
              onExportRaster={handleExportRaster}
            />
          </div>
        </main>
      )}

      {activeTab === 'wasm' && (
        <WasmMotorView
          activeEngine={activeEngine}
          inkvecConfig={inkvecConfig}
          onSaveConfig={handleSaveInkvecConfig}
          onReturnStudio={() => setActiveTab('studio')}
        />
      )}

      {activeTab === 'about' && (
        <FormatsView onReturnStudio={() => setActiveTab('studio')} />
      )}

      {/* Quiet Attribution Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 lg:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0">
        <div className="flex items-center gap-2">
          <span>Motor: Inkvec, da LogoLabs (Apache-2.0)</span>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/logolabs/inkvec"
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            github.com/logolabs/inkvec
          </a>
        </div>
        <span className="font-mono tabular-nums">v{APP_VERSION}</span>
      </footer>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        traceResolution={traceResolution}
        onChangeTraceResolution={setTraceResolution}
        activeEngine={activeEngine}
        inkvecConfig={inkvecConfig}
        onOpenWasmTab={() => setActiveTab('wasm')}
      />
    </div>
  );
}
