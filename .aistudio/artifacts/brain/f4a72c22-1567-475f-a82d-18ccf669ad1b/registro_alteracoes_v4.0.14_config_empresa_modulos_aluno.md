# Registro Técnico de Alterações — GL PRO FIT v4.0.14

**Data:** 23/11/2026  
**Versão Anterior:** `v4.0.13`  
**Nova Versão:** `v4.0.14` (`buildNumber: 20261123.06`)  

---

## 1. Resumo Executivo

Esta atualização implementa duas demandas centrais de governança multi-tenant e experiência operacional para as Empresas Clientes:

1. **Aba `Configurações` sempre visível por padrão e estritamente limitada ao perfil da Empresa Cliente:** Contas de empresas clientes passam a exibir sempre o botão `Configurações` na barra superior, carregando uma tela dedicada que permite editar **exclusivamente** os dados cadastrais, contatos, chave PIX, endereço, mensagem de boas-vindas e logomarca da própria empresa, sem expor configurações globais, usuários administrativos, migrações, backup ou parâmetros internos de módulos.
2. **Gerenciamento granular de módulos por aluno conforme contratação da empresa:** Na aba **Clientes**, cada aluno passa a contar com o botão **Módulos**, abrindo o modal **Módulos Disponíveis para o Aluno**, onde a empresa cliente (ou o administrador) direciona os módulos que o aluno terá disponíveis em seu portal (Treino do Dia, Agenda, Avaliações Físicas, Bem-Estar, Nutrição e Financeiro/Faturas), respeitando estritamente o contrato ativo da empresa.

---

## 2. Detalhamento Técnico das Mudanças

### 2.1. Regras de Acesso, Tipos e Blueprint Firestore
- **`src/types.ts`**:
  - Adicionado `allowedModules?: TabType[]` na interface `Student`.
  - Adicionado `studentUserId?: string` na interface `FinancialTransaction`.
  - Adicionados os campos opcionais de perfil empresarial (`address`, `city`, `state`, `pixKey`, `welcomeMessage`) na interface `EmpresaCliente`.
- **`firebase-blueprint.json`**:
  - Atualizados os schemas de `Student` (com `allowedModules`) e `EmpresaCliente` (com `address`, `city`, `state`, `pixKey`, `welcomeMessage`).
- **`src/services/userService.ts`**:
  - Adicionada a lista `STUDENT_ASSIGNABLE_MODULES` mapeando os módulos atribuíveis aos alunos (`inicio` obrigatório + `treino`, `agenda`, `avaliacoes`, `bem_estar`, `nutricao`, `financeiro`) e seus respectivos módulos contratuais da empresa.
  - Criado o helper `resolveEffectiveStudentPermissions(studentModules, companyAllowedModules)` que interseciona as permissões escolhidas para o aluno com o plano contratado pela empresa cliente.
  - Atualizada `hasTabPermission` para:
    - Garantir sempre `true` para `configuracoes` quando `isEmpresaRole(user.role)` for verdadeiro;
    - Avaliar dinamicamente os módulos autorizados para contas de alunos (`isStudentRole`), mantendo isolamento total de abas administrativas.

### 2.2. Configurações Escopadas da Empresa Cliente
- **`src/components/tabs/ConfiguracoesTab.tsx`**:
  - Criada renderização exclusiva e antecipada (`isEmpresaClientScoped`) quando logado em conta de empresa cliente (`role === 'empresa'` / `gerente` ou usuário vinculado à empresa fora da Matriz Master).
  - Exibe apenas o formulário do perfil da própria empresa (`name`, `ownerName`, `cnpj`, `email` somente leitura, `phone`, `pixKey`, `address`, `city`, `state`, `welcomeMessage` e upload/remoção de `logoUrl`), resumo somente leitura do plano contratado e atalho para alteração de e-mail da conta (`onOpenAccountModal`).
  - Bloqueia completamente a visualização do grid de 18 módulos globais, `GymSettings`, gestão de equipe, notificações, migrações, backup e botão de restauração demo.
- **`src/components/LoginPage.tsx` & `src/App.tsx`**:
  - Garantida a inclusão padrão de `'configuracoes'` nas permissões de contas de empresa cliente no login e na sincronização contínua com `empresas_clientes`.
  - Adicionado `handleSaveEmpresaProfileSettings` em `src/App.tsx`, atualizando apenas o documento da empresa cliente e dados de exibição da sessão sem alterar configurações globais.
  - Ajustada `resolvedClientLogo` em `src/App.tsx` para não aplicar fallback da logomarca global em empresas clientes que ainda não definiram logomarca própria.

### 2.3. Gestão de Módulos por Aluno e Portal Dinâmico
- **`src/components/modals/GerenciarModulosAlunoModal.tsx`** *(novo arquivo)*:
  - Modal responsivo posicionado no topo (`pt-6 sm:pt-10 md:pt-12`, scroll interno), exibindo todos os módulos de aluno, contador `X de Y disponíveis`, atalhos rápidos (*Padrão Básico* e *Liberar Todos Contratados*) e bloqueio visual com cadeado (`Não contratado`) para módulos ausentes do contrato da empresa.
- **`src/components/tabs/AlunosTab.tsx`**:
  - Adicionado o botão **Módulos** ao lado de **Ficha** e **Excluir** na tabela de alunos, abrindo `GerenciarModulosAlunoModal`.
- **`src/App.tsx`**:
  - Adicionado `handleUpdateStudentModules` com gravação de `allowedModules` em `students`, sincronização de permissões em `users` e `system_users`, preenchimento de `studentUserId` em faturas pendentes/existentes quando `financeiro` é liberado, e `useEffect` de sincronização em tempo real no portal do aluno.
  - Adicionada assinatura Firestore de `financial_transactions` escopada ao aluno (`where('studentUserId', '==', firebaseUser.uid)`) apenas quando o aluno tem permissão para `financeiro`.
- **`src/components/TopNav.tsx` & `src/components/tabs/InicioTab.tsx`**:
  - Expandida a lista de abas disponíveis no portal do aluno e os cartões de atalho em `Meu Perfil`, filtrados automaticamente via `hasTabPermission`, restringindo sub-abas sensíveis (ex.: `elenco_hooper`, `ciclo_menstrual`, `configuracoes` de avaliações e sub-abas gerenciais do financeiro).
- **`src/components/tabs/FinanceiroTab.tsx` & `src/components/tabs/BemEstarTab.tsx`**:
  - Adicionada prop `isStudentMode` para ocultar lançamentos/despesas/ações financeiras em `FinanceiroTab` (exibindo somente faturas do próprio aluno) e bloquear a matriz do elenco em `BemEstarTab`.
- **`src/components/CadastroPage.tsx` & `src/components/modals/EditarUsuarioModal.tsx`**:
  - Alinhamento com `resolveEffectiveStudentPermissions` no auto-cadastro e na edição de usuários.

### 2.4. Regras de Segurança Firestore & Versionamento
- **`firestore.rules`** *(regras implantadas via `DeployRules`)*:
  - `/empresas_clientes/{empresaId}`: liberada atualização pela própria empresa cliente apenas dos campos cadastrais/visuais (`name`, `ownerName`, `cnpj`, `phone`, `address`, `city`, `state`, `pixKey`, `welcomeMessage`, `notes`, `logoUrl`, `linkedStudents`, `linkedStudentIds`), mantendo imutáveis `id`, `email`, `status`, `planName`, `monthlyValue`, `maxUsers`, `dueDate` e `allowedModules`.
  - `/financial_transactions/{txId}`: liberada leitura (`get`/`list`) para o aluno acessar apenas suas próprias transações (`studentUserId == request.auth.uid` ou `studentId` vinculado).
- **`package.json` e `src/version.ts`**:
  - Versão incrementada de `v4.0.13` para `v4.0.14`.

---

## 3. Validações
- Regras do Firestore publicadas com sucesso via `fax.DeployRules`.
- Compilação Vite/TypeScript e verificação de lint/tipos (`compile_applet` e `lint_applet`) executadas sem erros.
