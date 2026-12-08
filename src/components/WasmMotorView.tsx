import { useState } from 'react';
import { Check, Copy, AlertCircle, CheckCircle2, Cpu } from 'lucide-react';
import { loadInkvecEngine, normalizeCdnBaseUrl } from '../engine/inkvecLoader';
import type { EngineKind, InkvecConfig } from '../engine/types';

interface WasmMotorViewProps {
  activeEngine: EngineKind;
  inkvecConfig: InkvecConfig;
  onSaveConfig: (config: InkvecConfig, useWasm: boolean) => void;
  onReturnStudio: () => void;
}

const WORKFLOW_YAML = `name: build-inkvec-wasm
on: workflow_dispatch
permissions:
  contents: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/checkout@v4
        with:
          repository: logolabs/inkvec
          ref: 063398552190e9e8a1077338d6cbc4e902c387ed
          path: inkvec
      - uses: dtolnay/rust-toolchain@stable
        with:
          targets: wasm32-unknown-unknown
      - uses: taiki-e/install-action@v2
        with:
          tool: wasm-pack
      - name: Compilar
        working-directory: inkvec
        run: wasm-pack build crates/inkvec-wasm --target web --release --out-dir "$GITHUB_WORKSPACE/pkg"
      - name: Publicar
        run: |
          rm -f pkg/.gitignore
          cp inkvec/LICENSE inkvec/NOTICE pkg/
          rm -rf inkvec
          git config user.name github-actions
          git config user.email github-actions@users.noreply.github.com
          git add pkg
          git commit -m "build inkvec wasm" || exit 0
          git push`;

export function WasmMotorView({
  activeEngine,
  inkvecConfig,
  onSaveConfig,
  onReturnStudio,
}: WasmMotorViewProps) {
  const [urlInput, setUrlInput] = useState(
    inkvecConfig.cdnBaseUrl ||
      'https://cdn.jsdelivr.net/gh/USUARIO/inkvec-wasm-build@HASH/pkg/'
  );
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [copiedYaml, setCopiedYaml] = useState(false);

  const handleTestAndEnable = async () => {
    setTesting(true);
    setStatusMsg(null);
    const normalized = normalizeCdnBaseUrl(urlInput);
    if (normalized.includes('USUARIO') || normalized.includes('@HASH/')) {
      setTesting(false);
      setStatusMsg({
        ok: false,
        text: 'Substitua USUARIO e HASH pela URL real gerada no GitHub Actions (Plano 1).',
      });
      return;
    }
    const res = await loadInkvecEngine(normalized);
    setTesting(false);
    setStatusMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      onSaveConfig({ cdnBaseUrl: normalized, enabled: true }, true);
    }
  };

  const handleUseNative = () => {
    onSaveConfig({ ...inkvecConfig, enabled: false }, false);
    setStatusMsg({
      ok: true,
      text: 'Motor Nativo TypeScript reativado no Estúdio.',
    });
  };

  const handleCopyYaml = async () => {
    try {
      await navigator.clipboard.writeText(WORKFLOW_YAML);
      setCopiedYaml(true);
      setTimeout(() => setCopiedYaml(false), 1800);
    } catch {
      // Ignore clipboard denial
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6 lg:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Motor de Vetorização WebAssembly (Inkvec)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
              Conecte o módulo{' '}
              <code className="font-mono text-xs bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                inkvec-wasm
              </code>{' '}
              executado via Web Worker (<code className="font-mono text-xs">src/inkvec.worker.ts</code>), ou utilize o motor nativo integrado para funcionamento imediato offline.
            </p>
          </div>
          <button
            type="button"
            onClick={onReturnStudio}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Voltar ao Estúdio
          </button>
        </div>

        {/* Active Engine Connection Form */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Cpu
                className="w-5 h-5 text-blue-600 dark:text-blue-400"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Conexão com Pacote Inkvec WASM (CDN)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Motor ativo no momento:{' '}
                  <strong className="text-slate-900 dark:text-slate-200">
                    {activeEngine === 'inkvec-wasm'
                      ? 'Inkvec WebAssembly (Worker)'
                      : 'Motor Nativo TypeScript'}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="inkvec-cdn-url"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              URL Base do Pacote (jsDelivr / GitHub)
            </label>
            <input
              id="inkvec-cdn-url"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://cdn.jsdelivr.net/gh/USUARIO/inkvec-wasm-build@HASH/pkg/"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-600"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              A URL deve apontar para o diretório contendo{' '}
              <code className="font-mono">inkvec_wasm.js</code> e{' '}
              <code className="font-mono">inkvec_wasm_bg.wasm</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={testing}
              onClick={handleTestAndEnable}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {testing
                ? 'Validando módulo WASM...'
                : 'Carregar e Ativar Inkvec WASM'}
            </button>
            <button
              type="button"
              onClick={handleUseNative}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors whitespace-nowrap"
            >
              Usar Motor Nativo Integrado
            </button>
          </div>

          {statusMsg && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                statusMsg.ok
                  ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
              }`}
            >
              {statusMsg.ok ? (
                <CheckCircle2
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}
        </section>

        {/* Compilation Workflow Guide */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Guia de Compilação via GitHub Actions (.github/workflows/build.yml)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Execute o workflow manualmente na aba Actions para publicar a pasta{' '}
                <code className="font-mono">pkg/</code> sem custo de servidor.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyYaml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {copiedYaml ? (
                <>
                  <Check
                    className="w-3.5 h-3.5 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar YAML</span>
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-4 text-xs font-mono leading-relaxed">
            {WORKFLOW_YAML}
          </pre>

          <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-400 pt-1">
            <li>
              Confirme que o arquivo está exatamente em{' '}
              <code className="font-mono">.github/workflows/build.yml</code> na branch padrão (geralmente{' '}
              <code className="font-mono">main</code>).
            </li>
            <li>
              Caso a aba Actions esteja desativada, libere em{' '}
              <strong>Settings &gt; Actions &gt; General &gt; Allow all actions</strong>.
            </li>
            <li>
              Acesse a aba <strong>Actions &gt; build-inkvec-wasm</strong> na lateral esquerda e clique em{' '}
              <strong>Run workflow</strong> (esse workflow é manual).
            </li>
            <li>
              Confirme que <code className="font-mono">pkg/inkvec_wasm.js</code> e{' '}
              <code className="font-mono">pkg/inkvec_wasm_bg.wasm</code> foram gerados no commit.
            </li>
            <li>
              Copie o hash do commit e informe a URL{' '}
              <code className="font-mono">
                https://cdn.jsdelivr.net/gh/USUARIO/inkvec-wasm-build@HASH/pkg/
              </code>{' '}
              acima.
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
