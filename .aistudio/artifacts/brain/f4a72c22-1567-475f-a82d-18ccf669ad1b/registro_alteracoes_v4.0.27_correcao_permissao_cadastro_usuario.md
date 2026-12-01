# Registro Técnico de Alterações — Versão v4.0.27

**Data:** 25/11/2026  
**Versão Anterior:** `v4.0.26`  
**Nova Versão:** `v4.0.27` (Build `20261125.04`)  
**Escopo:** Correção definitiva de `Missing or insufficient permissions` em `handleAddUser` ao persistir novos usuários/professores no Cloud Firestore.

---

## 1. Diagnóstico da Causa Raiz
1. **Regras de `users` e `system_users` sem fallback completo de tenant e case sensitivity:**
   - `userCompanyId()` não consultava `system_users/{uid}` caso `users/{uid}` existisse sem `companyId`/`empresaId`.
   - `isCompanyOwnerByEmail(companyId)` comparava e-mail sem `.lower()` e não considerava `authUid` já gravado no documento de `empresas_clientes/{companyId}`.
   - Contas órfãs recuperadas em `registerFirebaseAuthAccount` (`users/{uid}` pré-existente sem `companyId`) falhavam em `matchesUserTenant(existing())` na regra de `allow update`.
2. **Sincronização do operador e divergência de sessão em `ConfiguracoesTab.tsx`:**
   - Erros na criação/atualização prévia do documento do operador (`operatorDoc`) eram silenciados com `.catch(() => {})` antes da criação do novo usuário, fazendo a gravação seguinte falhar com `PERMISSION_DENIED`.
   - Não havia checagem de divergência entre `auth.currentUser.email` e `currentUser.email`, nem truncamento explícito dos limites de 128 caracteres exigidos por `isValidUserPayload`.
   - Em `LoginPage.tsx`, atualizações de perfil próprio podiam tocar campos imutáveis quando `companyId` ainda não constava no documento existente.

---

## 2. Alterações Realizadas
- **`firestore.rules` (validado com `@firebase/eslint-plugin-security-rules` e implantado via `fax.DeployRules`):**
  - Adicionado `sysUserDocData()` e fallback em `userRole()` / `userCompanyId()`.
  - Normalizada comparação de e-mail com `.lower()` em `isMasterAdminEmail()`, `isCompanyOwnerByEmail()` e regras de auto-bootstrap de empresa.
  - Adicionado suporte a `authUid == request.auth.uid` em `isCompanyOwnerByEmail(companyId)`.
  - Permitido que o proprietário autenticado da empresa (`isCompanyOwnerByEmail(incoming().companyId)`) crie/atualize membros da equipe (`role != 'admin'`) no próprio tenant em `users`, `system_users` e `folha_teachers`, além de recuperação segura de documentos órfãos sem `companyId` mantendo bloqueio total contra escalação para `admin` e acesso cross-tenant.
- **`src/components/tabs/ConfiguracoesTab.tsx`:**
  - Validada coerência entre `auth.currentUser.email` e `currentUser.email` em `handleAddUser`.
  - Verificação real (`getDoc`) de `users/{uid}` e `system_users/{uid}` do operador antes do cadastro da equipe, sem silenciar falhas.
  - Bloqueio preventivo caso conta de empresa cliente esteja sem `companyId` válido e truncamento defensivo (`slice(0, 128)`) de `name`, `email` e `empresaName`.
- **`src/components/LoginPage.tsx`:**
  - Sanitização defensiva (`name`, `email` <= 128, `active` booleano, `createdAt`) e logging explícito ao sincronizar `users`/`system_users` no login.
- **`eslint.config.mjs`, `tests/rules.test.ts`, `tests/fichaPlansAndTeamSave.test.ts`:**
  - Configuração ESLint para regras Firestore e ampliação da cobertura de testes automatizados.
- **`src/version.ts` & `package.json`:**
  - Incremento obrigatório para `v4.0.27` / `4.0.27`.

---

## 3. Validações Executadas
- `npx eslint firestore.rules` (0 erros).
- Deploy das regras Firestore via `rpc_action` (`fax.DeployRules`).
- Suíte Vitest (`tests/rules.test.ts`, `tests/serverSecurity.test.ts`, `tests/fichaPlansAndTeamSave.test.ts`, `tests/persistenceEcosystem.test.ts`).
- Compilação (`compile_applet`), checagem TypeScript (`lint_applet`) e reinício do servidor (`restart_dev_server`).
