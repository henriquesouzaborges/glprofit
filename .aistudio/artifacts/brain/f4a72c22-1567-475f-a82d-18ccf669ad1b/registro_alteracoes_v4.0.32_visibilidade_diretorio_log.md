# Registro de Alterações — v4.0.32 (Build 20261125.09)

**Data:** 25 de Novembro de 2026  
**Versão:** `v4.0.32`  
**Status:** `stable`

---

## 1. Diagnóstico
O diretório `/log` (na raiz do projeto, ao lado de `server.ts` e `package.json`) e o arquivo `/log/25-11-2026.log` já estavam criados e recebendo todos os eventos do backend, porém a regra `*.log` no arquivo `/.gitignore` fazia com que o explorador de arquivos da IDE ocultasse os arquivos `.log` e a pasta `/log`.

---

## 2. Alteração Realizada
- **`/.gitignore`:** Adicionadas as exceções `!log/` e `!log/*.log` logo abaixo de `*.log` para tornar o diretório `/log` e todos os arquivos diários `/log/dd-mm-aaaa.log` visíveis na árvore de arquivos do projeto.
- **`/src/version.ts` e `/package.json`:** Versão incrementada para `v4.0.32`.
