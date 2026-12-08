const DEFAULT_BASE_URL =
  'https://cdn.jsdelivr.net/gh/USUARIO/inkvec-wasm-build@HASH/pkg/';

interface InkvecWasmModule {
  default: (initArg: { module_or_path: string }) => Promise<unknown>;
  trace: (bytes: Uint8Array, optionsJson: string) => string;
}

let loadedBaseUrl = '';
let readyPromise: Promise<InkvecWasmModule> | null = null;

function ensureReady(baseUrl: string): Promise<InkvecWasmModule> {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  if (!readyPromise || loadedBaseUrl !== normalized) {
    loadedBaseUrl = normalized;
    readyPromise = (async () => {
      if (
        normalized.includes('USUARIO') ||
        normalized.includes('@HASH/')
      ) {
        throw new Error(
          'URL do motor Inkvec WASM ainda não configurada. Substitua USUARIO e HASH pela URL do jsDelivr na aba Motor WASM.'
        );
      }
      const mod = (await import(
        /* @vite-ignore */ `${normalized}inkvec_wasm.js`
      )) as InkvecWasmModule;
      await mod.default({
        module_or_path: `${normalized}inkvec_wasm_bg.wasm`,
      });
      return mod;
    })();
  }
  return readyPromise;
}

self.onmessage = async (event: MessageEvent) => {
  const { id, buffer, options, baseUrl } = event.data as {
    id: number;
    buffer: ArrayBuffer;
    options: { max_dim: number };
    baseUrl?: string;
  };

  try {
    const mod = await ensureReady(baseUrl || DEFAULT_BASE_URL);
    const svg = mod.trace(new Uint8Array(buffer), JSON.stringify(options));
    self.postMessage({ id, svg });
  } catch (err) {
    readyPromise = null;
    self.postMessage({
      id,
      error: String((err as Error)?.message ?? err),
    });
  }
};
