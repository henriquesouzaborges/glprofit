# Registro de Alterações — GL PRO FIT v4.0.4

**Data:** 17 de Novembro de 2026  
**Build:** `20261117.05`  
**Status:** Estável (`stable`)  
**Escopo:** Correção de Falha de Implantação em Produção (Cloud Run)

---

## 1. Causa Raiz Identificada

Ao iniciar o servidor em produção via `npm start` (`node server.ts` sobre Node.js v22), o processo falhava imediatamente na inicialização pelos seguintes motivos:

1. **Importações de tipo misturadas com valores em `server.ts`:** `App as AdminApp` (`firebase-admin/app`) e `DecodedIdToken` (`firebase-admin/auth`) estavam declarados dentro de `import { ... }` em vez de `import type { ... }`, provocando `SyntaxError: The requested module 'firebase-admin/app' does not provide an export named 'App'` no executor nativo de TypeScript do Node 22.
2. **Importação estática de `vite` no topo de `server.ts` e ausência de modo estático de produção:** `vite` reside em `devDependencies` e não deve ser carregado nem executado em `NODE_ENV=production`.
3. **Configuração de imagem e arquivos do container (`Dockerfile`):** Utilizava `node:20-alpine` (incompatível com execução direta de `.ts` sem transpiler) e não copiava `firebase-applet-config.json` para o estágio `runner`.
4. **Ausência de bind explícito em `0.0.0.0` e rota de healthcheck (`/api/health`)** para sondagens do Cloud Run.

---

## 2. Alterações Realizadas

| Arquivo | Alterações |
| :--- | :--- |
| `server.ts` | Separadas as declarações `import type { App as AdminApp }` e `import type { DecodedIdToken }`; adicionada rota `GET /api/health`; implementada entrega estática do diretório `dist/` com fallback SPA quando `NODE_ENV === 'production'`, deixando `import('vite')` dinâmico apenas para desenvolvimento; bind explícito em `0.0.0.0` na porta `Number(process.env.PORT) || 3000`. |
| `Dockerfile` | Atualizadas as imagens base dos estágios `builder` e `runner` para `node:22-alpine` e adicionada cópia de `firebase-applet-config.json`. |
| `package.json` & `src/version.ts` | Versão incrementada e sincronizada para `4.0.4` / `v4.0.4` (`buildNumber: '20261117.05'`). |
| `tests/phase4.test.ts` | Atualizada verificação de versão sincronizada para `4.0.4` / `v4.0.4`. |

---

## 3. Validações Executadas

- **Teste de inicialização em produção (`NODE_ENV=production node server.ts`):** Servidor iniciou corretamente em `0.0.0.0`, respondendo `HTTP 200` em `GET /api/health` e `GET /`.
- **`npm test` (`vitest run`):** Todas as suítes e testes aprovados.
- **`npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`):** Concluídos sem erros.
