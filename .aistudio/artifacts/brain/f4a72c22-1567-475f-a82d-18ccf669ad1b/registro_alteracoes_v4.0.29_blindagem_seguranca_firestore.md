# Registro de Alterações — Versão v4.0.29
**Data:** 25/11/2026  
**Tipo:** Auditoria Completa de Segurança, Isolamento Multi-Tenant e Hardening (Frontend, Backend e Firestore)

---

## 1. Resumo Executivo
Em atendimento à solicitação de deixar o sistema **100% seguro e funcional**, foi conduzida uma varredura completa de segurança e isolamento multi-tenant abrangendo as regras de segurança do Cloud Firestore (`firestore.rules`), o servidor Node/Express (`server.ts`), listeners e rotinas de sincronização no cliente (`App.tsx` e serviços) e fluxos de entrada/links externos. Todas as correções foram validadas com ESLint nas regras, deploy em nuvem (`DeployRules`), suíte automatizada Vitest, build de produção e checagem de tipos.

---

## 2. Alterações Realizadas por Camada

### 2.1. Regras de Segurança do Cloud Firestore (`firestore.rules`)
- **Isolamento Multi-Tenant Granular (`get`, `list`, `create`, `update`, `delete`):** Substituição de regras amplas `allow read, write` por verificações explícitas de `matchesOptionalTenant(existing())` e `matchesOptionalTenant(incoming())` nas coleções:
  - `workouts`, `nutrition_plans`, `exercise_load_logs`, `pay_recurring`, `recurring_charges`, `payment_links`, `comandas`, `products`, `stock_movements`, `suppliers`, `additional_services`, `classes`, `crm_activities`, `leads`, `crm_automations`, `satisfaction_surveys`, `calendar_events`, `whatsapp_chats`, `whatsapp_messages`, `exercises_catalog` (leitura autenticada e escrita isolada por tenant) e `lesson_plans`.
- **Proteção LGPD para Dados Clínicos e de Saúde:** Remoção do papel `financeiro` do acesso às coleções clínicas e de treinamento (`workouts`, `physical_assessments`, `assessment_sub_records`, `wellness_checkins`, `elenco_groups`, `student_evaluations`, `student_diet_plans`).
- **Blindagem de `system_settings/{settingId}`:** `allow list` restrito exclusivamente ao ADM Master (`isSystemAdmin()`). Leitura (`get`) limitada a `general`, preferências pessoais (`nutricao_notify_{uid}`) e documentos do próprio tenant (`companyId`, `wellness_thresholds_{companyId}`, `pay_pix_config_{companyId}` e `pay_pix_config` apenas Matriz).
- **Validação de Logs de Auditoria:** Adicionada função `isValidAuditLogPayload(data)` em `security_audit_logs` impedindo campo `password` e limitando tamanhos de `id`, `eventType`, `userEmail` (`<= 128`) e `details` (`<= 1024`).
- **Lint & Deploy:** `npx eslint firestore.rules` aprovado com **0 erros** e implantado no banco ativo via `fax.DeployRules`.

### 2.2. Frontend Multi-Tenant, Listeners e Sanitização
- **`src/App.tsx`:**
  - Alterada a assinatura de `system_settings` de coleção inteira para documento específico `doc(db, 'system_settings', 'general')`.
  - Removido o perfil `'financeiro'` das assinaturas de `wellness_checkins` e `physical_assessments`.
  - Corrigidos os 15 blocos `useEffect` de sincronização automática (`syncCollectionToFirestore`) para retornar `[]` quando uma sessão restrita (`scopedCompany`) não possuir `activeEmpId`, eliminando qualquer fallback não filtrado.
- **`src/components/tabs/FinanceiroTab.tsx` e `src/components/tabs/VbSportPayTab.tsx`:**
  - Prop `companyId` repassada ao módulo GL Profit Pay, isolando o documento Pix por empresa (`pay_pix_config_{companyId}` e chave local correspondente).
  - Adicionada função `sanitizeExternalHttpUrl` bloqueando esquemas inseguros (como `javascript:` e `data:`) na criação e renderização de links de pagamento.
- **`src/components/tabs/TreinosTab.tsx` e `src/components/tabs/treino/ExerciseCatalogView.tsx`:**
  - Carimbo obrigatório de `companyId`/`empresaId` nos exercícios personalizados criados ou editados e sanitização `sanitizeOptionalVideoUrl` (`http:`/`https:`) para links de vídeo.
- **`src/components/tabs/treino/PlanoTreinoView.tsx`:**
  - Listener de `lesson_plans` filtrado por `where('companyId', '==', resolvedCompanyId)` para contas não-master, controle de hidratação (`lessonPlansHydratedRef`) e bloqueio de reenvio em lote de seeds estáticos sem empresa.
- **`src/services/whatsappService.ts` e `src/services/notificationService.ts`:**
  - Resolução de tenant ativo para carimbar `companyId`/`empresaId` em chats, mensagens e notificações antes da sincronização em nuvem, evitando sobrescrita de seeds legados.
- **`src/services/securityService.ts`:**
  - Truncamento preventivo de `userEmail` (<= 128), `userName` (<= 128), `userAgent` (<= 256) e `details` (<= 1024) e remoção recursiva de campos `undefined`/`password` antes de gravar em `security_audit_logs`.

### 2.3. Backend Express (`server.ts`) e Testes Automatizados
- **Cabeçalhos HTTP Seguros (iFrame-Safe):** Desativado `X-Powered-By` e adicionados `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: off` e `Permissions-Policy: camera=(), microphone=(), geolocation=()` (sem `X-Frame-Options` para preservar funcionamento em iFrame).
- **Escape HTML em E-mail Transacional:** Aplicada função `escapeHtml` sobre `companyName`, `ownerName`, `to` e `resetLink` no template HTML de boas-vindas (`sendTransactionalWelcomeEmail`).
- **Validação Estrita de IDs e Revogação de Contas Desativadas:** Validação `isValidEntityId` (`/^[a-zA-Z0-9_-]{1,128}$/`) em `/api/empresas/provision`, `/api/empresas/:empresaId/set-password` e `/api/team/users`, além de verificação explícita `data.active === false` na resolução de perfil para bloquear uso residual de tokens em cache após desativação.
- **Testes e Documentação:**
  - Atualização de `tests/rules.test.ts`, `tests/serverSecurity.test.ts` e `tests/phase4.test.ts`.
  - Criação de `walkthrough.md` com resumo de segurança e verificação passo a passo.
  - Sincronização de versão em `src/version.ts` (`v4.0.29`) e `package.json` (`4.0.29`).
