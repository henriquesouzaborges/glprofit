# Registro Técnico de Alterações — Versão v4.0.25

**Data:** 25/11/2026  
**Versão:** `v4.0.25` (Build `20261125.02`)

---

## 1. Consumo Fidedigno de Planos em `FichaCompletaAlunoView.tsx` e Fluxos de Alunos

### Problema Endereçado
Garantir que a Ficha Completa do Aluno consuma exclusivamente `planId`, `planName`, valor e periodicidade reais da lista de planos cadastrados do tenant (`plans`), eliminando valores padrão/fixos ou resíduos fictícios.

### Alterações Realizadas
- **`src/services/studentService.ts`**:
  - Adicionados os helpers `getPlanDisplayName`, `getPlanDisplayPrice`, `getPlanDisplayCycle`, `getTenantPlans` e `resolveStudentPlan(student, plans)` suportando tanto o modelo atual (`nome`, `valor`, `tipo`) quanto o legado (`name`, `price`, `billingCycle`) estritamente filtrados pela empresa do aluno.
  - Atualizados `hasActiveStudentPlan` e `sanitizeStudentLegacyPlan` para sincronizar `planId`, `planName` e `planPrice` com o plano real correspondente e limpar qualquer vínculo órfão/fictício quando `plansHydrated === true`.
- **`src/components/tabs/alunos/FichaCompletaAlunoView.tsx`**:
  - Removidas importações de `INITIAL_ASSESSMENTS` e `INITIAL_WELLNESS_CHECKINS` e fallbacks estáticos (`checkins = []`, `assessments = []`).
  - Substituída a leitura direta de `currentStudent.planName`/`planPrice` por `resolvedPlanInfo` (`resolveStudentPlan(currentStudent, plans)`) no cabeçalho (`Plano Contratado`, `Próximo Vencimento`), no `Resumo de Cobrança do Aluno` e no `VenderModal`.
  - Na sub-aba `dados_cadastro`, restringida a seleção de planos a `tenantPlans`, tornados `readOnly` os campos derivados de nome e valor do plano vinculado e reconciliada a gravação em `handleSaveCadastro` contra o plano real selecionado.
  - Removidos defaults fictícios residuais (`birthDate: '2000-01-01'`, chave Pix fixa `'financeiro@glprofit.com.br'` e fallbacks `|| 62` / `|| 12` nos cartões de massa magra/gorda).
- **`src/components/tabs/AlunosTab.tsx`** e **`src/components/modals/NovoAlunoModal.tsx`**:
  - Atualizada a coluna de plano na listagem de alunos para usar `resolveStudentPlan(student, plans)` e removidos defaults residuais (`birthDate: '2000-01-01'`, `dueDate` e `endDate` preenchidos sem plano selecionado).

---

## 2. Correção do Cadastro de Professores e Mapeamento de Persistência

### Causa Raiz Identificada
1. Erros de gravação no Firestore em `ConfiguracoesTab.tsx` eram silenciados com `.catch(() => {})` e `saveDocToFirestore` retornava sem erro se `!auth?.currentUser`, exibindo sucesso falso e fechando o modal enquanto listeners/recarregamentos removiam o item não gravado.
2. Contas de Empresa Cliente sem documento prévio em `users/{uid}` tinham `userRole()` avaliado como `'student'` nas regras do Firestore, bloqueando a gravação de novos usuários/professores com `PERMISSION_DENIED`.
3. Falhas parciais após criação no Firebase Auth deixavam contas órfãs que posteriormente falhavam com `auth/email-already-in-use`.

### Alterações Realizadas
- **`server.ts`**:
  - Criada a rota `POST /api/team/users` protegida por `verifyBearerToken`, checagem estrita de papel (`admin`, `empresa`, `gerente`) e isolamento de tenant, bloqueio de escalação para `admin`, validação de conflito de e-mail (`409`), criação no Firebase Auth com `customClaims` e gravação direta em `users/{uid}`, `system_users/{uid}` e `folha_teachers/{uid}` (quando `syncToFolha` estiver ativo), com retorno `fallbackToClient: true` quando o Admin SDK local não tiver credenciais.
- **`firestore.rules`**:
  - Adicionada função `isCompanyOwnerByEmail(companyId)` e regra controlada de auto-bootstrap em `/users/{userId}` e `/system_users/{userId}` para o proprietário da empresa autenticada por e-mail correspondente em `empresas_clientes/{companyId}`, permitindo sincronizar seu próprio perfil sem depender de intervenção manual.
  - Regras validadas com `@firebase/eslint-plugin-security-rules` (0 erros) e implantadas via `DeployRules`.
- **`src/lib/firebase.ts`** e **`src/components/LoginPage.tsx`**:
  - Adicionada recuperação controlada (`recoverOrphanedWithPassword`) para contas órfãs no Firebase Auth que não constam em `system_users` e sincronização dupla aguardada (`users` e `system_users`) no login de usuários não-master.
- **`src/components/modals/NovoUsuarioModal.tsx`** e **`src/components/tabs/ConfiguracoesTab.tsx`**:
  - Prop `activeCompanyId` explícita e limpeza automática do formulário ao abrir o modal.
  - Refatoração completa de `handleAddUser` com `await` real em `users`, `system_users` e `folha_teachers` (sem engolir erros), fallback cliente resiliente e feedback de erro direto no modal se houver falha de permissão ou validação.

### Onde o Novo Cadastro de Professor é Salvo
1. **Firebase Authentication:** credenciais de acesso e UID único do professor.
2. **Cloud Firestore (banco `ai-studio-vbsportadm-f4a72c22-1567-475f-a82d-18ccf669ad1b`):**
   - Coleção `system_users/{uid}` (listagem em *Configurações > Usuários, Equipe & Permissões* e filtros do sistema).
   - Coleção `users/{uid}` (autenticação, módulos liberados e validação das regras de segurança).
   - Coleção `folha_teachers/{uid}` (quando marcado *"Vincular automaticamente à Folha de Ponto / Professores"*).
3. **Cache local do navegador (`localStorage`):** `vbsport_system_users` e `vbsport_folha_teachers`.

---

## 3. Validações Executadas
- Lint das regras Firestore com `@firebase/eslint-plugin-security-rules` (`0 errors`).
- Implantação das regras via RPC `fax.DeployRules`.
- Execução da suíte de testes (`npm test`), build TypeScript/Vite (`compile_applet`) e checagem de tipos (`lint_applet`).
