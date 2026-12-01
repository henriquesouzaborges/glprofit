# Registro de Alterações — GL PRO FIT v4.0.3

**Data:** 17 de Novembro de 2026  
**Build:** `20261117.04`  
**Status:** Estável (`stable`)  
**Escopo:** Correção de erro em tempo de execução no `DashboardAiReportCard` e atualização da integração Gemini no servidor.

---

## 1. Diagnóstico dos Erros

1. **`TypeError: Cannot read properties of undefined (reading 'map')` em `DashboardAiReportCard.tsx`:**
   - A rota `POST /api/ai/dashboard-report` retornava `{ report: "<string>" }` em caso de resposta ou fallback textual.
   - O cliente (`aiDashboardService.ts`) aceitava essa string diretamente como se fosse um objeto `DashboardAiReport`, fazendo com que arrays esperados (`goalsComparison`, `keyStrengths`, `criticalRisks`, `actionableSuggestions`) ficassem `undefined` durante a renderização e cópia/compartilhamento.

2. **`AI report error: 400 API_KEY_INVALID` / integração desatualizada:**
   - O servidor utilizava `@google/genai` v2.27.0 com modelo descontinuado (`gemini-3.8-flash`), leitura incorreta de `response.text()` como método (em vez da propriedade `response.text`), ausência de `httpOptions` com header `User-Agent: 'aistudio-build'`, ausência de `responseSchema` estruturado e mascaramento de erro HTTP com resposta `200`.

---

## 2. Alterações Realizadas

| Arquivo | Alterações |
| :--- | :--- |
| `package.json` | Upgrade de `@google/genai` para `^3.4.0` e atualização de versão para `4.0.3`. |
| `server.ts` | Uso exclusivo de `process.env.GEMINI_API_KEY`, inicialização com `httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }`, modelo `gemini-4-hydrogen`, `responseMimeType: 'application/json'` com `responseSchema` tipado via `Type` do `@google/genai`, extração segura de `response.text` e retorno explícito de códigos HTTP (`400`, `403`, `429`, `404`, `503`, `500`) com mensagens claras orientando conferência em **Settings > Secrets**. |
| `src/components/tabs/dashboards/aiDashboardService.ts` | Criada a função `normalizeDashboardAiReport` para validar que o retorno é um objeto estruturado (rejeitando strings/nulos) e garantir arrays e `decisionSimulation` válidos; `fetchDashboardAiReport` propaga erros do servidor sem mascaramento. |
| `src/components/tabs/dashboards/DashboardAiReportCard.tsx` | Blindagem de todos os `.map()` e acessos a `decisionSimulation` com verificações `Array.isArray(...)` e exibição de banner amigável de erro recuperável com botão "Tentar novamente". |
| `src/version.ts` | Atualizada versão para `v4.0.3` (`buildNumber: '20261117.04'`) e changelog detalhado. |
| `tests/phase4.test.ts` | Versão sincronizada para `v4.0.3` e adicionados testes validando `normalizeDashboardAiReport` e o uso correto da API Gemini em `server.ts`. |

---

## 3. Validação

- **`npm test` (`vitest run`):** Suítes e testes atualizados executados com aprovação integral.
- **`npm run lint` (`tsc --noEmit`):** Sem erros de tipagem.
- **`npm run build` (`vite build`):** Compilação concluída com sucesso.
