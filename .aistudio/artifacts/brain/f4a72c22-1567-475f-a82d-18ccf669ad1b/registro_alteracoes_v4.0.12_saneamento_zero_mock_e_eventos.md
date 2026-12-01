# Registro de Alterações Técnicas — Versão v4.0.12

**Data:** 23/11/2026  
**Build:** `20261123.04`  
**Objetivo:** Saneamento global Zero-Mock, remoção definitiva da sub-aba "Eventos de Jogos", limpeza de referências legadas (VBSport, "Sistema de Horas" e menções pessoais/Administrador Master fora do perfil Master) e isolamento multi-tenant estrito para perfis de Empresas Clientes.

---

## 1. Remoção Integral da Sub-aba "Eventos de Jogos"
- Exclusão do componente `/src/components/tabs/agenda/AgendaJogosView.tsx`.
- Atualização de `/src/types.ts`, `/src/components/TopNav.tsx`, `/src/services/tabSettingsService.ts`, `/src/components/tabs/AgendaTab.tsx`, `/src/components/tabs/agenda/AgendaCalendarioView.tsx`, `/src/components/tabs/agenda/AgendaEventosView.tsx` e `/src/components/tabs/agenda/AgendaLocacoesView.tsx` para remover completamente a sub-aba `jogos` / categoria `evento_jogo` de todos os perfis e configurações de agenda.

## 2. Eliminação de Dados Fictícios (Política Zero-Mock)
- **Dashboards & Gerencial (DRE):** `/src/components/tabs/dashboards/GerencialDashboard.tsx`, `/src/components/tabs/dashboards/WhatsappDashboard.tsx`, `/src/components/tabs/dashboards/aiDashboardService.ts` e `/src/components/tabs/DashboardsTab.tsx` passaram a calcular o DRE (Receita Operacional Bruta, Deduções, Impostos/Taxas GL Profit Pay e Receita Líquida), métricas de atendimento e prompts analíticos exclusivamente com base nos registros reais da empresa ativa, exibindo estados vazios limpos quando zerados.
- **Relatórios:** `/src/components/tabs/RelatoriosTab.tsx` atualizado para computar **Frequência & Evasão** e **Vendas de Planos & Produtos** a partir das listas reais de `students`, `transactions`, `plans`, `products`, `classes` e `leads`.
- **Agenda -> Eventos Diversos:** `/src/components/tabs/agenda/AgendaEventosView.tsx` passou a contabilizar dinamicamente o card **Certificados Emitidos** em função dos eventos que possuem certificação concluída (`0 eventos` quando vazio).
- **Bem-Estar -> Análise:** `/src/components/tabs/bem_estar/AnaliseView.tsx` corrigido para não exibir o número `"1"` no seletor/filtro de alunos quando `students.length === 0`.
- **CRM & WhatsApp:** Limpeza de KPIs simulados e placeholders legados em `/src/components/tabs/crm/CrmAutomacoesView.tsx`, `/src/components/tabs/crm/CrmAtividadesView.tsx`, `/src/components/tabs/crm/CrmPesquisasView.tsx` (incluindo correção de divisão por zero / `NaN` quando não há respostas de NPS), `/src/mockWhatsappData.ts`, `/src/components/tabs/whatsapp/WhatsappDashboardView.tsx` e demais views do módulo WhatsApp.

## 3. Higiene de Marca & Remoção de Menções ao Administrador Master em Outros Perfis
- **Professores -> Folha de Ponto:** Remoção da legenda `"Sistema de Horas"` e do selo `"VB SPORT"` em `/src/components/tabs/professores/FolhaPontoView.tsx`.
- **Tarefas & Agenda do Professor:** `/src/services/tasksService.ts`, `/src/components/tabs/professores/GoogleTasksView.tsx` e `/src/components/tabs/professores/AgendaProfessorView.tsx` agora derivam colunas e responsáveis dinamicamente por tenant (`getColumnsForTenant(currentUser)`), impedindo a exibição de cards ou menções ao Administrador Master em logins de Empresas Clientes.
- **Treino, Avaliações, Estoque & CRM:** Substituição de valores padrão pessoais e referências legadas em `/src/components/tabs/TreinosTab.tsx`, `/src/components/tabs/EstoqueTab.tsx`, `/src/components/tabs/CrmTab.tsx`, componentes em `/src/components/tabs/treino/*` e `/src/components/tabs/avaliacoes/*` por rótulos neutros da equipe técnica da unidade.

## 4. Isolamento Multi-Tenant em `/src/App.tsx` e Serviços
- Aplicação de filtragem estrita por `companyId`/`empresaId` nas coleções, listeners do Firestore, hooks de sincronização automática (`syncCollectionToFirestore`), handlers de criação/importação de entidades e limpeza de caches locais no logout.
- Integração por empresa ativa adicionada também em `/src/services/folhaPontoService.ts` e `/src/services/tasksService.ts`.

## 5. Controle de Versão e Validação
- Versão incrementada de `v4.0.11` para `v4.0.12` em `/package.json` e `/src/version.ts`.
- Auditoria via busca estática em `src/` para confirmar ausência de resíduos visuais de marca legada, menções indevidas ao Administrador Master ou resíduos de `"Eventos de Jogos"`.
- Verificação de compilação (`vite build`) e checagem de tipos (`tsc --noEmit`).
