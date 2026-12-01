# Registro Técnico de Alterações — Versão v4.0.19

**Data:** 24 de Novembro de 2026  
**Build:** `20261124.01`  
**Solicitação:** Criação de card dedicado no campo de configurações do cadastro da empresa para que o gestor da empresa cliente cadastre seus professores, auxiliares, secretários e demais usuários e permissões.

---

## 1. Resumo das Alterações Realizadas

### 1.1. Card e Módulo de Usuários & Equipe nas Configurações da Empresa (`src/components/tabs/ConfiguracoesTab.tsx`)
- **Card Resumo no Perfil da Empresa (`empresaSection === 'perfil'`):**
  - Adicionado o card **"Equipe, Professores, Auxiliares, Secretários & Permissões"** logo abaixo do formulário de perfil da empresa.
  - Exibe contagem total de ativos vs. cota do plano (`maxUsers`), resumo por cargo (`Professor(es)`, `Auxiliar(es)`, `Secretário(a)s`, `Gestão / Outros`) e dois botões diretos: **"Cadastrar Novo Usuário"** e **"Gerenciar Equipe & Permissões"**.
- **Card nos Cadastros da Empresa (`CADASTROS_EMPRESA_IDS`):**
  - Adicionado o sub-módulo `'cadastro_usuarios'` (**Usuários & Equipe**) na grade de Cadastros da Empresa (agora 8 módulos).
  - Inclui seletor de filtro por função (`Todos`, `Professores`, `Auxiliares`, `Secretários(as)`, `Recepção / PDV`, `Financeiro`, `Gerentes`, `Alunos`), busca por nome/e-mail/cargo/setor, botões de atalho de cadastro rápido (`+ Professor`, `+ Auxiliar`, `+ Secretário(a)`, `+ Recepção / PDV`, `+ Financeiro`, `+ Gerente`) e ações de **Editar Permissões**, **Ativar/Desativar** e **Excluir** (com proteção para não bloquear/excluir a conta principal da empresa).
- **Provisionamento Real Firebase Auth + Firestore (`handleAddUser`):**
  - Validação de duplicidade de e-mail e limite `maxUsers` contratado pela empresa.
  - Criação real da conta no Firebase Authentication via `registerFirebaseAuthAccount(..., { preservePrimarySession: true })`, obtendo o `uid` real sem encerrar a sessão do gestor logado.
  - Persistência imediata (sem campo `password`) em `/users/{uid}` e `/system_users/{uid}` no Firestore com vínculo automático ao `companyId`/`empresaId` da empresa cliente.
  - Sincronização automática opcional do Professor criado para a Folha de Ponto (`folha_teachers`) com valor hora/aula configurável.

### 1.2. Cargos Específicos & Controle de Permissões (`src/components/modals/NovoUsuarioModal.tsx`, `src/components/modals/EditarUsuarioModal.tsx`, `src/types.ts`, `firebase-blueprint.json`)
- Adicionado o campo opcional `cargoLabel?: string` ao tipo `SystemUser` (`src/types.ts`) e ao schema `SystemUser` em `firebase-blueprint.json`.
- Presets explícitos de cargos em `NovoUsuarioModal` e `EditarUsuarioModal`:
  - **Professor / Treinador** (`role: 'treinador'`, `cargoLabel: 'Professor'`), com checkbox de vínculo automático à Folha de Ponto e campo de Valor Hora/Aula.
  - **Auxiliar Técnico / Sala** (`role: 'treinador'`, `cargoLabel: 'Auxiliar'`).
  - **Secretário(a)** (`role: 'recepcao'`, `cargoLabel: 'Secretário(a)'`).
  - **Recepção / Atendente PDV** (`role: 'recepcao'`, `cargoLabel: 'Recepção / PDV'`).
  - **Financeiro / Controladoria** (`role: 'financeiro'`, `cargoLabel: 'Financeiro'`).
  - **Gerente de Unidade** (`role: 'gerente'`, `cargoLabel: 'Gerente de Unidade'`).
  - **Aluno Matriculado** (`role: 'student'`, `cargoLabel: 'Aluno Matriculado'`).
- A lista de módulos exibida para seleção é sempre filtrada exclusivamente pelos módulos contratados pela respectiva empresa cliente.

### 1.3. Correção de Preservação de Permissões de Subusuários (`src/services/userService.ts`, `src/components/LoginPage.tsx`, `src/App.tsx`)
- Introduzido `isPrimaryEmpresaRole(role)` (`role === 'empresa'`) para diferenciar a conta principal da empresa dos subusuários (`gerente`, `treinador`, `recepcao`, `financeiro`).
- Corrigida a resolução de permissões no `LoginPage.tsx`, `userService.ts` e `App.tsx` para que subusuários (incluindo `gerente`) não tenham suas permissões individuais sobrescritas por todos os módulos da empresa, mantendo apenas os módulos marcados pelo gestor (limitados ao contrato da empresa).
- Adicionado lookup direto de `empresas_clientes/{companyId}` no `LoginPage.tsx` para garantir carregamento correto do vínculo empresarial ao logar em um novo dispositivo.
- Atualizado `deleteSystemUser` para remover o registro tanto de `system_users` quanto de `users` no Firestore.

---

## 2. Arquivos Modificados
- `src/types.ts`
- `firebase-blueprint.json`
- `src/services/userService.ts`
- `src/components/LoginPage.tsx`
- `src/App.tsx`
- `src/components/modals/NovoUsuarioModal.tsx`
- `src/components/modals/EditarUsuarioModal.tsx`
- `src/components/tabs/ConfiguracoesTab.tsx`
- `src/version.ts`
- `package.json`

---

## 3. Validações
- Compilação (`npm run build` / `compile_applet`) e análise estática TypeScript (`npm run lint` / `lint_applet`).
- Reinício e verificação do servidor de desenvolvimento (`restart_dev_server`).
