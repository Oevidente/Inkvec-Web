import { Upload, Eye, EyeOff, RotateCcw, RefreshCw } from 'lucide-react';
import type {
  BackgroundRemovalMode,
  ColorMode,
  EngineKind,
  InkvecMode,
  PaletteSwatch,
  TraceOptions,
} from '../engine/types';
import type { BuiltinSample } from '../engine/sampleGenerator';

interface ParameterPanelProps {
  samples: BuiltinSample[];
  activeSampleId: string | null;
  isSvgSource: boolean;
  fileName: string;
  activeEngine: EngineKind;
  onChangeEngine: (engine: EngineKind) => void;
  options: TraceOptions;
  palette: PaletteSwatch[];
  hiddenHexes: Set<string>;
  hasPendingChanges: boolean;
  isProcessing: boolean;
  onSelectSample: (sample: BuiltinSample) => void;
  onTriggerUpload: () => void;
  onChangeOptions: (next: Partial<TraceOptions>) => void;
  onResetOptions: () => void;
  onRevectorize: () => void;
  onToggleSwatch: (hex: string) => void;
}

export function ParameterPanel({
  samples,
  activeSampleId,
  isSvgSource,
  fileName,
  activeEngine,
  onChangeEngine,
  options,
  palette,
  hiddenHexes,
  hasPendingChanges,
  isProcessing,
  onSelectSample,
  onTriggerUpload,
  onChangeOptions,
  onResetOptions,
  onRevectorize,
  onToggleSwatch,
}: ParameterPanelProps) {
  return (
    <aside
      aria-label="Parâmetros de entrada e vetorização"
      className="w-full lg:w-[300px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 lg:overflow-y-auto"
    >
      {/* Source & Samples */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Arquivo de Origem
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
            {fileName}
          </span>
        </div>

        <button
          type="button"
          onClick={onTriggerUpload}
          className="w-full flex flex-col items-center justify-center gap-1 py-2.5 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/50 hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Upload
              className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400"
              aria-hidden="true"
            />
            <span>Enviar, arrastar ou colar (Ctrl+V)</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
            PNG, JPEG, WebP, GIF, BMP, TIFF, SVG
          </span>
        </button>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Funciona melhor com logos, ícones e ilustrações chapadas, não com fotos.
        </p>

        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            Amostras Integradas
          </p>
          <div className="grid grid-cols-2 gap-2">
            {samples.map((sample) => {
              const selected = activeSampleId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onSelectSample(sample)}
                  className={`flex items-center gap-2 p-1.5 rounded-lg border text-left transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <img
                    src={sample.dataUrl}
                    alt={sample.name}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-tight line-clamp-2">
                    {sample.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Vectorization Parameters */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Parâmetros de Vetorização
          </h2>
          {!isSvgSource && (
            <button
              type="button"
              onClick={onResetOptions}
              aria-label="Restaurar parâmetros padrão"
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Restaurar</span>
            </button>
          )}
        </div>

        {/* Engine Switcher */}
        {!isSvgSource && (
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Motor de Vetorização
            </span>
            <div
              role="group"
              aria-label="Selecionar motor de vetorização"
              className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              <button
                type="button"
                onClick={() => onChangeEngine('native')}
                className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeEngine === 'native'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Nativo (Rápido)
              </button>
              <button
                type="button"
                onClick={() => onChangeEngine('inkvec-wasm')}
                className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeEngine === 'inkvec-wasm'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Inkvec WASM
              </button>
            </div>
          </div>
        )}

        {isSvgSource ? (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Arquivo SVG vetorial carregado diretamente. Os caminhos originais estão preservados para inspeção, conversão em PDF/EPS ou rasterização em alta resolução.
          </div>
        ) : activeEngine === 'inkvec-wasm' ? (
          <div className="space-y-3.5">
            {/* Modo: fast, balanced, quality */}
            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Modo
              </span>
              <div
                role="group"
                aria-label="Modo de vetorização"
                className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                {(
                  [
                    { id: 'fast', label: 'Rápido' },
                    { id: 'balanced', label: 'Equilibrado' },
                    { id: 'quality', label: 'Qualidade' },
                  ] as Array<{ id: InkvecMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeOptions({ mode: m.id })}
                    className={`py-1.5 px-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      options.mode === m.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Máximo de cores: 1..4096 */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label
                  htmlFor="inkvec-colors-input"
                  className="font-medium text-slate-600 dark:text-slate-400"
                >
                  Máximo de cores
                </label>
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {options.colors}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="inkvec-colors-slider"
                  aria-label="Controle deslizante de máximo de cores"
                  type="range"
                  min={1}
                  max={256}
                  value={Math.min(256, options.colors)}
                  onChange={(e) =>
                    onChangeOptions({ colors: Number(e.target.value) })
                  }
                  className="flex-1 accent-blue-600"
                />
                <input
                  id="inkvec-colors-input"
                  type="number"
                  min={1}
                  max={4096}
                  value={options.colors}
                  onChange={(e) =>
                    onChangeOptions({
                      colors: Math.max(
                        1,
                        Math.min(4096, Number(e.target.value) || 1)
                      ),
                    })
                  }
                  className="w-16 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Boolean Flags */}
            <div className="space-y-2 pt-0.5">
              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Remover fundo</span>
                <input
                  type="checkbox"
                  checked={options.no_background}
                  onChange={(e) =>
                    onChangeOptions({ no_background: e.target.checked })
                  }
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Preto e branco</span>
                <input
                  type="checkbox"
                  checked={options.monochrome}
                  onChange={(e) =>
                    onChangeOptions({ monochrome: e.target.checked })
                  }
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>Mais fácil de editar</span>
                <input
                  type="checkbox"
                  checked={options.editability}
                  onChange={(e) =>
                    onChangeOptions({ editability: e.target.checked })
                  }
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <span>SVG compacto</span>
                <input
                  type="checkbox"
                  checked={options.minify}
                  onChange={(e) =>
                    onChangeOptions({ minify: e.target.checked })
                  }
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>
            </div>

            {/* Resolução máxima: 512, 1024, 2048 */}
            <div>
              <label
                htmlFor="inkvec-max-dim"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Resolução máxima
              </label>
              <select
                id="inkvec-max-dim"
                value={options.maxDim}
                onChange={(e) =>
                  onChangeOptions({
                    maxDim: Number(e.target.value) as 512 | 1024 | 2048,
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-600"
              >
                <option value={512}>512 px</option>
                <option value={1024}>1024 px (Padrão)</option>
                <option value={2048}>2048 px</option>
              </select>
            </div>
          </div>
        ) : (
          <>
            {/* Color Mode Segmented Control */}
            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Modo de Cor
              </span>
              <div
                role="group"
                aria-label="Modo de cor"
                className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                {(
                  [
                    { id: 'color', label: 'Colorido' },
                    { id: 'monochrome', label: 'P&B' },
                    { id: 'grayscale', label: 'Cinza' },
                  ] as Array<{ id: ColorMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeOptions({ colorMode: mode.id })}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      options.colorMode === mode.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Count or Threshold */}
            {options.colorMode === 'monochrome' ? (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label
                    htmlFor="threshold-slider"
                    className="font-medium text-slate-600 dark:text-slate-400"
                  >
                    Limiar Preto &amp; Branco
                  </label>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {options.threshold}
                  </span>
                </div>
                <input
                  id="threshold-slider"
                  type="range"
                  min={20}
                  max={235}
                  value={options.threshold}
                  onChange={(e) =>
                    onChangeOptions({ threshold: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label
                    htmlFor="colors-slider"
                    className="font-medium text-slate-600 dark:text-slate-400"
                  >
                    Quantidade de Cores
                  </label>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {options.colorCount}
                  </span>
                </div>
                <input
                  id="colors-slider"
                  type="range"
                  min={2}
                  max={24}
                  value={options.colorCount}
                  onChange={(e) =>
                    onChangeOptions({ colorCount: Number(e.target.value) })
                  }
                  className="w-full accent-blue-600"
                />
              </div>
            )}

            {/* Curve Smoothing */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label
                  htmlFor="smoothing-slider"
                  className="font-medium text-slate-600 dark:text-slate-400"
                >
                  Suavização de Curvas
                </label>
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {options.smoothing}%
                </span>
              </div>
              <input
                id="smoothing-slider"
                type="range"
                min={0}
                max={100}
                value={options.smoothing}
                onChange={(e) =>
                  onChangeOptions({ smoothing: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            {/* Speckle Filter */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label
                  htmlFor="speckle-slider"
                  className="font-medium text-slate-600 dark:text-slate-400"
                >
                  Filtro de Ruído (Área mín.)
                </label>
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {options.speckleFilter} px²
                </span>
              </div>
              <input
                id="speckle-slider"
                type="range"
                min={0}
                max={64}
                value={options.speckleFilter}
                onChange={(e) =>
                  onChangeOptions({ speckleFilter: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            {/* Stroke Width */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label
                  htmlFor="stroke-slider"
                  className="font-medium text-slate-600 dark:text-slate-400"
                >
                  Contorno de Sobreposição
                </label>
                <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                  {options.strokeWidth.toFixed(1)} px
                </span>
              </div>
              <input
                id="stroke-slider"
                type="range"
                min={0}
                max={3}
                step={0.5}
                value={options.strokeWidth}
                onChange={(e) =>
                  onChangeOptions({ strokeWidth: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>

            {/* Background Removal */}
            <div>
              <label
                htmlFor="bg-removal-select"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Remoção de Fundo
              </label>
              <select
                id="bg-removal-select"
                value={options.backgroundRemoval}
                onChange={(e) =>
                  onChangeOptions({
                    backgroundRemoval: e.target.value as BackgroundRemovalMode,
                  })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-600"
              >
                <option value="auto-corners">Automático (Cantos da imagem)</option>
                <option value="white">Remover fundo branco</option>
                <option value="none">Manter todas as cores</option>
              </select>
            </div>
          </>
        )}

        {/* Explicit Re-vectorize Action Button */}
        {!isSvgSource && (
          <div className="pt-1 space-y-1.5">
            <button
              type="button"
              disabled={isProcessing}
              onClick={onRevectorize}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                hasPendingChanges
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
              } disabled:opacity-45`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Vetorizar novamente</span>
            </button>
            {hasPendingChanges && !isProcessing && (
              <p className="text-[11px] text-blue-600 dark:text-blue-400 text-center">
                Parâmetros alterados — clique para aplicar.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Extracted Palette Inspector */}
      {palette.length > 0 && (
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Camadas de Cor
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {palette.length} cores
            </span>
          </div>

          <div className="space-y-1">
            {palette.map((swatch) => {
              const hidden = hiddenHexes.has(swatch.hex);
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => onToggleSwatch(swatch.hex)}
                  aria-label={`${hidden ? 'Mostrar' : 'Ocultar'} cor ${swatch.hex}`}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-xs transition-colors ${
                    hidden
                      ? 'opacity-45 bg-slate-50 dark:bg-slate-950'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-4 h-4 rounded border border-slate-300 dark:border-slate-700 shrink-0"
                      style={{ backgroundColor: swatch.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-mono uppercase text-slate-700 dark:text-slate-300">
                      {swatch.hex}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {swatch.percentage}%
                    </span>
                    {hidden ? (
                      <EyeOff
                        className="w-3.5 h-3.5 text-slate-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Eye
                        className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
