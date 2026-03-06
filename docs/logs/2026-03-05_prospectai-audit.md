# ProspectAI — Relatório de Auditoria Técnica Consolidado

> Data: 2026-03-05
> Projeto: `E:\Backup_HD\code\ProspectAI`
> Auditor: AIOS Brownfield Discovery Pipeline

---

## Sumário Executivo

| Fase | Score (1-10) | Principal Achado |
|------|-------------|-----------------|
| Fase 1: Arquitetura | 6/10 | Chave API exposta no cliente + modelo Gemini inexistente |
| Fase 2: Dados | 4/10 | Sem persistencia + credenciais Supabase inuteis no .env |
| Fase 3: Frontend/UX | 7/10 | UI solida, mas bugs de UX criticos |
| **Consolidado** | **6/10** | App funcional em dev, com 2 bugs que quebram producao |

---

## Fase 1: Arquitetura do Sistema

### Stack Detectado

| Camada | Tecnologia | Versao |
|--------|-----------|--------|
| Framework | Next.js | 15.4.9 |
| UI | React | 19.2.1 |
| Linguagem | TypeScript | 5.9.3 (strict: true) |
| Estilo | Tailwind CSS | 4.1.11 |
| Componentes UI | Radix UI + CVA (shadcn pattern) | - |
| AI | Google Gemini (@google/genai) | 1.17.0 |
| Animacoes | motion | 12.23.24 |
| Deploy | Vercel (standalone) | - |

### Estrutura de Pastas

```
ProspectAI/
├── app/
│   ├── layout.tsx          (RootLayout, metadata, Inter font)
│   ├── page.tsx            (Home — logica de estado + fluxo search/results/detail)
│   └── globals.css
├── components/
│   ├── SearchForm.tsx      (formulario de busca)
│   ├── ResultsList.tsx     (lista dual-view card/tabela)
│   ├── LeadDetail.tsx      (detalhe do lead + relatorio IA)
│   └── ui/
│       ├── button.tsx
│       ├── input.tsx
│       └── textarea.tsx
├── hooks/
│   └── use-mobile.ts
├── lib/
│   ├── constants.ts        (BRAZILIAN_STATES)
│   └── utils.ts            (cn helper)
└── types/
    └── index.ts            (Lead, SearchParams)
```

### Debitos Arquiteturais

| ID | Area | Descricao | Severidade |
|----|------|-----------|-----------|
| A1 | Seguranca | Chave Gemini exposta no cliente via `NEXT_PUBLIC_GEMINI_API_KEY`. Visivel em DevTools por qualquer usuario. Chamadas deveriam usar API Route server-side | P0 |
| A2 | Bug | `LeadDetail.tsx:74` usa modelo `gemini-3.1-pro-preview` que nao existe. 100% dos relatorios de lead falham em producao com erro de modelo invalido | P0 |
| A3 | Build | `next.config.ts: eslint.ignoreDuringBuilds: true` — ESLint desativado no build. Erros nao bloqueiam deploy | P1 |
| A4 | Dependencias | `@hookform/resolvers` instalado sem `react-hook-form`. Dependencia sem par, adiciona bundle desnecessario | P1 |
| A5 | Dependencias | `firebase-tools` como devDependency sem uso no projeto (deploy via Vercel) | P2 |
| A6 | Config | Dois arquivos ESLint conflitantes: `.eslintrc.json` E `eslint.config.mjs`. ESLint 9 usa apenas `eslint.config.*` | P2 |
| A7 | Metadata | `package.json name: "ai-studio-applet"` — nome interno do Google AI Studio nao atualizado | P2 |
| A8 | Qualidade | Zero testes no projeto | P2 |
| A9 | Config | `DISABLE_HMR` no `next.config.ts` e dois arquivos ESLint — artefatos do Google AI Studio nao removidos | P3 |

---

## Fase 2: Auditoria de Dados

### Banco de Dados

**NENHUM BANCO DE DADOS DETECTADO.**

O projeto e 100% stateless. Toda interacao e perdida ao recarregar a pagina.

**Nota sobre `.env`:** O arquivo contem credenciais Supabase (URL, anon key, service_role key) que nao sao utilizadas por NENHUM arquivo do projeto. Foram copiadas de outro projeto (Lumina Festival) por engano e nao tem funcao aqui.

### Fluxo de Dados Atual

```
Usuario preenche SearchForm
    -> page.tsx handleSearch()
    -> GoogleGenAI({ apiKey: NEXT_PUBLIC_GEMINI_API_KEY })  [EXPOSTO NO BROWSER]
    -> gemini-2.5-flash + googleMaps tool
    -> JSON.parse(text) sem validacao
    -> setResults([...leads])
    -> Lead selecionado -> LeadDetail
    -> GoogleGenAI novamente [MESMA CHAVE]
    -> gemini-3.1-pro-preview [MODELO INEXISTENTE]
    -> Relatorio em Markdown
    -> FIM DE SESSAO: tudo perdido
```

### Debitos de Dados

| ID | Area | Descricao | Severidade |
|----|------|-----------|-----------|
| D1 | Seguranca | `NEXT_PUBLIC_GEMINI_API_KEY` visivel no browser — pode ser roubada de DevTools e usada para consumir quota ilimitadamente | P0 |
| D2 | Seguranca | `.env` contem SUPABASE_SERVICE_ROLE_KEY e VERCEL_TOKEN sem uso no projeto. Exposicao desnecessaria de credenciais de alto privilegio | P0 |
| D3 | Persistencia | **Gap critico:** Sem banco de dados. Leads, historico de buscas e relatorios gerados sao perdidos ao recarregar. Para uma ferramenta de prospecção isso e incompativel com uso real | P1 |
| D4 | Validacao | `JSON.parse(text)` em page.tsx:73 sem validacao de schema (Zod/Yup). Campos obrigatorios do Lead (id, name, digitalPainScore) podem estar ausentes quebrando a UI | P1 |
| D5 | Performance | Sem rate limiting ou debounce nas chamadas Gemini. Usuario pode disparar N buscas simultaneas esgotando quota diaria | P1 |
| D6 | SSR | `localStorage.getItem('prospectai-view-mode')` na inicializacao de estado no `ResultsList.tsx:29` pode causar hydration mismatch no Next.js | P2 |
| D7 | Validacao | Campos ICP e servico sem limite de caracteres — prompts extensos aumentam custo e latencia da API | P2 |

### Recomendacao de Persistencia

Para uso profissional, recomendar adicao de:
- **Supabase** (ja ha conta no .env) para armazenar searches, leads e reports
- **Schema minimo:** `searches(id, user_id, params, created_at)`, `leads(id, search_id, data)`, `reports(id, lead_id, markdown, created_at)`
- **Auth:** Supabase Auth com email/password para multi-usuario

---

## Fase 3: Frontend & UX

### Inventario de Componentes

| Componente | Linhas | Responsabilidade | Avaliacao |
|-----------|--------|-----------------|-----------|
| app/page.tsx | 189 | Orquestra fluxo search/results/detail + estado | Adequado |
| SearchForm.tsx | 123 | Formulario de busca com ICP/servico/localidade | Bom |
| ResultsList.tsx | 254 | Dual-view card/tabela com toggle | Bom |
| LeadDetail.tsx | 260 | Dados do lead + relatorio IA | Bug critico |
| ui/button.tsx | 54 | CVA + Radix Slot — padrao shadcn | Excelente |
| ui/input.tsx | ~30 | Input padronizado | Bom |
| ui/textarea.tsx | ~30 | Textarea padronizado | Bom |

### Design System

Ponto positivo: o projeto usa o padrao shadcn/ui (Radix + CVA + tailwind-merge) que e uma base solida. Paleta em slate/blue com acentos emerald/amber/rose para os scores. Consistente e bem executado para o tamanho do projeto.

**Tipografia:** Inter via `next/font/google` — otimizado automaticamente pelo Next.js. Bom.

### Debitos Frontend/UX

| ID | Area | Descricao | Severidade |
|----|------|-----------|-----------|
| U1 | UX | `window.location.reload()` em "Tentar Novamente" no LeadDetail.tsx:242 — apaga todos os resultados e estado. Usuario perde o lead selecionado e precisa refazer a busca | P1 |
| U2 | UX | SearchForm sem validacao customizada — campos obrigatorios apenas com `required` HTML nativo, sem mensagem de erro visivel para campos vazios | P1 |
| U3 | Acessibilidade | Botoes de toggle de visualizacao (card/tabela) sem `aria-label` em ResultsList.tsx:82,86 — apenas `title` nao e suficiente para screen readers | P2 |
| U4 | UX | Sem skeleton loading para a lista de resultados — transicao abrupta do spinner para a grade de cards | P2 |
| U5 | UX | Sem estado de "sem resultados" — se Gemini retornar array vazio, exibe "0 Leads Encontrados" sem orientacao ao usuario | P2 |
| U6 | Performance | `motion` como dependencia de producao (12MB+ descomprimido) sem uso evidente nos componentes auditados. Apenas classes CSS do Tailwind (`animate-in`) sao usadas | P2 |
| U7 | UX | Campos ICP e servico sem limite visual de caracteres — sem contador ou truncamento | P2 |
| U8 | SEO | Sem favicon customizado, sem og:image, sem twitter cards | P3 |

---

## Consolidado: Debitos Priorizados

### P0 — Corrigir Imediatamente (3 debitos)

| ID | Descricao | Impacto |
|----|-----------|---------|
| A1 / D1 | Chave Gemini exposta no browser via `NEXT_PUBLIC_`. Mover para API Route server-side | Seguranca — quota pode ser roubada |
| A2 | Modelo `gemini-3.1-pro-preview` inexistente em LeadDetail.tsx. 100% dos relatorios falham | Bug critico — funcionalidade principal quebrada |
| D2 | `.env` com service_role key Supabase e VERCEL_TOKEN sem uso. Limpar o arquivo | Seguranca — credenciais desnecessarias expostas |

### P1 — Corrigir Neste Sprint (4 debitos)

| ID | Descricao |
|----|-----------|
| A3 | Reativar ESLint no build (`ignoreDuringBuilds: false`) |
| A4 | Remover `@hookform/resolvers` ou instalar `react-hook-form` e usar |
| D3 | Adicionar persistencia basica (Supabase) para historico de buscas e leads |
| D4 | Validar schema da resposta Gemini com Zod |
| D5 | Adicionar rate limiting/debounce nas chamadas de busca |
| U1 | Substituir `window.location.reload()` por retry local que preserva o estado |
| U2 | Adicionar validacao customizada no SearchForm |

### P2 — Proximo Sprint (5 debitos)

A5, A6, A7, A8, D6, D7, U3, U4, U5, U6, U7

### P3 — Backlog (2 debitos)

A9, U8

---

## Roadmap Sugerido

### Sprint 1: Bugs Criticos + Seguranca

1. **Criar API Route** `/app/api/gemini/search/route.ts` e `/app/api/gemini/report/route.ts`
   - Mover chave para `GEMINI_API_KEY` (server-side only)
   - Remover `NEXT_PUBLIC_GEMINI_API_KEY` completamente
2. **Corrigir modelo:** `gemini-3.1-pro-preview` → `gemini-2.5-pro` em LeadDetail
3. **Limpar `.env`:** Remover SUPABASE_SERVICE_ROLE_KEY, VERCEL_TOKEN (nao usados)
4. **Reativar ESLint no build:** `ignoreDuringBuilds: false`
5. **Validar schema Gemini** com Zod para o array de leads

### Sprint 2: Persistencia + UX

1. **Conectar Supabase** (credenciais ja existem no .env)
   - Criar tabelas `searches` e `leads`
   - Salvar automaticamente cada busca com seus resultados
2. **Adicionar historico de buscas** — sidebar ou pagina separada
3. **Corrigir "Tentar Novamente"** — retry local sem reload
4. **Adicionar validacao customizada** no SearchForm com react-hook-form
5. **Skeleton loading** para ResultsList

### Sprint 3: Qualidade + Otimizacao

1. Remover `firebase-tools`, `@hookform/resolvers` (se nao usado), `motion` (se nao usado)
2. Resolver conflito de ESLint (remover `.eslintrc.json`, manter `eslint.config.mjs`)
3. Atualizar `package.json name` para `prospectai`
4. Adicionar primeiros testes com Vitest (testar parsing de resposta Gemini)
5. Rate limiting com token bucket ou debounce no SearchForm
6. Favicon e og:image personalizados

---

## Metricas do Projeto

| Metrica | Valor |
|---------|-------|
| Total de arquivos auditados | 14 |
| Total de debitos encontrados | 18 |
| P0 (criticos) | 3 |
| P1 (este sprint) | 7 |
| P2 (proximo sprint) | 6 |
| P3 (backlog) | 2 |
| Score consolidado | 6/10 |
| Banco de dados | Nenhum |
| Testes | 0 arquivos |
| TypeScript strict | sim |
| Deploy configurado | Vercel (standalone) |
