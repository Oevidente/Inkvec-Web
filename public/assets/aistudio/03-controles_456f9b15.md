# Plano 3: controles e comparação

Pré-requisito: Plano 2 funcionando. Não alterar a lógica de carregamento do motor.

## Controles (enviados no objeto `options`)
| Rótulo | Chave | Valores |
|---|---|---|
| Modo | `mode` | `"fast"`, `"balanced"`, `"quality"` (padrão) |
| Máximo de cores | `colors` | 1 a 4096, padrão 64 |
| Remover fundo | `no_background` | boolean |
| Preto e branco | `monochrome` | boolean |
| Mais fácil de editar | `editability` | boolean |
| SVG compacto | `minify` | boolean |
| Resolução máxima | `max_dim` | 512, 1024 (padrão), 2048 |

Chaves desconhecidas geram erro: enviar somente as da tabela.

## Interface
- Botão "Vetorizar novamente" (não refazer a cada mudança de controle).
- Comparador antes/depois com divisor deslizante, zoom e arraste.
- Fundo quadriculado para ver transparência.
- Mostrar tamanho do arquivo SVG e tempo gasto.
- Aviso curto: funciona melhor com logos, ícones e ilustrações chapadas, não com fotos.
