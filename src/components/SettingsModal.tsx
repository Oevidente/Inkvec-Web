import { X, Sun, Moon, Cpu } from 'lucide-react';
import { APP_BUILD_DATE, APP_NAME, APP_VERSION } from '../version';
import type { EngineKind, InkvecConfig } from '../engine/types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
  onChangeTheme: (theme: 'light' | 'dark') => void;
  traceResolution: number;
  onChangeTraceResolution: (dim: number) => void;
  activeEngine: EngineKind;
  inkvecConfig: InkvecConfig;
  onOpenWasmTab: () => void;
}

export function SettingsModal({
  open,
  onClose,
  theme,
  onChangeTheme,
  traceResolution,
  onChangeTraceResolution,
  activeEngine,
  inkvecConfig,
  onOpenWasmTab,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="settings-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Configurações do Aplicativo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Explicit App Version Block */}
          <section className="pb-5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              Versão do Aplicativo
            </h3>
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {APP_NAME}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Processamento 100% local no navegador · Sem IA ou custos externos
                </p>
              </div>
              <div className="text-right font-mono tabular-nums whitespace-nowrap shrink-0">
                <p
                  data-testid="app-version"
                  className="text-sm font-semibold text-blue-600 dark:text-blue-400"
                >
                  v{APP_VERSION}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Build {APP_BUILD_DATE}
                </p>
              </div>
            </div>
          </section>

          {/* Theme Switcher */}
          <section className="pb-5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
              Aparência da Prancheta
            </h3>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tema Claro</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tema Escuro</span>
              </button>
            </div>
          </section>

          {/* Trace Working Resolution */}
          <section className="pb-5 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="trace-res-select"
                className="text-xs font-semibold text-slate-500 dark:text-slate-400"
              >
                Precisão Interna de Rastreamento
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {traceResolution} px
              </span>
            </div>
            <select
              id="trace-res-select"
              value={traceResolution}
              onChange={(e) => onChangeTraceResolution(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-600"
            >
              <option value={256}>256 px — Resposta instantânea</option>
              <option value={360}>360 px — Equilibrado (Padrão)</option>
              <option value={512}>512 px — Alta precisão de detalhes</option>
            </select>
          </section>

          {/* Engine Summary */}
          <section className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Cpu
                className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Motor de Vetorização Ativo
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeEngine === 'inkvec-wasm' && inkvecConfig.enabled
                    ? 'Inkvec WebAssembly (CDN externo)'
                    : 'Motor Nativo TypeScript (Offline)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWasmTab();
              }}
              className="px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Configurar Motor
            </button>
          </section>
        </div>

        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
}
