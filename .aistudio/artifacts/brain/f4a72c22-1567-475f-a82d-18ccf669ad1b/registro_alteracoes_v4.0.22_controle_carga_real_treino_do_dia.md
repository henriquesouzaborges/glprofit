# Registro de Alterações — GL PRO FIT v4.0.22

**Data:** 24/11/2026  
**Versão Anterior:** `v4.0.21`  
**Versão Atual:** `v4.0.22` (`buildNumber: 20261124.04`)

---

## Resumo da Solicitação
Ao cadastrar uma nova ficha de treino para um aluno, o módulo **Controle de Carga** exibia automaticamente valores fictícios de 1RM e carga (linha-base sintetizada e fallback de 60 kg / 8 reps), mesmo antes de o aluno realizar ou concluir qualquer treino. O ajuste garante que o Controle de Carga só exiba valores reais após o aluno concluir um treino na sub-aba **Treino do Dia** (ou registrar uma carga explicitamente).

---

## Alterações Técnicas Realizadas

### 1. Remoção de Cargas/RM Fictícios na Prescrição (`ControleCargaTab.tsx`, `workoutService.ts`, `TreinosTab.tsx`)
- Removida a criação automática de registro baseline (`prescribed-base-...` / `isBaseline: true`) a partir dos exercícios apenas prescritos na ficha.
- Removido o fallback fixo `{ weight: 60, reps: 8 }` de `latestRecordedLoad` e o cálculo de `1RM` quando `weight <= 0 || reps <= 0`.
- Removido o fallback de nome de exercício fixo (`'Supino Reto com Barra Olímpica'`) e de aluno fixo (`'std-1'`), bem como o fallback de telefone fictício em configurações de lembrete.
- Atualizados os KPIs e a calculadora de 1RM para exibirem `'--'` e `0` sessões quando o aluno ainda não possui registros reais de conclusão de treino, apresentando estado vazio com atalho direto para a sub-aba **Treino do Dia**.
- Adicionado bloqueio seguro nos botões de ação quando nenhum aluno estiver selecionado.

### 2. Gravação Real ao Concluir Treino na Sub-aba Treino do Dia (`TreinoDoDiaView.tsx`, `workoutService.ts`, `App.tsx`)
- `TreinoDoDiaView.handleFinishWorkout` agora gera registros reais de `ExerciseLoadLog` (`source: 'treino_do_dia'`) com base nos exercícios do split concluído (respeitando as cargas preenchidas na execução ou cargas prescritas maiores que `0 kg`), calculando o `estimated1RM` pela fórmula de Epley sem valores artificiais.
- Criado `workoutService.recordCompletedWorkoutLogs` com persistência em `localStorage` (`vbsport_load_history`), evento reativo `LOAD_HISTORY_UPDATED_EVENT` e sincronização para a coleção `exercise_load_history` no Firestore.
- `App.tsx` passou a manter o estado global `exerciseLoadLogs`, hidratado e sincronizado em tempo real do Firestore tanto para a equipe da academia quanto para o aluno autenticado, e limpo no logout (`TENANT_STORAGE_KEYS`).

### 3. Tipagem, Relatórios e Regras de Segurança Firestore (`types.ts`, `TreinoPdfReportModal.tsx`, `WhatsAppReminderModal.tsx`, `WorkoutEditorModal.tsx`, `firebase-blueprint.json`, `firestore.rules`)
- Expandida a interface `ExerciseLoadLog` e o schema correspondente em `firebase-blueprint.json` com `studentUserId`, `companyId`, `empresaId`, `workoutId`, `workoutTitle`, `splitName`, `exerciseId`, `completedAt`, `setsCompleted` e `source`.
- Atualizado `TreinoPdfReportModal.tsx` e `WhatsAppReminderModal.tsx` para remover fallbacks fictícios de plano e telefone e adaptar o parecer quando não há sessões concluídas.
- Ajustado `WorkoutEditorModal.tsx` para sincronizar o estado interno ao abrir diferentes fichas/alunos.
- Atualizado `/exercise_load_history/{logId}` em `firestore.rules` com `isValidExerciseLoadLogPayload(data)` e permissão de leitura/criação/atualização tanto para a equipe multi-tenant quanto para o aluno autenticado em seus próprios registros.

---

## Arquivos Afetados
- `src/types.ts`
- `src/services/workoutService.ts`
- `src/components/tabs/treino/TreinoDoDiaView.tsx`
- `src/components/tabs/treino/ControleCargaTab.tsx`
- `src/components/tabs/treino/TreinoPdfReportModal.tsx`
- `src/components/tabs/treino/WhatsAppReminderModal.tsx`
- `src/components/tabs/treino/WorkoutEditorModal.tsx`
- `src/components/tabs/TreinosTab.tsx`
- `src/App.tsx`
- `firebase-blueprint.json`
- `firestore.rules`
- `src/version.ts`
- `package.json`

---

## Validações
- Verificação de compilação Vite (`compile_applet`) e checagem TypeScript (`lint_applet`).
- Deploy das regras atualizadas em `firestore.rules` para o Firestore.
- Reinício do servidor de desenvolvimento (`restart_dev_server`).
