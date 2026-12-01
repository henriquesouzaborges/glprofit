# Registro Técnico de Alterações — Versão v4.0.28

**Data:** 25 de Novembro de 2026  
**Build:** `20261125.05`  
**Motivo:** Varredura completa de todos os fluxos de criação, edição, ativação/bloqueio e sincronização de usuários da equipe/professores para eliminar definitivamente o erro `"Permissão negada ao salvar o usuário no banco em nuvem (Firestore)"` (`v4.0.27`) e assegurar a publicação das regras do Firestore.

---

## 1. Diagnóstico da Varredura

1. **Publicação de `firestore.rules` (v4.0.27 -> v4.0.28):**  
   A versão anterior das regras excedia o limite estático de complexidade AST do Firebase Rules devido à duplicação de chamadas a `sysUserDocData()` e `isCompanyOwnerByEmail()` em múltiplos ramos. A simplificação manteve todas as travas de segurança (`!('password' in request.resource.data)`, `incoming().role != 'admin'`, isolamento multi-tenant, comparação case-insensitive `.lower()` e validação por `authUid`) e permitiu a publicação direta via `DeployRules`.
2. **Pré-validação do Gestor e da Empresa antes do Firebase Auth (`ConfiguracoesTab.tsx`):**  
   - `handleAddUser` antes executava `registerFirebaseAuthAccount` mesmo quando `users/{uid}` e `system_users/{uid}` do gestor divergiam ou falhavam na sincronização, deixando contas órfãs no Auth e estourando `permission-denied` ao gravar o novo usuário.
   - Agora a verificação de existência de `empresas_clientes/{targetCompanyId}`, o auto-vínculo de `authUid`, o alinhamento estrito de `users/{uid}` + `system_users/{uid}` do operador e a checagem de duplicidade de e-mail no Firestore acontecem **antes** da criação da conta no Firebase Auth.
   - Além disso, o fluxo verifica se contas recuperadas já pertencem a outro tenant antes de gravar, evitando conflitos multi-tenant.
3. **Edição, Status e Folha de Ponto (`ConfiguracoesTab.tsx`, `folhaPontoService.ts`):**  
   - `handleSaveEditedUser` e `handleToggleUserStatus` passaram a aguardar (`await`) a persistência em `users` e `system_users` com tratamento e feedback explícito em vez de `.catch(() => {})` silencioso.
   - `saveFolhaTeachers` ganhou `options.skipFirestoreSync` e sanitização estrita de IDs/campos, evitando que lotes antigos reenviem documentos legados inválidos quando um novo professor é gravado diretamente via `saveDocToFirestore('folha_teachers', newTeacher)`.
4. **Higiene de Placeholders `emp-usr-*` e Login (`LoginPage.tsx`, `userService.ts`, `App.tsx`):**  
   - No login do gestor da empresa, `authUid` é vinculado em `empresas_clientes/{id}` e eventuais documentos legados `system_users/emp-usr-{id}` são removidos.
   - `userService.ts` impede que documentos `emp-usr-*` sobrescrevam o usuário real vinculado ao UID do Firebase Auth e valida campos obrigatórios (`role`, `active` booleano) antes do sync em lote.
   - `App.tsx` habilitou `recoverOrphanedWithPassword` nos fluxos de cadastro/redefinição de senha de empresa cliente e limpeza de `emp-usr-*`.
5. **Proteção Cross-Tenant no Backend (`server.ts`):**  
   - `POST /api/team/users` passou a verificar `users/{uid}` e `system_users/{uid}` antes de atualizar senha de uma conta preexistente no `adminAuth`, bloqueando com HTTP `409` caso pertença a outro ambiente ou perfil `admin`.

---

## 2. Arquivos Alterados

- `firestore.rules` (implantado via `DeployRules` RPC e validado com ESLint `0` erros)
- `src/components/tabs/ConfiguracoesTab.tsx`
- `src/components/LoginPage.tsx`
- `src/services/userService.ts`
- `src/services/folhaPontoService.ts`
- `src/App.tsx`
- `server.ts`
- `tests/fichaPlansAndTeamSave.test.ts`
- `src/version.ts`
- `package.json`
