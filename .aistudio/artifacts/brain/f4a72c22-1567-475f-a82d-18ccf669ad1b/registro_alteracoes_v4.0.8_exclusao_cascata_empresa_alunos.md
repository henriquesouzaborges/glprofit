# Registro de Alterações — Versão v4.0.8 (GL PRO FIT)

**Data de Liberação:** 18/11/2026  
**Build:** `20261118.04`  
**Status:** Estável  

---

## Resumo Executivo

A versão **v4.0.8** corrige o fluxo de exclusão de **Empresas Clientes** para remover em cascata todos os alunos vinculados e recursos associados, além de apresentar um aviso explícito ao administrador antes de confirmar a remoção.

---

## Problema Corrigido

- Anteriormente, `handleDeleteEmpresa` removia apenas o registro da coleção `empresas_clientes`, deixando os alunos vinculados (`students` com `empresaId`), vínculos (`company_student_links`), convites (`student_invites`) e contas associadas (`system_users` / `users`) ainda visíveis na aba **Clientes** e persistidos no Firestore.
- Além disso, a confirmação inline exibida no card não informava ao administrador que a exclusão da empresa implicaria na remoção dos alunos vinculados.

---

## Alterações Implementadas

### 1. Remoção em Cascata Completa (`src/App.tsx`)
- `handleDeleteEmpresa` agora identifica todos os alunos vinculados à empresa removida por `empresaId`, `linkedStudents`, `linkedStudentIds` e `company_student_links` (incluindo consulta auxiliar no Firestore por `empresaId == id`).
- Remove os registros correspondentes da lista local (`students`, `selectedStudentForSheet`, `companyStudentLinks`, `student_invites` e `system_users`) e exclui os documentos no Firestore (`empresas_clientes`, `students`, `company_student_links`, `student_invites`, `system_users` e `users`, preservando integralmente o ADM Master).
- Exibe notificação de confirmação informando quantos alunos vinculados foram removidos junto com a empresa.

### 2. Modal de Confirmação com Aviso Explícito (`src/components/tabs/EmpresasClientesTab.tsx`)
- Substituída a confirmação inline simples por um modal de confirmação dedicado ao clicar no botão de exclusão da empresa cliente.
- O modal exibe a mensagem de alerta solicitada: **"Atenção: ao remover esta empresa cliente, todos os alunos que estão vinculados a ela também serão removidos do sistema."**, além da contagem e prévia dos alunos vinculados afetados e dos botões **Cancelar** / **Confirmar Exclusão**.

### 3. Controle de Versão (`src/version.ts`, `package.json`)
- Versão incrementada de `v4.0.7` para `v4.0.8` (`buildNumber: 20261118.04`).

---

## Arquivos Afetados
- `src/components/tabs/EmpresasClientesTab.tsx`
- `src/App.tsx`
- `src/version.ts`
- `package.json`

## Validações Executadas
- Compilação de produção (`compile_applet`) e validação de tipos TypeScript (`lint_applet`).
