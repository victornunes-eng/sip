# Tech Stack — Sip

## Versões Pinadas

| Pacote | Versão mínima | Notas |
|---|---|---|
| `next` | `15.x` | App Router obrigatório |
| `react` / `react-dom` | `19.x` | Peer dep do Next.js 15 |
| `typescript` | `5.x` | `strict: true` obrigatório |
| `prisma` (CLI) | `6.x` | |
| `@prisma/client` | `6.x` | Mesma versão do CLI |
| `next-auth` | `5.x` (Auth.js v5) | Versão pinada — API mudou do v4 |
| `zod` | `3.x` | |
| `tailwindcss` | `4.x` | |
| PostgreSQL | `16.x` | |

---

## Bibliotecas Permitidas

### Utilitários gerais
| Pacote | Uso |
|---|---|
| `clsx` | Composição condicional de class names |
| `tailwind-merge` | Merge de classes Tailwind sem conflito |
| `bcryptjs` | Hash de senhas (custo mínimo 12) |

### Formulários
| Pacote | Uso |
|---|---|
| `react-hook-form` | Gerenciamento de estado de formulários |
| `@hookform/resolvers` | Integração react-hook-form + Zod |

### Testes
| Pacote | Uso |
|---|---|
| `jest` | Test runner |
| `@testing-library/react` | Testes de componentes React |
| `@testing-library/user-event` | Simulação de interações do usuário |
| `jest-environment-jsdom` | Ambiente DOM para testes de componentes |

### Lint e Formatação
| Pacote | Uso |
|---|---|
| `eslint` | Linting com config `next/core-web-vitals` |
| `prettier` | Formatação de código |
| `eslint-config-prettier` | Desativa regras ESLint que conflitam com Prettier |

---

## Bibliotecas Explicitamente Proibidas

| Biblioteca | Motivo |
|---|---|
| `typeorm`, `sequelize`, `drizzle` | Somente Prisma como ORM |
| `redux`, `zustand`, `jotai`, `recoil` | Usar React state + Server Components; sem estado global |
| `@mui/material`, `@chakra-ui/react`, `antd` | Usar Tailwind CSS puro; sem bibliotecas de UI prontas pesadas |
| `axios` | Usar `fetch` nativo (disponível no Node 18+ e browsers) |
| `mongoose` | Banco é PostgreSQL relacional, não MongoDB |
| `express`, `fastify`, `koa` | Backend é exclusivamente via Next.js Route Handlers |

---

## Variáveis de Ambiente Obrigatórias

```env
# Banco de dados
DATABASE_URL="postgresql://user:password@localhost:5432/sip_db"

# Auth.js
NEXTAUTH_SECRET="<string aleatória de 32+ chars>"
NEXTAUTH_URL="http://localhost:3000"
```

O arquivo `.env` **nunca** deve ser commitado. Usar `.env.example` com as chaves sem valores como referência.

---

## Configuração do tsconfig.json (obrigatório)

```json
{
  "compilerOptions": {
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```
