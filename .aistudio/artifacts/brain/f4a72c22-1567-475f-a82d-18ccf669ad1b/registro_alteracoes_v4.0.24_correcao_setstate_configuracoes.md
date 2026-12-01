# Registro Técnico de Alterações — Versão v4.0.24

**Data:** 25/11/2026  
**Build:** `20261125.01`  
**Motivo:** Correção do erro de tempo de execução do React:  
`Cannot update a component (App) while rendering a different component (ConfiguracoesTab). To locate the bad setState() call inside ConfiguracoesTab, follow the stack trace as described in https://react.dev/link/setstate-in-render`

---

## Diagnóstico da Causa Raiz

1. Em `src/components/tabs/ConfiguracoesTab.tsx`, dentro de `handleAddUser`, a chamada `saveSystemUsers(next)` estava sendo executada **dentro** da função updater `setUsers(prev => { ... })`.
2. O React invoca funções updater de `useState` durante a fase de renderização do componente proprietário (`ConfiguracoesTab`).
3. A função `saveSystemUsers` (`src/services/userService.ts`) dispara o evento síncrono `glprofit_system_users_updated`, cujo listener `refreshActiveUser` em `src/App.tsx` executa `setCurrentUser(...)` — atualizando o estado de `App` enquanto `ConfiguracoesTab` ainda estava renderizando.
4. O mesmo padrão de efeito colateral em updater foi identificado em `handleToggle` de `src/components/tabs/configuracoes/NotificacoesConfigView.tsx` (`savePushNotificationPreferences(next)` dentro de `setPreferences(prev => ...)`).

---

## Alterações Realizadas

- **`src/components/tabs/ConfiguracoesTab.tsx`:**
  - Removida a chamada `saveSystemUsers(next)` de dentro de `setUsers(prev => ...)` em `handleAddUser`. A persistência agora ocorre diretamente antes da atualização de estado no manipulador assíncrono, mantendo a função updater pura.
- **`src/components/tabs/configuracoes/NotificacoesConfigView.tsx`:**
  - Movida a chamada `savePushNotificationPreferences(next)` para fora do updater de `setPreferences` em `handleToggle`.
- **`src/App.tsx`:**
  - Adicionada comparação estrutural em `refreshActiveUser` (`setCurrentUser(prev => ...)`) para evitar re-renderizações desnecessárias de `App` quando os dados do usuário ativo não mudarem.
- **`src/version.ts` & `package.json`:**
  - Versão incrementada de `v4.0.23` para `v4.0.24`.

---

## Validações

- Compilação (`vite build`) e verificação de tipos (`tsc --noEmit`) executadas em conjunto após as alterações.
- Servidor de desenvolvimento reiniciado na porta 3000.
