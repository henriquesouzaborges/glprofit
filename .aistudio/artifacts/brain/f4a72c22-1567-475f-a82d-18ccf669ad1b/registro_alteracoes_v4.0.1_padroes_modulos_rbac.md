# Registro de Alterações — GL PRO FIT v4.0.1

**Data:** 17 de Novembro de 2026  
**Build:** `20261117.02`  
**Status:** Estável (`stable`)  
**Escopo:** Padronização de Módulos Liberados por Perfil de Usuário (ADM Master, Empresa Cliente e Aluno)

---

## 1. Resumo Executivo

A versão **v4.0.1** consolida os padrões obrigatórios de liberação de módulos por tipo de conta no sistema **GL PRO FIT**, eliminando vazamentos entre permissões correlatas, impedindo concessão indevida de módulos não contratados na unidade e entregando uma experiência exclusiva e enxuta para o perfil **Aluno**.

### Regras Aplicadas por Perfil

1. **ADM Master (`glprofit.adm@gmail.com`)**
   - Acesso irrestrito a todos os módulos do sistema (`['all']`), incluindo gestão B2B (`empresas_clientes`) e controle granular dos módulos de cada empresa cliente.

2. **Empresa Cliente (`role === 'empresa'` e subusuários vinculados à unidade)**
   - **9 módulos liberados por padrão:**
     - Painel Inicial (`inicio`)
     - Dashboards (`dashboards`)
     - Clientes (`clientes` / alias `alunos`)
     - Professores (`professores`)
     - CRM (`crm`)
     - Agenda (`agenda`)
     - Financeiro (`financeiro`)
     - Relatórios (`relatorios`)
     - Configurações (`configuracoes`)
   - **Módulos adicionais bloqueados por padrão (liberados apenas pelo ADM Master):**
     - WhatsApp (`whatsapp`), GL Profit Pay (`pay`), Vendas (`vendas`), Estoque (`estoque`), Comandas (`comandas`), Treino (`treino`/`treinos`), Bem-Estar (`bem_estar`), Avaliações Físicas (`avaliacoes`), Nutrição (`nutricao`).
   - Correção de vazamentos cruzados: `treino` não libera mais `avaliacoes`, `nutricao`, `bem_estar` ou `professores`; `financeiro` não libera mais `pay` ou `vendas`.
   - Subusuários criados ou editados dentro de uma Empresa Cliente só visualizam e recebem módulos previamente habilitados para a respectiva empresa pelo ADM Master, com sincronização em tempo real da sessão ativa.

3. **Aluno (`role === 'student' | 'aluno'`) — Sistema Exclusivo do Aluno**
   - Acesso restrito exclusivamente a 3 módulos na navegação superior (`TopNav`):
     1. **Meu Perfil (`inicio`):** Exibição da ficha cadastral do aluno (Nome, E-mail, Telefone, Unidade, Plano/Modalidade, Matrícula, Status, aceite LGPD e avatar) e apenas 2 atalhos rápidos (*Treino do Dia* e *Agenda*).
     2. **Treino do Dia (`treino`):** Modo exclusivo de visualização (`TreinoDoDiaView` em `isStudentMode`), bloqueado para prescrição/troca de aluno, sem fallback fictício e sincronizado em tempo real com a coleção `workouts` do Firestore respeitando o tenant (`companyId` / `studentUserId`).
     3. **Agenda (`agenda`):** Acesso somente leitura restrito às sub-abas **Calendário** e **Grade de Turmas**, ocultando Locações, Jogos, Eventos, indicadores de faturamento, botões de criação/edição/exclusão, chamada e inscrição.

---

## 2. Arquivos Afetados

| Arquivo | Alterações Realizadas |
| :--- | :--- |
| `src/types.ts` | Adicionados campos opcionais `studentUserId`, `studentEmail`, `companyId` e `empresaId` na interface `WorkoutPlan`. |
| `src/services/userService.ts` | Exportadas constantes `DEFAULT_EMPRESA_ALLOWED_MODULES` (9 módulos), `DEFAULT_STUDENT_PERMISSIONS` (`['inicio', 'treino', 'agenda']`) e helper `isModuleEnabledInCompany`; estreitado `STUDENT_ALLOWED_TABS` e removidos vazamentos de permissão em `hasTabPermission`. |
| `server.ts` | Atualizada lista padrão de `allowedModules` no endpoint `POST /api/empresas/provision` para os 9 módulos padrão de Empresa Cliente. |
| `src/components/tabs/EmpresasClientesTab.tsx` | Incluído `'configuracoes'` em `ALL_MODULES`; atualizado preset e padrão de novas empresas para `[...DEFAULT_EMPRESA_ALLOWED_MODULES]` ("Padrão Empresa (9 módulos)"). |
| `src/components/LoginPage.tsx` | Atualizado `STUDENT_PORTAL_PERMISSIONS` para `DEFAULT_STUDENT_PERMISSIONS`. |
| `src/components/CadastroPage.tsx` | Atualizadas permissões iniciais no cadastro de aluno e responsável para `[...DEFAULT_STUDENT_PERMISSIONS]`. |
| `src/components/modals/NovoUsuarioModal.tsx` | Filtragem de módulos exibidos e concedidos com base nos módulos liberados para a empresa via `isModuleEnabledInCompany`; presets alinhados por papel. |
| `src/components/modals/EditarUsuarioModal.tsx` | Filtragem de módulos editáveis pela empresa e restrição automática de permissões de alunos a `[...DEFAULT_STUDENT_PERMISSIONS]`. |
| `src/components/TopNav.tsx` | Navegação exclusiva de 3 itens para alunos (*Meu Perfil*, *Treino do Dia*, *Agenda* com apenas Calendário e Grade); sub-aba `gl_profit_pay` protegida por `hasTabPermission('pay', currentUser)`. |
| `src/components/tabs/InicioTab.tsx` | Reformulado modo aluno com cartão de perfil cadastral completo e exatamente 2 atalhos (*Treino do Dia* e *Agenda*). |
| `src/components/tabs/TreinosTab.tsx` | Modo exclusivo para aluno renderizando apenas `TreinoDoDiaView` com filtragem estrita pelo aluno logado. |
| `src/components/tabs/treino/TreinoDoDiaView.tsx` | Suporte a `isStudentMode`: oculta seletor de alunos, remove fallbacks `INITIAL_*` e exibe estado vazio limpo quando não há treino prescrito. |
| `src/components/tabs/AgendaTab.tsx` | Suporte a `isStudentMode`, limitando sub-abas a `calendario` e `grade`. |
| `src/components/tabs/agenda/AgendaCalendarioView.tsx` | Suporte a `isStudentMode` somente leitura (oculta KPIs financeiros, botões de criação/edição/exclusão/WhatsApp e mensagens legadas). |
| `src/components/tabs/agenda/AgendaGradeView.tsx` | Suporte a `isStudentMode` somente leitura (oculta criação de turmas, matrículas, chamada em lote e controles administrativos). |
| `src/components/tabs/ConfiguracoesTab.tsx` | Filtragem de sub-abas de configurações via `hasTabPermission` para não-masters. |
| `src/App.tsx` | Assinatura de `workouts` no Firestore para alunos, enriquecimento de `companyId`/`studentUserId` em `onAddWorkout`, sincronização em tempo real das permissões da sessão com `empresasClientes` e travamento de sub-abas no modo aluno. |
| `tests/phase4.test.ts` | Atualizada verificação de versão (`4.0.1` / `v4.0.1`) e adicionada suíte de testes cobrindo os 9 módulos padrão de Empresa Cliente, ausência de vazamentos e isolamento de 3 abas do Aluno. |
| `package.json` & `src/version.ts` | Versão sincronizada para `4.0.1` / `v4.0.1` com registro de changelog atualizado. |

---

## 3. Validações Executadas

- **`npm test` (`vitest run`):** 3 arquivos de teste, **19/19 testes aprovados** (incluindo os novos testes de RBAC e padrões de módulos v4.0.1).
- **`npm run build` (`compile_applet`):** Compilação Vite concluída com sucesso, sem erros de build.
- **`npm run lint` (`tsc --noEmit` / `lint_applet`):** Verificação estrita TypeScript concluída com 0 erros.
