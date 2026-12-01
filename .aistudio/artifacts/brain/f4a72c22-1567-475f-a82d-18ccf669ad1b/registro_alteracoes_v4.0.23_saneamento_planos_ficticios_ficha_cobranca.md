# Registro de Alterações — GL PRO FIT v4.0.23

**Data:** 24/11/2026  
**Versão Anterior:** `v4.0.22`  
**Versão Atual:** `v4.0.23` (`buildNumber: 20261124.05`)

---

## Resumo da Solicitação
Na Ficha do Aluno, o campo **"Plano Contratado"** (exibindo `"Musculação & Cardio"` / `R$ 149,90`) e o card **"Resumo de Cobrança do Aluno"** (exibindo `"Plano ativo: ..."`) continuavam apresentando dados fictícios legados mesmo sem nenhum plano cadastrado manualmente na empresa.

---

## Alterações Técnicas Realizadas

### 1. Saneamento Automático de Planos Fictícios Persistidos (`src/services/studentService.ts`, `src/App.tsx`)
- Implementadas as funções `hasActiveStudentPlan`, `sanitizeStudentLegacyPlan` e `sanitizeStudentsLegacyPlans` para detectar e limpar planos fictícios legados (`plan-1`, `plan-2`, `plan-3`, `plan-custom`, `plan-kids`, `p1`, `"Musculação & Cardio"`, `"Plano Completo All-Inclusive"`, `"Plano Kids & Teen"`, `"Plano Mensal"`, `"Plano Trimestral Performance"`, `"Plano Anual Black VIP"`, `"Plano Musculação"`, `"Plano Pro"`, etc.) ou `planId` órfãos quando a empresa do aluno não possui nenhum plano manual cadastrado correspondente.
- Em `App.tsx`, a higienização passou a ser aplicada na leitura inicial de `localStorage` (`vbsport_students`) e automaticamente após a hidratação das coleções `students` e `plans` do Firestore, propagando a correção para a nuvem e para todas as abas.
- `handleUpdateStudent` também normaliza `planId`, `planName` e `planPrice` caso o plano esteja vazio.

### 2. Correção do Bloco "Plano Contratado" e "Resumo de Cobrança do Aluno" (`src/components/tabs/alunos/FichaCompletaAlunoView.tsx`, `src/components/tabs/AlunosTab.tsx`)
- Removido o fallback residual `student.planId || 'plan-1'` na inicialização e sincronização do formulário de edição cadastral (`Editar Cadastro`), utilizando `''` e `useEffect([student, plans])`.
- Filtrados os planos selecionáveis em `FichaCompletaAlunoView` para exibir apenas os planos ativos da empresa vinculada ao aluno.
- Quando `hasActiveStudentPlan(currentStudent)` é falso:
  - O bloco **"Plano Contratado"** passa a exibir `"Sem Plano Definido"` e `"Nenhum plano contratado"`.
  - O campo **"Próximo Vencimento"** exibe `"Sem vencimento"` e `"Sem cobrança ativa"`, eliminando o dia fictício `"10"`.
  - O card **"Resumo de Cobrança do Aluno"** exibe `"Nenhum plano ativo cadastrado ou vinculado a este aluno"` em vez de `"Plano ativo: ..."`, e **"Mensalidade Vigente"** exibe `R$ 0,00` / `"Sem Plano Definido"`.
- Atualizada a coluna **"Plano Contratado"** de `AlunosTab.tsx` para aplicar a mesma sanitização e exibição coerente.

### 3. Remoção de Fallbacks Fictícios em Outras Abas (`src/components/tabs/avaliacoes/AvaliacoesHubView.tsx`, `src/components/tabs/InicioTab.tsx`, `src/types.ts`)
- Removidos os 3 fallbacks `"Plano Pro"` (e `"aluno@glprofit.com"`) em `AvaliacoesHubView.tsx`, substituindo por `"Sem Plano Definido"` / `"E-mail não informado"`.
- Atualizado `DEFAULT_STUDENT_FALLBACK` em `types.ts` para `planId: ''`, `planName: 'Sem Plano Definido'` e `planPrice: 0`.
- Padronizado o fallback de `displayPlan` em `InicioTab.tsx` para `'Sem Plano Definido'`.

---

## Arquivos Afetados
- `src/services/studentService.ts`
- `src/types.ts`
- `src/components/tabs/alunos/FichaCompletaAlunoView.tsx`
- `src/components/tabs/AlunosTab.tsx`
- `src/components/tabs/avaliacoes/AvaliacoesHubView.tsx`
- `src/components/tabs/InicioTab.tsx`
- `src/App.tsx`
- `src/version.ts`
- `package.json`

---

## Validações
- Verificação de compilação Vite (`compile_applet`) e checagem TypeScript (`lint_applet`) executadas em paralelo.
- Reinício do servidor de desenvolvimento (`restart_dev_server`).
