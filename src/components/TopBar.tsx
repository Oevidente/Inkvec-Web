import { Upload } from 'lucide-react';
import { APP_NAME } from '../version';
import type { AppTab } from '../engine/types';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
  onTriggerImport: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenSettings,
  onTriggerImport,
}: TopBarProps) {
  return (
    <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 lg:px-6 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single-line Brand Wordmark */}
      <a
        href="#studio"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('studio');
        }}
        className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
      >
        <span
          aria-hidden="true"
          className="w-6 h-6 rounded bg-blue-600 text-white flex items-center justify-center text-xs font-bold"
        >
          V
        </span>
        <span>{APP_NAME}</span>
      </a>

      {/* Zone 2: Concise single-line navigation links */}
      <nav
        aria-label="Navegação principal"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
            activeTab === 'studio'
              ? 'border-blue-600 text-slate-900 dark:text-white'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Estúdio
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('wasm')}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
            activeTab === 'wasm'
              ? 'border-blue-600 text-slate-900 dark:text-white'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Motor WASM
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('about')}
          className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
            activeTab === 'about'
              ? 'border-blue-600 text-slate-900 dark:text-white'
              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          Formatos
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
        >
          Configurações
        </button>
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onTriggerImport}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Importar Imagem</span>
        </button>
      </div>
    </header>
  );
}
