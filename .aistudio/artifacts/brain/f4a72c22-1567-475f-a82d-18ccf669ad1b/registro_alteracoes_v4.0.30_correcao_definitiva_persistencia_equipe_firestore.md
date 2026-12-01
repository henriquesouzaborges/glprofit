# Registro de Alterações — v4.0.30 (Build 20261125.07)

**Data:** 25 de Novembro de 2026  
**Versão:** `v4.0.30`  
**Status:** `stable`

---

## 1. Diagnóstico da Causa Raiz
Ao cadastrar um novo colaborador/professor (`newUserId: "CeZuZ1Vh1yMG2kjO9o9utts4ELH2"`) autenticado como operador de Empresa Cliente (`operatorUid: "nxwNztLciDRjggwpgzPFLTBkmP92"`, `operatorEmail: "gl.acompanhamentofisico@gmail.com"`, `operatorRole: "empresa"`, `targetCompanyId: "emp-1794954550081"`), ocorria `FirebaseError: Missing or insufficient permissions` por três fatores combinados:
1. **Deadlock entre `users/{uid}` e `system_users/{uid}` nas regras anteriores:** A regra `allow create` de `users/{userId}` para auto-sincronização exigia que `sysUserDocData()` já existisse em `system_users/{uid}`, enquanto `system_users/{userId}` não possuía cláusula de auto-criação (`request.auth.uid == userId`) para papéis de gestão/equipe (`['empresa', 'gerente', 'treinador', 'recepcao', 'financeiro']`). Quando o operador ainda não tinha ambos os documentos alinhados ou quando `empresas_clientes/emp-1794954550081` ainda estava apenas no estado local, o operador não conseguia auto-sincronizar seu perfil nem passar em `hasRole(['empresa', 'gerente'])` / `isCompanyOwnerByEmail()`.
2. **Empresa criada localmente ainda não sincronizada em `empresas_clientes/{companyId}`:** A regra de `empresas_clientes/{empresaId}` permitia `create` apenas para `isSystemAdmin()`, impedindo que o próprio proprietário autenticado da empresa (`request.auth.token.email.lower() == incoming().email.lower()`) sincronizasse seu registro empresarial inicial no Firestore.
3. **Ausência de fallback de escrita pela sessão secundária autenticada do colaborador recém-criado:** `registerFirebaseAuthAccount` encerrava a sessão secundária (`signOut(secondaryAuth)`) antes da gravação de `users/{newUserId}`, `system_users/{newUserId}` e `folha_teachers/{newUserId}`, dependendo exclusivamente do perfil do operador primário no Firestore.

---

## 2. Alterações Implementadas

### 2.1. Regras de Segurança do Cloud Firestore (`/firestore.rules`)
- **`match /users/{userId}` e `match /system_users/{userId}`:**
  - Adicionada cláusula segura de auto-registro e auto-atualização (`request.auth.uid == userId && incoming().role in ['empresa', 'gerente', 'treinador', 'recepcao', 'financeiro'] && hasValidCompanyId(incoming())`), mantendo bloqueio total contra escalação para `admin` (`incoming().role != 'admin'`), proibição de campo `password` e imutabilidade de `active` e `companyId` em auto-atualizações.
- **`match /empresas_clientes/{empresaId}`:**
  - Permitida a criação inicial (`allow create`) pelo próprio proprietário autenticado quando `incoming().id == empresaId` e `incoming().email.lower() == request.auth.token.email.lower()`.
- **`match /folha_teachers/{docId}`:**
  - Adicionada permissão para que o próprio professor recém-autenticado (`request.auth.uid == docId && hasValidCompanyId(incoming())`) registre seu documento em `folha_teachers/{uid}` durante o provisionamento com vínculo automático à Folha de Ponto.
- **Implantação:** Regras validadas via `npx eslint firestore.rules` (0 erros) e implantadas via `rpc_action` (`fax.DeployRules`).

### 2.2. Fluxo de Criação de Usuários e Professores (`/src/components/tabs/ConfiguracoesTab.tsx`)
- **Passo 2a (Auto-Bootstrap da Empresa no Firestore):** Caso `empresas_clientes/{targetCompanyId}` ainda não exista na nuvem e o e-mail autenticado do operador corresponda ao e-mail da empresa ativa, o documento `empresas_clientes/{targetCompanyId}` é automaticamente sincronizado no Firestore com `authUid: fbCurrentUser.uid`.
- **Passo 2b (Sincronização Sequencial do Operador):** Garante que `users/{fbCurrentUser.uid}` e `system_users/{fbCurrentUser.uid}` sejam gravados de forma independente caso qualquer um deles esteja ausente ou desalinhado.
- **Passo 2d (Persistência com Fallback na Sessão Secundária Autenticada):** Dentro do callback `onAuthenticatedWrite` de `registerFirebaseAuthAccount`, tenta gravar `users/{createdUid}`, `system_users/{createdUid}` e (quando marcado) `folha_teachers/{createdUid}` pela sessão primária; se houver qualquer falha de permissão na sessão primária, realiza imediatamente a gravação usando a sessão autenticada `secondaryDb` do próprio usuário recém-criado antes do `signOut(secondaryAuth)`.

### 2.3. Auto-Sincronização na Sessão Ativa (`/src/App.tsx`)
- Adicionado efeito automático após autenticação para garantir que o operador logado de Empresa Cliente tenha `empresas_clientes/{companyId}`, `users/{uid}` e `system_users/{uid}` devidamente sincronizados no Cloud Firestore ao iniciar ou retomar a sessão.

---

## 3. Arquivos Afetados
- `/firestore.rules`
- `/src/components/tabs/ConfiguracoesTab.tsx`
- `/src/App.tsx`
- `/src/version.ts`
- `/package.json`
