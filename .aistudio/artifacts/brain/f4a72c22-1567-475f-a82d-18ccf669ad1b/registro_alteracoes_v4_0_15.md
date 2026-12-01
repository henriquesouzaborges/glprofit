# Registro de Alterações — GL PRO FIT v4.0.15

**Data de entrega:** 23/11/2026  
**Versão de partida:** v4.0.14  
**Versão entregue:** v4.0.15 (`buildNumber: 20261123.07`)  
**Responsável técnico:** Engenharia de Software GL PRO FIT  

---

## 1. Resumo Executivo

A entrega **v4.0.15** consolidou a blindagem de segurança da rota de inteligência artificial no servidor, implantou os **7 módulos de "Cadastros da Empresa"** dentro de `Configurações` (com persistência unitária por documento no Firestore, validações estritas e zero dados fictícios), substituiu todas as listas fixas de planos, serviços, formas de pagamento, locais e modalidades nas telas operacionais pelas novas coleções e atualizou/implantou as regras de segurança do Firestore e o `firebase-blueprint.json` sem remover nenhuma função, aba, coleção, regra ou rota da v4.0.14.

---

## 2. Arquivos Criados e Alterados

### Arquivos Criados
- `src/services/cadastrosService.ts` — helpers unitários (`setDoc`), metadados de auditoria (`companyId`, `createdAt`, `updatedAt`, `createdBy`, `updatedBy`, `ativo`) e controle de única unidade `principal` em `locations`.
- `src/services/cadastrosValidators.ts` — validadores de CPF, CNPJ, e-mail, telefone, CEP, chaves Pix por tipo (`maskPixKey` exibindo apenas os 4 últimos caracteres), limite de 800 KB / URL `https://` para imagens, unicidade case-insensitive por empresa e validação/renderização de variáveis de contrato (`{{...}}`).
- `src/services/goalProgressService.ts` — motor de cálculo real em tempo real das metas (`computeGoalProgress`) baseado em transações financeiras, alunos e turmas reais (sem valores simulados).
- `src/components/tabs/configuracoes/cadastros/CadastroListaBase.tsx` — base responsiva (tabela desktop / cards mobile) com busca, filtro Todos/Ativos/Inativos, ordenação, ações Editar/Duplicar/Ativar-Desativar, modais e feedback toast.
- `src/components/tabs/configuracoes/cadastros/CadastroPlanosView.tsx` — módulo **Planos** (`plans`).
- `src/components/tabs/configuracoes/cadastros/CadastroContratosView.tsx` — módulo **Contratos** (`contract_templates` e emissão em snapshot imutável em `student_contracts` com prévia lado a lado, bloqueio de variável desconhecida e impressão PDF via `window.print()`).
- `src/components/tabs/configuracoes/cadastros/CadastroLocaisView.tsx` — módulo **Local** (`locations`).
- `src/components/tabs/configuracoes/cadastros/CadastroMetasView.tsx` — módulo **Metas** (`goals`).
- `src/components/tabs/configuracoes/cadastros/CadastroMetodosPagamentoView.tsx` — módulo **Métodos de pagamento** (`payment_methods`).
- `src/components/tabs/configuracoes/cadastros/CadastroModalidadesView.tsx` — módulo **Modalidades** (`modalities`).
- `src/components/tabs/configuracoes/cadastros/CadastroServicosView.tsx` — módulo **Serviços** (`services`).
- `tests/serverSecurity.test.ts` — testes automatizados HTTP para a Tarefa A (`401`, `403`, `429` na 31ª chamada, `413` > 1 MB, `200` e cota Gemini `429` sem números fixos).
- `tests/goalProgressService.test.ts` — testes unitários para cálculo de metas, faixas de cores e caso sem dados.
- `tests/cadastrosValidators.test.ts` — testes unitários dos validadores de cadastro.
- `registros/registro_alteracoes_v4_0_15.md` — registro técnico no repositório.

### Arquivos Alterados
- `server.ts` — proteção de `POST /api/ai/dashboard-report` com `verifyBearerToken`, RBAC (`admin`, `empresa`, `gerente`, `financeiro`), rate limit de 30 chamadas/hora/UID + registro em `ai_usage/{uid}`, limite padrão `express.json({ limit: '1mb' })` + handler `413` e `createServerApp()` testável.
- `src/components/tabs/dashboards/aiDashboardService.ts` — inclusão obrigatória do Bearer token nas chamadas de relatório IA e tratamento dos códigos HTTP `401`, `403`, `413` e `429`.
- `src/types.ts` — tipagens `AuditMetadataFields`, `ContractTemplate`, `StudentContract`, `CompanyLocation`, `CompanyGoal`, `GoalComputedProgress`, `CompanyPaymentMethod`, `CompanyModality`, `CompanyService` e ampliações retrocompatíveis em `Plan`, `FinancialTransaction`, `ClassSession`, `SystemUser` e `ConfigSubTab`.
- `src/index.css` — regras `@media print` ocultando `.no-print` e isolando `.print-contract-sheet` durante impressão/PDF de contratos.
- `src/components/Header.tsx`, `src/components/TopNav.tsx`, `src/components/Footer.tsx` — adição de `no-print` para impressão limpa de contratos.
- `src/components/tabs/ConfiguracoesTab.tsx` — nova categoria **"Cadastros da Empresa"** com os 7 cards/sub-abas na ordem solicitada (acessível inclusive ao perfil Empresa Cliente dentro do próprio tenant sem expor configurações globais do sistema).
- `src/App.tsx` — assinaturas `onSnapshot` em tempo real para `contract_templates`, `student_contracts`, `locations`, `goals`, `payment_methods`, `modalities`, `services`, handlers unitários por documento, propagação para abas/modais e atualização de `handleCloseComanda` / `handleConvertLeadToStudent`.
- `src/components/modals/NovoAlunoModal.tsx` — filtragem estrita de planos ativos, formas de pagamento via `payment_methods`, remoção de valor padrão `119.90` e URL externa fixa.
- `src/components/modals/EnviarLinkCadastroModal.tsx` — filtragem de `plans` apenas ativos.
- `src/components/CadastroPage.tsx` — seleção prioritária de planos ativos no vínculo por link.
- `src/components/tabs/AlunosTab.tsx` — repasse de `companyServices`, `paymentMethods` e `studentContracts` para a ficha do aluno.
- `src/components/tabs/alunos/FichaCompletaAlunoView.tsx` — planos ativos em `Dados do Cadastro` e `Venda Rápida`, catálogo de serviços integrado (`services` + legado), métodos de pagamento de `payment_methods` e card colapsável `"Contratos Emitidos"` com visualização e impressão.
- `src/components/tabs/VendasTab.tsx` — formas de pagamento 100% dinâmicas de `payment_methods`, apenas planos ativos, nova sub-aba de catálogo `Serviços` e gravação de `paymentMethodId` / `paymentMethodName` nas vendas.
- `src/components/tabs/ComandasTab.tsx` — fechamento de comanda lendo exclusivamente `payment_methods` ativos e salvando metadados históricos.
- `src/components/tabs/FinanceiroTab.tsx` — seletor e filtro de formas de pagamento lidos de `payment_methods` + exibição fiel de `paymentMethodName` no histórico.
- `src/components/tabs/AgendaTab.tsx` e `src/components/tabs/agenda/AgendaGradeView.tsx` — filtro e criação/edição de turmas conectados a `modalities` (preenchendo duração, capacidade e local padrão editáveis) e `locations` (locais ativos).
- `src/components/tabs/ProfessoresTab.tsx` e `src/components/tabs/professores/FolhaPontoView.tsx` — especialidades dos professores carregadas de `modalities` e turmas da folha de ponto usando `modalities` e `locations` ativos (sem opções fixas como `Futebol Infantil` ou `Campo Society 1`).
- `src/services/folhaPontoService.ts` — suporte ao campo `specialties` em `TeacherProfile`.
- `src/components/tabs/DashboardsTab.tsx` e `src/components/tabs/dashboards/GerencialDashboard.tsx` — card **"Metas do mês"** consumindo `goals` e `computeGoalProgress`.
- `firebase-blueprint.json` e `firestore.rules` — atualização de schemas, validações, permissões e bloqueio de exclusão física + `DeployRules` via Firebase RPC.
- `tests/rules.test.ts` — ampliação da suíte estática para validar regras das 8 coleções da Tarefa B e `ai_usage`.
- `src/version.ts` e `package.json` — versão atualizada para `v4.0.15`.

---

## 3. Resultado por Tarefa

### Tarefa A — Segurança e Limites da Rota de IA
- **Status:** Concluída e validada por testes HTTP automatizados (`tests/serverSecurity.test.ts` — 5/5 testes aprovados).
- Rota `POST /api/ai/dashboard-report` agora exige `verifyBearerToken` (`401` sem token ou inválido).
- Verificação estrita de papel permitida apenas para `admin`, `empresa`, `gerente` e `financeiro` (`403` para `recepcao`, `student`, `treinador`, etc.). Note-se que não existia nenhuma rota `/api/migrate` prévia em `server.ts`.
- Rate limiting de **30 chamadas/hora por `uid`** (`checkAndConsumeAiQuota`) com retorno `429 { "error": "Limite de uso de IA atingido. Tente mais tarde." }` e espelhamento best-effort em `ai_usage/{uid}`.
- Limite global `express.json({ limit: '1mb' })` reduzido de `5mb` para `1mb` com retorno explícito `413`.
- Nenhum log imprime chave API, tokens ou dados sensíveis; erros de cota da API Gemini continuam retornando erro real sem métricas inventadas.

### Tarefa B — Cadastros da Empresa (7 Módulos) & Integrações
- **Status:** Concluída, compilada e integrada.
- Categoria **"Cadastros da Empresa"** adicionada em `Configurações` na ordem exata:
  1. `cadastro_planos` — Planos (`plans`)
  2. `cadastro_contratos` — Contratos (`contract_templates` e `student_contracts`)
  3. `cadastro_locais` — Local (`locations`)
  4. `cadastro_metas` — Metas (`goals`)
  5. `cadastro_metodos_pagamento` — Métodos de pagamento (`payment_methods`)
  6. `cadastro_modalidades` — Modalidades (`modalities`)
  7. `cadastro_servicos` — Serviços (`services`)
- Todos os módulos utilizam `CadastroListaBase.tsx`, gravam 1 documento por operação com metadados de auditoria, implementam duplicação (`" (cópia)"`), ativação/desativação lógica (`ativo: false`), busca, filtro e ordenação sem exclusão física.

### Tarefa C — Regras do Firestore & Blueprint
- **Status:** Concluída, validada e implantada via RPC `fax.DeployRules`.
- `firestore.rules` validado pelo `@firebase/eslint-plugin-security-rules` (0 erros; apenas 1 warning pré-existente na sonda `match /test/connection`).
- Leitura nas 8 coleções (`plans`, `contract_templates`, `student_contracts`, `locations`, `goals`, `payment_methods`, `modalities`, `services`) restrita a usuários autenticados do mesmo `companyId` (`matchesUserTenant`).
- Escrita permitida a `admin`, `empresa` e `gerente` em todas as 8 coleções; `financeiro` habilitado em `payment_methods` e `services`; `recepcao` habilitado apenas na emissão (`create`) de `student_contracts`.
- `student_contracts` possui `allow update: if false;` (snapshot imutável).
- `allow delete: if false;` garantido em todas as 8 coleções da Tarefa B.
- `ai_usage/{uid}` possui `allow read, write: if false;` para clientes (acesso exclusivo do servidor).

### Tarefa D — Persistência, Build, Lint e Testes
- **Persistência:** Operações unitárias via `saveSingleCadastroDoc` / `saveCompanyLocationWithSinglePrincipal` e sincronização via `onSnapshot` em `src/App.tsx`.
- **Lint (`npm run lint` / `tsc --noEmit`):** **0 erros**.
- **Build (`npm run build` / `vite build`):** **Sucesso sem erros**.
- **ESLint Firestore Security Rules:** **0 erros** (1 warning pré-existente em `/test/connection`).
- **Vitest:** **27/27 testes aprovados** nas suítes `tests/serverSecurity.test.ts` (5/5), `tests/goalProgressService.test.ts` (4/4), `tests/cadastrosValidators.test.ts` (4/4), `tests/rules.test.ts` (9/9) e `tests/calculos.test.ts` (5/5).

---

## 4. Mapa de Integrações (Arquivo e Linha)

| Integração | Arquivo(s) | Linhas Principais |
| :--- | :--- | :--- |
| Cadastro/edição de aluno lê `plans` ativos | `src/components/modals/NovoAlunoModal.tsx` | L. 21–24, 58, 221–227 |
| Link de cadastro e auto-cadastro usam `plans` ativos | `src/components/modals/EnviarLinkCadastroModal.tsx` / `src/components/CadastroPage.tsx` | L. 386 (`EnviarLink`); L. 226–227, 390–391 (`CadastroPage`) |
| Conversão de Lead usa primeiro plano ativo | `src/App.tsx` | L. 1894 |
| Ficha do aluno — Dados do Cadastro (planos ativos) | `src/components/tabs/alunos/FichaCompletaAlunoView.tsx` | L. 162, 1368–1379 |
| Venda Rápida na ficha lê `plans`, `services` e `payment_methods` | `src/components/tabs/alunos/FichaCompletaAlunoView.tsx` | L. 162–186, 413–460, 2345–2544 |
| Vendas (PDV) usa `payment_methods`, `plans` ativos e `services` | `src/components/tabs/VendasTab.tsx` | L. 52–82, 134–135, 196–235, 437–455 |
| Lanchonete (Comandas) usa `payment_methods` e grava nome histórico | `src/components/tabs/ComandasTab.tsx` / `src/App.tsx` | L. 68–86, 586–605 (`ComandasTab`); L. 2466–2494 (`App.tsx`) |
| Financeiro lê e filtra por `payment_methods` preservando histórico | `src/components/tabs/FinanceiroTab.tsx` | L. 77–102, 140, 157–158, 477, 628–642 |
| Agenda > Grade de turmas lê `modalities` e `locations` | `src/components/tabs/AgendaTab.tsx` / `src/components/tabs/agenda/AgendaGradeView.tsx` | L. 55–140, 245, 310, 744–890 (`AgendaGradeView`) |
| Professores > Especialidades e Turmas lê `modalities` e `locations` | `src/components/tabs/ProfessoresTab.tsx` / `src/components/tabs/professores/FolhaPontoView.tsx` | L. 69–75, 1686–1730, 1882–1908 (`FolhaPontoView`) |
| Dashboards > Gerencial exibe "Metas do mês" via `goals` | `src/components/tabs/DashboardsTab.tsx` / `src/components/tabs/dashboards/GerencialDashboard.tsx` | L. 17, 194–260 (`GerencialDashboard`) |
| Ficha do aluno lista `student_contracts` emitidos + impressão | `src/components/tabs/AlunosTab.tsx` / `src/components/tabs/alunos/FichaCompletaAlunoView.tsx` | L. 187–194, 1035–1085 (`FichaCompletaAlunoView`) |

---

## 5. Listas Fixas Substituídas

1. `src/components/tabs/VendasTab.tsx` (~L. 337 antiga): array fixo `['pix', 'cartao_credito', 'cartao_debito', 'dinheiro']` substituído por `activePaymentMethods` oriundo de `payment_methods`.
2. `src/components/tabs/ComandasTab.tsx` (~L. 560–562 antiga): array fixo de 4 meios de pagamento no fechamento da comanda substituído por `activePaymentMethods` oriundo de `payment_methods`.
3. `src/components/tabs/alunos/FichaCompletaAlunoView.tsx`: seletor fixo de 4 formas de pagamento na Venda Rápida substituído por `activePaymentMethods`; lista de serviços unificada com a nova coleção `services`.
4. `src/components/tabs/FinanceiroTab.tsx`: seletor fixo de forma de pagamento no modal "Nova Movimentação" e filtro fixo substituídos por `activePaymentMethods` + labels reais de transações antigas.
5. `src/components/modals/NovoAlunoModal.tsx`: seletor fixo de método de pagamento substituído por `activePaymentMethods`, removidos valor fallback fixo `119.90` e URL placeholder de avatar externa.
6. `src/components/tabs/agenda/AgendaGradeView.tsx`: lista fixa de modalidades (`Musculação`, `Funcional`, `Pilates`, `Spinning`, `Cross Training`, `Muay Thai`) e campos fixos de sala substituídos por `modalities` e `locations` com alerta orientativo quando vazio.
7. `src/components/tabs/professores/FolhaPontoView.tsx`: valores padrão fixos `'Futebol Infantil'`, `'Campo Society 1'` e `'Campo Society 1 & 2'` substituídos por seleção real de `modalities` e `locations` + seleção múltipla de especialidades do professor a partir de `modalities`.

---

## 6. Checklist por Módulo de Cadastro (Tarefa D.6)

| Módulo | Criar | Editar | Duplicar (` (cópia)`) | Desativar/Reativar (`ativo`) | Busca / Filtro / Ordenação | Validações Estritas | Persistência `setDoc`/`onSnapshot` | Integração Ativos vs. Inativos |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1. Planos (`plans`) | OK | OK | OK | OK | OK | OK (nome 3–60 único, preço > 0, promo < valor) | OK | OK (inativo oculto em matrículas/vendas) |
| 2. Contratos (`contract_templates` / `student_contracts`) | OK | OK (incrementa versão) | OK | OK | OK | OK (bloqueia `{{var}}` desconhecida; snapshot imutável) | OK | OK (listado na ficha do aluno + print PDF) |
| 3. Local (`locations`) | OK | OK | OK | OK | OK | OK (CEP, UF, foto ≤ 800 KB, 1 `principal`) | OK | OK (seletores da Agenda e Professores) |
| 4. Metas (`goals`) | OK | OK | OK | OK | OK | OK (alvo > 0, sem valores manuais, sem dados tratado) | OK | OK ("Metas do mês" no Gerencial) |
| 5. Métodos de Pagamento (`payment_methods`) | OK | OK | OK | OK | OK | OK (Pix por tipo, parcelas crédito 1–12, máscara 4 últimos dígitos) | OK | OK (PDV, Lanchonete, Financeiro, Matrícula) |
| 6. Modalidades (`modalities`) | OK | OK | OK | OK | OK | OK (nome único, duração 15–240, cap ≥ 1) | OK | OK (Turmas da Agenda + Especialidades Prof.) |
| 7. Serviços (`services`) | OK | OK | OK | OK | OK | OK (pacote ≥ 2, comissão 0–100% se professor) | OK | OK (Venda Rápida e PDV Serviços) |

---

## 7. Conferência de Preservação em Relação à v4.0.14

- Nenhuma aba de `TopNav` (`inicio`, `dashboards`, `clientes`, `professores`, `crm`, `agenda`, `whatsapp`, `pay`, `financeiro`, `vendas`, `estoque`, `comandas`, `relatorios`, `empresas_clientes`, `configuracoes`), sub-aba de `Financeiro` (incluindo `PlanosServicosView`), rota backend (`/api/empresas/*`, `/api/cadastro/*`, `/api/lgpd/*`) ou regra de acesso por perfil (v4.0.14 perfil da empresa e botão "Módulos" por aluno) foi removida.
- Em `ConfiguracoesTab.tsx`, o perfil `empresa`/`gerente` continua visualizando apenas o próprio perfil empresarial na aba `Geral` e ganhou acesso seguro exclusivamente aos seus **Cadastros da Empresa** isolados por `companyId`.

---

## 8. Pendências e Motivo

1. **Execução do Emulador Local do Firestore (`@firebase/rules-unit-testing`):**
   - **Motivo:** O ambiente de execução Linux não possui Runtime Java (`which java` retornou vazio) nem emulador Firestore ativo em execução no container.
   - **Mitigação aplicada:** Foram executados testes estruturais e semânticos via `@firebase/eslint-plugin-security-rules` (parser oficial ANTLR4 das Firebase Security Rules -> **0 erros**), ampliação de `tests/rules.test.ts` (9/9 testes aprovados) e deploy real das regras via `rpc_action` (`fax.DeployRules` bem-sucedido).
2. **Suíte legada `tests/phase4.test.ts` (3 asserções históricas de v4.0.4):**
   - **Motivo:** Preservação sem alteração de arquivos históricos da v4.0.4: o arquivo `tests/phase4.test.ts` possui 3 asserções estáticas datadas da v4.0.4 (`'4.0.4'` como versão, texto literal `'FRIENDLY_CONNECTION_ERROR'` em `App.tsx` que mudou na v4.0.6, e bloqueio total de `financeiro`/`avaliacoes`/`nutricao`/`bem_estar` para `student` que foi intencionalmente liberado para gestão modular na v4.0.14). Nenhuma das 5 suítes atuais/novas falhou (`27/27` aprovadas).
3. **Verificação visual manual completa dos fluxos B2B no navegador após upload de dados reais:**
   - **Motivo:** Como a política Zero-Mock proíbe criar dados fictícios em coleções novas no banco de produção, recomenda-se que o administrador valide em tela o preenchimento inicial de ao menos 1 método de pagamento e 1 modalidade na aba `Configurações > Cadastros da Empresa` para popular imediatamente os novos seletores da operação.
