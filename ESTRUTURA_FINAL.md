# Estrutura do projeto

```text
app/
├── assets/css/main.css
├── pages/
│   ├── index.vue
│   └── historico.vue
├── app.config.ts
└── app.vue

public/
└── LOGO SEC. SAUDE.png

server/api/
└── historico.get.ts

nitro.config.ts
nuxt.config.ts
package.json
pnpm-lock.yaml
wrangler.toml
```

## Responsabilidades

- `app/pages/index.vue`: painel de indicadores e feedbacks recentes.
- `app/pages/historico.vue`: redireciona links antigos para o painel unificado.
- `server/api/historico.get.ts`: leitura dos registros no banco D1.
- `public/`: identidade visual usada pela interface.
- `wrangler.toml`: diretório de saída e conexão do binding `DB` ao D1.

## Rotas

| Rota | Descrição |
|---|---|
| `/` | Visão geral e tabela pesquisável na mesma tela |
| `/historico` | Redireciona para o painel unificado |
| `/api/historico` | Dados do histórico em JSON |

## Publicação

No Cloudflare Pages, use `pnpm run build` como comando de build e `dist` como diretório de saída. O binding D1 deve se chamar `DB` e apontar para o banco que contém a tabela `feedbacks`.
