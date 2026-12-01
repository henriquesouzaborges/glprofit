# Registro de Alterações — Versão v4.0.5

- **Versão:** `v4.0.5`
- **Build:** `20261118.01`
- **Data:** 18 de Novembro de 2026

## Resumo Executivo
Implementação da ação de remoção/exclusão direta de alunos na listagem da aba **Clientes** (ao lado do botão **Ficha**) com sincronização no Firestore, e vinculação do card **Painel do Administrador Master** na aba **Início** aos dados reais da aba **Empresas Clientes**.

---

## Alterações Detalhadas

### 1. Exclusão de Aluno na Aba Clientes (`AlunosTab.tsx`, `App.tsx`)
- **Botão ao lado de "Ficha":** Adicionado o botão **Excluir** (`Trash2`) ao lado do botão **Ficha** na coluna de ações da tabela de alunos em `src/components/tabs/AlunosTab.tsx`.
- **Confirmação Inline Segura:** Ao clicar em **Excluir**, exibe botões inline **Confirmar** e **Cancelar** (sem uso de `window.confirm`), prevenindo exclusões acidentais e exibindo estado de carregamento (`Excluindo...`) durante a operação assíncrona.
- **Persistência e Limpeza Multi-Tenant (`handleDeleteStudent` em `src/App.tsx`):**
  - Remove o aluno do estado local e fecha a ficha caso estivesse aberta.
  - Exclui o documento correspondente na coleção `students` do Firestore via `deleteDocFromFirestore`.
  - Remove vínculos associados em `company_student_links` (local e Firestore) e atualiza `linkedStudents` / `linkedStudentIds` das empresas clientes vinculadas.

### 2. Vinculação do Painel do Administrador Master à Aba Empresas Clientes (`InicioTab.tsx`, `App.tsx`)
- **Fonte Real de Dados:** O componente `InicioTab` passou a receber a lista real `empresasClientes` diretamente de `src/App.tsx`, desvinculando o painel da lista legada vazia de licenças em cache local.
- **Nomenclatura e Contagem Real:**
  - Alterado o texto interno do card **Painel do Administrador Master** de `0 escolas parceiras` para a contagem real dinâmica em **Empresas Clientes** (ex.: `1 Empresa Cliente • 1 ativa`, exibindo também o quantitativo de bloqueadas quando houver).
  - Alterado o rótulo do botão de `Gerenciar Escolas` para **Gerenciar Empresas Clientes**.
  - O clique no botão **Gerenciar Empresas Clientes** navega diretamente para a aba `empresas_clientes`.
- **Notificações Operacionais Reais:** Atualizada a verificação de vencimentos de contratos para o Administrador Master utilizando os contratos reais de `empresasClientes`.

### 3. Controle de Versão
- `package.json`: `"4.0.4"` → `"4.0.5"`
- `src/version.ts`: `v4.0.4` → `v4.0.5` (`buildNumber: 20261118.01`)

---

## Arquivos Afetados
- `src/components/tabs/AlunosTab.tsx`
- `src/components/tabs/InicioTab.tsx`
- `src/App.tsx`
- `src/version.ts`
- `package.json`

## Validações
- Verificação de compilação e tipos (`compile_applet` e `lint_applet`).
