# Registro de Alterações — Versão v4.0.9 (GL PRO FIT)

**Data de Liberação:** 23/11/2026  
**Build:** `20261123.01`  
**Status:** Estável  

---

## Resumo Executivo

A versão **v4.0.9** adiciona a funcionalidade de definição e vinculação direta de senha de login para **Empresas Clientes**, permitindo criar imediatamente o acesso autenticado da empresa (sem depender de servidor SMTP/e-mail externo), mantendo criptografia nativa no Firebase Authentication e zero senhas em texto plano no Firestore.

---

## Alterações Implementadas

### 1. Botão e Modal "Definir Senha" nos Cards de Empresas Clientes (`src/components/tabs/EmpresasClientesTab.tsx`)
- Adicionado o botão **Definir Senha** (ou **Acesso Configurado** após provisionamento) em cada card de empresa cliente.
- Ao abrir o modal, o Administrador Master pode digitar uma senha personalizada ou clicar em **Gerar senha segura**, copiar o e-mail/senha e concluir a criação do acesso vinculado exclusivamente à empresa selecionada.
- Também adicionado o campo opcional **Senha Inicial de Login da Empresa** no modal **Nova Empresa Cliente**.

### 2. Provisionamento Seguro Sem Encerrar a Sessão Master (`src/App.tsx`, `server.ts`, `src/types.ts`)
- Implementada a função `handleSetEmpresaPassword` e suporte a `initialPassword` em `handleAddEmpresa`.
- Cria o usuário no Firebase Authentication via instância secundária (`registerFirebaseAuthAccount`) ou via rota `POST /api/empresas/:empresaId/set-password` quando o Admin SDK estiver habilitado em produção.
- Grava o perfil vinculado exclusivamente ao `companyId`/`empresaId` da empresa nas coleções `users`, `system_users` e `empresas_clientes` (`authUid`, `authProvisioned: true`), removendo registros temporários anteriores e respeitando a regra de proibição de senha em texto plano no Firestore.

### 3. Controle de Versão (`src/version.ts`, `package.json`)
- Versão incrementada de `v4.0.8` para `v4.0.9` (`buildNumber: 20261123.01`).

---

## Arquivos Afetados
- `src/types.ts`
- `server.ts`
- `src/App.tsx`
- `src/components/tabs/EmpresasClientesTab.tsx`
- `src/version.ts`
- `package.json`

## Validações Executadas
- Compilação de produção (`compile_applet`) e validação de tipos TypeScript (`lint_applet`).
