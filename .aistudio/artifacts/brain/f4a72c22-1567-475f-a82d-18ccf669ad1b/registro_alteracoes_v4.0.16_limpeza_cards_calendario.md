# Registro de Alterações — GL PRO FIT v4.0.16

**Data:** 23/11/2026  
**Versão:** v4.0.16 (`buildNumber: 20261123.08`)  

## 1. Alterações Realizadas
- **`src/components/tabs/agenda/AgendaCalendarioView.tsx`**:
  - Removida a legenda fixa `"Cross, Spinning, Muay Thai & Pilates"` do card **"Turmas da Grade"**, mantendo o card limpo apenas com o título e o número real de aulas (`{stats.turmasCount} aulas`).
  - Removida a legenda fixa `"Workshops, Aulões & Confras"` do card **"Eventos Diversos"**, mantendo o card limpo apenas com o título e o número real de eventos (`{stats.diversosCount} eventos`).
- **`src/version.ts` e `package.json`**:
  - Versão incrementada de `v4.0.15` para `v4.0.16` (`buildNumber: 20261123.08`).

## 2. Validação
- `compile_applet` (`vite build`) e `lint_applet` (`tsc --noEmit`) executados sem erros.
