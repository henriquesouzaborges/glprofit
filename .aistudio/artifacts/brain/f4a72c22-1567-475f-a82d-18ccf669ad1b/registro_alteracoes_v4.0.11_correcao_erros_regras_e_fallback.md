# Registro de Alterações Técnicas — Versão v4.0.11

**Data:** 23/11/2026  
**Versão:** `v4.0.11` (`buildNumber: 20261123.03`)  
**Objetivo:** Eliminar integralmente os erros de código, rede e permissão do Firestore exibidos após a criação de senha de acesso de Empresa Cliente e ao acessar módulos operacionais como usuário de Empresa Cliente ou Administrador Master.

---

## 1. Diagnóstico das Causas Raiz

1. **Avaliação de ID de Documento em Operações `list` nas Regras do Firestore (`firestore.rules`):**
   - Mais de 20 coleções operacionais utilizavam `allow read` chamando `isValidId(<docId>)`. Como consultas de coleção (`onSnapshot(collection(...))`) executam operação `list` sem um ID de documento único definido, a avaliação da função falhava em tempo de execução no Firestore Rules, gerando múltiplos avisos e retentativas em cascata.
   - Na coleção `empresas_clientes`, a regra `allow list` referenciava `userCompanyId() == empresaId`, além de ainda não contemplar `existing().id == userCompanyId()` para consultas filtradas por `[where('id', '==', activeCompany.id)]`.
   - Na auto-atualização do documento do usuário em `users` e `system_users` durante o login (`LoginPage.tsx`), o conjunto de campos permitidos em `affectedKeys().hasOnly(...)` não incluía `permissions`, `department` e `empresaName`.
   - Faltava a regra explícita para `folha_ponto`, disparada em conjunto com `folha_records` ao gravar registros de ponto.

2. **Respostas HTTP 503 e Logs de Erro no Fallback do Servidor (`server.ts` / `App.tsx`):**
   - Os endpoints administrativos `/api/empresas/provision`, `/api/empresas/resend-welcome`, `/api/empresas/:empresaId/set-password` e `/api/empresas/:empresaId/status` retornavam HTTP `503` e registravam `console.error` quando o Admin SDK não possuía credenciais IAM de servidor no ambiente local/preview antes do fallback automático no cliente. Isso produzia erros vermelhos de rede (`Failed to load resource: 503`) no console mesmo quando o fluxo no cliente concluía com sucesso.

3. **Consultas e Sincronizações em Lote sem Escopo de Empresa (`App.tsx` / `userService.ts` / `securityService.ts`):**
   - As assinaturas em tempo real de `workouts` e `financial_transactions` em `App.tsx` não recebiam `studentConstraints` (`where('companyId', '==', activeCompany.id)`) para usuários vinculados a uma Empresa Cliente, falhando na verificação `matchesOptionalTenant(existing())` quando havia registros de outro tenant.
   - Os hooks de sincronização automática (`students`, `financial_transactions`, `workouts`) e `saveSystemUsers` podiam enviar itens em cache local de outros tenants ou com comprimento superior ao permitido pelas regras.
   - `securityService.ts` tentava persistir logs em `security_audit_logs` mesmo antes de haver sessão autenticada (`LOGIN_FAILED`), disparando erro de permissão.

---

## 2. Alterações Realizadas

| Arquivo | Alteração |
| :--- | :--- |
| `firestore.rules` | Separação de `allow read` em `allow get` (com `isValidId`) e `allow list` (sem variável de documento) em todas as coleções operacionais; remoção de `empresaId` de `allow list` em `empresas_clientes` mantendo `existing().id == userCompanyId()`; inclusão de `'permissions'`, `'department'`, `'empresaName'` no auto-update de `users` e `system_users`; adição de regras para `folha_ponto`. |
| `server.ts` | Conversão do fallback Starter Tier nos endpoints `/api/empresas/provision`, `/api/empresas/resend-welcome`, `/api/empresas/:empresaId/set-password` e `/api/empresas/:empresaId/status` para retorno HTTP `200` com `{ ok: false, fallbackToClient: true }` e `console.warn`, preservando códigos `400`, `401` e `403`. |
| `src/App.tsx` | Inclusão de `studentConstraints` nas assinaturas `workouts` e `financial_transactions`; filtragem por `companyId` nos auto-syncs de `students`, `financial_transactions` e `workouts`; truncamento seguro (128 caracteres) e ordenação sequencial de gravação/limpeza em `handleSetEmpresaPassword` e `handleAddEmpresa`; inclusão de `companyId`/`empresaId` nas transações geradas em `handleCloseComanda`. |
| `src/services/userService.ts` | Validação de formato de ID (`/^[a-zA-Z0-9_-]{1,128}$/`), normalização de tamanho de `name` e `email` (`<= 128`) e filtragem estrita de tenant em `saveSystemUsers` antes de sincronizar `system_users`. |
| `src/services/securityService.ts` | Condicionamento da gravação de `security_audit_logs` no Firestore à existência de usuário autenticado (`auth?.currentUser`). |
| `src/lib/firebase.ts` | Inicialização sob demanda da instância secundária do Firestore apenas quando `onAuthenticatedWrite` é fornecido. |
| `src/version.ts` & `package.json` | Atualização de versão para `v4.0.11` (`buildNumber: 20261123.03`) e registro no changelog oficial. |

---

## 3. Validações Executadas

- Implantação das regras atualizadas via `DeployRules` (`firestore.rules`).
- Compilação do projeto (`vite build`) e verificação estática de tipos TypeScript (`tsc --noEmit`).
- Reinício do servidor de desenvolvimento na porta `3000`.
