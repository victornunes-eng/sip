# Regras de Negócio e Domínio — Sip

> Estas regras devem ser respeitadas por todo código gerado, independentemente da camada. Violações são bugs de domínio, não apenas de estilo.

---

## Hierarquia e Ordenação de Conteúdo

- O conteúdo segue a hierarquia estrita: **Subject → Module → Lesson → Step**.
- Módulos, lições e etapas possuem um campo `position` (inteiro ≥ 1, único por pai).
  - `@@unique([subjectId, position])` em Module
  - `@@unique([moduleId, position])` em Lesson
  - `@@unique([lessonId, position])` em Step
- Ao inserir um item em uma posição já ocupada, os itens seguintes devem ser reindexados (+1).
- Ao remover um item, os itens seguintes devem ser reindexados para eliminar lacunas.
- A API nunca retorna conteúdo fora de ordem — sempre ordenar por `position ASC`.

---

## Status de Publicação

- Todo conteúdo é criado com `status = DRAFT`.
- **Alunos só enxergam conteúdo publicado em todos os níveis da hierarquia.** Uma Lesson só aparece para o aluno se Subject, Module e Lesson estiverem com `status = PUBLISHED`.
- Uma Lesson só pode ser publicada (`status → PUBLISHED`) se possuir **ao menos 1 Step**.
- Despublicar (PUBLISHED → DRAFT) é permitido a qualquer momento, mas oculta imediatamente o conteúdo dos alunos.
- O status de Subject e Module não é propagado automaticamente para os filhos — cada nível tem seu próprio status.

---

## Progressão do Aluno

### Início de lição
- Ao acessar `POST /api/lessons/:id/start`, o serviço cria (ou recupera via upsert) um `LessonProgress` com `status = IN_PROGRESS`.
- Não é possível criar `StepAttempt` para uma lição que não foi iniciada pelo aluno (verificar existência de `LessonProgress` antes de aceitar a resposta).

### Submissão de resposta
- Cada resposta gera um `StepAttempt` com `isCorrect` calculado pelo serviço (nunca confiado pelo cliente).
- Respostas erradas **podem ser repetidas** — múltiplos `StepAttempt` para o mesmo `userId + stepId` são permitidos.
- A ordem de resposta não é forçada pelo backend no MVP (o frontend controla a sequência por `position`), mas o serviço não avança o progresso se houver Steps sem resposta correta.

### Conclusão de lição
- `LessonProgress` passa para `status = COMPLETED` quando **todos os Steps da Lesson** tiverem ao menos **um `StepAttempt` com `isCorrect = true`** para aquele usuário.
- Essa transição é feita **exclusivamente pelo serviço** — nunca por chamada direta via API.
- Ao completar, o serviço calcula e incrementa o XP do usuário atomicamente (transação Prisma):
  - **10 XP** por Step respondido corretamente na **primeira tentativa**.
  - **5 XP** por Step respondido corretamente em **tentativas subsequentes**.

### Streak
- O streak do usuário incrementa em 1 a cada dia calendário em que ele completa **ao menos 1 Lesson**.
- Se o usuário não completar nenhuma lição em um dia, o streak **zera na próxima conclusão**.
- A lógica de streak é verificada e atualizada no mesmo serviço que marca `LessonProgress = COMPLETED`.

---

## Autoria e RBAC

| Ação | STUDENT | TEACHER | ADMIN |
|---|:---:|:---:|:---:|
| Ver conteúdo PUBLISHED | ✅ | ✅ | ✅ |
| Ver conteúdo DRAFT | ❌ | ✅ (próprio) | ✅ (todos) |
| Criar Subject/Module/Lesson/Step | ❌ | ✅ | ✅ |
| Editar/publicar/excluir conteúdo | ❌ | ✅ (próprio `authorId`) | ✅ (qualquer) |
| Ver progresso agregado dos alunos | ❌ | ✅ (próprio conteúdo) | ✅ (todos) |
| Submeter resposta e progredir | ✅ | ❌ | ❌ |
| Ver próprio progresso | ✅ | ✅ | ✅ |
| Gerenciar usuários e papéis | ❌ | ❌ | ✅ |

- `authorId` é definido no momento da criação e **nunca alterado**.
- Teacher que tentar editar conteúdo de outro autor recebe `403 FORBIDDEN`.
- Student que tentar criar ou editar conteúdo recebe `403 FORBIDDEN`.
- Promoção de papel (ex: `STUDENT → TEACHER`) só pode ser executada por `ADMIN` via `PATCH /api/admin/users/:id/role`.

---

## Integridade Referencial

| Operação | Comportamento |
|---|---|
| Excluir Subject | Cascata: exclui todos os Modules, Lessons e Steps filhos |
| Excluir Module | Cascata: exclui todas as Lessons e Steps filhos |
| Excluir Lesson | Cascata: exclui todos os Steps filhos |
| Excluir Step | Bloqueado se existirem `StepAttempt` vinculados (histórico do aluno é imutável) |
| Excluir LessonProgress | Não permitido via API |
| Excluir StepAttempt | Não permitido via API |

O histórico de progresso do aluno (`LessonProgress` e `StepAttempt`) é imutável. Não expor endpoints de DELETE para essas entidades.

---

## Invariantes — Nunca Violar

1. Não criar `StepAttempt` se não existir `LessonProgress` (`IN_PROGRESS`) para aquele `userId + lessonId`.
2. Não marcar `LessonProgress = COMPLETED` via chamada de API direta — apenas o serviço faz essa transição, após verificar todos os Steps.
3. `position` dentro do mesmo pai é sempre ≥ 1 e sem lacunas após qualquer operação de criação, remoção ou reordenação.
4. O `correctAnswer` de um Step é comparado pelo serviço — nunca aceitar `isCorrect` vindo do cliente.
5. XP e streak só são modificados como efeito colateral de `LessonProgress → COMPLETED`, dentro de uma transação atômica.
