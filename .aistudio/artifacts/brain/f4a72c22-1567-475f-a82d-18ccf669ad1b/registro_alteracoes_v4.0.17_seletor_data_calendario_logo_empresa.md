# Registro de Alterações — GL PRO FIT v4.0.17

**Data:** 23/11/2026  
**Versão:** v4.0.17 (`buildNumber: 20261123.09`)  

## 1. Alterações Realizadas
- **`src/components/tabs/agenda/AgendaCalendarioView.tsx`**:
  - Adicionado seletor rápido de data (`<input type="date">` — *"Ir para data"*) e seletores diretos de **Mês** e **Ano** na barra superior do calendário.
  - Ativado o modo de visualização **"Semana"** ao lado de **"Mês"** e **"Lista"**, exibindo a grade de 7 dias da semana correspondente à data selecionada, além de navegação por semana/mês nos botões anterior/próximo.
- **`src/components/Header.tsx`**:
  - Aumentada a logomarca da empresa cliente para `h-[68px] w-auto max-w-[189px]`, alinhando-a na mesma proporção e escala visual da logomarca oficial GL PRO FIT (`189px × ~69px`).
- **`src/version.ts` e `package.json`**:
  - Versão incrementada de `v4.0.16` para `v4.0.17` (`buildNumber: 20261123.09`).

## 2. Validação
- `compile_applet` (`vite build`) e `lint_applet` (`tsc --noEmit`) executados sem erros.
