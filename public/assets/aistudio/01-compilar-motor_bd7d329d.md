# Plano 1: compilar o Inkvec para WebAssembly (GitHub Actions)

Objetivo: gerar o motor num repositório próprio e público (ex.: `inkvec-wasm-build`). O app do AI Studio vai carregar os arquivos de lá.

Crie `.github/workflows/build.yml`:

```yaml
name: build-inkvec-wasm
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
          git push
```

## Como validar
1. Aba Actions > build-inkvec-wasm > Run workflow.
2. Conferir se `pkg/inkvec_wasm.js` e `pkg/inkvec_wasm_bg.wasm` apareceram no repositório.
3. Copiar o hash do commit gerado. A URL base será:
   `https://cdn.jsdelivr.net/gh/USUARIO/inkvec-wasm-build@HASH/pkg/`
