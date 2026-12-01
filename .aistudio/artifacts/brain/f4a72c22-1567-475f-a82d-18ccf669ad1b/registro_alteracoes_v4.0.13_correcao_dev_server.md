# Registro de Alterações Técnicas — Versão v4.0.13

**Data:** 23/11/2026  
**Build:** `20261123.05`  
**Objetivo:** Corrigir falha na inicialização/reinicialização do servidor de desenvolvimento (`tsx server.ts`).

---

## 1. Causa Raiz Identificada
1. Quando `PORT=8080` estava definido no ambiente do container (ocupado pelo proxy reverso nginx), `server.ts` utilizava `Number(process.env.PORT) || 3000` sem ler os argumentos CLI (`--port 3000 --host 0.0.0.0`), tentando escutar na porta `8080` e falhando com `EADDRINUSE: address already in use 0.0.0.0:8080`.
2. Em `createViteServer` (`server.ts`) e `vite.config.ts`, o servidor WebSocket HMR tentava vincular a porta `24678` em reinicializações, gerando `WebSocket server error: Port 24678 is already in use`.

## 2. Alterações Realizadas
- `/server.ts`:
  - Adicionado parser de argumentos `--port` e `--host` (`getCliArg`).
  - Em modo de desenvolvimento (`NODE_ENV !== 'production'`), o servidor prioriza `--port` ou `3000`, evitando colisão com `PORT=8080` no ambiente, mantendo `process.env.PORT` para produção (`NODE_ENV === 'production'`).
  - Configurado `hmr: false` dentro de `createViteServer` (`middlewareMode: true`).
  - Adicionado tratamento explícito de erro em `server.on('error', ...)`.
- `/vite.config.ts`: Configurado `server.hmr = false`.
- `/package.json` & `/src/version.ts`: Versão atualizada para `4.0.13` / `v4.0.13` (`20261123.05`).

## 3. Validações
- Compilação (`compile_applet`), checagem de tipos (`lint_applet`), reinício do servidor (`restart_dev_server`) e verificação de resposta HTTP 200 em `/api/health` e `/`.
