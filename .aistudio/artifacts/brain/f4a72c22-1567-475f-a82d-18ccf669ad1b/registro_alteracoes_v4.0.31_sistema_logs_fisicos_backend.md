# Registro de Alterações — v4.0.31 (Build 20261125.08)

**Data:** 25 de Novembro de 2026  
**Versão:** `v4.0.31`  
**Status:** `stable`

---

## 1. Objetivo
Implementar no servidor backend (`/server.ts`) o serviço centralizado de logs físicos diários em `log/dd-mm-aaaa.log` no fuso horário de Brasília (`America/Sao_Paulo` / UTC-3), operando em modo append e capturando automaticamente requisições e eventos da API nos níveis `[INFO]`, `[WARN]` e `[ERROR]`.

---

## 2. Alterações Implementadas
- **Criação Automática do Diretório `log/` e Arquivo Diário (`dd-mm-aaaa.log`):**
  - `ensureLogDirectoryExists()` verifica e cria `log/` na raiz do projeto via `fs.mkdirSync(..., { recursive: true })`.
  - `resolveDailyLogFilePath()` resolve o caminho diário com validação estrita de confinamento (`resolvedPath.startsWith(safeBaseDir + path.sep)`) e formatação de data em `America/Sao_Paulo`.
- **Padrão Estrito de Formatação e Append:**
  - `formatServerLogLine()` formata cada linha como `[DD/MM/AAAA HH:MM:SS] [NÍVEL] [MÓDULO/ROTA] - Descrição do evento | Usuário/IP`, removendo quebras de linha de entradas externas para prevenir *Log Injection*.
  - `writeServerLog()` utiliza `fs.appendFile` para preservar todo o histórico do dia sem sobrescrever.
- **Middleware Interceptor Global e Captura de Exceções:**
  - Registra automaticamente todas as chamadas `/api/*` como `[INFO]` (operações concluídas), `[WARN]` (acesso negado 401/403, falhas de validação 400/404/409/413/429) e `[ERROR]` (falhas 500+, erros de e-mail/IA e exceções não tratadas).

---

## 3. Arquivos Afetados
- `/server.ts`
- `/src/version.ts`
- `/package.json`
