# Decisões de Arquitetura — Sip

> Formato ADR (Architecture Decision Record). Cada decisão registra Contexto, Decisão, Justificativa e Consequências.

---

## ADR-001 — Monolito Next.js (App Router) em vez de frontend + backend separados

**Status:** Aceito

**Contexto:**
Para o MVP precisamos entregar rapidamente um produto funcional com UI e API. A alternativa seria um frontend React (Vite/CRA) separado de um backend Node.js/Express.

**Decisão:**
Usar Next.js 15 com App Router como único framework, hospedando tanto os Server/Client Components (UI) quanto os Route Handlers (API REST) no mesmo repositório e processo.

**Justificativa:**
- Elimina a necessidade de configurar CORS, dois projetos, dois deploys e duas pipelines de CI.
- Server Components permitem buscar dados diretamente no servidor, reduzindo round-trips.
- Para o escopo de MVP isso é suficiente e acelera a entrega.

**Consequências:**
- Quando o produto crescer além do MVP, pode ser necessário extrair o backend para um serviço separado.
- Toda a equipe precisa entender as fronteiras Server/Client Component para não introduzir bugs de hidratação.

---

## ADR-002 — Prisma como ORM em vez de query builder (Knex) ou acesso direto

**Status:** Aceito

**Contexto:**
O domínio do Sip tem uma hierarquia relacional forte (Subject → Module → Lesson → Step) e rastreamento de progresso por usuário. Precisamos de migrations versionadas e tipos gerados automaticamente.

**Decisão:**
Usar Prisma como única camada de acesso ao banco. O schema em `prisma/schema.prisma` é a fonte de verdade do modelo de dados.

**Justificativa:**
- Schema declarativo com migrations versionadas (`prisma migrate dev`).
- Tipos TypeScript gerados automaticamente a partir do schema — sem divergência entre banco e código.
- API fluente e segura para queries com relacionamentos aninhados.

**Consequências:**
- Queries muito complexas ou de alto desempenho podem exigir `$queryRaw` (aceito, com tipagem manual).
- O Prisma Client deve ser instanciado como singleton (`src/lib/prisma.ts`) para evitar múltiplas conexões em desenvolvimento com Hot Reload.

---

## ADR-003 — PostgreSQL em vez de banco NoSQL

**Status:** Aceito

**Contexto:**
O conteúdo do Sip é fortemente hierárquico e relacional. O progresso do aluno precisa de joins entre User, Lesson e Step. Consistência transacional é necessária (ex: marcar lição como COMPLETED + incrementar XP atomicamente).

**Decisão:**
Usar PostgreSQL como único banco de dados.

**Justificativa:**
- Modelo relacional é ideal para a hierarquia Subject → Module → Lesson → Step e para as entidades de progresso.
- Suporte nativo a transações ACID — necessário para operações como completar lição + conceder XP.
- Amplamente suportado por provedores de hospedagem (Neon, Supabase, Railway, Vercel Postgres).

**Consequências:**
- Migrações de schema são necessárias a cada mudança no modelo (gerenciadas pelo Prisma Migrate).
- Para escala massiva de leituras no futuro, pode-se adicionar uma camada de cache (Redis) sem mudar o banco.

---

## ADR-004 — Camada de Serviço obrigatória entre Route Handlers e Prisma

**Status:** Aceito

**Contexto:**
Sem separação de camadas, a lógica de negócio (ex: verificar autoria, checar se lição tem steps antes de publicar, calcular XP) ficaria espalhada pelos Route Handlers, tornando o código difícil de testar e manter.

**Decisão:**
Toda lógica de negócio vive em `src/services/`. Route Handlers apenas recebem a requisição, validam o formato com Zod e delegam para o serviço. O serviço chama o repositório (`src/repository/`), que é o único que instancia queries Prisma.

**Justificativa:**
- Serviços são testáveis de forma isolada, sem precisar subir o servidor HTTP.
- Facilita reutilização: Server Actions e Route Handlers podem chamar o mesmo serviço.
- Torna explícitas as regras de negócio — não estão misturadas com detalhes de HTTP.

**Consequências:**
- Mais arquivos e camadas. Para operações simples (ex: GET de recurso por ID), pode parecer verboso — aceitar esse custo pelo ganho de consistência.

---

## ADR-005 — RBAC aplicado na camada de serviço (não apenas no middleware de rota)

**Status:** Aceito

**Contexto:**
Podemos verificar permissões só no middleware Next.js (antes de chegar ao handler). Porém, regras como "teacher só edita conteúdo do qual é autor" dependem de dados do banco — não podem ser avaliadas só pelo papel do usuário.

**Decisão:**
O middleware de autenticação (Auth.js) garante que a rota só é acessível por usuários autenticados e, opcionalmente, por papel (STUDENT, TEACHER, ADMIN). A verificação de autoria e permissões finas (ex: `authorId === userId`) é feita **dentro do serviço**, após carregar o recurso do banco.

**Justificativa:**
- Separação correta de responsabilidades: middleware protege acesso à rota; serviço protege a operação de negócio.
- Evita bypass acidental — se alguém chamar o serviço diretamente (ex: Server Action), a regra ainda é aplicada.

**Consequências:**
- O serviço recebe sempre o `userId` e o `role` do usuário autenticado como parâmetros explícitos.
- Erros de permissão no serviço lançam um erro tipado que o handler converte em HTTP 403.

---

## ADR-006 — Auth.js (NextAuth v5) para autenticação e gestão de sessão

**Status:** Aceito

**Contexto:**
Precisamos de autenticação com sessão/JWT, controle de papel (role) na sessão e integração nativa com Next.js App Router.

**Decisão:**
Usar Auth.js v5 (NextAuth) com o provider `Credentials` (email + senha com bcrypt). O papel do usuário (`role`) é incluído no token JWT e na sessão via callbacks `jwt` e `session`.

**Justificativa:**
- Integração de primeira classe com Next.js App Router (middleware, Server Components, Route Handlers).
- Callbacks `jwt` e `session` permitem enriquecer o token com `role` e `userId` sem chamadas extras ao banco.
- Bem documentado e mantido ativamente.

**Consequências:**
- Auth.js v5 ainda tem mudanças de API em relação ao v4 — manter a versão pinada.
- Senhas são armazenadas com bcrypt (custo mínimo 12). Nunca armazenar em texto puro.
- `NEXTAUTH_SECRET` é obrigatório em produção.

---

## ADR-007 — Zod como biblioteca única de validação

**Status:** Aceito

**Contexto:**
Precisamos validar payloads de entrada na API (Route Handlers) e nos formulários do cliente. Manter dois sistemas de validação (ex: Yup no cliente, validação manual no servidor) gera duplicação e divergência.

**Decisão:**
Usar Zod como única biblioteca de validação. Os schemas ficam em `src/services/` e são importados tanto pelos Route Handlers (servidor) quanto pelos formulários via `@hookform/resolvers/zod` (cliente).

**Justificativa:**
- Schema único = fonte de verdade para validação em ambos os lados.
- Inferência de tipos TypeScript a partir do schema (`z.infer<typeof schema>`) elimina duplicação de types.
- API expressiva para regras customizadas (`.refine()`, `.superRefine()`).

**Consequências:**
- Bundle size: Zod adiciona ~8 KB gzipped ao bundle do cliente — aceitável para o MVP.
- Schemas devem ser exportados de arquivos dedicados (nunca inline nos handlers) para permitir reuso.
