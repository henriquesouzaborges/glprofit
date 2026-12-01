# Registro de Alterações — Versão v4.0.7 (GL PRO FIT)

**Data de Liberação:** 18/11/2026  
**Build:** `20261118.03`  
**Status:** Estável  

---

## Resumo Executivo

A versão **v4.0.7** corrige o erro `Uncaught TypeError: Failed to fetch dynamically imported module` ao abrir a aba **Clientes** (`AlunosTab.tsx`) e protege todos os módulos sob demanda contra oscilações de rede ou atualizações do servidor durante o uso.

---

## Causa Raiz Identificada

- As abas do sistema eram carregadas exclusivamente via `React.lazy(() => import(...))` sem política de retentativa e sem `ErrorBoundary` ao redor do `<Suspense>` em `src/App.tsx`.
- Quando ocorria uma oscilação de rede no navegador ou reinício/atualização do servidor enquanto a sessão já estava aberta, a importação dinâmica de `AlunosTab.tsx` (ou de qualquer outra aba) lançava `Uncaught TypeError: Failed to fetch dynamically imported module`, interrompendo a renderização da tela.

---

## Alterações Implementadas

### 1. Importação Direta das Abas Principais (`src/App.tsx`)
- `InicioTab` e `AlunosTab` passaram a ser importados diretamente no bundle principal (junto a `EmpresasClientesTab`), garantindo abertura imediata da tela inicial e da aba **Clientes** sem requisição de módulo dinâmico separado.

### 2. Helper `lazyWithRetry` e `TabErrorBoundary` (`src/components/TabErrorBoundary.tsx`, `src/App.tsx`)
- Criado `lazyWithRetry` para envolver os demais 16 módulos carregados sob demanda (`DashboardsTab`, `ProfessoresTab`, `CrmTab`, `AgendaTab`, `WhatsappTab`, `VbSportPayTab`, `FinanceiroTab`, `EstoqueTab`, `ComandasTab`, `TreinosTab`, `AvaliacoesFisicasTab`, `NutricaoTab`, `BemEstarTab`, `RelatoriosTab`, `ConfiguracoesTab` e `VendasTab`), realizando até 3 tentativas automáticas e, em caso de bundle desatualizado em aba aberta, um recarregamento único seguro (`sessionStorage` com trava de 15s contra loop).
- Criado o componente `TabErrorBoundary` envolvendo o `<Suspense>` em `src/App.tsx`, com reset automático ao trocar de aba e botões **Tentar Novamente** e **Recarregar Sistema** caso uma falha persista.

### 3. Controle de Versão (`src/version.ts`, `package.json`)
- Versão incrementada de `v4.0.6` para `v4.0.7` (`buildNumber: 20261118.03`).

---

## Arquivos Afetados
- `src/components/TabErrorBoundary.tsx` (novo)
- `src/App.tsx`
- `src/version.ts`
- `package.json`

## Validações Executadas
- Compilação de produção (`compile_applet`) e validação TypeScript (`lint_applet`).
- Reinício do servidor de desenvolvimento (`restart_dev_server`) após a compilação para garantir grafo Vite atualizado.
