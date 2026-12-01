# Registro Técnico de Alterações — Versão v4.0.20

**Data:** 24 de Novembro de 2026  
**Build:** `20261124.02`  
**Versão:** `v4.0.20` (`package.json`: `4.0.20`)  
**Escopo:** Saneamento de alunos excluídos no módulo Usuários & Equipe, isolamento exclusivo para colaboradores da empresa e integração reativa/cascata em todo o sistema.

---

## 1. Diagnóstico e Causa Raiz
1. Ao excluir um aluno na aba **Clientes**, o cadastro em `students` e os vínculos em `company_student_links` eram removidos, mas o usuário de autenticação espelhado (`SystemUser` com `role: 'aluno' | 'student'`) permanecia gravado em `vbsport_system_users` e nas coleções `system_users`/`users` do Firestore.
2. Com a criação do card e módulo **Usuários & Equipe** nas Configurações da Empresa Cliente (`v4.0.19`), registros de alunos (inclusive excluídos/órfãos) eram listados juntos com a equipe interna da empresa.
3. Módulos operacionais (Agenda, CRM, Tarefas, Folha de Ponto, Modalidades, Metas, Treinos e Avaliações Físicas) precisavam refletir imediatamente adições, edições de nome/cargo/permissões, ativações/inativações e exclusões originadas em **Usuários & Equipe**.

---

## 2. Alterações Implementadas

### 2.1. Expurgo de Alunos Órfãos e Exclusão Sincronizada
- **`src/App.tsx`**:
  - Atualizado `handleDeleteStudent` para localizar e remover o `SystemUser` correspondente (por ID, `studentId` ou e-mail) tanto no estado local quanto no Firestore (`system_users` / `users`), além de limpar o aluno excluído da lista `linkedStudents` de `empresasClientes`.
  - Implementado `useEffect` de saneamento automático de alunos órfãos após a hidratação completa de `students` e `company_student_links`, removendo contas de alunos sem matrícula ou vínculo ativo.
  - Adicionado ouvinte para o evento `'glprofit_staff_user_mutated'`, propagando renomeações, desativações e exclusões de colaboradores em cascata para `classes`, `calendarEvents`, `workouts`, `companyModalities` e `companyGoals`.
  - Repasse consistente de `currentUser` para `CrmTab`, `AgendaTab` e `AvaliacoesFisicasTab`.

### 2.2. Isolamento de "Usuários & Equipe" Sem Alunos
- **`src/services/userService.ts`**:
  - Criados os helpers `getCompanyStaffUsers(currentUser, options?)` e `getStaffRoleLabel(role, department)` para filtrar estritamente colaboradores internos da empresa (`empresa`, `gerente`, `treinador`, `recepcao`, `financeiro`, etc.), excluindo `aluno`, `student` e o perfil administrativo master.
  - Adicionadas travas de comparação (`prevRaw !== nextRaw`) em `saveSystemUsers` e no listener de `system_users` para evitar loops de re-renderização, disparando o evento `'glprofit_system_users_updated'`.
- **`src/components/tabs/ConfiguracoesTab.tsx`**:
  - A aba e o card **Usuários & Equipe** passam a utilizar exclusivamente `getCompanyStaffUsers` (zero alunos).
  - Removida a opção de papel aluno nos filtros da equipe.
  - `handleAddUser`, `handleSaveEditedUser`, `handleToggleUserStatus` e `handleDeleteUser` sincronizam automaticamente com `folhaPontoService`, `tasksService`, Firestore e disparam `'glprofit_staff_user_mutated'`.
- **`src/components/modals/NovoUsuarioModal.tsx` e `src/components/modals/EditarUsuarioModal.tsx`**:
  - Removida a opção/preset de `student` do cadastro/edição de equipe; habilitada a sincronização automática com a Folha de Ponto tanto para `professor` quanto para `auxiliar`; fallback seguro para registros legados durante edição.

### 2.3. Integração Reativa e Filtros em Todo o Sistema
- **Folha de Ponto, Agenda do Professor e Tarefas**:
  - `src/services/folhaPontoService.ts`: Adicionado campo `active?: boolean` em `TeacherProfile`, evento `'glprofit_folha_updated'` e método `deleteFolhaTeacher(teacherId, email?, companyId?)`.
  - `src/services/tasksService.ts`: `getColumnsForTenant` passa a montar colunas a partir de `folha_teachers` ativos + `getCompanyStaffUsers` ativos; adicionado `'glprofit_tasks_updated'` e `syncTaskAssigneeName(...)`.
  - `src/components/tabs/professores/FolhaPontoView.tsx`, `GoogleTasksView.tsx` e `AgendaProfessorView.tsx`: Atualização em tempo real via listeners, ocultação de colaboradores inativos e filtro por colaborador nas colunas de tarefas.
- **Agenda & Grade Horária**:
  - `src/components/tabs/AgendaTab.tsx`, `src/components/tabs/agenda/AgendaGradeView.tsx` e `src/components/tabs/agenda/AgendaCalendarioView.tsx`: Filtro por instrutor (`Todos os Instrutores`) na Grade Horária e listas dinâmicas (`datalist`) alimentadas por professores da Folha + equipe ativa da empresa em tempo real.
- **CRM & Funil Comercial**:
  - `src/components/tabs/CrmTab.tsx`, `src/components/tabs/crm/CrmAtividadesView.tsx` e `src/components/tabs/crm/CrmLeadsView.tsx`: Seletores e filtros de **Consultor / Responsável** preenchidos dinamicamente com a equipe ativa da empresa; remoção de fallbacks genéricos e padronização do nome de exportação CSV para `leads_glprofit_`.
- **Treinos, Avaliações Físicas, Modalidades, Metas e Backup**:
  - `src/components/tabs/TreinosTab.tsx`, `src/components/tabs/treino/WorkoutEditorModal.tsx`, `src/components/tabs/AvaliacoesFisicasTab.tsx`, `src/components/tabs/treino/AvaliacoesFisicasTab.tsx` e `src/components/tabs/avaliacoes/AvaliacoesHubView.tsx`: Seleção dinâmica de treinadores e avaliadores ativos da unidade e registro automático do avaliador logado ao concluir sessões.
  - `src/components/tabs/configuracoes/CadastroModalidadesView.tsx`, `CadastroMetasView.tsx` e `BackupManualConfigView.tsx`: Exibição do responsável da meta, vínculo apenas com professores ativos nas modalidades e exportação de backup estritamente isolada por empresa (`getScopedSystemUsers`).

---

## 3. Validação Técnica
- Compilação TypeScript e bundling Vite validados via `compile_applet`.
- Verificação estática completa de tipos e imports via `lint_applet`.
- Reinicialização limpa do servidor de desenvolvimento via `restart_dev_server`.
