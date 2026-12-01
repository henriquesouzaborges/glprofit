# Registro Técnico de Alterações — Versão v4.0.26

**Data:** 25/11/2026  
**Versão Anterior:** `v4.0.25`  
**Nova Versão:** `v4.0.26`  
**Escopo:** Ecossistema 100% persistido e sincronizado no Firebase Firestore com isolamento multi-tenant (`companyId`/`empresaId`/`studentUserId`).

---

## 1. Resumo Executivo
Todos os cadastros, edições, avaliações clínicas/físicas, check-ins de bem-estar, planos nutricionais, treinos, planos de aula, templates, metas de dashboard com IA, tarefas de equipe, eventos de folha de ponto, compromissos de agenda e exclusões passam a ser gravados diretamente no Cloud Firestore, removendo dependências exclusivas de `localStorage` ou estado local em memória e garantindo compartilhamento em tempo real entre todos os usuários autorizados da unidade.

---

## 2. Principais Implementações

### 2.1 Camada Raiz (`src/App.tsx`) e Sincronização Global (`src/services/firebaseDbService.ts`)
- **Estados elevados e assinaturas em tempo real:** `wellnessCheckins` (`wellness_checkins`) e `physicalAssessments` (`physical_assessments`) agora assinam em tempo real para perfis administrativos/técnicos (filtrados por `companyId`) e para o Portal do Aluno (filtrados por `studentUserId`), sendo propagados para `AlunosTab`, `BemEstarTab`, `AvaliacoesFisicasTab` e `TreinosTab`.
- **Persistência atômica por documento em todos os handlers de mutação:**
  - Agenda/Calendário: `handleAddCalendarEvent`, `handleUpdateCalendarEventStatus`, `handleDeleteCalendarEvent` (com `deleteDocFromFirestore`).
  - Alunos & Financeiro: `handleAddStudent`, `handleUpdateStudent`, `handleUpdateStudentStatus`, `handleSettlePayment`, `handleSettleStudentPayment`, `handleAddSaleTransaction`, `handleCompleteSale`, `onAddTransaction`, `onAddRecurringCharge`, `handleCancelRecurring`, `handleRetryRecurring`, `handleCreatePaymentLink`.
  - Turmas & Chamadas: `handleToggleClassCheckIn`, `handleSetClassAttendance`, `handleBulkSetClassAttendance`, `handleEnrollStudentInClass`, `onAddNewClass`.
  - CRM, Comandas & Estoque: `handleUpdateLeadStage`, `handleConvertLeadToStudent`, `onAddLead`, `onToggleActivityStatus`, `onAddActivity`, `onDeleteActivity`, `onToggleAutomation`, `onAddAutomation`, `onAddSurveyResponse`, `onResolveSurvey`, `handleOpenComanda`, `handleAddItemToComanda`, `handleCloseComanda`, `handleAddProduct`, `handleAddStockMovement`, `handleUpdateProductStock`.
  - Importações em massa: `onImportStudents`, `onImportTransactions`, `onImportWorkouts`.
- **Alinhamento de `defaultMappings` em `firebaseDbService.ts`:** Corrigido `team_tasks` para `vbsport_google_tasks` e adicionados `folha_eventos`, `professor_commitments`, `elenco_groups`, `wellness_checkins`, `physical_assessments` e `lesson_plans`.

### 2.2 Avaliações Físicas, Clínicas & Sub-Registros (`src/services/assessmentService.ts`)
- Novo serviço centralizado com sanitização estrita de IDs (`sanitizeIdSegment`, `makeSafeDocId`, `buildAssessmentSubRecordId`) respeitando `^[a-zA-Z0-9_\-]+$` e limite de 128 caracteres das regras de segurança.
- Todas as 10 sub-views em `src/components/tabs/avaliacoes/` (`AnamneseView`, `DobrasCutaneasView`, `BioimpedanciaView`, `PerimetriaView`, `FotosPosturalView`, `TestesFuncionaisView`, `TestesForcaView`, `TestesCampoView`, `TestesSaltoView`, `TestesPersonalizadosView`), além de `AvaliacoesConfiguracoesHubView`, `AvaliacoesHubView` e `src/components/tabs/treino/AvaliacoesFisicasTab.tsx`, passaram a persistir e sincronizar em tempo real via `assessment_sub_records` e `physical_assessments`.

### 2.3 Professores, Agenda, Bem-Estar, Nutrição, Treino & Dashboards
- **Professores:** `tasksService.ts` (`team_tasks`), `GoogleTasksView.tsx`, `folhaPontoService.ts` (`folha_teachers`, `folha_turmas`, `folha_eventos`, `folha_records`), `FolhaPontoView.tsx` e `AgendaProfessorView.tsx` (`professor_commitments`).
- **Bem-Estar & Nutrição:** `BemEstarTab.tsx` (`elenco_groups`, `wellness_checkins`), `AnaliseView.tsx` (`system_settings/wellness_thresholds_{companyId}`) e `NutricaoTab.tsx` (`nutrition_plans`, `system_settings/nutricao_notify_{uid}`).
- **Treino & Dashboards:** `PlanoTreinoView.tsx` (`lesson_plans` + configurações), `templateStorage.ts` / `WorkoutTemplatesView.tsx` (templates customizados), `aiDashboardService.ts` / `DashboardAiReportCard.tsx` (metas de análise por sub-aba).

### 2.4 Regras de Segurança & Esquema (`firestore.rules` e `firebase-blueprint.json`)
- Atualizadas, validadas via ESLint e implantadas via `DeployRules` cobrindo todas as novas coleções (`folha_eventos`, `professor_commitments`, `elenco_groups`, `assessment_sub_records`, `system_settings` com escopo por tenant/usuário, `physical_assessments` e `wellness_checkins`).

---

## 3. Validações & Testes
- Testes de segurança em `tests/rules.test.ts` ampliados para validar as novas coleções do ecossistema.
- Criado `tests/persistenceEcosystem.test.ts` validando geração segura de IDs e isolamento multi-tenant em `assessmentService` e `tasksService`.
- Verificação completa de compilação (`vite build`), tipos (`tsc --noEmit`) e suíte Vitest.
