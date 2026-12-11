# Acompanhamento de Feedbacks PMDM

Painel interno para consultar, acompanhar e analisar os feedbacks registrados no sistema.

## Funcionalidades

- Visão geral com total de registros, nota média, volume dos últimos 30 dias e unidades participantes.
- Tabela completa e pesquisável abaixo da visão geral, com atualização automática.
- Marcação dos feedbacks como lidos e geração de relatório para impressão ou PDF.
- Endpoint `GET /api/historico` para consulta dos registros.

## Executar localmente

Requisitos: Node.js e Corepack habilitado.

```bash
corepack pnpm install
corepack pnpm dev
```

O painel fica disponível em `http://localhost:3000`.

## Verificações e build

```bash
corepack pnpm run lint
corepack pnpm run typecheck
corepack pnpm run build
```

O build de produção é gerado na pasta `dist`.

## Cloudflare Pages e D1

Use estas configurações de build no Cloudflare Pages:

- Comando: `pnpm run build`
- Diretório de saída: `dist`
- Branch de produção: `main`

O binding do banco é `DB` e está definido em `wrangler.toml`. O nome e o ID configurados ali precisam corresponder ao banco D1 que contém a tabela `feedbacks`. A tabela deve conter as colunas consultadas pelo endpoint: `id`, `tipo`, `regiao`, `unidade`, `nota`, `descricao` e `created_at`.

## Principais arquivos

- `app/pages/index.vue`: visão geral e tabela do histórico na mesma tela.
- `app/pages/historico.vue`: redirecionamento para o painel unificado, para links antigos.
- `server/api/historico.get.ts`: endpoint de leitura dos feedbacks.
- `wrangler.toml`: saída do build e binding D1.
