interface FormatsViewProps {
  onReturnStudio: () => void;
}

const FORMAT_ROWS = [
  {
    format: 'SVG',
    kind: 'Vetorial',
    transparency: 'Sim',
    maxRes: 'Escala infinita',
    useCase: 'Web, Figma, Illustrator, ícones e logotipos editáveis',
  },
  {
    format: 'PDF (1.4)',
    kind: 'Vetorial',
    transparency: 'Sim (Camadas)',
    maxRes: 'Escala infinita',
    useCase: 'Impressão gráfica, catálogos e revisão editorial',
  },
  {
    format: 'EPS (Nível 2)',
    kind: 'Vetorial',
    transparency: 'Recorte de caminho',
    maxRes: 'Escala infinita',
    useCase: 'Plotters de recorte, serigrafia, CorelDRAW e bordado',
  },
  {
    format: 'PNG',
    kind: 'Raster (Sem perdas)',
    transparency: 'Sim (Canal Alfa)',
    maxRes: 'Até 8192 × 8192 px',
    useCase: 'Interfaces digitais, apresentações e overlays transparentes',
  },
  {
    format: 'WebP',
    kind: 'Raster (Moderno)',
    transparency: 'Sim (Canal Alfa)',
    maxRes: 'Até 8192 × 8192 px',
    useCase: 'Publicação web leve com alta nitidez',
  },
  {
    format: 'JPEG',
    kind: 'Raster (Comprimido)',
    transparency: 'Não (Fundo sólido)',
    maxRes: 'Até 8192 × 8192 px',
    useCase: 'Fotografias, pré-visualizações leves e envio rápido',
  },
];

export function FormatsView({ onReturnStudio }: FormatsViewProps) {
  return (
    <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-6 lg:p-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Formatos Suportados &amp; Guia de Exportação
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
              Todas as conversões vetoriais e rasterizações em alta resolução são executadas localmente no seu navegador, sem envio para servidores externos.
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

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Formato</th>
                <th className="py-3 px-4">Natureza</th>
                <th className="py-3 px-4">Transparência</th>
                <th className="py-3 px-4">Resolução</th>
                <th className="py-3 px-4">Indicação Principal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {FORMAT_ROWS.map((row) => (
                <tr
                  key={row.format}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {row.format}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {row.kind}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {row.transparency}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {row.maxRes}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                    {row.useCase}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
