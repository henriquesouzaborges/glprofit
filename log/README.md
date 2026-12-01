# Diretório Centralizado de Logs Físicos (`/log`)

Todos os eventos do servidor backend (`[INFO]`, `[WARN]` e `[ERROR]`) são gravados automaticamente em modo *append* neste diretório, em arquivos diários nomeados no formato `dd-mm-aaaa.log` (fuso horário de Brasília / UTC-3), como:

- `/log/25-11-2026.log`

Padrão de cada linha:
`[DD/MM/AAAA HH:MM:SS] [NÍVEL] [MÓDULO/ROTA] - Descrição do evento | Usuário/IP`
