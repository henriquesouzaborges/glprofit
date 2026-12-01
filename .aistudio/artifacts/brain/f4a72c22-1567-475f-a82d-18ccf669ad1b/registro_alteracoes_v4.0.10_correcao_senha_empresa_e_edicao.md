# Registro de Alterações — Versão v4.0.10 (GL PRO FIT)

**Data de Liberação:** 23/11/2026  
**Build:** `20261123.02`  
**Status:** Estável  

---

## Resumo Executivo

A versão **v4.0.10** corrige a falha *"Não foi possível configurar o acesso da empresa"* ao definir senha no modal de Empresa Cliente e adiciona o campo de definição de senha logo abaixo do **E-mail Corporativo** também na tela de edição da empresa.

---

## Causa Raiz Identificada

- Em `src/App.tsx` (`handleSetEmpresaPassword`), quando o servidor `/api/empresas/:empresaId/set-password` retornava qualquer resposta não-200 sem `fallbackToClient: true` (por exemplo, `401` na verificação de token sem Admin SDK, `500` ou resposta HTML em proxy/SPA), o fluxo retornava imediatamente *"Não foi possível configurar o acesso da empresa."* e impedia a execução do provisionamento cliente via `registerFirebaseAuthAccount`.
- No modal de criação/edição (`EmpresasClientesTab.tsx`), o campo de senha inicial só era exibido na criação e ficava no final do formulário em vez de logo abaixo do campo **E-mail Corporativo**.

---

## Alterações Implementadas

### 1. Correção do Fluxo de Fallback Cliente (`src/App.tsx`, `src/lib/firebase.ts`, `server.ts`)
- `registerFirebaseAuthAccount` recebeu a opção `preservePrimarySession: true` para utilizar sempre a instância secundária do Firebase Auth durante o provisionamento administrativo.
- `server.ts` passou a responder consistentemente `503` com `fallbackToClient: true` quando o Firebase Admin SDK estiver indisponível no ambiente.
- `handleSetEmpresaPassword` em `src/App.tsx` agora só interrompe antecipadamente diante de validações explícitas (`400`/`403` com JSON de erro), seguindo automaticamente para o provisionamento no Firebase Auth cliente nos demais casos.

### 2. Campo de Senha Abaixo do E-mail Corporativo na Criação e Edição (`src/components/tabs/EmpresasClientesTab.tsx`)
- O bloco de **Senha de Acesso / Senha de Login** foi posicionado imediatamente abaixo do campo **E-mail Corporativo** e passou a ser exibido tanto em **Cadastrar Nova Empresa Cliente** quanto em **Editar Contrato de Empresa Cliente**.
- Ao salvar alterações na edição com uma senha preenchida (mín. 6 caracteres), o sistema valida e provisiona automaticamente o acesso no Firebase Authentication vinculado exclusivamente à empresa editada.
- Ajustado o container do modal para `overflow-y-auto` com `max-h-[90vh]`, garantindo visualização completa em telas menores.

### 3. Controle de Versão (`src/version.ts`, `package.json`)
- Versão incrementada de `v4.0.9` para `v4.0.10` (`buildNumber: 20261123.02`).

---

## Arquivos Afetados
- `src/lib/firebase.ts`
- `server.ts`
- `src/App.tsx`
- `src/components/tabs/EmpresasClientesTab.tsx`
- `src/version.ts`
- `package.json`

## Validações Executadas
- Compilação de produção (`compile_applet`) e validação de tipos TypeScript (`lint_applet`).
- Reinício do servidor de desenvolvimento (`restart_dev_server`).
