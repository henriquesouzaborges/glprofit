# Registro Técnico de Alterações — Versão v4.0.21

**Data:** 24/11/2026  
**Escopo:** Remoção de Planos, Serviços e Valores Fictícios no Cadastro de Alunos e Fluxos Multi-Tenant

---

## 1. Objetivo
Garantir que, ao cadastrar um aluno (manualmente pelo painel, por link público/convite, por conversão de lead ou por importação/migração), o sistema nunca atribua automaticamente um nome de plano ou valor fictício. Planos e serviços passam a ser exibidos, selecionados e vinculados apenas quando cadastrados manualmente pela empresa.

---

## 2. Alterações Realizadas

### 2.1. Cadastro Manual de Alunos & Ficha do Aluno
- **`src/components/modals/NovoAlunoModal.tsx`**:
  - `selectedPlanId` passou a iniciar vazio (`''`), removendo o preenchimento automático com `activePlans[0]?.id`.
  - Adicionado `useEffect` para limpar os campos do formulário sempre que o modal é aberto.
  - Removido o fallback `|| activePlans[0]` na resolução de `selectedPlanObj`: sem seleção manual explícita, o aluno é salvo com `planId: ''`, `planName: 'Sem Plano Definido'` e `planPrice: 0`.
  - Opção explícita no seletor (`"Nenhum plano cadastrado manualmente..."` / `"Sem plano vinculado (selecionar manualmente depois)"`) e bloqueio da opção de gerar cobrança na matrícula quando não houver plano vinculado com valor positivo.
- **`src/components/tabs/alunos/FichaCompletaAlunoView.tsx`** e **`src/components/tabs/AlunosTab.tsx`**:
  - Exibição clara de `"A definir manualmente"` quando o aluno não possui plano nem valor vinculados.
  - Adicionada opção no editor da ficha do aluno para remover/desvincular o plano manualmente (`Sem Plano Definido` / `R$ 0,00`).
  - Consulta de serviços adicionais isolada por `empresaId`/`companyId` do aluno.

### 2.2. Cadastro via Link Público / Convite
- **`src/components/CadastroPage.tsx`**:
  - Removidos todos os planos, modalidades e valores fictícios (`'plan-custom'`, `'plan-kids'`, `149.90`, `159.90`, `'Plano Completo All-Inclusive'`, `'Musculação & Cardio'`, `'Natação Infantil'`, etc.).
  - Os seletores passaram a consumir exclusivamente `activeCompanyPlans` e `activeCompanyModalities` filtrados pelo `targetCompanyId` da empresa dona do link (`ativo !== false`).
  - Sem seleção explícita de plano cadastrado manualmente, o cadastro salva `planId: ''`, `planName: 'Sem Plano Definido'`, `planPrice: 0`.
- **`src/components/modals/EnviarLinkCadastroModal.tsx`**:
  - O seletor opcional de plano sugerido passou a filtrar apenas os planos ativos pertencentes à empresa selecionada (`activeCompany.id`).

### 2.3. Conversão de Leads, CRM, WhatsApp & Migração
- **`src/App.tsx`**:
  - `handleAddStudent` exibe notificação apropriada quando o aluno é salvo sem plano vinculado.
  - `handleConvertLeadToStudent` deixou de atribuir automaticamente o primeiro plano ativo (`firstActivePlan`) ao converter um lead, salvando `planId: ''`, `planName: 'Sem Plano Definido'`, `planPrice: 0`.
  - Injeção de `companyModalities` em `<CadastroPage />` e integração completa de `companyServices`, `companyId`, `actorId`, `onSaveService` e `onDeleteService` no `<FinanceiroTab />`.
- **`src/components/tabs/configuracoes/MigracoesConfigView.tsx`** & **`src/services/migrationService.ts`**:
  - Removidos fallbacks como `'Plano Mensal'`, `'plan-1'`, `plans?.[0]` e `120`. Importações sem coluna de plano/valor são registradas como `'Sem Plano Definido'` e `0`.
- **`src/components/tabs/CrmTab.tsx`**, **`src/components/tabs/crm/CrmKanbanView.tsx`**, **`src/components/tabs/crm/CrmLeadsView.tsx`**, **`src/components/tabs/whatsapp/WhatsappTab.tsx`**, **`src/components/tabs/whatsapp/WhatsappKanbanView.tsx`**:
  - Removidos defaults e placeholders fictícios (`'Plano Anual Black VIP'` e `119.90`).

### 2.4. Unificação Multi-Tenant de Planos & Serviços Manuais
- **`src/components/tabs/FinanceiroTab.tsx`** & **`src/components/tabs/financeiro/PlanosServicosView.tsx`**:
  - Integração dos serviços manuais da coleção `services` (`companyServices`) com isolamento estrito por `companyId`/`empresaId` também para registros legados de `additional_services`, mantendo criação, edição e exclusão persistidas no Firestore.

### 2.5. Controle de Versão (`AGENTS.md`)
- **`src/version.ts`** e **`package.json`**: Atualizados para a versão **`v4.0.21`** (`4.0.21`).

---

## 3. Validações
- Verificação de compilação e tipagem (`compile_applet` e `lint_applet`) executadas em conjunto após as alterações.
- Reinicialização do servidor de desenvolvimento (`restart_dev_server`) concluída com sucesso.
