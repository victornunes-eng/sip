# Convenções de Código e Estilo — Sip

## Estrutura de Pastas

```
src/
├── app/                    # Rotas Next.js (App Router): pages, layouts, Route Handlers)
│   ├── (auth)/             # Grupo de rotas públicas (login, registro)
│   ├── (platform)/         # Grupo de rotas autenticadas (dashboard, lições, admin)
│   └── api/                # Route Handlers REST
│       ├── auth/
│       ├── subjects/
│       ├── modules/
│       ├── lessons/
│       ├── steps/
│       ├── me/
│       └── admin/
├── components/             # Componentes React reutilizáveis
│   ├── ui/                 # Primitivos de UI (Button, Input, Card…)
│   └── [feature]/          # Componentes de domínio agrupados por feature
├── services/               # Camada de serviço: regras de negócio + validação Zod
├── repository/             # Camada de acesso a dados (Prisma queries)
├── lib/                    # Utilitários, helpers e configurações (auth, prisma client)
├── hooks/                  # Custom hooks React (Client Components)
├── types/                  # Tipos TypeScript globais e interfaces de domínio
└── db/                     # Schema Prisma e migrations
```

---

## Nomenclatura

| Artefato | Convenção | Exemplo |
|---|---|---|
| Arquivos e pastas | `kebab-case` | `lesson-card.tsx`, `use-progress.ts` |
| Componentes React | `PascalCase` | `LessonCard`, `StepForm` |
| Funções e variáveis | `camelCase` | `getLessonById`, `isCompleted` |
| Schemas Zod | `camelCase` + sufixo `Schema` | `createLessonSchema`, `answerStepSchema` |
| Tipos/Interfaces TS | `PascalCase` | `LessonWithSteps`, `SessionUser` |
| Constantes globais | `UPPER_SNAKE_CASE` | `MAX_XP_PER_STEP` |
| Route Handlers | arquivo `route.ts` dentro da pasta da rota | `app/api/lessons/[id]/route.ts` |

---

## Regras de Arquitetura de Código

### Camada de Acesso (obrigatório)
- **Nenhum Route Handler chama Prisma diretamente.** Todo acesso ao banco passa pela camada de serviço (`services/`) que por sua vez chama o repositório (`repository/`).
- Fluxo obrigatório: `Route Handler → Service → Repository → Prisma`

### Validação
- Todo payload de entrada em Route Handlers deve ser validado com Zod antes de chegar ao serviço.
- Schemas Zod ficam em `services/[feature].schema.ts` ou colocalizados com o serviço.
- Reutilizar o mesmo schema no cliente (forms) e no servidor.

### Resposta de Erro da API
Todos os erros retornam o shape abaixo — nunca vazar stack traces em produção:
```json
{
  "error": "Mensagem legível para o desenvolvedor",
  "code": "LESSON_NOT_FOUND"
}
```
Códigos HTTP: `400` validação, `401` não autenticado, `403` sem permissão, `404` não encontrado, `409` conflito, `500` erro interno.

---

## TypeScript

- `"strict": true` no `tsconfig.json` — sem exceções.
- Proibido usar `any`. Quando o tipo for desconhecido, usar `unknown` com type guard explícito.
- Preferir `type` a `interface` para shapes de dados; `interface` para contratos extensíveis.
- Tipar explicitamente retornos de funções assíncronas (`Promise<Lesson>`, não inferência implícita em funções públicas).

---

## React e Next.js

- **Server Components por padrão.** Client Components (`"use client"`) apenas quando necessário: estado local, event handlers, hooks de browser (`useEffect`, `useRef`, etc.).
- Nunca adicionar `"use client"` em layouts ou páginas sem necessidade real.
- Data fetching em Server Components via `fetch` ou chamada direta ao serviço (sem passar pela API REST interna).
- Formulários interativos: `react-hook-form` + schema Zod via `@hookform/resolvers`.

---

## Imports

- Imports absolutos via `@/` para todo código dentro de `src/`.
  ```ts
  import { getLessonById } from "@/services/lesson.service";
  ```
- Nunca usar caminhos relativos que atravessem mais de um nível de pasta (`../../`).

---

## Testes

- Arquivo de teste fica ao lado do arquivo testado: `lesson.service.ts` → `lesson.service.test.ts`.
- Testes de serviço usam banco real (não mock do Prisma) — ver `ADR-004` em `architecture.md`.
- Nomenclatura: `describe("lessonService")` → `it("should complete lesson when all steps are answered")`.
