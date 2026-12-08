# Plano 2: app base de vetorização

Pré-requisito: Plano 1 concluído. Substituir `BASE_URL` pela URL do jsDelivr.

Stack: React + TypeScript + Vite. Tudo roda no navegador: sem backend, sem API do Gemini, a imagem não sai do computador. Não reimplementar a vetorização e não usar outra biblioteca.

## `src/inkvec.worker.ts`
```ts
const BASE_URL = "https://cdn.jsdelivr.net/gh/USUARIO/inkvec-wasm-build@HASH/pkg/";

const ready = (async () => {
  const mod = await import(/* @vite-ignore */ `${BASE_URL}inkvec_wasm.js`);
  await mod.default({ module_or_path: `${BASE_URL}inkvec_wasm_bg.wasm` });
  return mod;
})();

self.onmessage = async ({ data }) => {
  const { id, buffer, options } = data;
  try {
    const mod = await ready;
    const svg = mod.trace(new Uint8Array(buffer), JSON.stringify(options));
    self.postMessage({ id, svg });
  } catch (e) {
    self.postMessage({ id, error: String((e as Error)?.message ?? e) });
  }
};
```

## `src/App.tsx`
- Criar o worker com `new Worker(new URL("./inkvec.worker.ts", import.meta.url), { type: "module" })`.
- Upload por arrastar e soltar, clique ou colar (PNG, JPEG, WebP, GIF, BMP, TIFF).
- Opções iniciais: `{ max_dim: 1024 }`.
- Estado de carregamento com cronômetro (pode levar vários segundos). Sem porcentagem falsa.
- Mostrar original e SVG lado a lado. Exibir o SVG via `<img>` com Blob URL (não usar `innerHTML`).
- Botão "Baixar SVG" com o mesmo nome do arquivo original.
- Botão "Cancelar": `worker.terminate()` e criar um worker novo. Fazer o mesmo após qualquer erro.
- Mostrar erros em português.
- Rodapé: "Motor: Inkvec, da LogoLabs (Apache-2.0)" com link para https://github.com/logolabs/inkvec

## Como validar
Vetorizar um logo simples em PNG, baixar o SVG e abrir no Illustrator.
